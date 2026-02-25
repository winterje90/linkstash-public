# LinkStash

Save LinkedIn posts and contacts with one right-click. Browse, search, and filter your collection from a clean dashboard — then chat with your saved content using AI-powered Q&A.

LinkStash is a self-hosted personal tool with three parts:

- **Chrome Extension** — right-click any LinkedIn post or profile to save it
- **Web Dashboard** — browse, search, filter, and edit your saved posts and contacts, plus a chat interface for RAG-powered Q&A over your collection
- **Backend** — Supabase (Postgres + pgvector) for storage and vector search, Claude for AI features, OpenAI for embeddings

## Prerequisites

Before you start, you'll need:

- [Node.js](https://nodejs.org/) 18 or later
- A [Supabase](https://supabase.com/) account (the `pgvector` extension is required — check your plan supports it)
- An [Anthropic API key](https://console.anthropic.com/) (for AI tagging and chat)
- An [OpenAI API key](https://platform.openai.com/) (for embeddings)
- Google Chrome

## Quick Start

```bash
# 1. Clone the repo
git clone https://github.com/winterje90/linkstash-public.git
cd linkstash-public

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env.local
# Open .env.local and fill in your keys (see "Database Setup" below for Supabase keys)

# 4. Set up the database (see "Database Setup" section below)

# 5. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see your dashboard.

Then [install the Chrome extension](#chrome-extension-setup) to start saving posts.

## Database Setup

1. Create a new project on [Supabase](https://supabase.com/dashboard)

2. In your Supabase project, go to the **SQL Editor** and enable the required extensions:

   ```sql
   create extension if not exists vector;
   create extension if not exists pg_trgm;
   ```

3. Run the migration files in order. Copy and paste each file's contents into the SQL Editor and run them:

   - `supabase/migrations/001_create_posts.sql` — creates the `posts` table and vector search function
   - `supabase/migrations/002_create_contacts.sql` — creates the `contacts` and `work_history` tables

4. Get your API keys from **Project Settings → API**:

   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY`

   Add these to your `.env.local` file.

## Chrome Extension Setup

1. Open Chrome and go to `chrome://extensions/`
2. Toggle **Developer mode** on (top-right corner)
3. Click **Load unpacked**
4. Select the `chrome-extension/` folder from this repo
5. Click the LinkStash extension icon in your toolbar, then go to **Options** (or right-click the icon → Options)
6. Configure:
   - **API URL** — `http://localhost:3000` for local dev, or your deployed URL
   - **API Key** — must match the `LINKSTASH_API_KEY` value in your `.env.local`

**Usage:** Navigate to any LinkedIn post or profile, right-click, and select "Save to LinkStash" (for posts) or "Save Person to LinkStash" (for profiles). A popup will appear where you can add notes before saving.

## Deploy to Vercel (Optional)

If you want to access LinkStash from anywhere (not just locally):

1. Push your repo to GitHub
2. Go to [Vercel](https://vercel.com/) and import the repository
3. Add all your environment variables from `.env.local` in the Vercel project settings
4. Deploy
5. Update the Chrome extension's Options page to point at your new Vercel URL

## Tech Stack

- **Framework:** Next.js 16 (App Router, React 19)
- **Styling:** Tailwind CSS 4
- **Database:** Supabase (Postgres + pgvector)
- **AI:** Claude (tagging, summaries, chat) + OpenAI (embeddings)
- **Extension:** Chrome Manifest V3

## Known Issues

- LinkedIn may change their DOM structure, which could break the extension's post/profile extraction. The extension uses `data-view-name` and `data-testid` attributes which are more stable than class names, but not guaranteed permanent.

## License

[MIT](LICENSE)
