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
import { Ionicons } from '@expo/vector-icons';
import { useExpenseStore } from '../../src/store/expenseStore';
import { RouteFormModal } from '../../src/components/RouteFormModal';
import { Toast } from '../../src/components/Toast';
import type { Route, RouteCreateInput } from '../../src/schema/expense';

export default function SettingsScreen() {
  const { routes, loadRoutes, createRoute, updateRoute, deleteRoute, reorderRoutes } =
    useExpenseStore();
  const [toast, setToast] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editTarget, setEditTarget] = useState<Route | null>(null);

  // 並び替え用の一時的なリスト（表示順を保持）
  const [orderedRoutes, setOrderedRoutes] = useState<Route[]>([]);

  useFocusEffect(
    useCallback(() => {
      loadRoutes().then(() => {
        setOrderedRoutes(routes);
      });
    }, [loadRoutes])
  );

  useFocusEffect(
    useCallback(() => {
      setOrderedRoutes(routes);
    }, [routes])
  );

  const handleCreate = async (input: RouteCreateInput) => {
    setShowAddModal(false);
    await createRoute(input);
    setToast('ルートを追加しました');
  };

  const handleEdit = async (id: string, input: Partial<Route>) => {
    setEditTarget(null);
    await updateRoute(id, input);
    setToast('ルートを更新しました');
  };

  const handleDelete = (route: Route) => {
    Alert.alert('削除確認', `「${route.name}」を削除しますか？\n（このルートで記録した交通費は残ります）`, [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '削除',
        style: 'destructive',
        onPress: async () => {
          await deleteRoute(route.id);
          setToast('ルートを削除しました');
        },
      },
    ]);
  };

  // 上に移動
  const handleMoveUp = async (index: number) => {
    if (index === 0) return;
    const newList = [...orderedRoutes];
    [newList[index - 1], newList[index]] = [newList[index], newList[index - 1]];
    setOrderedRoutes(newList);
    await reorderRoutes(newList.map((r) => r.id));
  };

  // 下に移動
  const handleMoveDown = async (index: number) => {
    if (index >= orderedRoutes.length - 1) return;
    const newList = [...orderedRoutes];
    [newList[index], newList[index + 1]] = [newList[index + 1], newList[index]];
    setOrderedRoutes(newList);
    await reorderRoutes(newList.map((r) => r.id));
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={orderedRoutes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>定番ルート</Text>
            <TouchableOpacity style={styles.addButton} onPress={() => setShowAddModal(true)}>
              <Ionicons name="add-circle" size={24} color="#007AFF" />
              <Text style={styles.addButtonText}>追加</Text>
            </TouchableOpacity>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>定番ルートが未登録です</Text>
            <Text style={styles.emptyDesc}>
              よく使う区間を登録しておくと、ホームからワンタップで記録できます
            </Text>
            <TouchableOpacity style={styles.emptyAddButton} onPress={() => setShowAddModal(true)}>
              <Text style={styles.emptyAddButtonText}>+ ルートを追加</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item, index }) => (
          <RouteItem
            route={item}
            index={index}
            total={orderedRoutes.length}
            onEdit={() => setEditTarget(item)}
            onDelete={() => handleDelete(item)}
            onMoveUp={() => handleMoveUp(index)}
            onMoveDown={() => handleMoveDown(index)}
          />
        )}
      />

      {toast && <Toast message={toast} onDismiss={() => setToast(null)} />}

      <RouteFormModal
        visible={showAddModal}
        mode={{ type: 'create', onSubmit: handleCreate }}
        existingCount={routes.length}
        onClose={() => setShowAddModal(false)}
      />

      {editTarget && (
        <RouteFormModal
          visible={true}
          mode={{ type: 'edit', route: editTarget, onSubmit: handleEdit }}
          existingCount={routes.length}
          onClose={() => setEditTarget(null)}
        />
      )}
    </View>
  );
}

type RouteItemProps = {
  route: Route;
  index: number;
  total: number;
  onEdit: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
};

function RouteItem({ route, index, total, onEdit, onDelete, onMoveUp, onMoveDown }: RouteItemProps) {
  const fareLabel = route.defaultRoundTrip
    ? `往復 ¥${(route.oneWayFare * 2).toLocaleString('ja-JP')}`
    : `片道 ¥${route.oneWayFare.toLocaleString('ja-JP')}`;

  return (
    <View style={styles.card}>
      {/* 並び替えボタン */}
      <View style={styles.orderButtons}>
        <TouchableOpacity
          onPress={onMoveUp}
          disabled={index === 0}
          style={[styles.orderBtn, index === 0 && styles.orderBtnDisabled]}
        >
          <Ionicons name="chevron-up" size={18} color={index === 0 ? '#ccc' : '#555'} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onMoveDown}
          disabled={index >= total - 1}
          style={[styles.orderBtn, index >= total - 1 && styles.orderBtnDisabled]}
        >
          <Ionicons name="chevron-down" size={18} color={index >= total - 1 ? '#ccc' : '#555'} />
        </TouchableOpacity>
      </View>

      {/* ルート情報 */}
      <TouchableOpacity style={styles.cardContent} onPress={onEdit} activeOpacity={0.7}>
        <View style={styles.cardMain}>
          <Text style={styles.routeName} numberOfLines={1}>{route.name}</Text>
          <Text style={styles.routeDetail} numberOfLines={1}>
            {route.fromStation} → {route.toStation}
            {route.routeMemo ? `  (${route.routeMemo})` : ''}
          </Text>
          <Text style={styles.routeFare}>{fareLabel}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#ccc" />
      </TouchableOpacity>

      {/* 削除ボタン */}
      <TouchableOpacity onPress={onDelete} style={styles.deleteBtn}>
        <Ionicons name="trash-outline" size={20} color="#FF3B30" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  list: { padding: 16 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#333' },
  addButton: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addButtonText: { fontSize: 16, color: '#007AFF' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  orderButtons: {
    paddingHorizontal: 4,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 0,
  },
  orderBtn: { padding: 6 },
  orderBtnDisabled: { opacity: 0.4 },
  cardContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 8,
  },
  cardMain: { flex: 1 },
  routeName: { fontSize: 16, fontWeight: '600', color: '#111', marginBottom: 2 },
  routeDetail: { fontSize: 13, color: '#555', marginBottom: 2 },
  routeFare: { fontSize: 14, color: '#007AFF', fontWeight: '500' },
  deleteBtn: {
    padding: 12,
    paddingLeft: 4,
  },
  emptyState: { paddingVertical: 48, alignItems: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 8 },
  emptyDesc: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  emptyAddButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#007AFF',
    borderRadius: 8,
  },
  emptyAddButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
