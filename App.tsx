import { useState } from 'react';
import type { ReactElement } from 'react';

import {
  View,
  Text,
  StatusBar,
  ActivityIndicator,
  SectionList,
  StyleSheet,
  TextInput,
  Pressable,
  Keyboard,
  Alert,
} from 'react-native';

import type {
  SectionListData,
  SectionListRenderItemInfo,
  DimensionValue,
} from 'react-native';

import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';

import {
  useShoppingList,
} from './hooks/useShoppingList';

import type {
  UseShoppingListResult,
} from './hooks/useShoppingList';

import ShoppingListItem from
  './components/ShoppingListItem';

import type {
  ShoppingItem,
} from './types/shoppingItem';

// Defines the metadata of a shopping list section.
interface ShoppingSection {
  title: string;
  purchased: boolean;
  data: readonly ShoppingItem[];
}

export default function App(): ReactElement {
  const [itemName, setItemName] =
    useState<string>('');

  const shoppingList: UseShoppingListResult =
    useShoppingList();

  const {
    remainingItems,
    purchasedItems,
    progress,
    isLoading,
    error,
    isAdding,
    deletingItemId,
    updatingItemId,
    addError,
    actionError,
    addItem,
    deleteItem,
    togglePurchased,
    clearAddError,
    clearActionError,
  } = shoppingList;

  const canAddItem: boolean =
    itemName.trim().length > 0 &&
    itemName.trim().length <= 100 &&
    !isAdding;

  const areItemActionsDisabled: boolean =
    deletingItemId !== null ||
    updatingItemId !== null;

  // Defines the shopping list sections.
  const sections: SectionListData<
    ShoppingItem,
    ShoppingSection
  >[] = [
    {
      title: 'To buy',
      purchased: false,
      data: remainingItems,
    },
    {
      title: 'Purchased',
      purchased: true,
      data: purchasedItems,
    },
  ];

  const progressWidth: DimensionValue =
    `${progress.percentage}%`;

  // Handles changes to the item name.
  const handleItemNameChange = (
    value: string
  ): void => {
    setItemName(value);
    clearAddError();
  };

  // Handles adding an item through the user interface.
  const handleAddItem = async (): Promise<void> => {
    if (!canAddItem) {
      return;
    }

    const success: boolean =
      await addItem(itemName);

    if (success) {
      setItemName('');
      Keyboard.dismiss();
    }
  };

  // Handles the purchased status button.
  const handleTogglePurchased = (
    item: ShoppingItem
  ): void => {
    void togglePurchased(item);
  };
  
  // Asks the user to confirm item deletion.
  const confirmDeleteItem = (
    item: ShoppingItem
  ): void => {
    if (areItemActionsDisabled) {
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
            void deleteItem(item.id);
          },
        },
      ],
      {
        cancelable: true,
      }
    );
  };

  // Renders an individual shopping item.
  const renderItem = ({
    item,
  }: SectionListRenderItemInfo<
    ShoppingItem,
    ShoppingSection
  >): ReactElement => {
    return (
      <ShoppingListItem
        item={item}
        isDeleting={deletingItemId === item.id}
        isUpdating={updatingItemId === item.id}
        disabled={areItemActionsDisabled}
        onToggle={handleTogglePurchased}
        onDelete={confirmDeleteItem}
      />
    );
  };

  // Renders the header of a shopping list section.
  const renderSectionHeader = ({
    section,
  }: {
    section: SectionListData<
      ShoppingItem,
      ShoppingSection
    >;
  }): ReactElement => {
    return (
      <View style={styles.sectionHeader}>
        <Text
          style={[
            styles.sectionTitle,
            section.purchased &&
              styles.purchasedSectionTitle,
          ]}
        >
          {section.title}
        </Text>

        <Text style={styles.sectionCount}>
          {section.data.length} items
        </Text>
      </View>
    );
  };

  // Displays a message when a section is empty.
  const renderSectionFooter = ({
    section,
  }: {
    section: SectionListData<
      ShoppingItem,
      ShoppingSection
    >;
  }): ReactElement | null => {
    if (section.data.length > 0) {
      return null;
    }

    const message: string = section.purchased
      ? 'No purchased items yet.'
      : 'Nothing left to buy.';

    return (
      <View style={styles.emptySection}>
        <Text style={styles.emptySectionText}>
          {message}
        </Text>
      </View>
    );
  };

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
              Loading shopping list...
            </Text>
          </View>
        ) : (
          <SectionList<
            ShoppingItem,
            ShoppingSection
          >
            sections={
              progress.total === 0 ? [] : sections
            }
            renderItem={renderItem}
            renderSectionHeader={renderSectionHeader}
            renderSectionFooter={renderSectionFooter}
            keyExtractor={
              (item: ShoppingItem): string =>
                item.id
            }
            stickySectionHeadersEnabled={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.listContent}
            style={styles.list}
            ListHeaderComponent={
              <>
                <View style={styles.progressContainer}>
                  <View style={styles.progressHeader}>
                    <Text style={styles.cardTitle}>
                      Shopping progress
                    </Text>

                    <Text style={styles.percentage}>
                      {progress.percentage}%
                    </Text>
                  </View>

                  <View
                    style={styles.progressTrack}
                    accessible={true}
                    accessibilityRole="progressbar"
                    accessibilityLabel="Shopping progress"
                    accessibilityValue={{
                      min: 0,
                      max: 100,
                      now: progress.percentage,
                    }}
                  >
                    <View
                      style={[
                        styles.progressFill,
                        { width: progressWidth },
                      ]}
                    />
                  </View>

                  <View style={styles.statsRow}>
                    <View style={styles.stat}>
                      <Text style={styles.statValue}>
                        {progress.total}
                      </Text>
                      <Text style={styles.statLabel}>
                        Total
                      </Text>
                    </View>

                    <View style={styles.stat}>
                      <Text style={styles.statValue}>
                        {progress.purchased}
                      </Text>
                      <Text style={styles.statLabel}>
                        Purchased
                      </Text>
                    </View>

                    <View style={styles.stat}>
                      <Text style={styles.statValue}>
                        {progress.remaining}
                      </Text>
                      <Text style={styles.statLabel}>
                        Remaining
                      </Text>
                    </View>
                  </View>

                  {progress.total > 0 &&
                    progress.remaining === 0 && (
                      <Text style={styles.successText}>
                        ✓ All items purchased!
                      </Text>
                    )}
                </View>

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
                        void handleAddItem();
                      }}
                      accessibilityLabel="Item name"
                    />

                    <Pressable
                      style={[
                        styles.addButton,
                        !canAddItem &&
                          styles.disabledButton,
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
                            !canAddItem &&
                              styles.disabledButtonText,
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

                {actionError !== null && (
                  <View style={styles.errorContainer}>
                    <Text style={styles.actionErrorText}>
                      {actionError}
                    </Text>

                    <Pressable
                      onPress={clearActionError}
                      accessibilityRole="button"
                      accessibilityLabel="Dismiss error"
                    >
                      <Text style={styles.dismissErrorText}>
                        Dismiss
                      </Text>
                    </Pressable>
                  </View>
                )}

                {progress.total === 0 && (
                  <View style={styles.emptyContainer}>
                    <Text style={styles.emptyIcon}>
                      🛍️
                    </Text>

                    <Text style={styles.emptyTitle}>
                      Your shopping list is empty
                    </Text>

                    <Text style={styles.emptyText}>
                      Add your first shopping item above.
                    </Text>
                  </View>
                )}
              </>
            }
          />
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
  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  progressContainer: {
    backgroundColor: '#294038',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  percentage: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#81D6A4',
  },
  progressTrack: {
    height: 10,
    backgroundColor: '#40584C',
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#81D6A4',
    borderRadius: 5,
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: 18,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 12,
    color: '#B5CFC1',
    marginTop: 4,
  },
  successText: {
    color: '#81D6A4',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 16,
  },
  addContainer: {
    backgroundColor: '#294038',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  purchasedSectionTitle: {
    color: '#81D6A4',
  },
  sectionCount: {
    fontSize: 13,
    color: '#B5CFC1',
  },
  emptySection: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginBottom: 10,
  },
  emptySectionText: {
    fontSize: 14,
    color: '#B5CFC1',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 12,
  },
  emptyIcon: {
    fontSize: 56,
    marginBottom: 16,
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
  errorContainer: {
    backgroundColor: '#493535',
    borderRadius: 8,
    marginBottom: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionErrorText: {
    flex: 1,
    color: '#FFCDCD',
    fontSize: 14,
  },
  dismissErrorText: {
    color: '#FF9D9D',
    fontSize: 14,
    fontWeight: '600',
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
