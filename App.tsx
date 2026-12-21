import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';

import {
  View,
  Text,
  StatusBar,
  ActivityIndicator,
  FlatList,
  StyleSheet,
} from 'react-native';

import type {
  ListRenderItemInfo,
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

import {
  subscribeToShoppingItems,
} from './services/shoppingService';

import type {
  ShoppingItem,
} from './types/shoppingItem';

export default function App(): ReactElement {
  const [user, setUser] =
    useState<User | null>(null);

  // Shopping list status
  const [items, setItems] =
    useState<ShoppingItem[]>([]);

  const [isAuthLoading, setIsAuthLoading] =
    useState<boolean>(true);

  const [isItemsLoading, setIsItemsLoading] =
    useState<boolean>(true);

  const [authError, setAuthError] =
    useState<string | null>(null);

  const [itemsError, setItemsError] =
    useState<string | null>(null);

  // Handles anonymous authentication.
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
          const message: string =
            error instanceof Error
              ? error.message
              : 'Authentication failed.';

          setAuthError(message);
          setIsAuthLoading(false);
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
            setAuthError(null);
            setIsAuthLoading(false);
          } else {
            setIsAuthLoading(true);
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

  const userId: string | null = user?.uid ?? null;

  // Retrieves shopping items after authentication.
  useEffect((): (() => void) | undefined => {
    setItems([]);
    setItemsError(null);
    setIsItemsLoading(true);

    if (userId === null) {
      return;
    }

    const unsubscribe: Unsubscribe =
      subscribeToShoppingItems(
        userId,

        (updatedItems: ShoppingItem[]): void => {
          setItems(updatedItems);
          setItemsError(null);
          setIsItemsLoading(false);
        },

        (error: Error): void => {
          setItemsError(error.message);
          setIsItemsLoading(false);
        }
      );

    return (): void => {
      unsubscribe();
    };
  }, [userId]);

  // Renders an individual shopping item.
  const renderItem = (
    { item }: ListRenderItemInfo<ShoppingItem>
  ): ReactElement => {
    return (
      <View style={styles.itemContainer}>
        <Text style={styles.itemIcon}>
          {item.purchased ? '✓' : '○'}
        </Text>

        <Text
          style={[
            styles.itemName,
            item.purchased && styles.purchasedItem,
          ]}
        >
          {item.name}
        </Text>
      </View>
    );
  };

  // Renders the empty shopping list.
  const renderEmptyList = (): ReactElement => {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>
          🛍️
        </Text>

        <Text style={styles.emptyTitle}>
          Your shopping list is empty
        </Text>

        <Text style={styles.emptyText}>
          Your items will appear here.
        </Text>
      </View>
    );
  };

  const isLoading: boolean =
    isAuthLoading || isItemsLoading;

  const error: string | null =
    authError ?? itemsError;

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />

      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>
            🛒 Shopping List
          </Text>

          <Text style={styles.subtitle}>
            Plan your shopping easily.
          </Text>
        </View>

        {error !== null ? (
          <View style={styles.centerContainer}>
            <Text style={styles.errorTitle}>
              Something went wrong
            </Text>

            <Text style={styles.errorText}>
              {error}
            </Text>
          </View>
        ) : isLoading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator
              size="large"
              color="#81D6A4"
            />

            <Text style={styles.loadingText}>
              {isAuthLoading
                ? 'Connecting to Firebase...'
                : 'Loading shopping items...'}
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.summaryContainer}>
              <Text style={styles.summaryText}>
                {items.length} items
              </Text>

              <Text style={styles.connectionText}>
                ● Connected
              </Text>
            </View>

            {/* Typing the FlatList component */}
            <FlatList<ShoppingItem>
              data={items}
              renderItem={renderItem}
              keyExtractor={
                (item: ShoppingItem): string => item.id
              }
              ListEmptyComponent={renderEmptyList}
              contentContainerStyle={
                styles.listContent
              }
              style={styles.list}
            />
          </>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#14251F',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 20,
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 15,
    color: '#B5CFC1',
    marginTop: 8,
  },
  summaryContainer: {
    backgroundColor: '#294038',
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  connectionText: {
    fontSize: 13,
    color: '#81D6A4',
  },
  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  itemContainer: {
    backgroundColor: '#294038',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemIcon: {
    fontSize: 24,
    color: '#81D6A4',
    marginRight: 12,
  },
  itemName: {
    flex: 1,
    fontSize: 17,
    color: '#FFFFFF',
  },
  purchasedItem: {
    textDecorationLine: 'line-through',
    color: '#B5CFC1',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 15,
    color: '#B5CFC1',
    textAlign: 'center',
    marginTop: 10,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    color: '#B5CFC1',
    fontSize: 15,
    marginTop: 16,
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
