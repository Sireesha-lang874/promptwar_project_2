# ResQFlow AI — Autonomous Emergency Response & Humanitarian Logistics Swarm

ResQFlow AI is a full-stack disaster-response and humanitarian logistics platform built with **Next.js App Router (16.5)**, **TypeScript**, **Tailwind CSS**, **Supabase** (PostgreSQL, Auth, Realtime, Storage, Row Level Security), **Leaflet + OpenStreetMap + OSRM**, **Recharts**, and a **modular Multi-Agent AI Swarm**.

## Key Principles & Safety Guardrails

- **No Fake Auth or Hardcoded Credentials:** Live authentication, database persistence, and realtime require your Supabase Project URL and Publishable Key.
- **Explicit Demo Simulation Separation:** When Supabase is not connected (or Demo Simulation Mode is toggled), simulated scenarios carry visible `SIMULATED DEMO` badges and are never mixed silently with live data.
- **Deterministic Rules for Safety-Critical Decisions:** Request urgency scoring, duplicate detection, stock reservations (`SELECT ... FOR UPDATE`), and corridor hazard checks use transparent deterministic rules. High-risk routes and major allocations require explicit human dispatcher authorization.
- **Official Services Notice:** ResQFlow AI coordinates humanitarian logistics and is not a replacement for official emergency services (112 / 911).

## Setup Instructions

1. Copy `.env.example` to `.env.local` and fill in your Supabase credentials:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - Optional: `GEMINI_API_KEY` (server-side AI summaries & multilingual translation; deterministic rules fallback runs if unset)
2. Apply the SQL migrations in order inside your Supabase SQL Editor:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_policies.sql`
   - `supabase/migrations/0003_realtime_and_tracking.sql`
3. Install & run:
   ```bash
   npm install
   npm run dev
   ```

## Implemented Modules

- **Public Landing & Citizen Portal** (`/`, `/request`, `/track`, `/portal`) with English, Telugu (`తెలుగు`), and Hindi (`हिन्दी`), adjustable text sizing, high-contrast mode, and reduced-motion preferences.
- **Authentication & RBAC** (`/auth/login`, `/auth/register`, `/auth/callback`, `src/proxy.ts`) with strict database-level RLS (`citizen`, `volunteer`, `centre_manager`, `dispatcher`, `admin`).
- **Command Dashboard** (`/dashboard`) with KPIs, Recharts supply-demand analytics, Leaflet hazard/request map, and filters.
- **Fleet Management & Tracking** (`/fleet`), **Intelligent Route Planning** (`/routing`), **Supply Inventory & Allocation Engine** (`/inventory`), **AI Control Centre** (`/ai-control`), **Risk Alerts** (`/alerts`), **Volunteers** (`/volunteers`), **Relief Centres** (`/centres`), and **Delivery Lifecycle** (`/deliveries`).
