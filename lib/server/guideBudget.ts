// Synchronous per-worker admission before a paid call. The total also bounds
// the number of counters. No conversation content or credentials are retained.
export function guideBudget(perUser = 8, total = 80) {
  const counts = new Map<string, number>();
  let start = 0;
  let used = 0;
  return (id: string, now = Date.now()) => {
    if (now >= start + 60_000) {
      counts.clear();
      start = now;
      used = 0;
    }
    const count = counts.get(id) ?? 0;
    if (count >= perUser || used >= total) return false;
    counts.set(id, count + 1);
    used++;
    return true;
  };
}

export const allowFollowUp = guideBudget();
