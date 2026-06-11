import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useDatabase } from '../src/db/useDatabase';

export default function RootLayout() {
  const { isReady, error } = useDatabase();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {!isReady ? (
        <View style={styles.center}>
          {error ? (
            <Text style={styles.errorText}>DBエラー: {error}</Text>
          ) : (
            <ActivityIndicator size="large" />
          )}
        </View>
      ) : (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
        </Stack>
      )}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { color: 'red', textAlign: 'center', margin: 16 },
});
