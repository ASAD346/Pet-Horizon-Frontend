<div align="center">

# 🐾 Pet Horizon — Frontend App

**Your all-in-one companion app to track, manage, and share your pet's daily life.**

Built with **Expo (SDK 54)** · **React Native** · **Expo Router** · **TypeScript**

</div>

---

## ✨ What Pet Horizon Does (Core Features)

- **🏠 Dashboard & Daily Overview (`app/(tabs)`):**
  - View your pet's daily summary, upcoming tasks, and recent activity at a glance.
- **🐶 Pet Profiles (`app/pet`):**
  - Create and manage profiles for your pets, including photos, details, and permissions.
- **📓 Activity Journal & Photo Logging (`app/journal`):**
  - Log daily activities (walks, meals, general notes, etc.) on a date-by-date timeline.
  - Upload journal photos with **instant native JPEG compression** (`lib/uploadUtils.ts`) and **automatic offline background sync** (`lib/syncQueue.ts`) so photos never get lost on weak Wi-Fi or mobile data.
- **💰 Expense Tracking (`app/expense`):**
  - Track and manage pet-related expenses (vet visits, food, supplies, etc.).
- **👨‍👩‍👧‍👦 Family & Caregiver Sharing (`app/invite`, `app/join`):**
  - Invite family members or caregivers via shareable links/QR codes and manage who can view or update your pet's journal and tasks.
- **🔔 Notifications (`app/notifications.tsx`):**
  - Stay updated with push notifications and reminders for pet care.
- **🔐 Authentication & Profile (`app/auth`, `app/profile`):**
  - Sign in with Google (`@react-native-google-signin/google-signin`) or email, and manage your user profile and subscription/premium features (`expo-iap`).

---

## 🛠️ Tech Stack

| Category | Technologies |
| --- | --- |
| **Framework** | Expo (`~54.0.36`), React Native (`0.81.5`), Expo Router (`~6.0.24`) |
| **Language** | TypeScript (`~5.9.2`) |
| **State & Data** | Redux Toolkit, TanStack React Query, Apollo Client (GraphQL) |
| **Media & Storage** | `expo-image`, `expo-image-picker`, `expo-image-manipulator`, `expo-file-system`, `AsyncStorage`, `expo-secure-store` |
| **Auth & Payments** | Google Sign-In, `expo-iap` |
| **Background & Alerts** | `expo-notifications`, `expo-background-fetch`, `expo-task-manager` |

---

## 📁 Project Structure

```text
PetHorizon_App/
├── app/                # Expo Router screens (tabs, auth, pet, journal, expense, invite, join, profile)
├── assets/             # App icons, fonts, and mascot illustrations
├── components/         # Reusable UI & feature components (journal, auth, skeletons, modals)
├── constants/          # API endpoints, theme colors, spacing, and configuration
├── context/            # React Context providers
├── hooks/              # Custom React hooks (e.g. useJournalEntries)
├── lib/                # Core utilities (uploadUtils, syncQueue, API errors, logging, timezone)
├── plugins/            # Custom Expo config plugins
├── redux/              # Redux store, slices, and actions
├── scripts/            # PowerShell & Node scripts for Android builds & Google SHA-1
├── services/           # API service modules (journal API, image upload)
├── src/                # Additional app source modules
├── types/              # Shared TypeScript interfaces & types
├── android/            # Native Android project
├── app.json            # Expo app configuration
├── eas.json            # EAS Build profiles (preview, production)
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
Copy `.env.example` to `.env` and configure your environment variables (`EXPO_PUBLIC_API_URL`, Google Sign-In client IDs, `EXPO_PUBLIC_INVITE_WEB_HOST`, etc.).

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
