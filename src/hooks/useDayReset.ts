import { useEffect, useState } from 'react';
import { formatClock } from '../lib/format';

export function useDayReset(): { label: string; secondsLeft: number } {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const end = new Date();
  end.setHours(24, 0, 0, 0);
  const secondsLeft = Math.max(0, Math.floor((end.getTime() - now) / 1000));
  return { label: formatClock(secondsLeft), secondsLeft };
}
