import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { SQLiteExpenseRepository } from './sqlite';
import { LocalStorageExpenseRepository } from './localStorage';
import { useExpenseStore } from '../store/expenseStore';

export function useDatabase() {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setRepository = useExpenseStore((s) => s.setRepository);
  const loadRoutes = useExpenseStore((s) => s.loadRoutes);

  useEffect(() => {
    const repo = Platform.OS === 'web'
      ? new LocalStorageExpenseRepository()
      : new SQLiteExpenseRepository();
    repo
      .initialize()
      .then(async () => {
        setRepository(repo);
        await loadRoutes();
        setIsReady(true);
      })
      .catch((e: unknown) => {
        setError(String(e));
      });
  }, []);

  return { isReady, error };
}
