# Shopping List App

A mobile shopping list application built with React Native, Expo, TypeScript, and Firebase.

The application was developed as the eighth weekly assignment for the React Native course at Oulu University of Applied Sciences (Oamk).

## Features

- Add shopping items.
- Retrieve shopping items from Cloud Firestore in real time.
- Delete items with a confirmation dialog.
- Mark items as purchased or unpurchased.
- Display purchased and unpurchased items in separate sections.
- Track shopping progress with a progress bar and item statistics.
- Persist shopping items in Cloud Firestore.
- Automatically authenticate users with Firebase Anonymous Authentication.
- Maintain individual shopping lists for each authenticated user.
- Validate user input and handle errors.
- Display loading indicators during database operations.
- Support accessible controls and safe area layouts.

## Installation

### Prerequisites

- Node.js
- npm
- Expo Go or a compatible mobile emulator
- A Firebase project

### 1. Clone the repository

```bash
git clone https://github.com/Llaamari/shopping-list-app.git
cd shopping-list-app
```

### 2. Install dependencies

```bash
npm ci
```

### 3. Configure Firebase

Create a Firebase project and register a web application in the Firebase Console.

Enable the following Firebase services:

- Cloud Firestore
- Firebase Authentication with the Anonymous sign-in method

Publish the security rules provided in the `firestore.rules` file through the Firebase Console.

### 4. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a template.

```dotenv
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
```

Fill in the values using the Firebase web application configuration.

The `.env` file is excluded from version control. The `EXPO_PUBLIC_` variables are included in the client application and must not contain private server credentials.

### 5. Start the application

```bash
npx expo start
```

Scan the QR code using Expo Go or open the application in a compatible emulator.