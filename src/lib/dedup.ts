import type { BoardItem } from '../types';

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

export function findDuplicateCandidates(
  items: BoardItem[],
  newItem: BoardItem
): BoardItem[] {
  if (newItem.type !== 'person' && newItem.type !== 'organization') return [];

  const name =
    newItem.type === 'person'
      ? (newItem.properties?.name as string) ?? newItem.title ?? ''
      : (newItem.properties?.name as string) ?? newItem.title ?? '';

  if (!name.trim()) return [];

  const norm = normalize(name);
  return items.filter((item) => {
    if (item.id === newItem.id) return false;
    if (item.type !== newItem.type) return false;
    const other =
      (item.properties?.name as string) ?? item.title ?? '';
    const on = normalize(other);
    if (!on) return false;
    if (on === norm) return true;
    const dist = levenshtein(on, norm);
    const threshold = Math.max(2, Math.floor(norm.length * 0.25));
    return dist <= threshold;
  });
}
