export type HolidayLook = 'winter' | 'new-year';

export function holidayLook(now: Date): HolidayLook | null {
  const month = now.getMonth();
  const day = now.getDate();
  if ((month === 11 && day === 31) || (month === 0 && day === 1)) return 'new-year';
  return month === 11 && day >= 15 ? 'winter' : null;
}
