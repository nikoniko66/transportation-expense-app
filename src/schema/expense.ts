/**
 * 経費レコードの項目定義（一元管理）
 * フォーム・一覧・CSV出力はすべてこの定義から導出する
 * 【仮】マークの項目はヒアリング後に変わる可能性あり
 */

// ---- Route（定番ルート）----

export type Route = {
  id: string;
  name: string;           // 例: 自宅→A社
  fromStation: string;    // 出発駅
  toStation: string;      // 到着駅
  routeMemo: string;      // 経路メモ（路線名）
  oneWayFare: number;     // 片道金額（円）
  defaultRoundTrip: boolean; // 往復デフォルトON/OFF
  sortOrder: number;      // 表示順
  useCount: number;       // 使用回数（使用頻度ソート用）
  createdAt: string;      // ISO8601
  updatedAt: string;      // ISO8601
};

// ---- Expense（交通費レコード）【仮: 項目はヒアリング後に確定】----

export type Expense = {
  id: string;
  date: string;           // YYYY-MM-DD
  fromStation: string;    // 出発駅
  toStation: string;      // 到着駅
  routeMemo: string;      // 経路メモ
  oneWayFare: number;     // 片道金額（円）
  isRoundTrip: boolean;   // 往復フラグ（trueなら金額2倍を自動計算）
  /** 往復時は oneWayFare * 2、片道時は oneWayFare */
  totalFare: number;
  // TODO: ヒアリング後に確定させる
  destination: string;    // 訪問先【仮】
  purpose: string;        // 目的【仮】
  memo: string;           // メモ
  routeId: string | null; // 定番ルートから作った場合の参照
  isApplied: boolean;     // 申請済みフラグ
  createdAt: string;      // ISO8601
  updatedAt: string;      // ISO8601
};

// ---- CSV列定義【仮: 社内システムの入力順に合わせて後で並び替え】----

export type ExpenseCsvField = {
  key: keyof Expense;
  label: string;
};

export const EXPENSE_CSV_FIELDS: ExpenseCsvField[] = [
  { key: 'date', label: '日付' },
  { key: 'fromStation', label: '出発駅' },
  { key: 'toStation', label: '到着駅' },
  { key: 'routeMemo', label: '経路メモ' },
  { key: 'isRoundTrip', label: '往復' },
  { key: 'totalFare', label: '金額' },
  { key: 'destination', label: '訪問先' }, // TODO: 【仮】
  { key: 'purpose', label: '目的' },       // TODO: 【仮】
  { key: 'memo', label: 'メモ' },
  { key: 'isApplied', label: '申請済み' },
];

// ---- ユーティリティ型 ----

export type RouteCreateInput = Omit<Route, 'id' | 'useCount' | 'createdAt' | 'updatedAt'>;
export type RouteUpdateInput = Partial<Omit<Route, 'id' | 'createdAt' | 'updatedAt'>>;

export type ExpenseCreateInput = Omit<Expense, 'id' | 'totalFare' | 'createdAt' | 'updatedAt'>;
export type ExpenseUpdateInput = Partial<Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>>;

// ---- 月次集計型 ----

export type MonthlyStats = {
  year: number;
  month: number;           // 1-12
  totalFare: number;       // 合計金額
  appliedFare: number;     // 申請済み合計
  unappliedFare: number;   // 未申請合計
  count: number;           // 件数
};
