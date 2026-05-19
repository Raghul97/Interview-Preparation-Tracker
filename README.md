# Let's Level Up

A personal interview preparation tracker. Track your progress across DSA, LLD, and HLD with a calendar-based schedule, confidence levels, notes, and resources per topic.

Data is stored in **Firebase Firestore** and the app is hosted on **GitHub Pages** — accessible from any device including phone.

---

## Features

- Combined calendar view with daily topics across all three sections
- Sections view: DSA, LLD, HLD — topics grouped by phase/bucket
- Phases view: browse all topics by phase across sections
- Dashboard with progress stats, streaks, and today's coverage
- Per-topic tracking:
  - Mark complete / incomplete
  - Confidence level: Low / Medium / High
  - Free-text notes
  - Multiple resources (title + optional URL)
- Google Sign-In — data scoped to your account, accessible anywhere
- Dark theme

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| Routing | React Router v6 (HashRouter) |
| Database | Firebase Firestore (free tier, never pauses) |
| Auth | Firebase Google Sign-In |
| Hosting | GitHub Pages (free) |
| Styling | Plain CSS with CSS variables |

---

## Project Structure

```
Interview Preparation Tracker/
├── .github/workflows/deploy.yml   # Auto-deploy to GitHub Pages on push to main
├── .gitignore
├── README.md
├── .env.example
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── firebase.js                # Firebase initialization
    ├── seedData.js                # All 289 topic definitions
    ├── main.jsx
    ├── App.jsx                    # Auth wrapper + routing
    ├── index.css
    ├── contexts/
    │   └── AuthContext.jsx        # Google Auth state
    ├── hooks/
    │   └── useApi.js              # Firestore data layer
    ├── components/
    │   ├── Sidebar.jsx
    │   ├── Calendar.jsx
    │   ├── DayPanel.jsx
    │   └── TopicCard.jsx
    └── pages/
        ├── Dashboard.jsx          # Stats + combined calendar
        ├── PhasesPage.jsx         # Topics grouped by phase across sections
        └── LoginPage.jsx
```

---

## Topic Coverage

| Section | Topics | Schedule |
|---|---|---|
| DSA | 141 | 3/day (~47 days) |
| LLD | 67 | 2/day (~34 days) |
| HLD | 81 | 2/day (~41 days) |
| **Total** | **289** | across 17 DSA + 11 LLD + 14 HLD phases |

---

## Setup

### Prerequisites

- Node.js 18+ — install via [Homebrew](https://brew.sh): `brew install node`
- A Firebase account — [console.firebase.google.com](https://console.firebase.google.com)
- A GitHub account

---

### 1. Clone and Install

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd "Interview Preparation Tracker"
npm install
```

---

### 2. Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Click **Add project** → name it (e.g., `interview-prep`) → **Create project**
3. Disable Google Analytics (not needed)

---

### 3. Enable Firestore

1. Go to **Build → Firestore Database** → **Create database**
2. Choose **Start in production mode** → pick a region (e.g., `us-east1`) → **Enable**
3. Go to the **Rules** tab and replace the content with:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth.uid == userId;
    }
  }
}
```

Click **Publish**.

---

### 4. Enable Google Sign-In

1. Go to **Build → Authentication** → **Get started**
2. Under **Sign-in providers**, click **Google** → enable it → **Save**

---

### 5. Get Firebase Config

1. Go to **Project settings** (gear icon) → **General**
2. Scroll to **Your apps** → click the **`</>`** (Web) icon
3. Register the app with any name → copy the `firebaseConfig` object shown

---

### 6. Configure Environment Variables

```bash
cp .env.example .env
```

Fill in `.env` with values from your Firebase config:

```env
VITE_FIREBASE_API_KEY=AIza...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abc123
VITE_BASE_URL=/
```

> `.env` is gitignored — your credentials are never committed.

---

### 7. Run Locally

```bash
npm run dev
```

Open [http://localhost:4000](http://localhost:4000).

Sign in with Google on the first load. All 289 topics are automatically seeded into Firestore — no manual step needed.

---

## Deploy to GitHub Pages

### Step 1 — Add Firebase Secrets to GitHub

The app reads Firebase credentials from environment variables at build time. Since `.env` is gitignored, you need to add each value as a GitHub Actions secret so the deploy workflow can access them.

1. Open your repository on GitHub
2. Go to **Settings** (top nav of the repo, not your profile)
3. In the left sidebar, click **Secrets and variables → Actions**
4. Click **New repository secret**
5. Add each of the following secrets one at a time — copy the values from your local `.env` file:

| Secret name | Where to find the value |
|---|---|
| `VITE_FIREBASE_API_KEY` | `.env` → `VITE_FIREBASE_API_KEY` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `.env` → `VITE_FIREBASE_AUTH_DOMAIN` |
| `VITE_FIREBASE_PROJECT_ID` | `.env` → `VITE_FIREBASE_PROJECT_ID` |
| `VITE_FIREBASE_STORAGE_BUCKET` | `.env` → `VITE_FIREBASE_STORAGE_BUCKET` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `.env` → `VITE_FIREBASE_MESSAGING_SENDER_ID` |
| `VITE_FIREBASE_APP_ID` | `.env` → `VITE_FIREBASE_APP_ID` |

> These secrets are injected into the Vite build by the workflow in `.github/workflows/deploy.yml`. They are never exposed in the built output or repository.

---

### Step 2 — Authorize GitHub Pages Domain in Firebase

In Firebase Console → **Authentication → Settings → Authorized domains**, click **Add domain** and add:

```
<your-username>.github.io
```

---

### Step 3 — Enable GitHub Pages

Go to your repo → **Settings → Pages** → under **Source**, select **GitHub Actions**.

---

### Step 4 — Push

```bash
git add .
git commit -m "initial commit"
git push origin main
```

The Actions workflow (`.github/workflows/deploy.yml`) builds and deploys automatically on every push to `main`.

Your app will be live at:

```
https://<your-username>.github.io/<your-repo-name>/
```

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start local dev server on port 4000 |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build locally |

---

## LLD Learning Flow

```mermaid
flowchart TD

A[OOP]
--> B[SOLID]
--> C[UML]
--> D[Patterns]
--> E[LLD Workflow]
--> F[Machine Coding Foundations]
--> G[Machine Coding Core Systems]
--> H[Machine Coding Advanced Systems]
--> I[Event Systems]
--> J[API Design]
--> K[Persistence]
--> L[Concurrency]
--> M[Concurrency Applied Systems]
--> N[Realtime & Monitoring]
--> O[Backend Workflows]
--> P[Amazon Systems]
```

## HLD Learning Flow

```mermaid
flowchart TD

A[Scalability]
--> B[CAP & Consistency]
--> C[Load Distribution]
--> D[SQL & NoSQL]
--> E[Storage Scaling]
--> F[Caching]
--> G[Messaging & Kafka]
--> H[Observability]
--> I[Networking]
--> J[Reliability]
--> K[Security]
--> L[AI & Agentic]
--> M[System Design Patterns]
--> N[Distributed Systems]
--> O[Microservices]
--> P[Recommendation Systems]
--> Q[Product Systems]
--> R[Amazon Systems]
--> S[Interview Execution]
```

## Notes

- **First load**: Firestore is seeded automatically on first sign-in with topics scheduled from today's date.
- **Free tier**: Firestore free tier — 50K reads/day, 20K writes/day, 1GB storage. This app uses a tiny fraction of that. The free tier never pauses (unlike Supabase).
- **Data ownership**: All data lives under `users/{your-uid}/topics` in Firestore. Only your Google account can access it.
- **Phone**: Open the GitHub Pages URL on any phone browser — no app install needed.
