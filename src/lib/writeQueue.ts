/** Serialize InsForge writes so concurrent saves don't pile up and timeout. */
let chain: Promise<void> = Promise.resolve();

export function enqueueWrite<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn);
  chain = run.then(() => undefined).catch(() => undefined);
  return run;
}
