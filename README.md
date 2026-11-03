# CivicTrack — Municipal Project, Vendor & Asset Monitoring Platform

CivicTrack is a professional, full-stack municipal infrastructure, contractor, vendor, and capital asset monitoring platform built for municipal administration, public works officials, and field engineering personnel.

---

## 1. Architecture & Technology Stack

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router, Route Handlers)
- **UI & Layout**: React 19, Tailwind CSS (Custom Light Theme), Lucide React
- **Data Visualizations**: Recharts (Project timeline completion bars, capital budget utilization distribution)
- **Database & Modeling**: MongoDB Atlas & Mongoose 9.x (cached connection pooling to prevent connection leaks during serverless hot-reloads)
- **Validation**: Zod (strict schema validation on both server and client)
- **Form Management**: React Hook Form with `@hookform/resolvers/zod`
- **Authentication**: Stateless, cryptographically signed expiring JWTs via `jose` stored in `HTTP-only`, `secure-in-production` cookies (`civictrack_session`)
- **Password Security**: Salted Bcrypt hashing (`bcryptjs`)
- **Role-Based Access Control (RBAC)**:
  - `ADMIN`: Full authority across municipal projects, user accounts, and soft deletion.
  - `OFFICIAL`: Project registration, scope edits, and contractor milestone oversight.
  - `FIELD_STAFF`: Read access to project assignments and field progress logging.
- **Testing**: Vitest with unit and integration test suites

---

## 2. Directory Structure

```
CivicTrack/
├── .env.example                  # Environment configuration template
├── .env.local                    # Local development configuration (git-ignored)
├── package.json                  # Scripts, dependencies, and configuration
├── tsconfig.json                 # Strict TypeScript configuration
├── tailwind.config.ts            # Municipal light theme palette configuration
├── src/
│   ├── app/
│   │   ├── layout.tsx            # Global metadata and root layout
│   │   ├── globals.css           # Light theme CSS design variables
│   │   ├── page.tsx              # Root redirect to /dashboard
│   │   ├── login/page.tsx        # Administrative sign-in with demo quick-fill
│   │   ├── dashboard/page.tsx    # Executive Dashboard with Recharts & KPI metrics
│   │   ├── projects/
│   │   │   ├── page.tsx          # Project Registry (Search, Filters, Pagination, Soft Deletion)
│   │   │   ├── new/page.tsx      # Municipal Project Registration Form
│   │   │   └── [id]/
│   │   │       ├── page.tsx      # Detailed Project Health, Tasks & Field Telemetry
│   │   │       └── edit/page.tsx # Project Parameter Update Form
│   │   ├── vendors/page.tsx      # Pre-qualified contractor directory
│   │   ├── tasks/page.tsx        # Milestone work assignments
│   │   ├── progress/page.tsx     # Field telemetry and progress auditing
│   │   ├── assets/page.tsx       # Municipal heavy equipment registry
│   │   ├── maintenance/page.tsx  # Preventive & emergency maintenance
│   │   ├── alerts/page.tsx       # Active municipal bottlenecks & risks
│   │   ├── reports/page.tsx      # Executive auditing & reporting
│   │   ├── settings/page.tsx     # System security & active session diagnostics
│   │   └── api/
│   │       ├── auth/
│   │       │   ├── login/route.ts   # Authenticates user, signs JWT, sets session cookie
│   │       │   ├── logout/route.ts  # Clears HTTP-only session cookie
│   │       │   └── me/route.ts      # Verifies active session
│   │       ├── projects/
│   │       │   ├── route.ts         # GET (filtered/paginated) & POST (create project)
│   │       │   └── [id]/route.ts    # GET (details), PATCH (edit), DELETE (soft delete)
│   │       ├── dashboard/route.ts   # MongoDB aggregations for executive analytics
│   │       ├── vendors/route.ts     # Pre-qualified vendors for assignment
│   │       └── officials/route.ts   # Responsible municipal officials
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx       # Collapsible navigation drawer
│   │   │   ├── Header.tsx        # Breadcrumbs, search, alerts, user profile & logout
│   │   │   └── DashboardShell.tsx# Responsive container layout
│   │   ├── dashboard/
│   │   │   ├── ProjectCompletionChart.tsx # Actual vs expected timeline Recharts
│   │   │   └── BudgetUtilizationChart.tsx # Category allocated vs spent Recharts
│   │   └── ui/
│   │       ├── Badge.tsx         # Status, Health, Priority badges
│   │       ├── Button.tsx        # Accessible button component with loading states
│   │       ├── Card.tsx          # Administrative card primitive
│   │       ├── EmptyState.tsx    # Empty state visual handler
│   │       ├── LoadingState.tsx  # Spinner and skeleton loaders
│   │       └── ProgressBar.tsx   # Progress bar with target benchmarks
│   ├── lib/
│   │   ├── db.ts                 # Cached Mongoose connection module
│   │   ├── utils.ts              # Currency & date formatters, cn helper
│   │   ├── calculations.ts       # Delay, expected timeline & health algorithms
│   │   ├── calculations.test.ts  # 14 unit tests for project calculations
│   │   ├── auth/
│   │   │   ├── session.ts        # Jose JWT signing, verification & cookie management
│   │   │   └── session.test.ts   # Tests for bcrypt hashing and JWT tokens
│   │   └── validations/
│   │       ├── auth.ts           # Login schema
│   │       ├── project.ts        # Zod schemas for project creation and editing
│   │       └── project.test.ts   # Tests for project validation & date boundary checks
│   ├── middleware.ts             # Edge route protection and unauthenticated redirect
│   ├── models/                   # Mongoose schemas & TypeScript interfaces
│   │   ├── User.ts               # Administrative & staff users
│   │   ├── Project.ts            # Core project model with soft-delete & demo flags
│   │   ├── Vendor.ts             # Qualified contractors
│   │   ├── Task.ts               # Work packages
│   │   ├── ProgressUpdate.ts     # Field progress observations
│   │   ├── Asset.ts              # Municipal assets
│   │   ├── Maintenance.ts        # Asset maintenance logs
│   │   ├── Alert.ts              # Project bottleneck alerts
│   │   └── index.ts              # Barrel export
│   └── types/
│       └── index.ts              # Strongly typed shared interfaces
└── scripts/
    └── seed.ts                   # Idempotent seeder with 5 demonstration projects
```

---

## 3. Environment Variables Configuration

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Configure the following required parameters:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `MONGODB_URI` | MongoDB Atlas cluster connection string | `mongodb+srv://user:pass@cluster0.mongodb.net/civictrack?retryWrites=true&w=majority` |
| `SESSION_SECRET` | Cryptographic secret for signing sessions (min 32 chars) | `your_super_secure_32_character_session_secret_key` |
| `ADMIN_EMAIL` | Initial municipal administrator email | `admin@civictrack.gov` |
| `ADMIN_PASSWORD` | Initial administrator seed password | `Admin@CivicTrack2026!` |

---

## 4. Database Setup & Seeding Demonstration Data

CivicTrack uses MongoDB Atlas (or a local MongoDB instance).

### Seeding Initial Records
Execute the automated seeder:
```bash
npm run seed
```

The idempotent seed script performs the following:
1. Provisions the root municipal admin (`admin@civictrack.gov`).
2. Provisions 3 demo departmental officials (Utilities, Sanitation, Civil Works) and 1 field inspector.
3. Provisions 5 qualified contractors (Apex Civic Infrastructure, AquaPure Utilities, CleanUrban Sanitation, LumenCity Lighting, EcoCycle Technologies).
4. Creates 5 realistic demonstration municipal projects with clear `DEMONSTRATION RECORD` indicators:
   - **Temporary Public Toilet Construction** (Sanitation, In Progress, 65% completion, on track)
   - **Road Repair and Infrastructure Overhaul** (Roads, In Progress, 28% completion, lagging timeline -> **At Risk / Delayed Alert**)
   - **Public Drinking Water Facilities & Filtration Kiosks** (Water, Planned, 0% completion)
   - **Event Lighting & Energy-Efficient Street Light Grid** (Lighting, Completed, 100% completion)
   - **Integrated Solid Waste Management & Composting Facility** (Waste Management, In Progress, 48% completion)
5. Attaches active critical alerts, milestone tasks, and field telemetry records.

---

## 5. Local Development Instructions

### Install Dependencies
```bash
npm install
```

### Run Automated Quality Pipeline
```bash
# Run unit and integration tests
npm run test

# Run strict TypeScript compiler verification
npm run typecheck

# Run Next.js ESLint verification
npm run lint

# Build production application
npm run build
```

### Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 6. Access Credentials

The login interface at `/login` provides 1-click credential population for testing all roles:

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@civictrack.gov` | `Admin@CivicTrack2026!` | Full project CRUD, soft deletion, system settings |
| **OFFICIAL** | `official.infrastructure@civictrack.gov` | `Official@Civic2026!` | Register projects, edit parameters, view contractors |
| **FIELD_STAFF** | `staff.zone1@civictrack.gov` | `Official@Civic2026!` | View assignments, log milestone progress updates |

---

## 7. Deployment Instructions (Vercel)

### Deploying to Vercel:
1. Push the code repository to GitHub, GitLab, or Bitbucket.
2. In the Vercel dashboard, click **"Add New Project"** and import the repository.
3. Under **Environment Variables**, configure:
   - `MONGODB_URI`: Your MongoDB Atlas production connection URI.
   - `SESSION_SECRET`: A secure production secret (e.g. generated via `openssl rand -hex 32`).
   - `ADMIN_EMAIL`: Production administrator email.
   - `ADMIN_PASSWORD`: Production administrator password.
4. Set Build Command to `npm run build` and Output Directory to `.next` (defaults).
5. Deploy. After deployment, run `npm run seed` once from your local CLI or a one-off build step to populate the initial database records.
