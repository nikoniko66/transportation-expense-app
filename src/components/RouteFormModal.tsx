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
import type { Route, RouteCreateInput } from '../schema/expense';

type Mode =
  | { type: 'create'; onSubmit: (input: RouteCreateInput) => void }
  | { type: 'edit'; route: Route; onSubmit: (id: string, input: Partial<Route>) => void };

type Props = {
  visible: boolean;
  mode: Mode;
  existingCount: number;
  onClose: () => void;
};

export function RouteFormModal({ visible, mode, existingCount, onClose }: Props) {
  const existing = mode.type === 'edit' ? mode.route : null;
  const [name, setName] = useState(existing?.name ?? '');
  const [fromStation, setFromStation] = useState(existing?.fromStation ?? '');
  const [toStation, setToStation] = useState(existing?.toStation ?? '');
  const [routeMemo, setRouteMemo] = useState(existing?.routeMemo ?? '');
  const [oneWayFare, setOneWayFare] = useState(
    existing?.oneWayFare !== undefined ? String(existing.oneWayFare) : ''
  );
  const [defaultRoundTrip, setDefaultRoundTrip] = useState(existing?.defaultRoundTrip ?? false);

  const fareNum = parseInt(oneWayFare, 10) || 0;
  const isValid = name.length > 0 && fromStation.length > 0 && toStation.length > 0 && fareNum > 0;

  const handleSubmit = () => {
    if (!isValid) return;
    if (mode.type === 'create') {
      mode.onSubmit({
        name,
        fromStation,
        toStation,
        routeMemo,
        oneWayFare: fareNum,
        defaultRoundTrip,
        sortOrder: existingCount,
      });
    } else {
      mode.onSubmit(mode.route.id, {
        name,
        fromStation,
        toStation,
        routeMemo,
        oneWayFare: fareNum,
        defaultRoundTrip,
      });
    }
  };

  const title = mode.type === 'create' ? 'ルートを追加' : 'ルートを編集';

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
          <Text style={styles.headerTitle}>{title}</Text>
          <TouchableOpacity onPress={handleSubmit} disabled={!isValid}>
            <Text style={[styles.saveText, !isValid && styles.disabledText]}>保存</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.form} keyboardShouldPersistTaps="handled">
          <Row label="ルート名 *">
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="例: 自宅→A社"
            />
          </Row>
          <Row label="出発駅 *">
            <TextInput
              style={styles.input}
              value={fromStation}
              onChangeText={setFromStation}
              placeholder="例: 新宿"
            />
          </Row>
          <Row label="到着駅 *">
            <TextInput
              style={styles.input}
              value={toStation}
              onChangeText={setToStation}
              placeholder="例: 渋谷"
            />
          </Row>
          <Row label="経路メモ">
            <TextInput
              style={styles.input}
              value={routeMemo}
              onChangeText={setRouteMemo}
              placeholder="例: 山手線"
            />
          </Row>
          <Row label="片道金額 (円) *">
            <TextInput
              style={styles.input}
              value={oneWayFare}
              onChangeText={setOneWayFare}
              keyboardType="number-pad"
              placeholder="例: 200"
            />
          </Row>
          <Row label="往復をデフォルト">
            <Switch value={defaultRoundTrip} onValueChange={setDefaultRoundTrip} />
          </Row>
          {fareNum > 0 && (
            <View style={styles.preview}>
              <Text style={styles.previewLabel}>タップ時の記録金額</Text>
              <Text style={styles.previewFare}>
                {defaultRoundTrip
                  ? `往復 ¥${(fareNum * 2).toLocaleString('ja-JP')}`
                  : `片道 ¥${fareNum.toLocaleString('ja-JP')}`}
              </Text>
            </View>
          )}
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
  preview: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    margin: 8,
    backgroundColor: '#f0f8ff',
    borderRadius: 8,
  },
  previewLabel: { fontSize: 14, color: '#555' },
  previewFare: { fontSize: 18, fontWeight: 'bold', color: '#007AFF' },
});
