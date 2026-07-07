import { useMemo } from 'react';
import { useUiStore } from '../stores/uiStore';
import { useBoardStore } from '../stores/boardStore';
import type { BoardItem } from '../types';

function itemMatchesSearch(item: BoardItem, q: string): boolean {
  if (!q) return true;
  const lower = q.toLowerCase();
  const hay = [
    item.text, item.title, item.body, item.name, item.role, item.tag, item.source,
    ...(item.tags ?? []),
    JSON.stringify(item.properties ?? {}),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return hay.includes(lower);
}

export function useNodeVisualState(itemId: string) {
  const armedPinId = useUiStore((s) => s.armedPinId);
  const searchQuery = useUiStore((s) => s.searchQuery);
  const item = useBoardStore((s) => s.items.find((i) => i.id === itemId));

  const isArmed = armedPinId === itemId;
  const isConnectTarget = armedPinId !== null && armedPinId !== itemId;
  const dimmed = useMemo(() => {
    if (!searchQuery || !item) return false;
    return !itemMatchesSearch(item, searchQuery);
  }, [searchQuery, item]);

  return { isArmed, isConnectTarget, dimmed };
}
