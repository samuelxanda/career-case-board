export type BasicItemType = 'note' | 'card' | 'photo';
export type ResearchItemType =
  | 'person'
  | 'organization'
  | 'role'
  | 'event'
  | 'artifact'
  | 'skill'
  | 'location';
export type ItemType = BasicItemType | ResearchItemType;

export type BoardStatus = 'active' | 'paused' | 'closed';
export type Confidence = 'confirmed' | 'suspected' | 'unverified';

export interface Source {
  url: string;
  retrieved_date?: string;
  note?: string;
  confidence?: Confidence;
}

export interface BoardItem {
  id: string;
  type: ItemType;
  x: number;
  y: number;
  zIndex: number;
  text?: string;
  tag?: string;
  title?: string;
  body?: string;
  img?: string;
  imgUrl?: string;
  name?: string;
  role?: string;
  tags?: string[];
  source?: string;
  sources?: Source[];
  properties?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface Connection {
  id: string;
  from: string;
  to: string;
  relationshipType?: string;
  confidence?: Confidence;
  startDate?: string;
  endDate?: string;
  sources?: Source[];
  properties?: Record<string, unknown>;
}

export interface BoardState {
  items: BoardItem[];
  connections: Connection[];
}

export interface Workspace {
  id: string;
  userId: string;
  name: string;
  color: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Board {
  id: string;
  userId: string;
  workspaceId: string;
  name: string;
  description: string;
  status: BoardStatus;
  createdAt: string;
  updatedAt: string;
}

export type BoardListItem = Pick<Board, 'id' | 'name' | 'workspaceId' | 'status' | 'createdAt' | 'updatedAt'>;

export interface DbNode {
  id: string;
  board_id: string;
  node_type: string;
  x: number;
  y: number;
  z_index: number;
  title: string;
  body: string;
  tag: string;
  img_url: string;
  tags: string[];
  properties: Record<string, unknown>;
  source: string;
  sources: Source[] | unknown;
  created_at: string;
  updated_at: string;
}

export interface DbEdge {
  id: string;
  board_id: string;
  from_node_id: string;
  to_node_id: string;
  relationship_type: string;
  confidence: string;
  start_date: string;
  end_date: string;
  properties: Record<string, unknown>;
  sources: Source[] | unknown;
  created_at: string;
  updated_at: string;
}

export type AppView = 'home' | 'workspace' | 'board' | 'timeline';

export const RELATIONSHIP_TYPES = [
  'related',
  'works_at',
  'formerly_at',
  'studied_at',
  'mentored_by',
  'colleague_of',
  'reports_to',
  'founded',
  'co_authored',
] as const;
