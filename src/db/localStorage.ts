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

const ROUTES_KEY = 'routepass:routes';
const EXPENSES_KEY = 'routepass:expenses';

function readRoutes(): Route[] {
  try { return JSON.parse(localStorage.getItem(ROUTES_KEY) ?? '[]'); }
  catch { return []; }
}

function writeRoutes(routes: Route[]): void {
  localStorage.setItem(ROUTES_KEY, JSON.stringify(routes));
}

function readExpenses(): Expense[] {
  try { return JSON.parse(localStorage.getItem(EXPENSES_KEY) ?? '[]'); }
  catch { return []; }
}

function writeExpenses(expenses: Expense[]): void {
  localStorage.setItem(EXPENSES_KEY, JSON.stringify(expenses));
}

export class LocalStorageExpenseRepository implements ExpenseRepository {
  async initialize(): Promise<void> {}

  async getRoutes(): Promise<Route[]> {
    return readRoutes().sort((a, b) =>
      a.sortOrder !== b.sortOrder ? a.sortOrder - b.sortOrder : b.useCount - a.useCount
    );
  }

  async getRouteById(id: string): Promise<Route | null> {
    return readRoutes().find((r) => r.id === id) ?? null;
  }

  async createRoute(input: RouteCreateInput): Promise<Route> {
    const now = new Date().toISOString();
    const route: Route = { id: generateId(), ...input, useCount: 0, createdAt: now, updatedAt: now };
    writeRoutes([...readRoutes(), route]);
    return route;
  }

  async updateRoute(id: string, input: RouteUpdateInput): Promise<Route> {
    const routes = readRoutes();
    const idx = routes.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error(`Route not found: ${id}`);
    const updated: Route = { ...routes[idx], ...input, updatedAt: new Date().toISOString() };
    routes[idx] = updated;
    writeRoutes(routes);
    return updated;
  }

  async deleteRoute(id: string): Promise<void> {
    writeRoutes(readRoutes().filter((r) => r.id !== id));
  }

  async incrementRouteUseCount(id: string): Promise<void> {
    const route = await this.getRouteById(id);
    if (!route) return;
    await this.updateRoute(id, { useCount: route.useCount + 1 });
  }

  async reorderRoutes(orderedIds: string[]): Promise<void> {
    const now = new Date().toISOString();
    writeRoutes(readRoutes().map((r) => {
      const idx = orderedIds.indexOf(r.id);
      return idx !== -1 ? { ...r, sortOrder: idx, updatedAt: now } : r;
    }));
  }

  async getExpenses(filters?: ExpenseFilters): Promise<Expense[]> {
    let expenses = readExpenses();
    if (filters?.year !== undefined && filters?.month !== undefined) {
      const ym = `${filters.year}-${String(filters.month).padStart(2, '0')}`;
      expenses = expenses.filter((e) => e.date.startsWith(ym));
    }
    if (filters?.isApplied !== undefined) {
      expenses = expenses.filter((e) => e.isApplied === filters.isApplied);
    }
    return expenses.sort((a, b) =>
      a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)
    );
  }

  async getExpenseById(id: string): Promise<Expense | null> {
    return readExpenses().find((e) => e.id === id) ?? null;
  }

  async createExpense(input: ExpenseCreateInput): Promise<Expense> {
    const now = new Date().toISOString();
    const totalFare = input.isRoundTrip ? input.oneWayFare * 2 : input.oneWayFare;
    const expense: Expense = { id: generateId(), ...input, totalFare, createdAt: now, updatedAt: now };
    writeExpenses([...readExpenses(), expense]);
    return expense;
  }

  async updateExpense(id: string, input: ExpenseUpdateInput): Promise<Expense> {
    const expenses = readExpenses();
    const idx = expenses.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error(`Expense not found: ${id}`);
    const merged = { ...expenses[idx], ...input };
    const updated: Expense = {
      ...merged,
      totalFare: merged.isRoundTrip ? merged.oneWayFare * 2 : merged.oneWayFare,
      updatedAt: new Date().toISOString(),
    };
    expenses[idx] = updated;
    writeExpenses(expenses);
    return updated;
  }

  async deleteExpense(id: string): Promise<void> {
    writeExpenses(readExpenses().filter((e) => e.id !== id));
  }

  async getMonthlyStats(year: number, month: number): Promise<MonthlyStats> {
    const expenses = await this.getExpensesByMonth(year, month);
    let totalFare = 0, appliedFare = 0, unappliedFare = 0;
    for (const e of expenses) {
      totalFare += e.totalFare;
      if (e.isApplied) appliedFare += e.totalFare; else unappliedFare += e.totalFare;
    }
    return { year, month, totalFare, appliedFare, unappliedFare, count: expenses.length };
  }

  async getExpensesByMonth(year: number, month: number): Promise<Expense[]> {
    return this.getExpenses({ year, month });
  }

  async exportAllData(): Promise<BackupData> {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      routes: await this.getRoutes(),
      expenses: await this.getExpenses(),
    };
  }

  async importData(data: BackupData): Promise<ImportResult> {
    const result: ImportResult = {
      routesAdded: 0, routesSkipped: 0, expensesAdded: 0, expensesSkipped: 0,
    };
    for (const route of data.routes) {
      if (await this.getRouteById(route.id)) {
        result.routesSkipped++;
      } else {
        writeRoutes([...readRoutes(), route]);
        result.routesAdded++;
      }
    }
    for (const expense of data.expenses) {
      if (await this.getExpenseById(expense.id)) {
        result.expensesSkipped++;
      } else {
        writeExpenses([...readExpenses(), expense]);
        result.expensesAdded++;
      }
    }
    return result;
  }
}
