-- One-time migration: JSONB boards.data -> normalized nodes/edges + default workspace

CREATE OR REPLACE FUNCTION public.try_uuid(val TEXT)
RETURNS UUID
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN val::uuid;
EXCEPTION WHEN invalid_text_representation THEN
  RETURN NULL;
END;
$$;

DO $$
DECLARE
  board_rec RECORD;
  item JSONB;
  conn JSONB;
  ws_id UUID;
  uid UUID;
  new_node_id UUID;
  id_map JSONB := '{}';
  old_id TEXT;
  props JSONB;
  from_id UUID;
  to_id UUID;
BEGIN
  FOR board_rec IN SELECT id, user_id, name, data FROM public.boards WHERE data IS NOT NULL LOOP
    IF EXISTS (SELECT 1 FROM public.nodes WHERE board_id = board_rec.id LIMIT 1) THEN
      CONTINUE;
    END IF;

    uid := board_rec.user_id;
    IF uid IS NULL THEN
      SELECT id INTO uid FROM auth.users ORDER BY created_at LIMIT 1;
      IF uid IS NOT NULL THEN
        UPDATE public.boards SET user_id = uid WHERE id = board_rec.id;
      ELSE
        CONTINUE;
      END IF;
    END IF;

    SELECT id INTO ws_id FROM public.workspaces
    WHERE user_id = uid AND archived = false
    ORDER BY created_at LIMIT 1;

    IF ws_id IS NULL THEN
      INSERT INTO public.workspaces (user_id, name, color)
      VALUES (uid, 'Personal', '#8B6914')
      RETURNING id INTO ws_id;
    END IF;

    UPDATE public.boards
    SET workspace_id = ws_id,
        name = COALESCE(NULLIF(board_rec.name, ''), data->>'name', 'Untitled Board')
    WHERE id = board_rec.id;

    id_map := '{}';

    IF board_rec.data ? 'items' AND jsonb_typeof(board_rec.data->'items') = 'array' THEN
      FOR item IN SELECT * FROM jsonb_array_elements(board_rec.data->'items') LOOP
        old_id := item->>'id';
        new_node_id := COALESCE(public.try_uuid(old_id), gen_random_uuid());

        props := COALESCE(item->'properties', '{}'::jsonb);
        IF item->>'type' = 'note' THEN
          props := props || jsonb_build_object('text', COALESCE(item->>'text', ''));
        ELSIF item->>'type' = 'card' THEN
          props := props || jsonb_build_object(
            'title', COALESCE(item->>'title', ''),
            'body', COALESCE(item->>'body', '')
          );
        ELSIF item->>'type' = 'photo' THEN
          props := props || jsonb_build_object(
            'name', COALESCE(item->>'name', ''),
            'role', COALESCE(item->>'role', '')
          );
        END IF;

        INSERT INTO public.nodes (
          id, board_id, node_type, x, y, z_index,
          title, body, tag, img_url, tags, properties, source,
          created_at, updated_at
        ) VALUES (
          new_node_id,
          board_rec.id,
          COALESCE(item->>'type', 'note'),
          COALESCE((item->>'x')::double precision, 0),
          COALESCE((item->>'y')::double precision, 0),
          COALESCE((item->>'zIndex')::integer, 10),
          COALESCE(item->>'title', item->>'name', ''),
          COALESCE(item->>'body', item->>'text', item->>'role', ''),
          COALESCE(item->>'tag', ''),
          CASE WHEN item->>'img' LIKE 'http%' THEN item->>'img' ELSE '' END,
          COALESCE(ARRAY(SELECT jsonb_array_elements_text(COALESCE(item->'tags', '[]'::jsonb))), '{}'),
          props,
          COALESCE(item->>'source', ''),
          now(),
          now()
        )
        ON CONFLICT (id) DO NOTHING;

        UPDATE public.nodes SET
          created_at = COALESCE((NULLIF(item->>'createdAt', ''))::timestamptz, now()),
          updated_at = COALESCE((NULLIF(item->>'updatedAt', ''))::timestamptz, now())
        WHERE id = new_node_id;

        IF item->>'img' IS NOT NULL AND item->>'img' LIKE 'data:%' THEN
          UPDATE public.nodes SET properties = properties || jsonb_build_object('_legacy_img', item->>'img')
          WHERE id = new_node_id;
        END IF;

        IF old_id IS NOT NULL THEN
          id_map := id_map || jsonb_build_object(old_id, new_node_id::text);
        END IF;
      END LOOP;
    END IF;

    IF board_rec.data ? 'connections' AND jsonb_typeof(board_rec.data->'connections') = 'array' THEN
      FOR conn IN SELECT * FROM jsonb_array_elements(board_rec.data->'connections') LOOP
        from_id := COALESCE(public.try_uuid(id_map->>(conn->>'from')), public.try_uuid(conn->>'from'));
        to_id := COALESCE(public.try_uuid(id_map->>(conn->>'to')), public.try_uuid(conn->>'to'));
        IF from_id IS NULL OR to_id IS NULL THEN
          CONTINUE;
        END IF;

        INSERT INTO public.edges (
          id, board_id, from_node_id, to_node_id,
          relationship_type, confidence, created_at, updated_at
        ) VALUES (
          COALESCE(public.try_uuid(conn->>'id'), gen_random_uuid()),
          board_rec.id,
          from_id,
          to_id,
          COALESCE(conn->>'relationshipType', 'related'),
          COALESCE(conn->>'confidence', 'confirmed'),
          now(),
          now()
        )
        ON CONFLICT (id) DO NOTHING;
      END LOOP;
    END IF;
  END LOOP;
END $$;

DROP FUNCTION IF EXISTS public.try_uuid(TEXT);
