import type { Expense, MonthlyStats } from '../schema/expense';

/** 往復金額計算（往復フラグONで片道金額×2） */
export function calcTotalFare(oneWayFare: number, isRoundTrip: boolean): number {
  return isRoundTrip ? oneWayFare * 2 : oneWayFare;
}

/** 月次集計（UIから分離） */
export function calcMonthlyStats(
  year: number,
  month: number,
  expenses: Expense[]
): MonthlyStats {
  let totalFare = 0;
  let appliedFare = 0;
  let unappliedFare = 0;

  for (const e of expenses) {
    totalFare += e.totalFare;
    if (e.isApplied) {
      appliedFare += e.totalFare;
    } else {
      unappliedFare += e.totalFare;
    }
  }

  return {
    year,
    month,
    totalFare,
    appliedFare,
    unappliedFare,
    count: expenses.length,
  };
}

/** 今日の日付を YYYY-MM-DD 形式で返す */
export function getTodayString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** YYYY-MM-DD を { year, month, day } に分解 */
export function parseDateString(dateStr: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateStr.split('-').map(Number);
  return { year: y, month: m, day: d };
}

/** { year, month } → YYYY年M月 ラベル */
export function formatYearMonth(year: number, month: number): string {
  return `${year}年${month}月`;
}

/** 前月を返す */
export function prevMonth(year: number, month: number): { year: number; month: number } {
  if (month === 1) return { year: year - 1, month: 12 };
  return { year, month: month - 1 };
}

/** 翌月を返す */
export function nextMonth(year: number, month: number): { year: number; month: number } {
  if (month === 12) return { year: year + 1, month: 1 };
  return { year, month: month + 1 };
}

/** 金額を円表記にフォーマット */
export function formatFare(fare: number): string {
  return `¥${fare.toLocaleString('ja-JP')}`;
}

/**
 * Expense一覧からCSV文字列を生成
 * 【仮: 列順は社内システムの入力順に合わせて後で並び替え】
 */
export function expensesToCsv(expenses: Expense[]): string {
  const headers = ['日付', '出発駅', '到着駅', '経路メモ', '往復', '金額', '訪問先', '目的', 'メモ', '申請済み'];
  const rows = expenses.map((e) => [
    e.date,
    e.fromStation,
    e.toStation,
    e.routeMemo,
    e.isRoundTrip ? '往復' : '片道',
    String(e.totalFare),
    e.destination,
    e.purpose,
    e.memo,
    e.isApplied ? '済' : '',
  ]);

  const escape = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const lines = [headers, ...rows].map((row) => row.map(escape).join(','));
  return lines.join('\n');
}

/**
 * Expense一覧からプレーンテキスト表を生成（チャット貼り付け用）
 * 【仮: 列順は社内システムの入力順に合わせて後で並び替え】
 */
export function expensesToPlainText(expenses: Expense[]): string {
  if (expenses.length === 0) return '（件数0）';
  const lines = expenses.map((e) => {
    const roundTrip = e.isRoundTrip ? '往復' : '片道';
    return `${e.date}  ${e.fromStation}→${e.toStation}  ${roundTrip}  ¥${e.totalFare.toLocaleString('ja-JP')}`;
  });
  const total = expenses.reduce((sum, e) => sum + e.totalFare, 0);
  lines.push(`合計: ¥${total.toLocaleString('ja-JP')}`);
  return lines.join('\n');
}
