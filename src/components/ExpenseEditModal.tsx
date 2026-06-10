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
import type { Expense, ExpenseUpdateInput } from '../schema/expense';

type Props = {
  visible: boolean;
  expense: Expense | null;
  onSubmit: (id: string, input: ExpenseUpdateInput) => void;
  onClose: () => void;
};

export function ExpenseEditModal({ visible, expense, onSubmit, onClose }: Props) {
  const [date, setDate] = useState(expense?.date ?? '');
  const [fromStation, setFromStation] = useState(expense?.fromStation ?? '');
  const [toStation, setToStation] = useState(expense?.toStation ?? '');
  const [routeMemo, setRouteMemo] = useState(expense?.routeMemo ?? '');
  const [oneWayFare, setOneWayFare] = useState(
    expense?.oneWayFare !== undefined ? String(expense.oneWayFare) : ''
  );
  const [isRoundTrip, setIsRoundTrip] = useState(expense?.isRoundTrip ?? false);
  // TODO: 訪問先・目的はヒアリング後に確定
  const [destination, setDestination] = useState(expense?.destination ?? '');
  const [purpose, setPurpose] = useState(expense?.purpose ?? '');
  const [memo, setMemo] = useState(expense?.memo ?? '');

  if (!expense) return null;

  const fareNum = parseInt(oneWayFare, 10) || 0;
  const isValid = fromStation.length > 0 && toStation.length > 0 && fareNum > 0;

  const handleSubmit = () => {
    if (!isValid) return;
    onSubmit(expense.id, {
      date,
      fromStation,
      toStation,
      routeMemo,
      oneWayFare: fareNum,
      isRoundTrip,
      destination,
      purpose,
      memo,
    });
  };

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
          <Text style={styles.headerTitle}>記録を編集</Text>
          <TouchableOpacity onPress={handleSubmit} disabled={!isValid}>
            <Text style={[styles.saveText, !isValid && styles.disabledText]}>保存</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.form} keyboardShouldPersistTaps="handled">
          <Row label="日付">
            <TextInput style={styles.input} value={date} onChangeText={setDate} />
          </Row>
          <Row label="出発駅">
            <TextInput style={styles.input} value={fromStation} onChangeText={setFromStation} />
          </Row>
          <Row label="到着駅">
            <TextInput style={styles.input} value={toStation} onChangeText={setToStation} />
          </Row>
          <Row label="経路メモ">
            <TextInput style={styles.input} value={routeMemo} onChangeText={setRouteMemo} />
          </Row>
          <Row label="片道金額 (円)">
            <TextInput
              style={styles.input}
              value={oneWayFare}
              onChangeText={setOneWayFare}
              keyboardType="number-pad"
            />
          </Row>
          <Row label="往復">
            <Switch value={isRoundTrip} onValueChange={setIsRoundTrip} />
          </Row>
          {/* TODO: 訪問先・目的はヒアリング後に確定 */}
          <Row label="訪問先【仮】">
            <TextInput style={styles.input} value={destination} onChangeText={setDestination} />
          </Row>
          <Row label="目的【仮】">
            <TextInput style={styles.input} value={purpose} onChangeText={setPurpose} />
          </Row>
          <Row label="メモ">
            <TextInput
              style={[styles.input, styles.textArea]}
              value={memo}
              onChangeText={setMemo}
              multiline
            />
          </Row>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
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
  input: { flex: 2, fontSize: 15, textAlign: 'right', color: '#333' },
  textArea: { textAlign: 'left', textAlignVertical: 'top', height: 72 },
});
