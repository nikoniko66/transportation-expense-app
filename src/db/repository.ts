import type {
  Route,
  Expense,
  RouteCreateInput,
  RouteUpdateInput,
  ExpenseCreateInput,
  ExpenseUpdateInput,
  MonthlyStats,
} from '../schema/expense';

/**
 * データアクセス抽象インターフェース
 * SQLite実装を注入（Phase 2でConvex実装に差し替え可能）
 */
export interface ExpenseRepository {
  // ---- 初期化 ----
  initialize(): Promise<void>;

  // ---- Route CRUD ----
  getRoutes(): Promise<Route[]>;
  getRouteById(id: string): Promise<Route | null>;
  createRoute(input: RouteCreateInput): Promise<Route>;
  updateRoute(id: string, input: RouteUpdateInput): Promise<Route>;
  deleteRoute(id: string): Promise<void>;
  incrementRouteUseCount(id: string): Promise<void>;
  reorderRoutes(orderedIds: string[]): Promise<void>;

  // ---- Expense CRUD ----
  getExpenses(filters?: ExpenseFilters): Promise<Expense[]>;
  getExpenseById(id: string): Promise<Expense | null>;
  createExpense(input: ExpenseCreateInput): Promise<Expense>;
  updateExpense(id: string, input: ExpenseUpdateInput): Promise<Expense>;
  deleteExpense(id: string): Promise<void>;

  // ---- 集計 ----
  getMonthlyStats(year: number, month: number): Promise<MonthlyStats>;
  getExpensesByMonth(year: number, month: number): Promise<Expense[]>;

  // ---- バックアップ・リストア ----
  exportAllData(): Promise<BackupData>;
  importData(data: BackupData): Promise<ImportResult>;
}

export type ExpenseFilters = {
  year?: number;
  month?: number;
  isApplied?: boolean;
};

export type BackupData = {
  version: number;
  exportedAt: string;
  routes: Route[];
  expenses: Expense[];
};

export type ImportResult = {
  routesAdded: number;
  routesSkipped: number;
  expensesAdded: number;
  expensesSkipped: number;
};
