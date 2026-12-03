export interface CountdownBreakdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
  urgent: boolean;
  label: string;
}

/**
 * Computes live remaining time to an ISO event end date from the database.
 */
export function computeEventCountdown(endDateIso: string, nowMs: number = Date.now()): CountdownBreakdown {
  const targetMs = Date.parse(endDateIso);
  if (Number.isNaN(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: false, urgent: false, label: 'Schedule TBA' };
  }
  const diff = Math.max(0, targetMs - nowMs);
  if (diff === 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      expired: true,
      urgent: true,
      label: 'Event Window Closed',
    };
  }
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  return {
    days,
    hours,
    minutes,
    seconds,
    expired: false,
    urgent: days <= 3,
    label: `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`,
  };
}
