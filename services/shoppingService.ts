import {
  collection,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
} from 'firebase/firestore';

import type {
  CollectionReference,
  DocumentData,
  Query,
  QuerySnapshot,
  QueryDocumentSnapshot,
  FirestoreError,
  Unsubscribe,
} from 'firebase/firestore';

import { db } from '../config/firebase';

import type {
  ShoppingItem,
  ShoppingItemDocument,
} from '../types/shoppingItem';

// Returns the shopping items collection for a specific user.
const getShoppingItemsCollection = (
  userId: string
): CollectionReference<DocumentData> => {
  return collection(
    db,
    'users',
    userId,
    'shoppingItems'
  );
};

// Validates data retrieved from Firestore.
const isShoppingItemDocument = (
  data: unknown
): data is ShoppingItemDocument => {
  if (typeof data !== 'object' || data === null) {
    return false;
  }

  const item: Record<string, unknown> =
    data as Record<string, unknown>;

  return (
    typeof item.name === 'string' &&
    item.name.trim().length > 0 &&
    item.name.length <= 100 &&
    typeof item.purchased === 'boolean' &&
    (
      item.createdAt instanceof Timestamp ||
      item.createdAt === null
    )
  );
};

// Converts a Firestore document into a shopping item.
const mapShoppingItem = (
  document: QueryDocumentSnapshot<DocumentData>
): ShoppingItem => {
  const data: unknown = document.data();

  if (!isShoppingItemDocument(data)) {
    throw new Error(
      `Invalid shopping item: ${document.id}`
    );
  }

  const item: ShoppingItem = {
    id: document.id,
    name: data.name,
    purchased: data.purchased,
    createdAt: data.createdAt,
  };

  return item;
};

// Listens for real-time changes to the user's shopping list.
export const subscribeToShoppingItems = (
  userId: string,
  onItemsChanged: (items: ShoppingItem[]) => void,
  onError: (error: Error) => void
): Unsubscribe => {
  const itemsCollection: CollectionReference<DocumentData> =
    getShoppingItemsCollection(userId);

  const itemsQuery: Query<DocumentData> = query(
    itemsCollection,
    orderBy('createdAt', 'desc')
  );

  const unsubscribe: Unsubscribe = onSnapshot(
    itemsQuery,

    (snapshot: QuerySnapshot<DocumentData>): void => {
      try {
        const items: ShoppingItem[] =
          snapshot.docs.map(
            (
              document: QueryDocumentSnapshot<DocumentData>
            ): ShoppingItem => {
              return mapShoppingItem(document);
            }
          );

        onItemsChanged(items);
      } catch (error: unknown) {
        if (error instanceof Error) {
          onError(error);
        } else {
          onError(
            new Error('Failed to process shopping items.')
          );
        }
      }
    },

    (error: FirestoreError): void => {
      onError(error);
    }
  );

  return unsubscribe;
};
