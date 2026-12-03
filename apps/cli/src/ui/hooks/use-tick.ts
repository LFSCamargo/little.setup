import { useEffect, useState } from 'react';

/** Increments every `ms` milliseconds; 0 disables. Interval cleared on unmount. */
export function useTick(ms: number): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (ms <= 0) return;
    const id = setInterval(() => setTick((t) => t + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
  return tick;
}
