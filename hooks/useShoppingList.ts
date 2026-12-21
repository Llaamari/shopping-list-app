import {
  useEffect,
  useState,
  useRef,
} from 'react';

import {
  onAuthStateChanged,
  signInAnonymously,
} from 'firebase/auth';

import type {
  User,
  Unsubscribe,
} from 'firebase/auth';

import { auth } from '../config/firebase';

import {
  subscribeToShoppingItems,
  addShoppingItem,
  deleteShoppingItem,
  updateShoppingItemPurchased,
} from '../services/shoppingService';

import type {
  ShoppingItem,
  NewShoppingItem,
  ShoppingProgress,
} from '../types/shoppingItem';

// Defines the values and functions returned by the hook.
export interface UseShoppingListResult {
  items: ShoppingItem[];
  remainingItems: ShoppingItem[];
  purchasedItems: ShoppingItem[];
  progress: ShoppingProgress;

  isLoading: boolean;
  error: string | null;

  isAdding: boolean;
  deletingItemId: string | null;
  updatingItemId: string | null;

  addError: string | null;
  actionError: string | null;

  addItem: (name: string) => Promise<boolean>;
  deleteItem: (itemId: string) => Promise<void>;
  togglePurchased: (item: ShoppingItem) => Promise<void>;

  clearAddError: () => void;
  clearActionError: () => void;
}

// Manages authentication and shopping list operations.
export const useShoppingList = (): UseShoppingListResult => {
  const [user, setUser] =
    useState<User | null>(null);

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

  const [isAdding, setIsAdding] =
    useState<boolean>(false);

  const [deletingItemId, setDeletingItemId] =
    useState<string | null>(null);

  const [updatingItemId, setUpdatingItemId] =
    useState<string | null>(null);

  const [addError, setAddError] =
    useState<string | null>(null);

  const [actionError, setActionError] =
    useState<string | null>(null);

  const isAddPending = useRef<boolean>(false);
  const isItemActionPending = useRef<boolean>(false);

  // Handles anonymous authentication.
  useEffect((): (() => void) => {
    let isActive: boolean = true;
    let isSigningIn: boolean = false;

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

    return (): void => {
      isActive = false;
      unsubscribe();
    };
  }, []);

  const userId: string | null = user?.uid ?? null;

  // Listens for real-time shopping list changes.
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

  // Adds a new shopping item.
  const addItem = async (
    name: string
  ): Promise<boolean> => {
    if (userId === null || isAddPending.current) {
      return false;
    }

    const trimmedName: string = name.trim();

    setAddError(null);

    if (trimmedName.length === 0) {
      setAddError('Please enter an item name.');
      return false;
    }

    if (trimmedName.length > 100) {
      setAddError(
        'Item name cannot exceed 100 characters.'
      );
      return false;
    }

    const newItem: NewShoppingItem = {
      name: trimmedName,
    };

    isAddPending.current = true;
    setIsAdding(true);

    try {
      await addShoppingItem(userId, newItem);
      return true;
    } catch (error: unknown) {
      const message: string =
        error instanceof Error
          ? error.message
          : 'Failed to add shopping item.';

      setAddError(message);
      return false;
    } finally {
      isAddPending.current = false;
      setIsAdding(false);
    }
  };

  // Deletes a shopping item.
  const deleteItem = async (
    itemId: string
  ): Promise<void> => {
    if (
      userId === null ||
      isItemActionPending.current
    ) {
      return;
    }

    isItemActionPending.current = true;
    setActionError(null);
    setDeletingItemId(itemId);

    try {
      await deleteShoppingItem(userId, itemId);
    } catch (error: unknown) {
      const message: string =
        error instanceof Error
          ? error.message
          : 'Failed to delete shopping item.';

      setActionError(message);
    } finally {
      isItemActionPending.current = false;
      setDeletingItemId(null);
    }
  };

  // Toggles the purchased status of an item.
  const togglePurchased = async (
    item: ShoppingItem
  ): Promise<void> => {
    if (
      userId === null ||
      isItemActionPending.current
    ) {
      return;
    }

    isItemActionPending.current = true;
    setActionError(null);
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

      setActionError(message);
    } finally {
      isItemActionPending.current = false;
      setUpdatingItemId(null);
    }
  };

  // Separates purchased and unpurchased items.
  const remainingItems: ShoppingItem[] =
    items.filter(
      (item: ShoppingItem): boolean =>
        !item.purchased
    );

  const purchasedItems: ShoppingItem[] =
    items.filter(
      (item: ShoppingItem): boolean =>
        item.purchased
    );

  // Calculates the shopping list progress.
  const total: number = items.length;
  const purchased: number = purchasedItems.length;
  const remaining: number = remainingItems.length;

  // Calculating the progress of purchases
  const percentage: number =
    total === 0
      ? 0
      : Math.round((purchased / total) * 100);

  const progress: ShoppingProgress = {
    total: total,
    purchased: purchased,
    remaining: remaining,
    percentage: percentage,
  };

  const clearAddError = (): void => {
    setAddError(null);
  };

  const clearActionError = (): void => {
    setActionError(null);
  };

  const isLoading: boolean =
    isAuthLoading || isItemsLoading;

  const error: string | null =
    authError ?? itemsError;

  return {
    items,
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
  };
};
