import type { Timestamp } from 'firebase/firestore';

// Represents a shopping item stored in Firestore.
export interface ShoppingItemDocument {
  name: string;
  purchased: boolean;
  createdAt: Timestamp | null;
}

// Represents a shopping item used in the application.
export interface ShoppingItem extends ShoppingItemDocument {
  id: string;
}

// Represents the data required to create a shopping item.
export interface NewShoppingItem {
  name: string;
}

// Represents the shopping list progress.
export interface ShoppingProgress {
  total: number;
  purchased: number;
  remaining: number;
  percentage: number;
}
