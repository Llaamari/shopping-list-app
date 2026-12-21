import type { ReactElement } from 'react';

import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';

import type {
  ShoppingItem,
} from '../types/shoppingItem';

// Defines the properties of the shopping item component.
interface ShoppingListItemProps {
  item: ShoppingItem;
  isDeleting: boolean;
  isUpdating: boolean;
  disabled: boolean;

  onToggle: (item: ShoppingItem) => void;
  onDelete: (item: ShoppingItem) => void;
}

// Displays an individual shopping item.
export default function ShoppingListItem({
  item,
  isDeleting,
  isUpdating,
  disabled,
  onToggle,
  onDelete,
}: ShoppingListItemProps): ReactElement {
  return (
    <View style={styles.itemContainer}>
      <Pressable
        style={[
          styles.toggleButton,
          disabled && styles.disabledButton,
        ]}
        disabled={disabled}
        onPress={(): void => {
          onToggle(item);
        }}
        accessibilityRole="checkbox"
        accessibilityLabel={item.name}
        accessibilityState={{
          checked: item.purchased,
          disabled: disabled,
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
          disabled && styles.disabledButton,
        ]}
        disabled={disabled}
        onPress={(): void => {
          onDelete(item);
        }}
        accessibilityRole="button"
        accessibilityLabel={`Delete ${item.name}`}
        accessibilityState={{
          disabled: disabled,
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
}

const styles = StyleSheet.create({
  itemContainer: {
    backgroundColor: '#294038',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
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
  toggleButton: {
    width: 44,
    height: 44,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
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
  disabledButton: {
    opacity: 0.5,
  },
});
