import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import type { ExpenseCreateInput } from '../schema/expense';
import { getTodayString } from '../logic/expense';

type Props = {
  visible: boolean;
  initialValues?: Partial<ExpenseCreateInput>;
  onSubmit: (input: ExpenseCreateInput) => void;
  onClose: () => void;
};

export function ExpenseFormModal({ visible, initialValues, onSubmit, onClose }: Props) {
  const [date, setDate] = useState(initialValues?.date ?? getTodayString());
  const [fromStation, setFromStation] = useState(initialValues?.fromStation ?? '');
  const [toStation, setToStation] = useState(initialValues?.toStation ?? '');
  const [routeMemo, setRouteMemo] = useState(initialValues?.routeMemo ?? '');
  const [oneWayFare, setOneWayFare] = useState(
    initialValues?.oneWayFare !== undefined ? String(initialValues.oneWayFare) : ''
  );
  const [isRoundTrip, setIsRoundTrip] = useState(initialValues?.isRoundTrip ?? false);
  // TODO: 訪問先・目的はヒアリング後に確定
  const [destination, setDestination] = useState(initialValues?.destination ?? '');
  const [purpose, setPurpose] = useState(initialValues?.purpose ?? '');
  const [memo, setMemo] = useState(initialValues?.memo ?? '');

  const fareNum = parseInt(oneWayFare, 10) || 0;
  const totalFare = isRoundTrip ? fareNum * 2 : fareNum;

  const handleSubmit = () => {
    if (!fromStation || !toStation || fareNum <= 0) return;
    onSubmit({
      date,
      fromStation,
      toStation,
      routeMemo,
      oneWayFare: fareNum,
      isRoundTrip,
      destination,
      purpose,
      memo,
      routeId: initialValues?.routeId ?? null,
      isApplied: false,
    });
  };

  const isValid = fromStation.length > 0 && toStation.length > 0 && fareNum > 0;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.cancelText}>キャンセル</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>交通費を記録</Text>
          <TouchableOpacity onPress={handleSubmit} disabled={!isValid}>
            <Text style={[styles.saveText, !isValid && styles.disabledText]}>保存</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.form} keyboardShouldPersistTaps="handled">
          <FormRow label="日付">
            <TextInput
              style={styles.input}
              value={date}
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
            />
          </FormRow>
          <FormRow label="出発駅 *">
            <TextInput
              style={styles.input}
              value={fromStation}
              onChangeText={setFromStation}
              placeholder="例: 新宿"
            />
          </FormRow>
          <FormRow label="到着駅 *">
            <TextInput
              style={styles.input}
              value={toStation}
              onChangeText={setToStation}
              placeholder="例: 渋谷"
            />
          </FormRow>
          <FormRow label="経路メモ">
            <TextInput
              style={styles.input}
              value={routeMemo}
              onChangeText={setRouteMemo}
              placeholder="例: 山手線"
            />
          </FormRow>
          <FormRow label="片道金額 (円) *">
            <TextInput
              style={styles.input}
              value={oneWayFare}
              onChangeText={setOneWayFare}
              keyboardType="number-pad"
              placeholder="例: 200"
            />
          </FormRow>
          <FormRow label="往復">
            <Switch value={isRoundTrip} onValueChange={setIsRoundTrip} />
          </FormRow>
          {fareNum > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>合計金額</Text>
              <Text style={styles.totalFare}>¥{totalFare.toLocaleString('ja-JP')}</Text>
            </View>
          )}
          {/* TODO: 訪問先・目的はヒアリング後に確定 */}
          <FormRow label="訪問先【仮】">
            <TextInput
              style={styles.input}
              value={destination}
              onChangeText={setDestination}
              placeholder="例: A社"
            />
          </FormRow>
          <FormRow label="目的【仮】">
            <TextInput
              style={styles.input}
              value={purpose}
              onChangeText={setPurpose}
              placeholder="例: 打ち合わせ"
            />
          </FormRow>
          <FormRow label="メモ">
            <TextInput
              style={[styles.input, styles.textArea]}
              value={memo}
              onChangeText={setMemo}
              multiline
              numberOfLines={3}
            />
          </FormRow>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function FormRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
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
  disabledText: { color: '#999' },
  form: { flex: 1, paddingHorizontal: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#eee',
  },
  label: { fontSize: 15, color: '#333', flex: 1 },
  input: {
    flex: 2,
    fontSize: 15,
    textAlign: 'right',
    color: '#333',
  },
  textArea: {
    textAlign: 'left',
    textAlignVertical: 'top',
    height: 72,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 4,
    backgroundColor: '#f0f8ff',
    borderRadius: 8,
    marginBottom: 4,
  },
  totalLabel: { fontSize: 15, color: '#555' },
  totalFare: { fontSize: 20, fontWeight: 'bold', color: '#007AFF' },
});
