import Constants, { ExecutionEnvironment } from 'expo-constants';
import React from 'react';
import { SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';

/**
 * @rive-app/react-native memakai Nitro native modules — tidak tersedia di Expo Go.
 * Di development build (expo-dev-client), modul Rive dimuat lewat require() agar tidak dieksekusi di Expo Go.
 */

export default function RiveScreen(): React.ReactElement {
  const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

  if (isExpoGo) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor="#0B1220" />
        <View style={styles.screen}>
          <Text style={styles.title}>Rive tidak jalan di Expo Go</Text>
          <Text style={styles.body}>
            Paket ini membutuhkan native code (Nitro). Pasang development build lalu jalankan dari situ, bukan dari app
            Expo Go.
          </Text>
          <Text style={styles.mono}>
            {`npm run run:ios\n# atau\nnpm run run:android`}
          </Text>
          <Text style={styles.hint}>
            (Pertama kali: `npx expo prebuild` jika folder ios/android belum ada.)
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { default: RiveScreenImpl } = require('./RiveScreenImpl') as {
    default: React.ComponentType;
  };
  return <RiveScreenImpl />;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B1220',
  },
  screen: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 16,
  },
  title: {
    color: '#f1f5f9',
    fontSize: 20,
    fontWeight: '700',
  },
  body: {
    color: '#94a3b8',
    fontSize: 16,
    lineHeight: 24,
  },
  mono: {
    color: '#e2e8f0',
    fontFamily: 'Menlo',
    fontSize: 14,
    lineHeight: 22,
  },
  hint: {
    color: '#64748b',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
});
