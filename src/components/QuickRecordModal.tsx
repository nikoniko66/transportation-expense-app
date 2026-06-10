import { useState } from 'react';
import {
  Modal,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import type { Route } from '../schema/expense';
import type { ExpenseCreateInput } from '../schema/expense';
import { getTodayString } from '../logic/expense';

type Props = {
  visible: boolean;
  route: Route | null;
  onConfirm: (input: ExpenseCreateInput) => void;
  onClose: () => void;
};

export function QuickRecordModal({ visible, route, onConfirm, onClose }: Props) {
  const [date, setDate] = useState(getTodayString());
  const [isRoundTrip, setIsRoundTrip] = useState(route?.defaultRoundTrip ?? false);
  // TODO: 訪問先はヒアリング後に確定
  const [destination, setDestination] = useState('');

  if (!route) return null;

  const totalFare = isRoundTrip ? route.oneWayFare * 2 : route.oneWayFare;

  const handleConfirm = () => {
    onConfirm({
      date,
      fromStation: route.fromStation,
      toStation: route.toStation,
      routeMemo: route.routeMemo,
      oneWayFare: route.oneWayFare,
      isRoundTrip,
      destination,
      purpose: '',
      memo: '',
      routeId: route.id,
      isApplied: false,
    });
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.cancelText}>キャンセル</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>記録確認</Text>
          <TouchableOpacity onPress={handleConfirm}>
            <Text style={styles.saveText}>記録する</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.routeInfo}>
          <Text style={styles.routeName}>{route.name}</Text>
          <Text style={styles.routeDetail}>
            {route.fromStation} → {route.toStation}
          </Text>
          {route.routeMemo ? (
            <Text style={styles.routeMemo}>{route.routeMemo}</Text>
          ) : null}
        </View>

        <View style={styles.form}>
          <View style={styles.row}>
            <Text style={styles.label}>日付</Text>
            <TextInput
              style={styles.input}
              value={date}
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
            />
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>往復</Text>
            <Switch value={isRoundTrip} onValueChange={setIsRoundTrip} />
          </View>
          {/* TODO: 訪問先はヒアリング後に確定 */}
          <View style={styles.row}>
            <Text style={styles.label}>訪問先【仮】</Text>
            <TextInput
              style={styles.input}
              value={destination}
              onChangeText={setDestination}
              placeholder="例: A社"
            />
          </View>

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>合計金額</Text>
            <Text style={styles.totalFare}>¥{totalFare.toLocaleString('ja-JP')}</Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ccc',
  },
  headerTitle: { fontSize: 17, fontWeight: '600' },
  cancelText: { fontSize: 17, color: '#007AFF' },
  saveText: { fontSize: 17, color: '#007AFF', fontWeight: '600' },
  routeInfo: {
    padding: 20,
    backgroundColor: '#f0f8ff',
    margin: 16,
    borderRadius: 12,
  },
  routeName: { fontSize: 20, fontWeight: 'bold', marginBottom: 6 },
  routeDetail: { fontSize: 16, color: '#333', marginBottom: 4 },
  routeMemo: { fontSize: 14, color: '#666' },
  form: { paddingHorizontal: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#eee',
  },
  label: { fontSize: 15, color: '#333', flex: 1 },
  input: { flex: 2, fontSize: 15, textAlign: 'right', color: '#333' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    padding: 16,
    backgroundColor: '#e8f5e9',
    borderRadius: 8,
  },
  totalLabel: { fontSize: 16, color: '#555' },
  totalFare: { fontSize: 24, fontWeight: 'bold', color: '#4CAF50' },
});
