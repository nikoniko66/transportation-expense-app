import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import * as DocumentPicker from 'expo-document-picker';
import { useExpenseStore } from '../../src/store/expenseStore';
import { Toast } from '../../src/components/Toast';
import {
  expensesToCsv,
  expensesToPlainText,
  formatYearMonth,
  prevMonth,
  nextMonth,
} from '../../src/logic/expense';
import type { BackupData } from '../../src/db/repository';

export default function ExportScreen() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { repository, loadExpenses, expenses } = useExpenseStore();

  useFocusEffect(
    useCallback(() => {
      loadExpenses({ year, month });
    }, [year, month, loadExpenses])
  );

  const showToast = (msg: string) => setToast(msg);

  // ---- 対象月のCSV共有 ----
  const handleExportMonthCsv = async () => {
    if (expenses.length === 0) {
      showToast('この月の記録がありません');
      return;
    }
    setLoading(true);
    try {
      const csv = expensesToCsv(expenses);
      const fileName = `routepass_${year}${String(month).padStart(2, '0')}.csv`;
      const filePath = `${FileSystem.cacheDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(filePath, '﻿' + csv, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      await Sharing.shareAsync(filePath, {
        mimeType: 'text/csv',
        dialogTitle: `${formatYearMonth(year, month)}の交通費CSV`,
      });
    } catch (e) {
      showToast(`エラー: ${String(e)}`);
    } finally {
      setLoading(false);
    }
  };

  // ---- テキスト形式でコピー ----
  const handleCopyText = async () => {
    if (expenses.length === 0) {
      showToast('この月の記録がありません');
      return;
    }
    const text = expensesToPlainText(expenses);
    await Clipboard.setStringAsync(text);
    showToast('テキストをコピーしました');
  };

  // ---- 全データのバックアップCSV出力 ----
  const handleExportBackup = async () => {
    if (!repository) return;
    setLoading(true);
    try {
      const backup = await repository.exportAllData();
      const json = JSON.stringify(backup, null, 2);
      const now = new Date();
      const ts = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
      const fileName = `routepass_backup_${ts}.json`;
      const filePath = `${FileSystem.cacheDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(filePath, json, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      await Sharing.shareAsync(filePath, {
        mimeType: 'application/json',
        dialogTitle: 'バックアップデータ',
      });
    } catch (e) {
      showToast(`エラー: ${String(e)}`);
    } finally {
      setLoading(false);
    }
  };

  // ---- バックアップデータの取り込み ----
  const handleImportBackup = async () => {
    if (!repository) return;
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const file = result.assets[0];
      const json = await FileSystem.readAsStringAsync(file.uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      let backup: BackupData;
      try {
        backup = JSON.parse(json) as BackupData;
      } catch {
        showToast('ファイルの形式が正しくありません');
        return;
      }

      if (!backup.version || !Array.isArray(backup.routes) || !Array.isArray(backup.expenses)) {
        showToast('バックアップファイルの形式が正しくありません');
        return;
      }

      Alert.alert(
        'データ取り込み確認',
        `ルート: ${backup.routes.length}件\n記録: ${backup.expenses.length}件\n\n重複するIDはスキップされます。取り込みますか？`,
        [
          { text: 'キャンセル', style: 'cancel' },
          {
            text: '取り込む',
            onPress: async () => {
              setLoading(true);
              try {
                const importResult = await repository.importData(backup);
                showToast(
                  `取り込み完了: ルート+${importResult.routesAdded}件（スキップ${importResult.routesSkipped}件）、記録+${importResult.expensesAdded}件（スキップ${importResult.expensesSkipped}件）`
                );
              } catch (e) {
                showToast(`エラー: ${String(e)}`);
              } finally {
                setLoading(false);
              }
            },
          },
        ]
      );
    } catch (e) {
      showToast(`エラー: ${String(e)}`);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* 月選択 */}
        <View style={styles.monthNav}>
          <TouchableOpacity
            onPress={() => { const p = prevMonth(year, month); setYear(p.year); setMonth(p.month); }}
            style={styles.navBtn}
          >
            <Text style={styles.navArrow}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.monthLabel}>{formatYearMonth(year, month)}</Text>
          <TouchableOpacity
            onPress={() => { const n = nextMonth(year, month); setYear(n.year); setMonth(n.month); }}
            style={styles.navBtn}
          >
            <Text style={styles.navArrow}>›</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>月次エクスポート</Text>
        <Text style={styles.sectionDesc}>
          {formatYearMonth(year, month)}の記録（{expenses.length}件）
        </Text>

        <ActionCard
          title="CSV共有"
          description="iOS共有シート経由でLINE・メール・AirDropで送信"
          onPress={handleExportMonthCsv}
          disabled={loading}
        />
        <ActionCard
          title="テキストコピー"
          description="プレーン表形式でクリップボードにコピー（チャット貼り付け用）"
          onPress={handleCopyText}
          disabled={loading}
        />

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>バックアップ・復元</Text>
        <Text style={styles.sectionDesc}>
          機種変更・PWA→ネイティブ移行時のデータ保全
        </Text>

        <ActionCard
          title="全データをバックアップ"
          description="すべてのルートと記録をJSONファイルで書き出す"
          onPress={handleExportBackup}
          disabled={loading}
        />
        <ActionCard
          title="バックアップから復元"
          description="バックアップJSONを取り込む（重複IDはスキップ）"
          onPress={handleImportBackup}
          disabled={loading}
        />

        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#007AFF" />
          </View>
        )}
      </ScrollView>

      {toast && (
        <Toast message={toast} onDismiss={() => setToast(null)} duration={3000} />
      )}
    </View>
  );
}

function ActionCard({
  title,
  description,
  onPress,
  disabled,
}: {
  title: string;
  description: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.card, disabled && styles.cardDisabled]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardDesc}>{description}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scroll: { padding: 16 },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 8,
  },
  navBtn: { paddingHorizontal: 24, paddingVertical: 4 },
  navArrow: { fontSize: 28, color: '#007AFF' },
  monthLabel: { fontSize: 20, fontWeight: '600', minWidth: 120, textAlign: 'center' },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
    marginTop: 8,
  },
  sectionDesc: { fontSize: 13, color: '#888', marginBottom: 12 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardDisabled: { opacity: 0.5 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#007AFF', marginBottom: 4 },
  cardDesc: { fontSize: 13, color: '#666' },
  divider: {
    height: 1,
    backgroundColor: '#ddd',
    marginVertical: 16,
  },
  loadingOverlay: {
    paddingVertical: 24,
    alignItems: 'center',
  },
});
