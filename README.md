# Thedal AI Next.js Console Scaffold

A premium, production-ready full-stack dashboard scaffold built with Next.js (App Router), Prisma ORM, PostgreSQL, and custom JWT authentication.

## 🚀 Features

*   **Next.js Frontend**: Powered by Tailwind CSS v4, styled with a modern dark theme, glassmorphism UI, custom gradients, and smooth hover animations.
*   **Secure Authentication**: Self-contained JWT login/register flow using secure `HTTP-only` cookies and Next.js middleware for route protection.
*   **Interactive Analytics Dashboard**: Beautiful charting panel powered by Recharts (displays Combined, Revenue, or Signup metrics).
*   **Containerized DB**: Pre-configured Docker Compose PostgreSQL setup.
*   **Prisma ORM Integration**: Single client database instance, structured models, migrations, and seed script for rapid mock-analytics loading.

---

## 📂 Directory Structure

```
├── prisma/
│   ├── migrations/         # Database migrations sql files
│   ├── schema.prisma       # Prisma DB schema definition (User & Metric)
│   └── seed.ts             # Seeding script with dummy dashboard metrics
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   ├── login/route.ts     # User login & JWT cookie setting
│   │   │   │   ├── logout/route.ts    # Clears secure JWT cookie
│   │   │   │   ├── me/route.ts        # Retrieve logged in user info
│   │   │   │   └── register/route.ts  # Sign up & password hashing
│   │   │   └── dashboard/
│   │   │       └── metrics/route.ts   # Fetch aggregated dashboard data
│   │   ├── auth/
│   │   │   └── page.tsx        # Responsive Login & Register UI
│   │   ├── dashboard/
│   │   │   └── page.tsx        # Dashboard dashboard & KPI Summary cards
│   │   ├── globals.css         # Modern styling & theme overrides
│   │   ├── layout.tsx          # App base configuration & SEO tags
│   │   └── page.tsx            # Redirection helper to /dashboard
│   ├── components/
│   │   └── MetricsChart.tsx    # Recharts responsive area chart client component
│   ├── lib/
│   │   ├── auth.ts             # Auth & JWT verification/decoding helpers
│   │   └── prisma.ts           # Prisma Client singleton
│   └── middleware.ts           # Route guard intercepting JWT tokens
├── .env                        # Local database URL
├── .env.local                  # Local environment values & secrets
├── docker-compose.yml          # Container configuration for PostgreSQL
└── package.json                # Project dependencies & seed configuration
```

---

## 🛠️ Getting Started Locally

### Prerequisites

*   **Node.js**: `v18.x` or later
*   **Docker Desktop**: Required to spin up the PostgreSQL database container

### Installation Steps

1.  **Clone / Download the Scaffold** into your desired workspace.

2.  **Install dependencies**:
    ```bash
    npm install
    ```

3.  **Start the PostgreSQL database container**:
    ```bash
    docker compose up -d
    ```
    *Note: The PostgreSQL instance maps to host port `5435` to avoid collisions with default local PostgreSQL server installations (port `5432`).*

4.  **Run migrations and seed the database**:
    ```bash
    npx prisma migrate dev --name init
    npx prisma db seed
    ```
    *This creates the database tables and populates them with a test user and 30 days of metric logs.*

5.  **Run the local development server**:
    ```bash
    npm run dev
    ```

6.  Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔑 Demo Access Credentials

To log into the dashboard immediately, use these credentials on the `/auth` page:

*   **Email**: `admin@example.com`
*   **Password**: `password123`

---

## 📦 Deployment Guidance

### Database Setup
For production deployments, replace the database URL in `.env` with your cloud database URI (e.g. AWS RDS, Supabase, Neon).

### Environment Configuration
Ensure the following variables are configured in your production hosting platform (e.g., Vercel, Railway, Render):
*   `DATABASE_URL`: Production PostgreSQL connection string.
*   `JWT_SECRET`: A long, randomly generated secret string.
*   `NODE_ENV`: Set to `production` (enables HTTP-only cookies to require HTTPS secure transmission).

### Building for Production
Verify and create the optimized production bundle with:
```bash
npm run build
npm start
```
