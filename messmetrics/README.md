# MessMetrics — Food Waste Tracker

A full-stack SaaS app for tracking and reducing food wastage in mess facilities (hostels, cafeterias, institutions).

**Stack:** Next.js 14 · Supabase · Chart.js · Claude AI · Tailwind CSS · TypeScript

---

## 🚀 Quick Setup (5 minutes)

### 1. Install dependencies
```bash
npm install
```

### 2. Create a Supabase project
1. Go to [supabase.com](https://supabase.com) → New Project
2. Once created, go to **Settings → API**
3. Copy your **Project URL** and **anon public** key

### 3. Set up environment variables
```bash
cp .env.local.example .env.local
```
Edit `.env.local` and fill in:
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhb...
SUPABASE_SERVICE_ROLE_KEY=eyJhb...   # optional, for admin tasks
ANTHROPIC_API_KEY=sk-ant-...          # for AI Insights feature
```

### 4. Run the database migration
1. In your Supabase dashboard → **SQL Editor**
2. Open and paste the contents of `supabase/migrations/001_initial.sql`
3. Click **Run**

### 5. Start the dev server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000)

---

## 📦 Deploy to Vercel

```bash
npm install -g vercel
vercel
```

Set the same environment variables in the Vercel dashboard under **Settings → Environment Variables**.

Or use the Vercel dashboard → Import Git Repo → Add env vars → Deploy.

---

## 🗂️ Project Structure

```
messmetrics/
├── app/
│   ├── auth/login/          # Login page
│   ├── auth/signup/         # Signup page
│   ├── dashboard/           # Overview with charts
│   ├── entry/               # Daily data entry form
│   ├── records/             # All records with filters
│   ├── analytics/           # Charts & trends
│   ├── insights/            # AI insights + Claude chat
│   ├── compare/             # Multi-mess comparison
│   ├── settings/            # Create/join messes
│   └── api/
│       ├── ai/              # Claude AI route
│       ├── entries/         # Entries API
│       └── messes/          # Messes API
├── components/
│   ├── layout/
│   │   ├── AppShell.tsx     # Main layout + context
│   │   └── Sidebar.tsx      # Navigation sidebar
│   └── ui/
│       ├── Card.tsx         # Card & MetricCard
│       ├── Badge.tsx        # Status badges
│       ├── Button.tsx       # Button component
│       ├── Toast.tsx        # Notification toast
│       └── EmptyState.tsx   # Empty state display
├── lib/
│   ├── supabase-client.ts   # Browser Supabase client
│   ├── supabase-server.ts   # Server Supabase client
│   └── utils.ts             # Helpers
├── types/index.ts            # TypeScript types
├── supabase/migrations/     # SQL schema
└── middleware.ts             # Auth middleware
```

---

## ✨ Features

| Feature | Description |
|---|---|
| Auth | Email/password signup & login via Supabase Auth |
| Multi-Mess | Create or join multiple messes; switch between them |
| Data Entry | Fast mobile-friendly form — date, people, items (cooked/wasted kg) |
| Records | Browse all entries with date filter and per-item progress bars |
| Analytics | Line, bar, and doughnut charts — trends, item comparisons |
| AI Insights | Rule-based engine + Claude AI chat for recommendations |
| Compare | Side-by-side waste % comparison across all your messes |
| Responsive | Mobile-first, works on all screen sizes |

---

## 🤖 AI Insights

Two modes:

1. **Rule-based** (no API key needed): Click "Generate" for automated analysis based on your data patterns
2. **Claude AI chat**: Ask natural language questions — requires `ANTHROPIC_API_KEY`

---

## 🛡️ Security

- Row Level Security (RLS) enabled on all Supabase tables
- Users can only see data for messes they've joined
- Auth protected by Next.js middleware
- Server-side Anthropic API key (never exposed to client)

---

## 📱 Mobile Usage

The app is fully responsive. On mobile:
- Sidebar slides in via hamburger menu
- Data entry form adapts to single column
- Charts and cards reflow to single column

---

## 🔧 Extending

- **Add meal types** (breakfast/lunch/dinner): add a `meal_type` column to `food_entries`
- **Export to CSV**: add an export button calling a `/api/export` route
- **Push notifications**: use Supabase Edge Functions + web push
- **Advanced AI**: replace rule engine with a trained model using historical data
