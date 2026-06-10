import { View, Text, StyleSheet } from 'react-native';

export default function ExportScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>エクスポート（Step 5で実装）</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: 16, color: '#666' },
});
