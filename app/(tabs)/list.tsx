import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useExpenseStore } from '../../src/store/expenseStore';
import { Toast } from '../../src/components/Toast';
import { ExpenseEditModal } from '../../src/components/ExpenseEditModal';
import {
  calcMonthlyStats,
  formatYearMonth,
  prevMonth,
  nextMonth,
  formatFare,
} from '../../src/logic/expense';
import type { Expense, ExpenseUpdateInput } from '../../src/schema/expense';

export default function ListScreen() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [showAppliedOnly, setShowAppliedOnly] = useState<boolean | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<Expense | null>(null);

  const { expenses, repository, loadExpenses, updateExpense, deleteExpense } = useExpenseStore();

  useFocusEffect(
    useCallback(() => {
      loadExpenses({ year, month, isApplied: showAppliedOnly });
    }, [year, month, showAppliedOnly, loadExpenses])
  );

  const handlePrevMonth = () => {
    const prev = prevMonth(year, month);
    setYear(prev.year);
    setMonth(prev.month);
  };

  const handleNextMonth = () => {
    const next = nextMonth(year, month);
    setYear(next.year);
    setMonth(next.month);
  };

  const copyToClipboard = async (text: string, label: string) => {
    await Clipboard.setStringAsync(text);
    setToast(`${label}をコピーしました`);
  };

  const handleToggleApplied = async (expense: Expense) => {
    await updateExpense(expense.id, { isApplied: !expense.isApplied });
    await loadExpenses({ year, month, isApplied: showAppliedOnly });
  };

  const handleDelete = (expense: Expense) => {
    Alert.alert('削除確認', `${expense.date} ${expense.fromStation}→${expense.toStation} を削除しますか？`, [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '削除',
        style: 'destructive',
        onPress: async () => {
          await deleteExpense(expense.id);
          await loadExpenses({ year, month, isApplied: showAppliedOnly });
        },
      },
    ]);
  };

  const handleEdit = (expense: Expense) => {
    setEditTarget(expense);
  };

  const handleEditSubmit = async (id: string, input: ExpenseUpdateInput) => {
    setEditTarget(null);
    await updateExpense(id, input);
    await loadExpenses({ year, month, isApplied: showAppliedOnly });
  };

  const stats = calcMonthlyStats(year, month, expenses);

  const filterLabel =
    showAppliedOnly === undefined
      ? '全件'
      : showAppliedOnly === false
      ? '未申請のみ'
      : '申請済みのみ';

  const cycleFilter = () => {
    if (showAppliedOnly === undefined) setShowAppliedOnly(false);
    else if (showAppliedOnly === false) setShowAppliedOnly(true);
    else setShowAppliedOnly(undefined);
  };

  return (
    <View style={styles.container}>
      {/* 月切り替え */}
      <View style={styles.monthNav}>
        <TouchableOpacity onPress={handlePrevMonth} style={styles.navBtn}>
          <Text style={styles.navArrow}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthLabel}>{formatYearMonth(year, month)}</Text>
        <TouchableOpacity onPress={handleNextMonth} style={styles.navBtn}>
          <Text style={styles.navArrow}>›</Text>
        </TouchableOpacity>
      </View>

      {/* 月合計 */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>月合計（{stats.count}件）</Text>
        <Text style={styles.summaryTotal}>{formatFare(stats.totalFare)}</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summarySubLabel}>未申請: {formatFare(stats.unappliedFare)}</Text>
          <Text style={styles.summarySubLabel}>申請済: {formatFare(stats.appliedFare)}</Text>
        </View>
      </View>

      {/* フィルタ */}
      <TouchableOpacity style={styles.filterBtn} onPress={cycleFilter}>
        <Text style={styles.filterText}>{filterLabel}</Text>
      </TouchableOpacity>

      {/* 一覧 */}
      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>この月の記録はありません</Text>
          </View>
        }
        renderItem={({ item }) => (
          <ExpenseRow
            expense={item}
            onCopyDate={() => copyToClipboard(item.date, '日付')}
            onCopyRoute={() =>
              copyToClipboard(`${item.fromStation}→${item.toStation}`, '区間')
            }
            onCopyFare={() => copyToClipboard(String(item.totalFare), '金額')}
            onToggleApplied={() => handleToggleApplied(item)}
            onEdit={() => handleEdit(item)}
            onDelete={() => handleDelete(item)}
          />
        )}
      />

      {toast && (
        <Toast message={toast} onDismiss={() => setToast(null)} duration={1500} />
      )}

      <ExpenseEditModal
        visible={editTarget !== null}
        expense={editTarget}
        onSubmit={handleEditSubmit}
        onClose={() => setEditTarget(null)}
      />
    </View>
  );
}

type RowProps = {
  expense: Expense;
  onCopyDate: () => void;
  onCopyRoute: () => void;
  onCopyFare: () => void;
  onToggleApplied: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

function ExpenseRow({
  expense,
  onCopyDate,
  onCopyRoute,
  onCopyFare,
  onToggleApplied,
  onEdit,
  onDelete,
}: RowProps) {
  const [swiped, setSwiped] = useState(false);

  return (
    <View style={[styles.row, expense.isApplied && styles.appliedRow]}>
      {swiped ? (
        // スワイプ後のアクションボタン
        <View style={styles.swipeActions}>
          <TouchableOpacity
            style={[styles.swipeBtn, styles.editBtn]}
            onPress={() => { setSwiped(false); onEdit(); }}
          >
            <Text style={styles.swipeBtnText}>編集</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.swipeBtn, styles.deleteBtn]}
            onPress={() => { setSwiped(false); onDelete(); }}
          >
            <Text style={styles.swipeBtnText}>削除</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.swipeCancelBtn} onPress={() => setSwiped(false)}>
            <Text style={styles.swipeCancelText}>閉じる</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.rowContent}>
          <TouchableOpacity onPress={onCopyDate} style={styles.dateTap}>
            <Text style={[styles.date, expense.isApplied && styles.strikethrough]}>
              {expense.date}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onCopyRoute} style={styles.routeTap}>
            <Text style={[styles.route, expense.isApplied && styles.strikethrough]} numberOfLines={1}>
              {expense.fromStation}→{expense.toStation}
            </Text>
            {expense.routeMemo ? (
              <Text style={styles.routeMemo} numberOfLines={1}>{expense.routeMemo}</Text>
            ) : null}
          </TouchableOpacity>

          <View style={styles.rightCol}>
            <TouchableOpacity onPress={onCopyFare}>
              <Text style={[styles.fare, expense.isApplied && styles.strikethrough]}>
                {formatFare(expense.totalFare)}
              </Text>
              <Text style={styles.fareDetail}>
                {expense.isRoundTrip ? '往復' : '片道'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.appliedCheck, expense.isApplied && styles.appliedCheckOn]}
              onPress={onToggleApplied}
            >
              <Text style={styles.appliedCheckText}>
                {expense.isApplied ? '✓済' : '申請'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* スワイプ代わりのメニューボタン */}
          <TouchableOpacity style={styles.menuBtn} onPress={() => setSwiped(true)}>
            <Text style={styles.menuBtnText}>···</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ddd',
  },
  navBtn: { paddingHorizontal: 24, paddingVertical: 4 },
  navArrow: { fontSize: 28, color: '#007AFF' },
  monthLabel: { fontSize: 20, fontWeight: '600', minWidth: 120, textAlign: 'center' },
  summaryCard: {
    margin: 12,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryLabel: { fontSize: 13, color: '#888', marginBottom: 4 },
  summaryTotal: { fontSize: 32, fontWeight: 'bold', color: '#111', marginBottom: 6 },
  summaryRow: { flexDirection: 'row', gap: 16 },
  summarySubLabel: { fontSize: 13, color: '#666' },
  filterBtn: {
    marginHorizontal: 12,
    marginBottom: 4,
    padding: 8,
    backgroundColor: '#e8f4fd',
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  filterText: { fontSize: 13, color: '#007AFF' },
  list: { paddingHorizontal: 12, paddingBottom: 32 },
  row: {
    backgroundColor: '#fff',
    borderRadius: 8,
    marginBottom: 8,
    overflow: 'hidden',
  },
  appliedRow: { opacity: 0.7 },
  rowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 8,
  },
  dateTap: { paddingRight: 4 },
  date: { fontSize: 14, color: '#333', fontVariant: ['tabular-nums'] },
  routeTap: { flex: 1 },
  route: { fontSize: 15, color: '#111', fontWeight: '500' },
  routeMemo: { fontSize: 12, color: '#888' },
  rightCol: { alignItems: 'flex-end', gap: 4 },
  fare: { fontSize: 16, fontWeight: 'bold', color: '#007AFF', textAlign: 'right' },
  fareDetail: { fontSize: 11, color: '#888', textAlign: 'right' },
  appliedCheck: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  appliedCheckOn: {
    backgroundColor: '#e8f5e9',
    borderColor: '#4CAF50',
  },
  appliedCheckText: { fontSize: 12, color: '#555' },
  strikethrough: {
    textDecorationLine: 'line-through',
    color: '#aaa',
  },
  menuBtn: { paddingLeft: 4, paddingVertical: 4 },
  menuBtnText: { fontSize: 20, color: '#aaa' },
  swipeActions: {
    flexDirection: 'row',
    height: 60,
  },
  swipeBtn: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editBtn: { backgroundColor: '#007AFF' },
  deleteBtn: { backgroundColor: '#FF3B30' },
  swipeBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  swipeCancelBtn: {
    width: 60,
    backgroundColor: '#888',
    justifyContent: 'center',
    alignItems: 'center',
  },
  swipeCancelText: { color: '#fff', fontSize: 13 },
  emptyState: { paddingVertical: 48, alignItems: 'center' },
  emptyText: { fontSize: 15, color: '#aaa' },
});
