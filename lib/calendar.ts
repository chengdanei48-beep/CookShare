export type YearMonth = { year: number; month: number }; // monthは1〜12

export type CalendarCell = {
  year: number;
  month: number;
  day: number;
  dateKey: string; // "YYYY-MM-DD"
  inCurrentMonth: boolean;
};

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function toDateKey(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function shiftMonth(year: number, month: number, delta: number): YearMonth {
  const totalMonths = (month - 1) + delta;
  const newYear = year + Math.floor(totalMonths / 12);
  const newMonth = ((totalMonths % 12) + 12) % 12 + 1;
  return { year: newYear, month: newMonth };
}

// 月曜始まり: new Date(year, month-1, 1).getDay()は0(日)〜6(土)
function weekdayMondayFirst(year: number, month: number, day: number): number {
  const jsDay = new Date(year, month - 1, day).getDay();
  return (jsDay + 6) % 7; // 0(月)〜6(日)
}

export function getCalendarWeeks(year: number, month: number): CalendarCell[][] {
  const total = daysInMonth(year, month);
  const leadingBlank = weekdayMondayFirst(year, month, 1);

  const prev = shiftMonth(year, month, -1);
  const prevTotal = daysInMonth(prev.year, prev.month);

  const cells: CalendarCell[] = [];

  for (let i = 0; i < leadingBlank; i++) {
    const day = prevTotal - leadingBlank + 1 + i;
    cells.push({
      year: prev.year,
      month: prev.month,
      day,
      dateKey: toDateKey(prev.year, prev.month, day),
      inCurrentMonth: false,
    });
  }

  for (let day = 1; day <= total; day++) {
    cells.push({
      year,
      month,
      day,
      dateKey: toDateKey(year, month, day),
      inCurrentMonth: true,
    });
  }

  const next = shiftMonth(year, month, 1);
  let nextDay = 1;
  while (cells.length % 7 !== 0) {
    cells.push({
      year: next.year,
      month: next.month,
      day: nextDay,
      dateKey: toDateKey(next.year, next.month, nextDay),
      inCurrentMonth: false,
    });
    nextDay++;
  }

  const weeks: CalendarCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}
