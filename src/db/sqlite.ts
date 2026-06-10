import * as SQLite from 'expo-sqlite';
import { generateId } from '../utils/uuid';
import type {
  Route,
  Expense,
  RouteCreateInput,
  RouteUpdateInput,
  ExpenseCreateInput,
  ExpenseUpdateInput,
  MonthlyStats,
} from '../schema/expense';
import type {
  ExpenseRepository,
  ExpenseFilters,
  BackupData,
  ImportResult,
} from './repository';
import { runMigrations } from './migrations';

// ---- DB行型 ----

type RouteRow = {
  id: string;
  name: string;
  from_station: string;
  to_station: string;
  route_memo: string;
  one_way_fare: number;
  default_round_trip: number;
  sort_order: number;
  use_count: number;
  created_at: string;
  updated_at: string;
};

type ExpenseRow = {
  id: string;
  date: string;
  from_station: string;
  to_station: string;
  route_memo: string;
  one_way_fare: number;
  is_round_trip: number;
  total_fare: number;
  destination: string;
  purpose: string;
  memo: string;
  route_id: string | null;
  is_applied: number;
  created_at: string;
  updated_at: string;
};

// ---- マッパー ----

function rowToRoute(row: RouteRow): Route {
  return {
    id: row.id,
    name: row.name,
    fromStation: row.from_station,
    toStation: row.to_station,
    routeMemo: row.route_memo,
    oneWayFare: row.one_way_fare,
    defaultRoundTrip: row.default_round_trip === 1,
    sortOrder: row.sort_order,
    useCount: row.use_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToExpense(row: ExpenseRow): Expense {
  return {
    id: row.id,
    date: row.date,
    fromStation: row.from_station,
    toStation: row.to_station,
    routeMemo: row.route_memo,
    oneWayFare: row.one_way_fare,
    isRoundTrip: row.is_round_trip === 1,
    totalFare: row.total_fare,
    destination: row.destination,
    purpose: row.purpose,
    memo: row.memo,
    routeId: row.route_id,
    isApplied: row.is_applied === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ---- 実装 ----

export class SQLiteExpenseRepository implements ExpenseRepository {
  private db: SQLite.SQLiteDatabase | null = null;

  async initialize(): Promise<void> {
    this.db = await SQLite.openDatabaseAsync('routepass.db');
    await runMigrations(this.db);
  }

  private getDb(): SQLite.SQLiteDatabase {
    if (!this.db) throw new Error('DB not initialized. Call initialize() first.');
    return this.db;
  }

  // ---- Route ----

  async getRoutes(): Promise<Route[]> {
    const rows = await this.getDb().getAllAsync<RouteRow>(
      'SELECT * FROM routes ORDER BY sort_order ASC, use_count DESC;'
    );
    return rows.map(rowToRoute);
  }

  async getRouteById(id: string): Promise<Route | null> {
    const row = await this.getDb().getFirstAsync<RouteRow>(
      'SELECT * FROM routes WHERE id = ?;',
      [id]
    );
    return row ? rowToRoute(row) : null;
  }

  async createRoute(input: RouteCreateInput): Promise<Route> {
    const id = generateId();
    const now = new Date().toISOString();
    await this.getDb().runAsync(
      `INSERT INTO routes
       (id, name, from_station, to_station, route_memo, one_way_fare,
        default_round_trip, sort_order, use_count, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?);`,
      [
        id,
        input.name,
        input.fromStation,
        input.toStation,
        input.routeMemo,
        input.oneWayFare,
        input.defaultRoundTrip ? 1 : 0,
        input.sortOrder,
        now,
        now,
      ]
    );
    return (await this.getRouteById(id))!;
  }

  async updateRoute(id: string, input: RouteUpdateInput): Promise<Route> {
    const now = new Date().toISOString();
    const current = await this.getRouteById(id);
    if (!current) throw new Error(`Route not found: ${id}`);

    const merged = { ...current, ...input };
    await this.getDb().runAsync(
      `UPDATE routes SET
       name = ?, from_station = ?, to_station = ?, route_memo = ?,
       one_way_fare = ?, default_round_trip = ?, sort_order = ?, updated_at = ?
       WHERE id = ?;`,
      [
        merged.name,
        merged.fromStation,
        merged.toStation,
        merged.routeMemo,
        merged.oneWayFare,
        merged.defaultRoundTrip ? 1 : 0,
        merged.sortOrder,
        now,
        id,
      ]
    );
    return (await this.getRouteById(id))!;
  }

  async deleteRoute(id: string): Promise<void> {
    await this.getDb().runAsync('DELETE FROM routes WHERE id = ?;', [id]);
  }

  async incrementRouteUseCount(id: string): Promise<void> {
    await this.getDb().runAsync(
      'UPDATE routes SET use_count = use_count + 1, updated_at = ? WHERE id = ?;',
      [new Date().toISOString(), id]
    );
  }

  async reorderRoutes(orderedIds: string[]): Promise<void> {
    const db = this.getDb();
    await db.withTransactionAsync(async () => {
      for (let i = 0; i < orderedIds.length; i++) {
        await db.runAsync(
          'UPDATE routes SET sort_order = ?, updated_at = ? WHERE id = ?;',
          [i, new Date().toISOString(), orderedIds[i]]
        );
      }
    });
  }

  // ---- Expense ----

  async getExpenses(filters?: ExpenseFilters): Promise<Expense[]> {
    let sql = 'SELECT * FROM expenses WHERE 1=1';
    const params: (string | number)[] = [];

    if (filters?.year !== undefined && filters?.month !== undefined) {
      const ym = `${filters.year}-${String(filters.month).padStart(2, '0')}`;
      sql += ' AND date LIKE ?';
      params.push(`${ym}%`);
    }
    if (filters?.isApplied !== undefined) {
      sql += ' AND is_applied = ?';
      params.push(filters.isApplied ? 1 : 0);
    }
    sql += ' ORDER BY date ASC, created_at ASC;';

    const rows = await this.getDb().getAllAsync<ExpenseRow>(sql, params);
    return rows.map(rowToExpense);
  }

  async getExpenseById(id: string): Promise<Expense | null> {
    const row = await this.getDb().getFirstAsync<ExpenseRow>(
      'SELECT * FROM expenses WHERE id = ?;',
      [id]
    );
    return row ? rowToExpense(row) : null;
  }

  async createExpense(input: ExpenseCreateInput): Promise<Expense> {
    const id = generateId();
    const now = new Date().toISOString();
    const totalFare = input.isRoundTrip ? input.oneWayFare * 2 : input.oneWayFare;
    await this.getDb().runAsync(
      `INSERT INTO expenses
       (id, date, from_station, to_station, route_memo, one_way_fare,
        is_round_trip, total_fare, destination, purpose, memo, route_id,
        is_applied, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        id,
        input.date,
        input.fromStation,
        input.toStation,
        input.routeMemo,
        input.oneWayFare,
        input.isRoundTrip ? 1 : 0,
        totalFare,
        input.destination,
        input.purpose,
        input.memo,
        input.routeId ?? null,
        input.isApplied ? 1 : 0,
        now,
        now,
      ]
    );
    return (await this.getExpenseById(id))!;
  }

  async updateExpense(id: string, input: ExpenseUpdateInput): Promise<Expense> {
    const now = new Date().toISOString();
    const current = await this.getExpenseById(id);
    if (!current) throw new Error(`Expense not found: ${id}`);

    const merged = { ...current, ...input };
    const totalFare = merged.isRoundTrip ? merged.oneWayFare * 2 : merged.oneWayFare;

    await this.getDb().runAsync(
      `UPDATE expenses SET
       date = ?, from_station = ?, to_station = ?, route_memo = ?,
       one_way_fare = ?, is_round_trip = ?, total_fare = ?,
       destination = ?, purpose = ?, memo = ?, route_id = ?,
       is_applied = ?, updated_at = ?
       WHERE id = ?;`,
      [
        merged.date,
        merged.fromStation,
        merged.toStation,
        merged.routeMemo,
        merged.oneWayFare,
        merged.isRoundTrip ? 1 : 0,
        totalFare,
        merged.destination,
        merged.purpose,
        merged.memo,
        merged.routeId ?? null,
        merged.isApplied ? 1 : 0,
        now,
        id,
      ]
    );
    return (await this.getExpenseById(id))!;
  }

  async deleteExpense(id: string): Promise<void> {
    await this.getDb().runAsync('DELETE FROM expenses WHERE id = ?;', [id]);
  }

  // ---- 集計 ----

  async getMonthlyStats(year: number, month: number): Promise<MonthlyStats> {
    const expenses = await this.getExpensesByMonth(year, month);
    return calcMonthlyStats(year, month, expenses);
  }

  async getExpensesByMonth(year: number, month: number): Promise<Expense[]> {
    return this.getExpenses({ year, month });
  }

  // ---- バックアップ・リストア ----

  async exportAllData(): Promise<BackupData> {
    const routes = await this.getRoutes();
    const expenses = await this.getExpenses();
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      routes,
      expenses,
    };
  }

  async importData(data: BackupData): Promise<ImportResult> {
    const db = this.getDb();
    const result: ImportResult = {
      routesAdded: 0,
      routesSkipped: 0,
      expensesAdded: 0,
      expensesSkipped: 0,
    };

    await db.withTransactionAsync(async () => {
      for (const route of data.routes) {
        const existing = await this.getRouteById(route.id);
        if (existing) {
          result.routesSkipped++;
        } else {
          await db.runAsync(
            `INSERT INTO routes
             (id, name, from_station, to_station, route_memo, one_way_fare,
              default_round_trip, sort_order, use_count, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
            [
              route.id,
              route.name,
              route.fromStation,
              route.toStation,
              route.routeMemo,
              route.oneWayFare,
              route.defaultRoundTrip ? 1 : 0,
              route.sortOrder,
              route.useCount,
              route.createdAt,
              route.updatedAt,
            ]
          );
          result.routesAdded++;
        }
      }

      for (const expense of data.expenses) {
        const existing = await this.getExpenseById(expense.id);
        if (existing) {
          result.expensesSkipped++;
        } else {
          await db.runAsync(
            `INSERT INTO expenses
             (id, date, from_station, to_station, route_memo, one_way_fare,
              is_round_trip, total_fare, destination, purpose, memo, route_id,
              is_applied, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
            [
              expense.id,
              expense.date,
              expense.fromStation,
              expense.toStation,
              expense.routeMemo,
              expense.oneWayFare,
              expense.isRoundTrip ? 1 : 0,
              expense.totalFare,
              expense.destination,
              expense.purpose,
              expense.memo,
              expense.routeId ?? null,
              expense.isApplied ? 1 : 0,
              expense.createdAt,
              expense.updatedAt,
            ]
          );
          result.expensesAdded++;
        }
      }
    });

    return result;
  }
}

// ---- 月次集計ロジック（UIから分離）----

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
