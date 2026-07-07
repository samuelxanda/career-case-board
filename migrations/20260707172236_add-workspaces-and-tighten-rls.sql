-- Workspaces (user directories for different situations)
CREATE TABLE IF NOT EXISTS public.workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'My Workspace',
  color TEXT DEFAULT '#8B6914',
  archived BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Extend boards with workspace and metadata
ALTER TABLE public.boards
  ADD COLUMN IF NOT EXISTS workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';

-- Extend nodes for canvas layering and source tracking
ALTER TABLE public.nodes
  ADD COLUMN IF NOT EXISTS z_index INTEGER NOT NULL DEFAULT 10,
  ADD COLUMN IF NOT EXISTS source TEXT DEFAULT '';

-- Extend edges with properties JSONB
ALTER TABLE public.nodes
  ALTER COLUMN sources SET DEFAULT '[]'::jsonb;

ALTER TABLE public.edges
  ADD COLUMN IF NOT EXISTS properties JSONB DEFAULT '{}'::jsonb;

ALTER TABLE public.edges
  ALTER COLUMN sources SET DEFAULT '[]'::jsonb;

-- FK constraints on edges (if not already present)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'edges_from_node_id_fkey'
  ) THEN
    ALTER TABLE public.edges
      ADD CONSTRAINT edges_from_node_id_fkey
      FOREIGN KEY (from_node_id) REFERENCES public.nodes(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'edges_to_node_id_fkey'
  ) THEN
    ALTER TABLE public.edges
      ADD CONSTRAINT edges_to_node_id_fkey
      FOREIGN KEY (to_node_id) REFERENCES public.nodes(id) ON DELETE CASCADE;
  END IF;
END $$;

-- RLS for workspaces
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS workspace_owner_select ON public.workspaces;
DROP POLICY IF EXISTS workspace_owner_insert ON public.workspaces;
DROP POLICY IF EXISTS workspace_owner_update ON public.workspaces;
DROP POLICY IF EXISTS workspace_owner_delete ON public.workspaces;

CREATE POLICY workspace_owner_select ON public.workspaces
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY workspace_owner_insert ON public.workspaces
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY workspace_owner_update ON public.workspaces
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY workspace_owner_delete ON public.workspaces
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Tighten board policies to authenticated only
DROP POLICY IF EXISTS board_owner_select ON public.boards;
DROP POLICY IF EXISTS board_owner_insert ON public.boards;
DROP POLICY IF EXISTS board_owner_update ON public.boards;
DROP POLICY IF EXISTS board_owner_delete ON public.boards;

CREATE POLICY board_owner_select ON public.boards
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY board_owner_insert ON public.boards
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY board_owner_update ON public.boards
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY board_owner_delete ON public.boards
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Tighten node/edge policies to authenticated only
DROP POLICY IF EXISTS node_owner_select ON public.nodes;
DROP POLICY IF EXISTS node_owner_insert ON public.nodes;
DROP POLICY IF EXISTS node_owner_update ON public.nodes;
DROP POLICY IF EXISTS node_owner_delete ON public.nodes;

CREATE POLICY node_owner_select ON public.nodes
  FOR SELECT TO authenticated
  USING (public.user_owns_board(board_id));

CREATE POLICY node_owner_insert ON public.nodes
  FOR INSERT TO authenticated
  WITH CHECK (public.user_owns_board(board_id));

CREATE POLICY node_owner_update ON public.nodes
  FOR UPDATE TO authenticated
  USING (public.user_owns_board(board_id));

CREATE POLICY node_owner_delete ON public.nodes
  FOR DELETE TO authenticated
  USING (public.user_owns_board(board_id));

DROP POLICY IF EXISTS edge_owner_select ON public.edges;
DROP POLICY IF EXISTS edge_owner_insert ON public.edges;
DROP POLICY IF EXISTS edge_owner_update ON public.edges;
DROP POLICY IF EXISTS edge_owner_delete ON public.edges;

CREATE POLICY edge_owner_select ON public.edges
  FOR SELECT TO authenticated
  USING (public.user_owns_board(board_id));

CREATE POLICY edge_owner_insert ON public.edges
  FOR INSERT TO authenticated
  WITH CHECK (public.user_owns_board(board_id));

CREATE POLICY edge_owner_update ON public.edges
  FOR UPDATE TO authenticated
  USING (public.user_owns_board(board_id));

CREATE POLICY edge_owner_delete ON public.edges
  FOR DELETE TO authenticated
  USING (public.user_owns_board(board_id));

-- Grants: authenticated only for app tables
REVOKE ALL ON public.boards FROM anon;
REVOKE ALL ON public.nodes FROM anon;
REVOKE ALL ON public.edges FROM anon;
REVOKE ALL ON public.workspaces FROM anon;

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workspaces TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.boards TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.nodes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.edges TO authenticated;

CREATE INDEX IF NOT EXISTS idx_workspaces_user_id ON public.workspaces(user_id);
CREATE INDEX IF NOT EXISTS idx_boards_workspace_id ON public.boards(workspace_id);

CREATE TRIGGER workspaces_updated_at
  BEFORE UPDATE ON public.workspaces
  FOR EACH ROW
  EXECUTE FUNCTION system.update_updated_at();
