# FinCap — Personal Expense Tracker

A minimal, production-ready mobile expense tracker built with React Native (Expo) and Firebase.

## Features

- **Email/Password Authentication** with persistent sessions
- **Manual Expense Tracking** with categories (Food, Rent, Transport, Shopping, Other)
- **Spending Limits** (daily, weekly, monthly) with strict/warning modes
- **Limit Enforcement** — blocks or warns when limits are exceeded
- **Dashboard** — spending summary with progress bars
- **Email Notifications** — limit exceeded alerts and monthly congratulations via SendGrid

---

## Tech Stack

| Layer             | Technology                   |
|-------------------|------------------------------|
| Mobile Framework  | React Native + Expo (TypeScript) |
| Auth              | Firebase Authentication      |
| Database          | Cloud Firestore              |
| State Management  | Zustand                      |
| Cloud Functions   | Firebase Cloud Functions v2  |
| Email             | SendGrid                     |

---

## Project Structure

```
FinCap/
├── App.tsx                       # Entry point
├── src/
│   ├── config/
│   │   └── firebase.ts           # Firebase initialization
│   ├── stores/
│   │   ├── authStore.ts          # Auth state (Zustand)
│   │   ├── expenseStore.ts       # Expenses state (Zustand)
│   │   └── limitsStore.ts        # Limits state (Zustand)
│   ├── screens/
│   │   ├── LoginScreen.tsx
│   │   ├── RegisterScreen.tsx
│   │   ├── DashboardScreen.tsx
│   │   ├── AddExpenseScreen.tsx
│   │   ├── SetLimitsScreen.tsx
│   │   └── ProfileScreen.tsx
│   ├── navigation/
│   │   ├── RootNavigator.tsx     # Auth/App routing
│   │   ├── AuthNavigator.tsx     # Login/Register stack
│   │   └── AppNavigator.tsx      # Tab navigator (Dashboard, Limits, Profile)
│   ├── components/
│   │   └── ProgressBar.tsx       # Reusable progress bar
│   └── utils/
│       ├── types.ts              # TypeScript types & constants
│       ├── dateHelpers.ts        # Period start calculations
│       └── limitChecker.ts       # Limit enforcement logic
├── functions/
│   ├── src/
│   │   └── index.ts             # Cloud Functions (email notifications)
│   ├── package.json
│   └── tsconfig.json
├── firestore.rules               # Security rules
├── firebase.json                 # Firebase project config
└── README.md
```

---

## Setup Instructions

### 1. Prerequisites

- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- Firebase CLI: `npm install -g firebase-tools`
- A Firebase project created at [console.firebase.google.com](https://console.firebase.google.com)

### 2. Firebase Project Setup

1. **Create a Firebase project** in the Firebase Console.

2. **Enable Authentication:**
   - Go to **Authentication → Sign-in method**
   - Enable **Email/Password**

3. **Create Firestore Database:**
   - Go to **Firestore Database → Create database**
   - Start in **production mode**

4. **Get your Firebase config:**
   - Go to **Project Settings → General → Your apps → Web app**
   - Copy the config object

5. **Update Firebase config** in the app:
   - Open `src/config/firebase.ts`
   - Replace the placeholder values with your actual Firebase config

### 3. Install & Run the App

```bash
# Install dependencies
npm install

# Start the Expo development server
npx expo start
```

Then scan the QR code with Expo Go (Android) or Camera (iOS).

### 4. Deploy Firestore Security Rules

```bash
firebase login
firebase init  # Select your project
firebase deploy --only firestore:rules
```

### 5. Deploy Cloud Functions

```bash
# Install function dependencies
cd functions
npm install

# Set SendGrid environment variables
# Option A: Using Firebase environment config
firebase functions:secrets:set SENDGRID_API_KEY
firebase functions:secrets:set SENDGRID_FROM_EMAIL

# Deploy
npm run deploy
```

### 6. SendGrid Setup

1. Create a free account at [sendgrid.com](https://sendgrid.com)
2. Create an API key with **Mail Send** permission
3. Verify a sender email address
4. Set the API key and sender email as Firebase secrets (see step 5)

---

## Firestore Data Model

```
users/{userId}/
├── expenses/{expenseId}
│   ├── amount: number
│   ├── category: "Food" | "Rent" | "Transport" | "Shopping" | "Other"
│   ├── note: string
│   └── createdAt: number (Unix timestamp ms)
└── limits/config
    ├── dailyLimit: number | null
    ├── weeklyLimit: number | null
    ├── monthlyLimit: number | null
    └── strictMode: boolean
```

---

## Limit Enforcement Logic

When adding a new expense:

1. Calculate total spending for today, this week, and this month
2. Add the new expense amount to each total
3. Compare against active limits

| Strict Mode | Limit Exceeded | Behavior |
|-------------|---------------|----------|
| ON          | YES           | **Block** — expense is not saved, modal shown |
| OFF         | YES           | **Warn** — expense is saved, warning banner shown |
| Any         | NO            | Expense is saved normally |

---

## Cloud Functions

| Function | Trigger | Description |
|----------|---------|-------------|
| `onExpenseCreated` | Firestore document create | Sends warning email when a new expense causes any limit to be exceeded |
| `monthlyCongrats` | Scheduled (1st of month, 9 AM IST) | Sends congratulatory email to users who stayed within their monthly budget |

---

## License

MIT
