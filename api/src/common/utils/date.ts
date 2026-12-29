/**
 * Returns the UTC Date corresponding to 00:00:00 IST (UTC+05:30) of the current day.
 * Keeps "Today" admin filters aligned with Indian local time.
 */
export function getStartOfTodayIst(): Date {
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const istNow = new Date(Date.now() + istOffsetMs);
  return new Date(
    Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate(), 0, 0, 0, 0) -
      istOffsetMs
  );
}
