import { useEffect, useState } from 'react';

/** The current time, re-rendering every `ms` while `enabled`. */
export function useNow(enabled: boolean, ms = 250): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!enabled) return;
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [enabled, ms]);
  return now;
}
