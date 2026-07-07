ALTER TABLE IF EXISTS public.boards
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT 'Untitled Board';

UPDATE public.boards SET name = data->>'name' WHERE name = 'Untitled Board' AND data->>'name' IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id UUID NOT NULL REFERENCES public.boards(id) ON DELETE CASCADE,
  node_type TEXT NOT NULL DEFAULT 'note',
  x DOUBLE PRECISION NOT NULL DEFAULT 0,
  y DOUBLE PRECISION NOT NULL DEFAULT 0,
  title TEXT DEFAULT '',
  body TEXT DEFAULT '',
  img_url TEXT DEFAULT '',
  tags TEXT[] DEFAULT '{}',
  properties JSONB DEFAULT '{}',
  sources JSONB[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.edges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id UUID NOT NULL REFERENCES public.boards(id) ON DELETE CASCADE,
  from_node_id UUID NOT NULL,
  to_node_id UUID NOT NULL,
  relationship_type TEXT DEFAULT 'related',
  confidence TEXT DEFAULT 'suspected',
  start_date TEXT DEFAULT '',
  end_date TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.boards ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.nodes ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.edges ENABLE ROW LEVEL SECURITY;

GRANT ALL ON public.boards TO authenticated, anon;

GRANT ALL ON public.nodes TO authenticated, anon;

GRANT ALL ON public.edges TO authenticated, anon;

drop policy if exists board_owner_select on public.boards;

drop policy if exists board_owner_insert on public.boards;

drop policy if exists board_owner_update on public.boards;

drop policy if exists board_owner_delete on public.boards;

CREATE POLICY board_owner_select ON public.boards
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY board_owner_insert ON public.boards
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY board_owner_update ON public.boards
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY board_owner_delete ON public.boards
  FOR DELETE USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.user_owns_board(board_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.boards
    WHERE id = board_id AND user_id = auth.uid()
  );
$$;

CREATE POLICY node_owner_select ON public.nodes
  FOR SELECT USING (public.user_owns_board(board_id));

CREATE POLICY node_owner_insert ON public.nodes
  FOR INSERT WITH CHECK (public.user_owns_board(board_id));

CREATE POLICY node_owner_update ON public.nodes
  FOR UPDATE USING (public.user_owns_board(board_id));

CREATE POLICY node_owner_delete ON public.nodes
  FOR DELETE USING (public.user_owns_board(board_id));

CREATE POLICY edge_owner_select ON public.edges
  FOR SELECT USING (public.user_owns_board(board_id));

CREATE POLICY edge_owner_insert ON public.edges
  FOR INSERT WITH CHECK (public.user_owns_board(board_id));

CREATE POLICY edge_owner_update ON public.edges
  FOR UPDATE USING (public.user_owns_board(board_id));

CREATE POLICY edge_owner_delete ON public.edges
  FOR DELETE USING (public.user_owns_board(board_id));

CREATE INDEX IF NOT EXISTS idx_nodes_board_id ON public.nodes(board_id);

CREATE INDEX IF NOT EXISTS idx_edges_board_id ON public.edges(board_id);

CREATE INDEX IF NOT EXISTS idx_edges_from_node ON public.edges(from_node_id);

CREATE INDEX IF NOT EXISTS idx_edges_to_node ON public.edges(to_node_id);

CREATE INDEX IF NOT EXISTS idx_boards_user_id ON public.boards(user_id);
