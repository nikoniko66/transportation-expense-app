import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useDatabase } from '../../src/db/useDatabase';
import { useExpenseStore } from '../../src/store/expenseStore';
import { Toast } from '../../src/components/Toast';
import { ExpenseFormModal } from '../../src/components/ExpenseFormModal';
import { QuickRecordModal } from '../../src/components/QuickRecordModal';
import type { Route, Expense, ExpenseCreateInput } from '../../src/schema/expense';
import { getTodayString } from '../../src/logic/expense';

export default function HomeScreen() {
  const { isReady, error: dbError } = useDatabase();
  const { routes, repository, loadRoutes, createExpense } = useExpenseStore();

  const [toast, setToast] = useState<{ message: string; onUndo?: () => void } | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [quickRoute, setQuickRoute] = useState<Route | null>(null);
  const [lastCreated, setLastCreated] = useState<Expense | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadRoutes();
    }, [loadRoutes])
  );

  const showToast = (message: string, onUndo?: () => void) => {
    setToast({ message, onUndo });
  };

  // カードタップ: 今日の日付で即記録
  const handleRouteTap = async (route: Route) => {
    const input: ExpenseCreateInput = {
      date: getTodayString(),
      fromStation: route.fromStation,
      toStation: route.toStation,
      routeMemo: route.routeMemo,
      oneWayFare: route.oneWayFare,
      isRoundTrip: route.defaultRoundTrip,
      destination: '',
      purpose: '',
      memo: '',
      routeId: route.id,
      isApplied: false,
    };
    try {
      const expense = await createExpense(input);
      await repository?.incrementRouteUseCount(route.id);
      await loadRoutes();
      setLastCreated(expense);
      const total = route.defaultRoundTrip ? route.oneWayFare * 2 : route.oneWayFare;
      showToast(
        `記録しました: ${route.name}  ¥${total.toLocaleString('ja-JP')}`,
        () => handleUndo(expense.id)
      );
    } catch (e) {
      showToast(`エラー: ${String(e)}`);
    }
  };

  const handleUndo = async (expenseId: string) => {
    try {
      await repository?.deleteExpense(expenseId);
      setLastCreated(null);
      setToast(null);
      showToast('取り消しました');
    } catch (e) {
      showToast(`エラー: ${String(e)}`);
    }
  };

  // カード長押し: 確認ダイアログで記録
  const handleRouteLongPress = (route: Route) => {
    setQuickRoute(route);
  };

  const handleQuickRecord = async (input: ExpenseCreateInput) => {
    setQuickRoute(null);
    try {
      const expense = await createExpense(input);
      await repository?.incrementRouteUseCount(input.routeId ?? '');
      await loadRoutes();
      setLastCreated(expense);
      const total = input.isRoundTrip ? input.oneWayFare * 2 : input.oneWayFare;
      showToast(
        `記録しました: ${input.fromStation}→${input.toStation}  ¥${total.toLocaleString('ja-JP')}`,
        () => handleUndo(expense.id)
      );
    } catch (e) {
      showToast(`エラー: ${String(e)}`);
    }
  };

  const handleManualSubmit = async (input: ExpenseCreateInput) => {
    setShowForm(false);
    try {
      const expense = await createExpense(input);
      setLastCreated(expense);
      const total = input.isRoundTrip ? input.oneWayFare * 2 : input.oneWayFare;
      showToast(
        `記録しました: ${input.fromStation}→${input.toStation}  ¥${total.toLocaleString('ja-JP')}`,
        () => handleUndo(expense.id)
      );
    } catch (e) {
      showToast(`エラー: ${String(e)}`);
    }
  };

  if (!isReady) {
    return (
      <View style={styles.center}>
        {dbError ? (
          <Text style={styles.errorText}>DBエラー: {dbError}</Text>
        ) : (
          <ActivityIndicator size="large" />
        )}
      </View>
    );
  }

  // 使用頻度順にソート（useCountが多い順、同数はsortOrder順）
  const sortedRoutes = [...routes].sort((a, b) => {
    if (b.useCount !== a.useCount) return b.useCount - a.useCount;
    return a.sortOrder - b.sortOrder;
  });

  return (
    <View style={styles.container}>
      <FlatList
        data={sortedRoutes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState />}
        ListHeaderComponent={
          <Text style={styles.listHeader}>定番ルート（タップで即記録）</Text>
        }
        renderItem={({ item }) => (
          <RouteCard
            route={item}
            onPress={() => handleRouteTap(item)}
            onLongPress={() => handleRouteLongPress(item)}
          />
        )}
        ListFooterComponent={
          <TouchableOpacity style={styles.manualButton} onPress={() => setShowForm(true)}>
            <Text style={styles.manualButtonText}>+ その都度入力</Text>
          </TouchableOpacity>
        }
      />

      {toast && (
        <Toast
          message={toast.message}
          actionLabel={toast.onUndo ? '取り消し' : undefined}
          onAction={toast.onUndo}
          onDismiss={() => setToast(null)}
        />
      )}

      <ExpenseFormModal
        visible={showForm}
        onSubmit={handleManualSubmit}
        onClose={() => setShowForm(false)}
      />

      <QuickRecordModal
        visible={quickRoute !== null}
        route={quickRoute}
        onConfirm={handleQuickRecord}
        onClose={() => setQuickRoute(null)}
      />
    </View>
  );
}

function RouteCard({
  route,
  onPress,
  onLongPress,
}: {
  route: Route;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const fareLabel = route.defaultRoundTrip
    ? `往復 ¥${(route.oneWayFare * 2).toLocaleString('ja-JP')}`
    : `片道 ¥${route.oneWayFare.toLocaleString('ja-JP')}`;

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.7}
    >
      <View style={styles.cardTop}>
        <Text style={styles.cardName} numberOfLines={1}>
          {route.name}
        </Text>
        <Text style={styles.cardFare}>{fareLabel}</Text>
      </View>
      <Text style={styles.cardRoute} numberOfLines={1}>
        {route.fromStation} → {route.toStation}
        {route.routeMemo ? `  (${route.routeMemo})` : ''}
      </Text>
      {route.useCount > 0 && (
        <Text style={styles.useCount}>{route.useCount}回使用</Text>
      )}
    </TouchableOpacity>
  );
}

function EmptyState() {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyTitle}>定番ルートがありません</Text>
      <Text style={styles.emptyDesc}>
        「設定」タブからよく使うルートを登録すると、ワンタップで記録できます
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { color: 'red', textAlign: 'center', margin: 16 },
  list: { padding: 16 },
  listHeader: {
    fontSize: 13,
    color: '#888',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardName: { fontSize: 18, fontWeight: '600', color: '#111', flex: 1 },
  cardFare: { fontSize: 18, fontWeight: 'bold', color: '#007AFF' },
  cardRoute: { fontSize: 14, color: '#555' },
  useCount: { fontSize: 12, color: '#aaa', marginTop: 4 },
  manualButton: {
    marginTop: 8,
    marginBottom: 32,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#007AFF',
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  manualButtonText: { fontSize: 16, color: '#007AFF', fontWeight: '600' },
  emptyState: { paddingVertical: 48, alignItems: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 8 },
  emptyDesc: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 24,
  },
});
