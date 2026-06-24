export type ItemType = 'note' | 'card' | 'photo';

export interface BoardItem {
  id: string;
  type: ItemType;
  x: number;
  y: number;
  zIndex: number;
  // Note
  text?: string;
  // Card
  tag?: string;
  title?: string;
  body?: string;
  // Photo
  img?: string;
  name?: string;
  role?: string;
  // Common
  tags?: string[];
  source?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Connection {
  id: string;
  from: string;
  to: string;
}

export interface Board {
  id: string;
  userId: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface BoardState {
  items: BoardItem[];
  connections: Connection[];
}

export interface InsForgeBoard {
  id: string;
  user_id: string;
  name: string;
  data: BoardState;
  created_at: string;
  updated_at: string;
}

export type BoardListItem = Pick<Board, 'id' | 'name' | 'createdAt' | 'updatedAt'>;

export interface SyncStatus {
  type: 'loading' | 'saving' | 'saved' | 'offline' | 'error';
  message: string;
}
