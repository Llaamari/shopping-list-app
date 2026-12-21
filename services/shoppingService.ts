import {
  collection,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
  addDoc,
  serverTimestamp,
  doc,
  deleteDoc,
  updateDoc,
} from 'firebase/firestore';

import type {
  CollectionReference,
  DocumentData,
  Query,
  QuerySnapshot,
  QueryDocumentSnapshot,
  FirestoreError,
  Unsubscribe,
  FieldValue,
  DocumentReference,
} from 'firebase/firestore';

import { db } from '../config/firebase';

import type {
  ShoppingItem,
  ShoppingItemDocument,
  NewShoppingItem,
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

// Adds a new shopping item to Firestore.
export const addShoppingItem = async (
  userId: string,
  newItem: NewShoppingItem
): Promise<void> => {
  const name: string = newItem.name.trim();

  if (name.length === 0) {
    throw new Error('Item name cannot be empty.');
  }

  if (name.length > 100) {
    throw new Error(
      'Item name cannot exceed 100 characters.'
    );
  }

  const itemsCollection: CollectionReference<DocumentData> =
    getShoppingItemsCollection(userId);

  const itemData: {
    name: string;
    purchased: boolean;
    createdAt: FieldValue;
  } = {
    name: name,
    purchased: false,
    createdAt: serverTimestamp(),
  };

  const documentReference: DocumentReference<DocumentData> =
    await addDoc(itemsCollection, itemData);
};

// Deletes a shopping item from Firestore.
export const deleteShoppingItem = async (
  userId: string,
  itemId: string
): Promise<void> => {
  const itemsCollection: CollectionReference<DocumentData> =
    getShoppingItemsCollection(userId);

  const itemReference: DocumentReference<DocumentData> =
    doc(itemsCollection, itemId);

  await deleteDoc(itemReference);
};

// Updates the purchased status of a shopping item.
export const updateShoppingItemPurchased = async (
  userId: string,
  itemId: string,
  purchased: boolean
): Promise<void> => {
  const itemsCollection: CollectionReference<DocumentData> =
    getShoppingItemsCollection(userId);

  const itemReference: DocumentReference<DocumentData> =
    doc(itemsCollection, itemId);

  const updatedData: { purchased: boolean } = {
    purchased: purchased,
  };

  await updateDoc(itemReference, updatedData);
};
