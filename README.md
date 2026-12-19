# Pet Horizon Frontend 🐾

Mobile frontend for **Pet Horizon**, built with **Expo (SDK 54)**, **React Native**, **Expo Router**, and **TypeScript**.

---

## 🛠️ Tech Stack

- **Framework:** Expo (`~54.0.36`) & React Native (`0.81.5`)
- **Routing:** Expo Router (`~6.0.24`)
- **Language:** TypeScript (`~5.9.2`)
- **State & Data:** Redux Toolkit (`@reduxjs/toolkit`), TanStack React Query (`@tanstack/react-query`), Apollo Client (`@apollo/client`)
- **Storage & Media:** `AsyncStorage`, `expo-secure-store`, `expo-file-system`, `expo-image`, `expo-image-picker`, `expo-image-manipulator`
- **Auth & Monetization:** `@react-native-google-signin/google-signin`, `expo-iap`
- **Notifications & Background:** `expo-notifications`, `expo-background-fetch`, `expo-task-manager`

---

## 📁 Project Structure

```text
PetHorizon_App/
├── app/                # Expo Router screens & layouts
├── assets/             # Images, fonts, and mascot assets
├── components/         # Reusable UI & feature components (e.g. journal, auth, ui)
├── constants/          # API endpoints, theme colors, spacing, and config
├── context/            # React Context providers
├── hooks/              # Custom hooks (e.g. useJournalEntries)
├── lib/                # Utilities (uploadUtils, syncQueue, api errors, logging, timezone)
├── plugins/            # Custom Expo config plugins
├── redux/              # Redux store, slices, and actions
├── scripts/            # PowerShell & Node build/utility scripts
├── services/           # API service modules (e.g. journal, image upload)
├── src/                # Additional app source modules
├── types/              # Shared TypeScript interfaces & types
├── android/            # Native Android project
├── app.json            # Expo app configuration
├── eas.json            # EAS Build profiles
└── package.json        # Dependencies & npm scripts
```

---

## 🚀 Getting Started

### 1. Clone the Repository
```bash
git clone git@github.com:ASAD346/Pet-Horizon-Frontend.git
cd Pet-Horizon-Frontend
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Setup
Copy `.env.example` to `.env` and fill in the required environment variables (API URL, Google Sign-In client IDs, invite host, etc.).

### 4. Run the App
```bash
npm start          # Start Expo dev server
npm run android    # Run on Android device/emulator
npm run ios        # Run on iOS simulator/device
npm run web        # Run in web browser
```

---

## 📜 Available Scripts

| Command | Description |
| --- | --- |
| `npm start` | Start Expo development server |
| `npm run android` | Build and run native Android app |
| `npm run ios` | Build and run native iOS app |
| `npm run web` | Start Expo web server |
| `npm run lint` | Run `expo lint` |
| `npm run build:apk` | EAS preview APK build |
| `npm run build:apk:prod` | EAS production APK build |
| `npm run build:apk:local` | Local preview APK build |
| `npm run build:aab:prod` | **EAS production AAB build (Play Store)** |
| `npm run build:aab:local` | **Local AAB build (`./scripts/build-android-aab.ps1`)** |
| `npm run build:release:local` | Local Android release build |
| `npm run google:sha1` | Print Google Sign-In SHA-1 fingerprint |
| `npm run google:sync-android` | Run `expo prebuild --platform android --no-install` |

---

## 🖼️ Image Compression & Offline Sync

- **Fast Native Compression (`lib/uploadUtils.ts`):** Images are compressed and downscaled off the JS thread via `expo-image-manipulator` (JPEG, `0.72` quality, max `1200px`) before upload.
- **Upload Timeout (`services/journal/uploadJournalImage.ts`):** Journal image uploads use a 25-second `AbortController` timeout so weak or dead connections fail fast instead of hanging.
- **Offline Sync Queue (`lib/syncQueue.ts`):** Failed network/timeout uploads are persisted in `AsyncStorage` (with compressed images saved in `Paths.document`) and automatically synced when connectivity returns.

---

## 🌿 Git Workflow

1. **Pull latest changes** before starting work:
   ```bash
   git pull origin main
   ```
2. **Create a feature branch** (never push directly to `main`):
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. **Commit & push** your changes:
   ```bash
   git status
   git add .
   git commit -m "Describe your changes clearly"
   git push -u origin feature/your-feature-name
   ```
4. **Open a Pull Request** into `main` on GitHub.
