import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';

import {
  View,
  Text,
  StatusBar,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';

import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';

import {
  onAuthStateChanged,
  signInAnonymously,
} from 'firebase/auth';

import type {
  User,
  Unsubscribe,
} from 'firebase/auth';

import { auth } from './config/firebase';

export default function App(): ReactElement {
  const [user, setUser] = useState<User | null>(null);

  const [isLoading, setIsLoading] =
    useState<boolean>(true);

  const [error, setError] =
    useState<string | null>(null);

  useEffect((): (() => void) => {
    let isActive: boolean = true;
    let isSigningIn: boolean = false;

    // Signs the user in anonymously.
    const handleSignIn = async (): Promise<void> => {
      if (isSigningIn) {
        return;
      }

      isSigningIn = true;

      try {
        await signInAnonymously(auth);
      } catch (error: unknown) {
        if (isActive) {
          if (error instanceof Error) {
            setError(error.message);
          } else {
            setError('Authentication failed.');
          }

          setIsLoading(false);
        }
      } finally {
        isSigningIn = false;
      }
    };

    // Listens for authentication state changes.
    const unsubscribe: Unsubscribe =
      onAuthStateChanged(
        auth,
        (currentUser: User | null): void => {
          if (!isActive) {
            return;
          }

          setUser(currentUser);

          if (currentUser !== null) {
            setError(null);
            setIsLoading(false);
          } else {
            setIsLoading(true);
            void handleSignIn();
          }
        }
      );

    // Removes the listener when the component unmounts.
    return (): void => {
      isActive = false;
      unsubscribe();
    };
  }, []);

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

          {isLoading && (
            <View style={styles.statusContainer}>
              <ActivityIndicator
                size="large"
                color="#81D6A4"
              />

              <Text style={styles.statusText}>
                Connecting to Firebase...
              </Text>
            </View>
          )}

          {error !== null && (
            <View style={styles.statusContainer}>
              <Text style={styles.errorTitle}>
                Connection failed
              </Text>

              <Text style={styles.errorText}>
                {error}
              </Text>
            </View>
          )}

          {user !== null && !isLoading && (
            <View style={styles.statusContainer}>
              <Text style={styles.successTitle}>
                Authentication successful
              </Text>

              <Text style={styles.statusText}>
                Signed in anonymously
              </Text>

              <Text style={styles.uidLabel}>
                User ID
              </Text>

              <Text
                style={styles.uidText}
                selectable
              >
                {user.uid}
              </Text>
            </View>
          )}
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
  statusContainer: {
    backgroundColor: '#294038',
    borderRadius: 12,
    padding: 20,
    marginTop: 32,
    width: '100%',
    alignItems: 'center',
  },
  statusText: {
    color: '#B5CFC1',
    fontSize: 15,
    textAlign: 'center',
    marginTop: 12,
  },
  successTitle: {
    color: '#81D6A4',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  uidLabel: {
    color: '#B5CFC1',
    fontSize: 14,
    marginTop: 20,
    marginBottom: 8,
  },
  uidText: {
    color: '#FFFFFF',
    fontSize: 14,
    textAlign: 'center',
  },
  errorTitle: {
    color: '#FF9D9D',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  errorText: {
    color: '#FFCDCD',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 12,
  },
});
