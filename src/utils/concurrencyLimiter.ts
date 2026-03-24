/**
 * Creates a concurrency limiter that ensures at most `maxConcurrent` async
 * operations run simultaneously. Excess calls are queued and processed as
 * slots free up.
 */
export const createConcurrencyLimiter = (maxConcurrent: number) => {
  let active = 0;
  const queue: Array<() => void> = [];

  return <T>(fn: () => Promise<T>): Promise<T> =>
    new Promise((resolve, reject) => {
      const run = async () => {
        active++;
        try {
          resolve(await fn());
        } catch (err) {
          reject(err);
        } finally {
          active--;
          if (queue.length > 0) queue.shift()!();
        }
      };

      if (active < maxConcurrent) {
        run();
      } else {
        queue.push(run);
      }
    });
};
