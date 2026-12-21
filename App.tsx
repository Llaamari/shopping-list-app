import type { ReactElement } from 'react';

import {
  View,
  Text,
  StatusBar,
  StyleSheet,
} from 'react-native';

import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';

export default function App(): ReactElement {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />

      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.icon}>
            🛒
          </Text>

          <Text style={styles.title}>
            Shopping List
          </Text>

          <Text style={styles.subtitle}>
            Plan your shopping easily.
          </Text>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#14251F',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  icon: {
    fontSize: 72,
    marginBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: '#B5CFC1',
    textAlign: 'center',
  },
});
