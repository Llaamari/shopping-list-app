import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';

import {
  View,
  Text,
  StatusBar,
  ActivityIndicator,
  FlatList,
  StyleSheet,
  TextInput,
  Pressable,
  Keyboard,
  Alert,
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
  addShoppingItem,
  deleteShoppingItem,
  updateShoppingItemPurchased,
} from './services/shoppingService';

import type {
  ShoppingItem,
  NewShoppingItem,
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

  const [itemName, setItemName] =
    useState<string>('');
    
  const [isAdding, setIsAdding] =
    useState<boolean>(false);
    
  const [addError, setAddError] =
    useState<string | null>(null);

  const [deletingItemId, setDeletingItemId] =
    useState<string | null>(null);

  const [deleteError, setDeleteError] =
    useState<string | null>(null);

  const [updatingItemId, setUpdatingItemId] =
    useState<string | null>(null);

  const [updateError, setUpdateError] =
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
  
  // Handles adding a new shopping item.
  const handleAddItem = async (): Promise<void> => {
    if (userId === null || isAdding) {
      return;
    }
    
    const trimmedName: string = itemName.trim();
    
    setAddError(null);
    
    if (trimmedName.length === 0) {
      setAddError('Please enter an item name.');
      return;
    }
    
    if (trimmedName.length > 100) {
      setAddError(
        'Item name cannot exceed 100 characters.'
      );
      return;
    }
    
    const newItem: NewShoppingItem = {
      name: trimmedName,
    };
    
    setIsAdding(true);
    
    try {
      await addShoppingItem(userId, newItem);
      
      setItemName('');
      Keyboard.dismiss();
    } catch (error: unknown) {
      const message: string =
        error instanceof Error
        ? error.message
        : 'Failed to add shopping item.';
        
      setAddError(message);
    } finally {
      setIsAdding(false);
    }
  };
  
  // Handles deleting a shopping item.
  const handleDeleteItem = async (
    itemId: string
  ): Promise<void> => {
    if (
      userId === null ||
      deletingItemId !== null ||
      updatingItemId !== null
    ) {
      return;
    }
    
    setDeleteError(null);
    setDeletingItemId(itemId);
    
    try {
      await deleteShoppingItem(userId, itemId);
    } catch (error: unknown) {
      const message: string =
        error instanceof Error
          ? error.message
          : 'Failed to delete shopping item.';
          
      setDeleteError(message);
    } finally {
      setDeletingItemId(null);
    }
  };
  
  // Asks the user to confirm item deletion.
  const confirmDeleteItem = (
    item: ShoppingItem
  ): void => {
    if (
      deletingItemId !== null ||
      updatingItemId !== null
    ) {
      return;
    }
    
    Alert.alert(
      'Delete item?',
      `Are you sure you want to delete "${item.name}"?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: (): void => {
            void handleDeleteItem(item.id);
          },
        },
      ],
      {
        cancelable: true,
      }
    );
  };

  // Handles changes to the item name.
  const handleItemNameChange = (
    value: string
  ): void => {
    setItemName(value);
    setAddError(null);
  };

  const canAddItem: boolean =
    userId !== null &&
    itemName.trim().length > 0 &&
    itemName.trim().length <= 100 &&
    !isAdding;

  // Toggles the purchased status of a shopping item.
  const handleTogglePurchased = async (
    item: ShoppingItem
  ): Promise<void> => {
    if (
      userId === null ||
      updatingItemId !== null ||
      deletingItemId !== null
    ) {
      return;
    }

    setUpdateError(null);
    setUpdatingItemId(item.id);

    const newPurchasedStatus: boolean =
      !item.purchased;

    try {
      await updateShoppingItemPurchased(
        userId,
        item.id,
        newPurchasedStatus
      );
    } catch (error: unknown) {
      const message: string =
        error instanceof Error
          ? error.message
          : 'Failed to update shopping item.';

      setUpdateError(message);
    } finally {
      setUpdatingItemId(null);
    }
  };

  // Renders an individual shopping item.
  const renderItem = (
    { item }: ListRenderItemInfo<ShoppingItem>
  ): ReactElement => {
    const isDeleting: boolean =
      deletingItemId === item.id;

    const isUpdating: boolean =
      updatingItemId === item.id;

    const areItemActionsDisabled: boolean =
      deletingItemId !== null ||
      updatingItemId !== null;

    return (
      <View style={styles.itemContainer}>
        <Pressable
          style={[
            styles.toggleButton,
            areItemActionsDisabled &&
              styles.disabledToggleButton,
          ]}
          disabled={areItemActionsDisabled}
          onPress={(): void => {
            void handleTogglePurchased(item);
          }}
          accessibilityRole="checkbox"
          accessibilityLabel={item.name}
          accessibilityState={{
            checked: item.purchased,
            disabled: areItemActionsDisabled,
            busy: isUpdating,
          }}
        >
          {isUpdating ? (
            <ActivityIndicator
              size="small"
              color="#81D6A4"
            />
          ) : (
            <View
              style={[
                styles.checkbox,
                item.purchased &&
                  styles.checkedCheckbox,
              ]}
            >
              {item.purchased && (
                <Text style={styles.checkmark}>
                  ✓
                </Text>
              )}
            </View>
          )}
        </Pressable>

        <Text
          style={[
            styles.itemName,
            item.purchased && styles.purchasedItem,
          ]}
        >
          {item.name}
        </Text>

        <Pressable
          style={[
            styles.deleteButton,
            areItemActionsDisabled &&
              styles.disabledDeleteButton,
          ]}
          disabled={areItemActionsDisabled}
          onPress={(): void => {
            confirmDeleteItem(item);
          }}
          accessibilityRole="button"
          accessibilityLabel={`Delete ${item.name}`}
          accessibilityState={{
            disabled: areItemActionsDisabled,
            busy: isDeleting,
          }}
        >
          {isDeleting ? (
            <ActivityIndicator
              size="small"
              color="#FF9D9D"
            />
          ) : (
            <Text style={styles.deleteButtonText}>
              ✕
            </Text>
          )}
        </Pressable>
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
          <View style={styles.addContainer}>
            <Text style={styles.addTitle}>
              Add a new item
            </Text>
            
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                value={itemName}
                onChangeText={handleItemNameChange}
                placeholder="e.g. Apples"
                placeholderTextColor="#8CA99A"
                maxLength={100}
                editable={!isAdding}
                returnKeyType="done"
                onSubmitEditing={(): void => {
                  if (canAddItem) {
                    void handleAddItem();
                  }
                }}
                accessibilityLabel="Item name"
              />
              
              <Pressable
                style={[
                  styles.addButton,
                  !canAddItem && styles.disabledButton,
                ]}
                disabled={!canAddItem}
                onPress={(): void => {
                  void handleAddItem();
                }}
                accessibilityRole="button"
                accessibilityLabel="Add shopping item"
                accessibilityState={{
                  disabled: !canAddItem,
                  busy: isAdding,
                }}
              >
                {isAdding ? (
                  <ActivityIndicator
                    size="small"
                    color="#FFFFFF"
                  />
                ) : (
                  <Text
                    style={[
                      styles.addButtonText,
                      !canAddItem && styles.disabledButtonText,
                    ]}
                  >
                    + Add
                  </Text>
                )}
              </Pressable>
            </View>
            
            <Text style={styles.characterCount}>
              {itemName.length}/100
            </Text>
            
            {addError !== null && (
              <Text style={styles.addErrorText}>
                {addError}
              </Text>
            )}
          </View>
            <View style={styles.summaryContainer}>
              <Text style={styles.summaryText}>
                {items.length} items
              </Text>

              <Text style={styles.connectionText}>
                ● List loaded
              </Text>
            </View>

            {deleteError !== null && (
              <View style={styles.deleteErrorContainer}>
                <Text style={styles.deleteErrorText}>
                  {deleteError}
                </Text>
                
                <Pressable
                  onPress={(): void => {
                    setDeleteError(null);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Dismiss error"
                >
                  <Text style={styles.dismissErrorText}>
                    Dismiss
                  </Text>
                </Pressable>
              </View>
            )}

            {updateError !== null && (
              <View style={styles.deleteErrorContainer}>
                <Text style={styles.deleteErrorText}>
                  {updateError}
                </Text>
                
                <Pressable
                  onPress={(): void => {
                    setUpdateError(null);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Dismiss update error"
                >
                  <Text style={styles.dismissErrorText}>
                    Dismiss
                  </Text>
                </Pressable>
              </View>
            )}

            {/* Typing the FlatList component */}
            <FlatList<ShoppingItem>
              data={items}
              renderItem={renderItem}
              keyExtractor={
                (item: ShoppingItem): string => item.id
              }
              keyboardShouldPersistTaps="handled"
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
  addContainer: {
    backgroundColor: '#294038',
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
  },
  addTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    backgroundColor: '#14251F',
    borderWidth: 1,
    borderColor: '#40584C',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#FFFFFF',
  },
  addButton: {
    backgroundColor: '#81D6A4',
    borderRadius: 8,
    minHeight: 48,
    minWidth: 80,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#14251F',
  },
  disabledButton: {
    backgroundColor: '#40584C',
  },
  disabledButtonText: {
    color: '#B5CFC1',
  },
  characterCount: {
    fontSize: 12,
    color: '#B5CFC1',
    textAlign: 'right',
    marginTop: 6,
  },
  addErrorText: {
    fontSize: 14,
    color: '#FF9D9D',
    marginTop: 10,
  },
  deleteButton: {
    backgroundColor: '#493535',
    borderRadius: 8,
    width: 44,
    height: 44,
    marginLeft: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButtonText: {
    color: '#FF9D9D',
    fontSize: 20,
    fontWeight: 'bold',
  },
  disabledDeleteButton: {
    opacity: 0.5,
  },
  deleteErrorContainer: {
    backgroundColor: '#493535',
    borderRadius: 8,
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  deleteErrorText: {
    flex: 1,
    color: '#FFCDCD',
    fontSize: 14,
  },
  dismissErrorText: {
    color: '#FF9D9D',
    fontSize: 14,
    fontWeight: '600',
  },
  toggleButton: {
    width: 44,
    height: 44,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabledToggleButton: {
    opacity: 0.6,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#81D6A4',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkedCheckbox: {
    backgroundColor: '#81D6A4',
  },
  checkmark: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#14251F',
  },
});
