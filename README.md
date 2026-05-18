# Tales of Mist

A production-grade web novel reading and publishing platform — Django REST + Next.js + PostgreSQL + Redis + Stripe + WebSockets.

## Stack

**Backend:** Python 3.12, Django 5.1, Django REST Framework, SimpleJWT, drf-spectacular, Channels, Celery, PostgreSQL 16, Redis 7
**Frontend:** Next.js 16 (App Router, Turbopack), TypeScript, Tailwind CSS, TanStack Query, Zustand, Axios, Framer Motion
**Infrastructure:** Docker, docker-compose, Stripe, Cloudinary, GitHub Actions

## Features

- Auth: register, login, JWT (access + rotating refresh), email verification, password reset
- Roles: reader, author, translator, moderator, admin
- Novels: CRUD with cover, genres, tags, status, premium flag, **PostgreSQL full-text search**
- Chapters: drafts/scheduled/published, premium gating, word-count, reading progress, bookmarks, history
- Community: nested comments, reviews with **automatic rating aggregation**, like-toggles
- Notifications: in-app + WebSocket fanout via Channels, Celery for async dispatch
- Payments: Stripe subscriptions, coin bundles, premium chapter unlock with idempotent transaction logging
- Admin: platform analytics, user management, ban/unban, novel feature/moderate, report resolution
- SEO: per-novel `generateMetadata`, dynamic sitemap, robots.txt
- Reader: dark/light, adjustable font, prev/next nav

## Local development

```bash
# 1. Start infra (PostgreSQL on :5433, Redis on :6380 to avoid conflict with anything local)
docker-compose up -d db redis

# 2. Backend
cd backend
python -m venv ../.venv && source ../.venv/Scripts/activate   # Windows
# OR: python -m venv ../.venv && source ../.venv/bin/activate # macOS/Linux
pip install -r requirements/development.txt
cp .env.example .env                                          # then edit
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver

# 3. Frontend (new terminal)
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

- Backend: http://localhost:8000
- Frontend: http://localhost:3000
- API docs: http://localhost:8000/api/schema/swagger-ui/
- Django admin: http://localhost:8000/tome-admin/

## Project structure

```
Tales-of-Mist/
├── backend/                    # Django REST API
│   ├── apps/
│   │   ├── common/             # BaseModel, exceptions, pagination, permissions
│   │   ├── users/              # Custom User, Profile, JWT auth
│   │   ├── novels/             # Genre, Tag, Novel + FTS
│   │   ├── chapters/           # Chapter, ReadingProgress, Bookmark, ReadingHistory
│   │   ├── comments/           # Nested comments + likes
│   │   ├── reviews/            # Reviews + rating aggregation
│   │   ├── payments/           # Plans, Subscriptions, Transactions, ChapterUnlock, Stripe
│   │   ├── notifications/      # Notification model + WebSocket consumer + Celery tasks
│   │   └── analytics/          # Admin endpoints
│   └── config/                 # Settings (base/dev/prod), URLs, ASGI, Celery
│
├── frontend/                   # Next.js 16 App Router
│   ├── app/
│   │   ├── (auth)/             # login, register, verify-email
│   │   ├── (main)/             # Public site: home, novels, search, rankings, bookmarks, pricing, account
│   │   ├── (dashboard)/        # Author dashboard
│   │   ├── admin/              # Admin dashboard
│   │   ├── sitemap.ts
│   │   └── robots.ts
│   ├── components/             # ui/, layout/, novel/, chapter/, comment/, common/
│   ├── services/               # API client + per-domain modules + JWT refresh
│   ├── store/                  # Zustand stores (auth, ui, reading)
│   ├── hooks/                  # useNotificationsSocket, etc.
│   └── types/                  # TypeScript types per domain
│
├── docker-compose.yml          # Dev infra
└── .github/workflows/          # CI pipelines
```

## Deployment

| Service | Where | Build |
|---------|-------|-------|
| Frontend | Vercel | Auto from `frontend/` |
| Backend  | Railway / Render / Fly.io | `backend/Dockerfile.prod` |
| Database | Neon / Supabase | Postgres 16 |
| Redis    | Upstash | Managed Redis 7 |
| Storage  | Cloudinary or AWS S3 | Set `CLOUDINARY_*` env vars |

Production-only env vars: `SENTRY_DSN`, `SECRET_KEY`, `STRIPE_*`, `DATABASE_URL`, `REDIS_URL`.

## Stripe webhook setup (local)

```bash
stripe listen --forward-to localhost:8000/api/v1/payments/webhooks/stripe/
```

Then put the `whsec_…` signing secret into `STRIPE_WEBHOOK_SECRET`.

## Testing

```bash
# Backend
cd backend && pytest --cov=apps

# Frontend
cd frontend && npx tsc --noEmit && npm run lint
```
