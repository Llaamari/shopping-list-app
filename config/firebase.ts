import {
  initializeApp,
  getApp,
  getApps,
} from 'firebase/app';

import type {
  FirebaseApp,
  FirebaseOptions,
} from 'firebase/app';

import {
  initializeAuth,
  getAuth,
  getReactNativePersistence,
} from 'firebase/auth';

import type { Auth } from 'firebase/auth';

import { getFirestore } from 'firebase/firestore';
import type { Firestore } from 'firebase/firestore';

import AsyncStorage from
  '@react-native-async-storage/async-storage';

// Validates a required environment variable.
const requireEnv = (
  value: string | undefined,
  name: string
): string => {
  if (value === undefined || value.trim().length === 0) {
    throw new Error(
      `Missing environment variable: ${name}`
    );
  }

  return value;
};

// Firebase project configuration.
const firebaseConfig: FirebaseOptions = {
  apiKey: requireEnv(
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    'EXPO_PUBLIC_FIREBASE_API_KEY'
  ),
  authDomain: requireEnv(
    process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN'
  ),
  projectId: requireEnv(
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    'EXPO_PUBLIC_FIREBASE_PROJECT_ID'
  ),
  storageBucket: requireEnv(
    process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET'
  ),
  messagingSenderId: requireEnv(
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID'
  ),
  appId: requireEnv(
    process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    'EXPO_PUBLIC_FIREBASE_APP_ID'
  ),
};

// Prevents duplicate Firebase app initialization.
const isAppInitialized: boolean =
  getApps().length > 0;

const app: FirebaseApp = isAppInitialized
  ? getApp()
  : initializeApp(firebaseConfig);

// Initializes authentication with persistent storage.
export const auth: Auth = isAppInitialized
  ? getAuth(app)
  : initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });

// Initializes the Cloud Firestore database.
export const db: Firestore = getFirestore(app);
