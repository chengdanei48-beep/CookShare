import { describe, it, expect } from "vitest";
import { daysInMonth, shiftMonth, getCalendarWeeks, toDateKey } from "./calendar";

describe("daysInMonth", () => {
  it("閏年の2月は29日", () => {
    expect(daysInMonth(2024, 2)).toBe(29);
  });

  it("平年の2月は28日", () => {
    expect(daysInMonth(2025, 2)).toBe(28);
  });

  it("4月は30日", () => {
    expect(daysInMonth(2026, 4)).toBe(30);
  });
});

describe("shiftMonth", () => {
  it("1月の前月は前年の12月(年跨ぎ)", () => {
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
  });

  it("12月の翌月は翌年の1月(年跨ぎ)", () => {
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
  });

  it("月の範囲内では年が変わらない", () => {
    expect(shiftMonth(2026, 6, 1)).toEqual({ year: 2026, month: 7 });
    expect(shiftMonth(2026, 6, -1)).toEqual({ year: 2026, month: 5 });
  });

  it("複数ヶ月分シフトしても年跨ぎを正しく処理する", () => {
    expect(shiftMonth(2026, 11, 3)).toEqual({ year: 2027, month: 2 });
    expect(shiftMonth(2026, 2, -3)).toEqual({ year: 2025, month: 11 });
  });
});

describe("toDateKey", () => {
  it("月・日を2桁で0埋めする", () => {
    expect(toDateKey(2026, 1, 5)).toBe("2026-01-05");
    expect(toDateKey(2026, 12, 31)).toBe("2026-12-31");
  });
});

describe("getCalendarWeeks", () => {
  it("すべての週が7日分で構成される", () => {
    const weeks = getCalendarWeeks(2026, 2);
    weeks.forEach((week) => expect(week).toHaveLength(7));
  });

  it("当月の日付がすべて1〜月末日まで順番に含まれる(平年2月)", () => {
    const weeks = getCalendarWeeks(2025, 2);
    const currentMonthDays = weeks.flat().filter((c) => c.inCurrentMonth);
    expect(currentMonthDays.map((c) => c.day)).toEqual(
      Array.from({ length: 28 }, (_, i) => i + 1),
    );
  });

  it("閏年2月は29日まで含まれる", () => {
    const weeks = getCalendarWeeks(2024, 2);
    const currentMonthDays = weeks.flat().filter((c) => c.inCurrentMonth);
    expect(currentMonthDays).toHaveLength(29);
    expect(currentMonthDays.at(-1)?.day).toBe(29);
  });

  it("先頭の余白セルは前月の日付になる(年跨ぎ: 2026年1月)", () => {
    const weeks = getCalendarWeeks(2026, 1);
    const leading = weeks[0].filter((c) => !c.inCurrentMonth);
    leading.forEach((c) => {
      expect(c.year).toBe(2025);
      expect(c.month).toBe(12);
    });
  });

  it("末尾の余白セルは翌月の日付になる(年跨ぎ: 2026年12月)", () => {
    const weeks = getCalendarWeeks(2026, 12);
    const trailing = weeks.at(-1)!.filter((c) => !c.inCurrentMonth);
    trailing.forEach((c, i) => {
      expect(c.year).toBe(2027);
      expect(c.month).toBe(1);
      expect(c.day).toBe(i + 1);
    });
  });

  it("dateKeyがyear/month/dayと一致する", () => {
    const weeks = getCalendarWeeks(2026, 3);
    weeks.flat().forEach((c) => {
      expect(c.dateKey).toBe(toDateKey(c.year, c.month, c.day));
    });
  });
});
