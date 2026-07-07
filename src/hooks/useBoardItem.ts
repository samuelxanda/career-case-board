import { useCallback } from 'react';
import { useBoardStore } from '../stores/boardStore';
import type { BoardItem } from '../types';

export function useBoardItem(itemId: string): BoardItem | undefined {
  return useBoardStore(
    useCallback((s) => s.items.find((i) => i.id === itemId), [itemId])
  );
}
