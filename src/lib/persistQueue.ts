import { useBoardStore } from '../stores/boardStore';

const timers = new Map<string, ReturnType<typeof setTimeout>>();

export function schedulePersist(id: string, delayMs = 600) {
  const existing = timers.get(id);
  if (existing) clearTimeout(existing);
  timers.set(
    id,
    setTimeout(() => {
      timers.delete(id);
      void useBoardStore.getState().persistItem(id);
    }, delayMs)
  );
}

export function cancelPersist(id: string) {
  const t = timers.get(id);
  if (t) clearTimeout(t);
  timers.delete(id);
}

export async function flushAllPending(): Promise<void> {
  const ids = [...timers.keys()];
  for (const id of ids) {
    const t = timers.get(id);
    if (t) clearTimeout(t);
    timers.delete(id);
  }
  for (const id of ids) {
    await useBoardStore.getState().persistItem(id);
  }
}
