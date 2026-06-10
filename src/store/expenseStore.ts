import { create } from 'zustand';
import type { Route, Expense } from '../schema/expense';
import type {
  ExpenseRepository,
  ExpenseFilters,
} from '../db/repository';
import type { ExpenseCreateInput, ExpenseUpdateInput, RouteCreateInput, RouteUpdateInput } from '../schema/expense';

type ExpenseStore = {
  // ---- State ----
  repository: ExpenseRepository | null;
  routes: Route[];
  expenses: Expense[];
  isLoading: boolean;
  error: string | null;

  // ---- Actions ----
  setRepository: (repo: ExpenseRepository) => void;
  loadRoutes: () => Promise<void>;
  loadExpenses: (filters?: ExpenseFilters) => Promise<void>;

  createRoute: (input: RouteCreateInput) => Promise<Route>;
  updateRoute: (id: string, input: RouteUpdateInput) => Promise<Route>;
  deleteRoute: (id: string) => Promise<void>;
  reorderRoutes: (orderedIds: string[]) => Promise<void>;

  createExpense: (input: ExpenseCreateInput) => Promise<Expense>;
  updateExpense: (id: string, input: ExpenseUpdateInput) => Promise<Expense>;
  deleteExpense: (id: string) => Promise<void>;
};

export const useExpenseStore = create<ExpenseStore>((set, get) => ({
  repository: null,
  routes: [],
  expenses: [],
  isLoading: false,
  error: null,

  setRepository: (repo) => set({ repository: repo }),

  loadRoutes: async () => {
    const repo = get().repository;
    if (!repo) return;
    set({ isLoading: true, error: null });
    try {
      const routes = await repo.getRoutes();
      set({ routes, isLoading: false });
    } catch (e) {
      set({ error: String(e), isLoading: false });
    }
  },

  loadExpenses: async (filters) => {
    const repo = get().repository;
    if (!repo) return;
    set({ isLoading: true, error: null });
    try {
      const expenses = await repo.getExpenses(filters);
      set({ expenses, isLoading: false });
    } catch (e) {
      set({ error: String(e), isLoading: false });
    }
  },

  createRoute: async (input) => {
    const repo = get().repository;
    if (!repo) throw new Error('Repository not initialized');
    const route = await repo.createRoute(input);
    await get().loadRoutes();
    return route;
  },

  updateRoute: async (id, input) => {
    const repo = get().repository;
    if (!repo) throw new Error('Repository not initialized');
    const route = await repo.updateRoute(id, input);
    await get().loadRoutes();
    return route;
  },

  deleteRoute: async (id) => {
    const repo = get().repository;
    if (!repo) throw new Error('Repository not initialized');
    await repo.deleteRoute(id);
    await get().loadRoutes();
  },

  reorderRoutes: async (orderedIds) => {
    const repo = get().repository;
    if (!repo) throw new Error('Repository not initialized');
    await repo.reorderRoutes(orderedIds);
    await get().loadRoutes();
  },

  createExpense: async (input) => {
    const repo = get().repository;
    if (!repo) throw new Error('Repository not initialized');
    const expense = await repo.createExpense(input);
    return expense;
  },

  updateExpense: async (id, input) => {
    const repo = get().repository;
    if (!repo) throw new Error('Repository not initialized');
    const expense = await repo.updateExpense(id, input);
    return expense;
  },

  deleteExpense: async (id) => {
    const repo = get().repository;
    if (!repo) throw new Error('Repository not initialized');
    await repo.deleteExpense(id);
  },
}));
