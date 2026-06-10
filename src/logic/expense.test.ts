import {
  calcTotalFare,
  calcMonthlyStats,
  getTodayString,
  parseDateString,
  formatYearMonth,
  prevMonth,
  nextMonth,
  formatFare,
  expensesToCsv,
  expensesToPlainText,
} from './expense';
import type { Expense } from '../schema/expense';

// テスト用Expenseファクトリ
function makeExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: 'test-id',
    date: '2026-06-01',
    fromStation: '新宿',
    toStation: '渋谷',
    routeMemo: '山手線',
    oneWayFare: 200,
    isRoundTrip: false,
    totalFare: 200,
    destination: 'A社',
    purpose: '打ち合わせ',
    memo: '',
    routeId: null,
    isApplied: false,
    createdAt: '2026-06-01T09:00:00Z',
    updatedAt: '2026-06-01T09:00:00Z',
    ...overrides,
  };
}

// ---- calcTotalFare ----

describe('calcTotalFare', () => {
  test('片道は金額そのまま', () => {
    expect(calcTotalFare(500, false)).toBe(500);
  });

  test('往復は金額×2', () => {
    expect(calcTotalFare(500, true)).toBe(1000);
  });

  test('0円は往復でも0円', () => {
    expect(calcTotalFare(0, true)).toBe(0);
  });

  test('奇数金額でも正しく2倍', () => {
    expect(calcTotalFare(333, true)).toBe(666);
  });
});

// ---- calcMonthlyStats ----

describe('calcMonthlyStats', () => {
  test('空リストは全項目0', () => {
    const stats = calcMonthlyStats(2026, 6, []);
    expect(stats).toEqual({
      year: 2026,
      month: 6,
      totalFare: 0,
      appliedFare: 0,
      unappliedFare: 0,
      count: 0,
    });
  });

  test('合計・申請済み・未申請を正しく集計', () => {
    const expenses = [
      makeExpense({ id: '1', totalFare: 500, isApplied: true }),
      makeExpense({ id: '2', totalFare: 300, isApplied: false }),
      makeExpense({ id: '3', totalFare: 700, isApplied: true }),
    ];
    const stats = calcMonthlyStats(2026, 6, expenses);
    expect(stats.totalFare).toBe(1500);
    expect(stats.appliedFare).toBe(1200);
    expect(stats.unappliedFare).toBe(300);
    expect(stats.count).toBe(3);
  });

  test('year/month が正しくセットされる', () => {
    const stats = calcMonthlyStats(2025, 3, []);
    expect(stats.year).toBe(2025);
    expect(stats.month).toBe(3);
  });
});

// ---- 日付ユーティリティ ----

describe('getTodayString', () => {
  test('YYYY-MM-DD 形式を返す', () => {
    const today = getTodayString();
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('parseDateString', () => {
  test('日付文字列を正しく分解する', () => {
    expect(parseDateString('2026-06-15')).toEqual({ year: 2026, month: 6, day: 15 });
  });

  test('1桁月日も正しく処理', () => {
    expect(parseDateString('2026-01-05')).toEqual({ year: 2026, month: 1, day: 5 });
  });
});

describe('formatYearMonth', () => {
  test('日本語表記に変換', () => {
    expect(formatYearMonth(2026, 6)).toBe('2026年6月');
  });
});

describe('prevMonth / nextMonth', () => {
  test('月を1つ前に戻す', () => {
    expect(prevMonth(2026, 6)).toEqual({ year: 2026, month: 5 });
  });

  test('1月の前は前年12月', () => {
    expect(prevMonth(2026, 1)).toEqual({ year: 2025, month: 12 });
  });

  test('月を1つ進める', () => {
    expect(nextMonth(2026, 6)).toEqual({ year: 2026, month: 7 });
  });

  test('12月の次は翌年1月', () => {
    expect(nextMonth(2026, 12)).toEqual({ year: 2027, month: 1 });
  });
});

// ---- formatFare ----

describe('formatFare', () => {
  test('¥記号と3桁区切りで表示', () => {
    expect(formatFare(1000)).toBe('¥1,000');
    expect(formatFare(500)).toBe('¥500');
    expect(formatFare(12345)).toBe('¥12,345');
  });

  test('0円の表示', () => {
    expect(formatFare(0)).toBe('¥0');
  });
});

// ---- expensesToCsv ----

describe('expensesToCsv', () => {
  test('ヘッダー行を含む', () => {
    const csv = expensesToCsv([]);
    expect(csv).toContain('日付');
    expect(csv).toContain('出発駅');
    expect(csv).toContain('金額');
  });

  test('データ行を正しく出力', () => {
    const e = makeExpense({
      date: '2026-06-01',
      fromStation: '新宿',
      toStation: '渋谷',
      totalFare: 200,
      isRoundTrip: false,
    });
    const csv = expensesToCsv([e]);
    expect(csv).toContain('2026-06-01');
    expect(csv).toContain('新宿');
    expect(csv).toContain('渋谷');
    expect(csv).toContain('200');
    expect(csv).toContain('片道');
  });

  test('往復フラグが「往復」と出力される', () => {
    const e = makeExpense({ isRoundTrip: true, totalFare: 400 });
    const csv = expensesToCsv([e]);
    expect(csv).toContain('往復');
  });

  test('ダブルクォートを含む文字列をエスケープ', () => {
    const e = makeExpense({ memo: 'メモ"テスト"' });
    const csv = expensesToCsv([e]);
    expect(csv).toContain('メモ""テスト""');
  });
});

// ---- expensesToPlainText ----

describe('expensesToPlainText', () => {
  test('空リストは「（件数0）」', () => {
    expect(expensesToPlainText([])).toBe('（件数0）');
  });

  test('合計行を含む', () => {
    const e = makeExpense({ totalFare: 500 });
    const text = expensesToPlainText([e]);
    expect(text).toContain('合計:');
    expect(text).toContain('¥500');
  });

  test('区間表示を含む', () => {
    const e = makeExpense({ fromStation: '新宿', toStation: '渋谷' });
    const text = expensesToPlainText([e]);
    expect(text).toContain('新宿→渋谷');
  });
});
