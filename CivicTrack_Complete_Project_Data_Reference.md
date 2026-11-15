# CivicTrack — Complete Project Data Reference

> **Document Type:** Operational Database & Software Specification Reference  
> **Target Audience:** Screen Recording Reference / Technical Demonstration  
> **Application Name:** CivicTrack (Municipal Infrastructure, Vendor & Asset Monitoring Platform)  
> **Repository:** `github.com/saichandrakiranuppalapati45b4/civictrack-`  
> **Production Deployment:** `https://civictrack-jade.vercel.app`  
> **Local Workspace Path:** `C:\projects\CivicTrack`  
> **Database Host:** MongoDB Atlas (`CivicTrack` Cluster)  
> **Inspection Timestamp:** November 7, 2026  

---

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [Application Modules](#2-application-modules)
3. [Demo User Data & Role-Based Access](#3-demo-user-data--role-based-access)
4. [Project Records (Demonstration & Live)](#4-project-records)
5. [Contractor and Vendor Records](#5-contractor-and-vendor-records)
6. [Asset & Maintenance Records](#6-asset--maintenance-records)
7. [Dashboard Data & Mathematical Calculations](#7-dashboard-data--mathematical-calculations)
8. [Alerts & Bottleneck Notifications](#8-alerts--bottleneck-notifications)
9. [Reports & Analytics Capabilities](#9-reports--analytics-capabilities)
10. [Technical Stack & Architecture](#10-technical-stack--architecture)
11. [Data Completeness & Collection Audit](#11-data-completeness--collection-audit)

---

## 1. Project Overview

### 1.1 Full Project Name
**CivicTrack — Digital Municipal Project, Vendor & Capital Asset Monitoring Platform**

### 1.2 Problem Statement
Municipal governments and public works departments struggle with fragmented, delayed, and uncoordinated infrastructure tracking:
- **Scattered Information:** Project parameters, contractor contracts, equipment inventories, and field photos are split across physical folders, paper binders, and disjointed messaging threads without a unified source of truth.
- **Late Delay Detection:** Municipal officials typically discover construction bottlenecks, utility clashes, or material shortages only after contractual deadlines expire.
- **No Asset Lifecycle History:** Public machinery and heavy equipment lack centralized preventive maintenance logs, triggering sudden breakdowns, emergency repair premiums, and duplicate capital expenditures.

### 1.3 Proposed Solution
CivicTrack delivers an enterprise-grade, full-stack municipal administration platform providing:
1. Centralized capital project registration with strict budget, timeline, and boundary validation.
2. Pre-qualified contractor and vendor directory with real-time performance ratings and license verification.
3. Automated mathematical health calculations that dynamically compute expected progress and flag overdue or lagging projects (>10% behind timeline).
4. Field telemetry and inspection updates with milestone completion percentages.
5. Critical risk escalation centers connecting contractors, municipal officials, and executive administrators.

### 1.4 Main Objectives
- **Accountability:** Track allocated versus actual spent capital budgets independently across municipal sectors.
- **Early Intervention:** Calculate expected timeline progress automatically using daily interpolation `((Today - Start) / (Deadline - Start) * 100)` to expose bottlenecks before completion dates.
- **Data Integrity:** Prevent accidental data loss via soft deletion (`isDeleted: true`), server-side Zod validation, and cryptographically signed JWT sessions.
- **Role Differentiation:** Provide tailor-made workflows for Executive Leadership (`ADMIN`), Departmental Engineers (`OFFICIAL`), and On-Site Inspectors (`FIELD_STAFF`).

### 1.5 Target Users
| User Group | Typical Titles | Key Responsibilities in CivicTrack |
| :--- | :--- | :--- |
| **Executive Leadership** | Municipal Commissioner, City Manager, Mayor's Office | Portfolio budget oversight, city-wide KPI monitoring, project approval, soft-delete authorization |
| **Departmental Officials** | Chief Civil Engineer, Director of Utilities, Sanitation Head | Project registration, scope definition, contractor assignment, milestone schedule adjustments |
| **Field Inspection Staff** | Site Inspector, Zone Officer, Quality Assurance Engineer | Submitting on-site progress percentages, logging construction notes, reporting field bottlenecks |
| **Contractors & Vendors** | General Contractors, Specialized Engineering Firms | Reviewing contractual obligations, tracking project milestone schedules, maintaining active license status |

### 1.6 Real-World Municipal Use Cases
1. **Public Sanitation Deployment:** Fast-track installation of modular public toilet units before major civic events, monitoring plumbing inspections and greywater connections.
2. **Arterial Road Rehabilitation:** Resurfacing expressways, coordinating stormwater drainage, and handling emergency subsurface utility discrepancies (e.g., uncharted high-voltage conduits).
3. **Public Water Facilities:** Constructing solar-powered reverse osmosis drinking water kiosks across residential wards.
4. **Energy-Efficient Street Lighting:** Converting legacy sodium lamps to automated smart LED grids with scheduled event rigging along ceremonial avenues.
5. **Municipal Solid Waste Processing:** Building decentralized organic waste composting plants with mechanical shredding and windrow aeration.

---

## 2. Application Modules

### 2.1 Navigation Structure (Sidebar Hierarchy)
The application organizes all functional modules into four distinct municipal operational tiers:

```
CivicTrack Navigation
├── Core Oversight
│   ├── Executive Dashboard       (/dashboard)
│   └── Capital Projects          (/projects)
├── Field Operations
│   ├── Work Packages & Tasks     (/tasks)
│   └── Progress Monitoring       (/progress)
├── Resources & Assets
│   ├── Contractors & Vendors     (/vendors)
│   ├── Municipal Assets          (/assets)
│   └── Equipment Maintenance     (/maintenance)
└── Governance & Safety
    ├── Alerts & Risk Flags       (/alerts) [Live Badge]
    ├── Audit Reports             (/reports)
    └── System Settings           (/settings)
```

---

### 2.2 Detailed Module Specifications

#### Module A: Executive Dashboard (`/dashboard`)
- **Purpose:** Primary executive overview delivering real-time aggregated metrics across the municipal infrastructure portfolio.
- **Available Fields & Visuals:**
  - 6 Top-Level KPI Summary Cards: Total Projects, Active Projects, Completed Projects, Delayed/Risk Projects, Total Allocated Budget (with Total Spent), Average Portfolio Progress.
  - Recharts Chart 1: *Project Completion: Actual vs Expected* (Dual-bar comparison per project).
  - Recharts Chart 2: *Capital Budget Utilization by Category* (Allocated vs Spent bar chart grouped by sector).
  - Status Breakdown Bar: Counts and percentages across `PLANNED`, `IN_PROGRESS`, `ON_HOLD`, `COMPLETED`, `DELAYED`.
  - Recent Municipal Projects Table: Project name, ward location, status badge, dual progress bar, allocated budget, deadline date, direct link.
  - Upcoming Milestones Panel: Projects due in the next 30–45 days with remaining days countdown and urgency indicators.
  - Critical Alerts & Interventions Feed: Active bottlenecks requiring inter-agency action.
  - Recent Field Telemetry Feed: Latest observation notes, submitted percentages, inspector names, and timestamps.
- **Supported Operations:** Real-time data aggregation via `GET /api/dashboard`, refresh on retry, interactive link routing, empty-state detection (`data.isEmpty`).
- **Implementation Status:** **Fully Delivered & Production-Active (Phase 1).**

#### Module B: Capital Projects Registry (`/projects`)
- **Purpose:** Central tabular registry of all municipal capital works with comprehensive filtering, search, sorting, and lifecycle management.
- **Available Fields:** Project Name, Infrastructure Category, Ward/Address Location, Priority (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), Status (`PLANNED`, `IN_PROGRESS`, `ON_HOLD`, `COMPLETED`, `DELAYED`), Actual Progress vs Expected Progress, Allocated Budget, Spent Budget, Deadline, Assigned Contractor, Responsible Official.
- **Supported Operations:**
  - Full-text search across name, location, and description.
  - Category filtering (`ROAD_INFRASTRUCTURE`, `WATER_FACILITIES`, `SANITATION`, `LIGHTING`, `WASTE_MANAGEMENT`, `PUBLIC_BUILDINGS`, `OTHER`).
  - Status filtering (`PLANNED`, `IN_PROGRESS`, `ON_HOLD`, `COMPLETED`, `DELAYED`).
  - Server-side sorting by `deadline`, `startDate`, `name`, `allocatedBudget`, `completionPercentage`, `createdAt`.
  - Server-side pagination with dynamic page size and total record counts.
  - Soft Deletion: Dedicated modal confirmation restricting project removal to `ADMIN` users (`isDeleted: true`, recording timestamp and admin ID).
- **Implementation Status:** **Fully Delivered & Production-Active (Phase 1).**

#### Module C: Project Registration Form (`/projects/new`)
- **Purpose:** Multi-section validated form for provisioning new municipal infrastructure projects.
- **Available Form Sections & Fields:**
  1. *General Project Details:* Project Title (min 3 chars), Scope Description (min 10 chars), Category (dropdown), Priority (dropdown).
  2. *Location & Coordinates:* Physical Address/Ward (min 2 chars), Latitude (-90 to 90), Longitude (-180 to 180).
  3. *Timeline & Capital Budget:* Start Date, Deadline Date (enforced `deadline >= startDate`), Allocated Budget (positive integer), Initial Spent Budget (defaults to 0).
  4. *Administration & Vendor Assignment:* Responsible Municipal Official (populated dynamically from `/api/officials`), Assigned Vendor (populated dynamically from `/api/vendors`), Initial Status (defaults to `PLANNED`), Initial Progress % (defaults to 0).
- **Supported Operations:** Client-side React Hook Form + Zod schema validation, server-side payload validation, automated Mongoose document creation with relational ObjectId mapping.
- **Implementation Status:** **Fully Delivered & Production-Active (Phase 1).**

#### Module D: Project Details & Health View (`/projects/[id]`)
- **Purpose:** 360-degree audit dossier for a single capital infrastructure project.
- **Available Views:**
  - Header: Title, Category badge, Priority badge, Status badge, Real-time Health badge (`ON_TRACK`, `AT_RISK`, `OVERDUE`, `COMPLETED`).
  - Core Metric Grid: Budget Utilization (`Spent / Allocated %`), Remaining Timeline Days (or days overdue), Expected Benchmark %, Actual Field Progress %.
  - Description & Scope of Work container.
  - Ward Location & GPS Coordinates container.
  - Responsible Official dossier card (Name, Department, Official Email).
  - Assigned Contractor dossier card (Name, Contact Person, Phone, Email, Rating).
  - Milestone Tasks list (`ITask` sub-documents).
  - Field Telemetry & Progress Observations feed (`IProgressUpdate` sub-documents).
  - Linked Bottleneck Alerts feed (`IAlert` sub-documents).
- **Supported Operations:**
  - Progress Update Modal: Field staff and officials can update completion percentage and log progress notes directly (`PATCH /api/projects/[id]`), automatically appending to telemetry.
  - Edit Scope navigation (`/projects/[id]/edit`).
  - Soft Delete modal trigger (for `ADMIN`).
- **Implementation Status:** **Fully Delivered & Production-Active (Phase 1).**

#### Module E: Project Parameter Update Form (`/projects/[id]/edit`)
- **Purpose:** Administrative interface to modify existing project parameters, fiscal allocations, or vendor re-assignments.
- **Available Fields:** All fields from registration, pre-populated with existing database values.
- **Supported Operations:** Partial updates via `PATCH /api/projects/[id]`, automatic audit logging of percentage updates.
- **Implementation Status:** **Fully Delivered & Production-Active (Phase 1).**

#### Module F: Contractors & Vendors Directory (`/vendors`)
- **Purpose:** Public and administrative directory of pre-qualified municipal engineering contractors and specialized suppliers.
- **Available Fields:** Vendor Name, License Number, Specialty Category, Primary Contact Person, Official Email, Phone Number, Civic Performance Rating (0.0 to 5.0 scale), Active Status Badge.
- **Supported Operations:** Reading active qualified vendors from `/api/vendors`, card-based layout with contact links (`mailto:`, `tel:`).
- **Implementation Status:** **Fully Delivered (Read-Only Directory in Phase 1; Vendor Self-Service Registration in Phase 2).**

#### Module G: Work Packages & Tasks (`/tasks`)
- **Purpose:** High-level overview of milestone tasks and field work packages.
- **Current Architecture:** Milestone tasks are modelled in `Task.ts` and managed directly inside each project's details page (`/projects/[id]`). The standalone `/tasks` route features an informational notice directing users to the project-level task tables.
- **Implementation Status:** **Project-level tasks active; Global cross-project Kanban board scheduled for Phase 2.**

#### Module H: Progress Monitoring & Telemetry (`/progress`)
- **Purpose:** Global field observation feed and telemetry audit trail.
- **Current Architecture:** Field updates are actively recorded via the project details page (`/projects/[id]`) and displayed on the Executive Dashboard. The standalone `/progress` route contains an informational routing card.
- **Implementation Status:** **Project-level and Dashboard feeds active; Global media gallery scheduled for Phase 2.**

#### Module I: Municipal Assets Registry (`/assets`)
- **Purpose:** Inventory registry of municipal heavy machinery, pumps, generators, and testing equipment.
- **Current Architecture:** Modelled with Mongoose schema (`Asset.ts`) with tag, category, location, purchase date, asset value, and operational status (`OPERATIONAL`, `NEEDS_REPAIR`, `DECOMMISSIONED`).
- **Implementation Status:** **Database Schema Complete; Dedicated UI view scheduled for Phase 2.**

#### Module J: Equipment Maintenance (`/maintenance`)
- **Purpose:** Preventive and emergency equipment servicing logs.
- **Current Architecture:** Modelled with Mongoose schema (`Maintenance.ts`) linked to `Asset`, capturing service type (`SCHEDULED`, `EMERGENCY`, `INSPECTION`), cost, scheduled date, and completion status.
- **Implementation Status:** **Database Schema Complete; Dedicated UI view scheduled for Phase 2.**

#### Module K: Alerts & Risk Flags (`/alerts`)
- **Purpose:** Inter-agency escalation registry displaying unresolved civic construction bottlenecks.
- **Available Fields:** Alert Title, Severity Badge (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), Message Description, Timestamp, Linked Project Name, Direct navigation link to the affected project dossier.
- **Supported Operations:** Querying non-resolved alerts via `/api/dashboard`, filtering by severity.
- **Implementation Status:** **Fully Delivered & Production-Active (Phase 1).**

#### Module L: Audit Reports (`/reports`)
- **Purpose:** Executive compliance, budget variance, and contractor SLA reporting.
- **Current Architecture:** Real-time visual reporting is rendered via the Executive Dashboard Recharts graphs and tabular project dossiers.
- **Implementation Status:** **Real-time dashboard reporting active; PDF/Excel batch export scheduled for Phase 2.**

#### Module M: System & Security Settings (`/settings`)
- **Purpose:** Diagnostic view of the active user session, token privileges, and role permissions.
- **Available Fields:** Authenticated User Name, Municipal Email, Access Role Badge, Assigned Department, Session Type.
- **Supported Operations:** Querying `/api/auth/me`, active session verification.
- **Implementation Status:** **Fully Delivered & Production-Active (Phase 1).**

#### Module N: Authentication & Administrative Sign-In (`/login`)
- **Purpose:** Secure entry portal enforcing Role-Based Access Control (RBAC).
- **Available Fields:** Municipal Email input, Password input, Sign-In button with loading state, 1-Click Demonstration Quick-Fill Account selector.
- **Supported Operations:** `POST /api/auth/login`, bcrypt password verification, signed JWT issuance, secure HTTP-only cookie dispatch, automatic redirection to dashboard or requested callback URL.
- **Implementation Status:** **Fully Delivered & Production-Active (Phase 1).**

---

## 3. Demo User Data & Role-Based Access

CivicTrack defines three strict hierarchical user roles in `src/models/User.ts`. Passwords are encrypted using salted `bcryptjs` (salt rounds: 10) and are **never** stored or returned in plain text.

### 3.1 Provisioned User Accounts

| Full Name | Municipal Email | Role | Department | Account Status | Source Script / Environment |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Municipal System Administrator** | `admin@civictrack.gov` | `ADMIN` | Executive Municipal Administration | Active (`isActive: true`) | `scripts/seed-users.ts` & `scripts/seed.ts` |
| **John Vance** | `official.infrastructure@civictrack.gov` | `OFFICIAL` | Civil Roads & Bridges | Active (`isActive: true`) | `scripts/seed-users.ts` & `scripts/seed.ts` |
| **Sarah Jenkins** | `staff.zone1@civictrack.gov` | `FIELD_STAFF` | Municipal Field Inspection Unit | Active (`isActive: true`) | `scripts/seed-users.ts` & `scripts/seed.ts` |
| **Marcus Chen** | `official.utilities@civictrack.gov` | `OFFICIAL` | Water & Energy Utilities | Active (`isActive: true`) | `scripts/seed.ts` (Full Seeder) |
| **Elena Rostova** | `official.sanitation@civictrack.gov` | `OFFICIAL` | Health & Public Sanitation | Active (`isActive: true`) | `scripts/seed.ts` (Full Seeder) |

> **Note on Login Credentials for Screen Recording:**  
> On the login page (`/login`), click any account inside the **Demonstration Accounts** card at the bottom of the form. It will automatically populate the email and correct demonstration password into the form inputs for immediate 1-click sign in.

---

### 3.2 Role-Based Access Control (RBAC) Permission Matrix

| Feature / Operation | `ADMIN` | `OFFICIAL` | `FIELD_STAFF` | Enforced Location |
| :--- | :---: | :---: | :---: | :--- |
| **Access Executive Dashboard** | Yes | Yes | Yes | `requireAuth()` in `/api/dashboard` |
| **View Capital Projects Registry** | Yes | Yes | Yes | `requireAuth()` in `/api/projects` |
| **View Project Details & Telemetry** | Yes | Yes | Yes | `requireAuth()` in `/api/projects/[id]` |
| **Register New Municipal Project** | **Yes** | **Yes** | No | `requireAuth(["ADMIN", "OFFICIAL"])` in `POST /api/projects` |
| **Edit Project Parameters & Scope** | **Yes** | **Yes** | No | `requireAuth(["ADMIN", "OFFICIAL"])` in `PATCH /api/projects/[id]` |
| **Submit Field Progress % & Notes** | **Yes** | **Yes** | **Yes** | `PATCH /api/projects/[id]` progress modal |
| **Soft Delete Project** | **Yes** | No | No | `requireAuth(["ADMIN"])` in `DELETE /api/projects/[id]` |
| **Access System Settings** | Yes | Yes | Yes | Edge Middleware & `/api/auth/me` |
| **View Qualified Vendors Directory** | Yes | Yes | Yes | `requireAuth()` in `/api/vendors` |

---

## 4. Project Records

CivicTrack includes two sets of records: the **5 Core Demonstration Projects** defined in the seeder (`scripts/seed.ts`) and any **Live Production Records** created directly via the application UI on the live Vercel deployment.

---

### 4.1 Seeded Demonstration Projects (`scripts/seed.ts`)

#### Project 1: Temporary Public Toilet Construction
- **Project Name:** `[DEMO] Temporary Public Toilet Construction - Central Commercial Ward`
- **Category:** `SANITATION`
- **Department:** Health & Public Sanitation
- **Location:** Commercial Market Square, Central Ward, Sector 4
- **Coordinates:** Latitude: `40.7128`, Longitude: `-74.0060`
- **Allocated Budget:** `$180,000`
- **Spent Budget:** `$115,000` (Utilization: `63.9%`)
- **Timeline:** Start Date: `2026-08-01` | Deadline: `2026-12-15`
- **Assigned Contractor:** CleanUrban Sanitation Solutions
- **Responsible Official:** Elena Rostova (`official.sanitation@civictrack.gov`)
- **Status:** `IN_PROGRESS`
- **Priority:** `HIGH`
- **Actual Completion:** `65%`
- **Health Analysis:** **ON TRACK** (Actual progress matches expected timeline benchmarks; plumbing manifold and code inspections passed).
- **Scope Description:** Installation of 8 prefabricated, water-efficient public sanitation units with automated sensor flushes, accessible ramps, and greywater recycling for high-density pedestrian zone.

---

#### Project 2: Road Repair and Infrastructure Overhaul
- **Project Name:** `[DEMO] Road Repair and Infrastructure Overhaul - Zone 3 Arterial`
- **Category:** `ROAD_INFRASTRUCTURE`
- **Department:** Civil Roads & Bridges
- **Location:** North-South Expressway Corridor, Mile 14 to 18
- **Coordinates:** Latitude: `40.7282`, Longitude: `-73.9942`
- **Allocated Budget:** `$950,000`
- **Spent Budget:** `$420,000` (Utilization: `44.2%`)
- **Timeline:** Start Date: `2026-04-01` | Deadline: `2026-11-20`
- **Assigned Contractor:** Apex Civic Infrastructure Ltd.
- **Responsible Official:** John Vance (`official.infrastructure@civictrack.gov`)
- **Status:** `IN_PROGRESS`
- **Priority:** `URGENT`
- **Actual Completion:** `28%`
- **Health Analysis:** **AT RISK / OVERDUE ALERT** (Expected timeline progress is ~90%+; actual progress of 28% represents a massive >60% lag due to underground utility clashes. Triggers critical alert).
- **Scope Description:** Major roadway resurfacing, stormwater drainage reinforcement, and concrete curb restoration along 4.8 km of critical arterial transit route.

---

#### Project 3: Public Drinking Water Facilities & Filtration Kiosks
- **Project Name:** `[DEMO] Public Drinking Water Facilities & Filtration Kiosks`
- **Category:** `WATER_FACILITIES`
- **Department:** Water & Energy Utilities
- **Location:** North Residential Sector, Community Park & School Clusters
- **Coordinates:** Latitude: `40.7484`, Longitude: `-73.9857`
- **Allocated Budget:** `$320,000`
- **Spent Budget:** `$15,000` (Utilization: `4.7%`)
- **Timeline:** Start Date: `2026-11-15` | Deadline: `2027-04-30`
- **Assigned Contractor:** AquaPure Municipal Utilities Inc.
- **Responsible Official:** Marcus Chen (`official.utilities@civictrack.gov`)
- **Status:** `PLANNED`
- **Priority:** `MEDIUM`
- **Actual Completion:** `0%`
- **Health Analysis:** **ON TRACK** (Project has not yet reached start date; scheduled for upcoming fiscal cycle).
- **Scope Description:** Construction of 6 solar-powered public drinking water kiosks featuring multi-stage reverse osmosis filtration and real-time TDS purity telemetry.

---

#### Project 4: Event Lighting & Energy-Efficient Street Light Grid
- **Project Name:** `[DEMO] Event Lighting & Energy-Efficient Street Light Grid`
- **Category:** `LIGHTING`
- **Department:** Water & Energy Utilities
- **Location:** Civic Center Plaza & Memorial Boulevard
- **Coordinates:** Latitude: `40.7589`, Longitude: `-73.9851`
- **Allocated Budget:** `$140,000`
- **Spent Budget:** `$138,500` (Utilization: `98.9%`)
- **Timeline:** Start Date: `2026-06-01` | Deadline: `2026-10-15`
- **Assigned Contractor:** LumenCity Public Lighting & Grid
- **Responsible Official:** Marcus Chen (`official.utilities@civictrack.gov`)
- **Status:** `COMPLETED`
- **Priority:** `MEDIUM`
- **Actual Completion:** `100%`
- **Health Analysis:** **COMPLETED** (Work delivered in full, inspected, closed, and under budget).
- **Scope Description:** Deployment of 350 smart LED street luminaires with automated dimming sensors and event illumination rigging along civic parade avenue.

---

#### Project 5: Integrated Solid Waste Management & Composting Facility
- **Project Name:** `[DEMO] Integrated Solid Waste Management & Composting Facility`
- **Category:** `WASTE_MANAGEMENT`
- **Department:** Health & Public Sanitation
- **Location:** Industrial District West, Eco-Park Section B
- **Coordinates:** Latitude: `40.7028`, Longitude: `-74.0160`
- **Allocated Budget:** `$1,250,000`
- **Spent Budget:** `$580,000` (Utilization: `46.4%`)
- **Timeline:** Start Date: `2026-02-15` | Deadline: `2026-12-30`
- **Assigned Contractor:** EcoCycle Solid Waste Technologies
- **Responsible Official:** Elena Rostova (`official.sanitation@civictrack.gov`)
- **Status:** `IN_PROGRESS`
- **Priority:** `HIGH`
- **Actual Completion:** `48%`
- **Health Analysis:** **ON TRACK** (Operating within acceptable ±10% margin of timeline benchmarks).
- **Scope Description:** Engineering and construction of municipal organic waste sorting, automated shredding, and aerobic windrow composting facility capable of 50 tons/day.

---

### 4.2 Live Production Record (Verified on `civictrack-jade.vercel.app`)
The live deployment currently reflects the following initial project record registered during deployment testing:

- **Project Name:** `project test`
- **Category:** `ROAD_INFRASTRUCTURE`
- **Department / Creator:** Municipal System Administrator
- **Location:** Sector 4 Commercial Zone, Ward 12
- **Allocated Budget:** `$10,000`
- **Spent Budget:** `$0` (Utilization: `0.0%`)
- **Timeline:** Start Date: Current Period | Deadline: Extended Period
- **Status:** `PLANNED`
- **Priority:** `MEDIUM`
- **Actual Completion:** `0%`
- **Health Analysis:** **ON TRACK** (Initial baseline project).

---

## 5. Contractor and Vendor Records

All five demonstration vendors are defined in `scripts/seed.ts` and modelled in `src/models/Vendor.ts`.

| Vendor Legal Entity | Contact Person | Business Email | Phone Number | Municipal License # | Core Specialty Category | Civic Rating | Status | Associated Projects |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| **Apex Civic Infrastructure Ltd.** | David Miller | `contracts@apexcivic.com` | `+1 (555) 019-2831` | `LIC-CIV-2024-8841` | Road & Heavy Infrastructure | 4.8 / 5.0 | `ACTIVE` | Road Repair & Arterial Overhaul |
| **AquaPure Municipal Utilities Inc.** | Rachel Adams | `projects@aquapureutil.com` | `+1 (555) 019-3329` | `LIC-WTR-2023-1102` | Water Treatment & Distribution | 4.9 / 5.0 | `ACTIVE` | Public Drinking Water Filtration Kiosks |
| **CleanUrban Sanitation Solutions** | Tariq Mansoor | `bids@cleanurbansolutions.org` | `+1 (555) 019-9041` | `LIC-SAN-2025-4921` | Public Sanitation & Modular Units | 4.6 / 5.0 | `ACTIVE` | Temporary Public Toilet Construction |
| **LumenCity Public Lighting & Grid** | Grace Hooper | `support@lumencity.net` | `+1 (555) 019-7612` | `LIC-ELE-2022-7719` | Street Lighting & Electrical | 4.7 / 5.0 | `ACTIVE` | Event Lighting & Smart LED Grid |
| **EcoCycle Solid Waste Technologies** | Arthur Pendelton | `ops@ecocyclewaste.com` | `+1 (555) 019-5510` | `LIC-WST-2024-3019` | Waste Processing & Materials Recovery | 4.5 / 5.0 | `ACTIVE` | Solid Waste & Composting Facility |

---

## 6. Asset & Maintenance Records

### 6.1 Data Model Architecture
Municipal assets and servicing logs are supported at the database schema level (`src/models/Asset.ts` and `src/models/Maintenance.ts`):

- **Asset Schema (`Asset.ts`):**
  - `name` (String, required): e.g., "Heavy Road Excavator", "Diesel Water Pump"
  - `assetTag` (String, unique, uppercase): e.g., "CIV-AST-001"
  - `category` (String, required): e.g., "Heavy Machinery", "Sanitation Equipment"
  - `location` (String, required): e.g., "Central Municipal Depot"
  - `status` (Enum): `OPERATIONAL`, `NEEDS_REPAIR`, `DECOMMISSIONED`
  - `value` (Number): Capital asset acquisition cost
  - `purchaseDate` (Date)
- **Maintenance Schema (`Maintenance.ts`):**
  - `assetId` (ObjectId ref "Asset")
  - `type` (Enum): `SCHEDULED`, `EMERGENCY`, `INSPECTION`
  - `description` (String)
  - `scheduledDate` (Date)
  - `completedDate` (Date)
  - `cost` (Number)
  - `status` (Enum): `PENDING`, `IN_PROGRESS`, `COMPLETED`

### 6.2 Implementation & Seed Status
- **Actual Records in Database:** Currently unpopulated in initial Phase 1 seed scripts (`0` documents in `assets` and `maintenances` collections).
- **Frontend Presentation:** `/assets` and `/maintenance` routes render informational status cards indicating that the schema models are active in the database foundation and full CRUD asset registry workflows will roll out in Phase 2.

---

## 7. Dashboard Data & Mathematical Calculations

### 7.1 Verified Mathematical Formulas (`src/lib/calculations.ts`)

#### Formula 1: Expected Progress Calculation
Calculates the theoretical progress percentage that should be completed today based strictly on the timeline duration.
$$\text{Expected Progress (\%)} = \text{clamp}\left(0, 100, \left(\frac{\text{Current Date} - \text{Start Date}}{\text{Deadline Date} - \text{Start Date}}\right) \times 100\right)$$
- If the start date is in the future, expected progress is `0%`.
- If the current date exceeds the deadline, expected progress is clamped to `100%`.
- If duration is zero or negative, returns `100%` if current date $\ge$ deadline, else `0%`.

#### Formula 2: At-Risk Determination
A project is dynamically flagged as **At Risk** if reported actual progress lags significantly behind schedule:
$$\text{Is At Risk} = (\text{Expected Progress} - \text{Actual Progress}) > 10\%$$
*(Only evaluated if status is not `COMPLETED` and project is not already overdue).*

#### Formula 3: Overdue Determination
A project is marked **Overdue** if calendar time has expired without formal completion:
$$\text{Is Overdue} = (\text{Current Date} > \text{Deadline Date}) \land (\text{Status} \neq \text{"COMPLETED"})$$

#### Formula 4: Remaining Days
$$\text{Remaining Days} = \left\lceil \frac{\text{Deadline Date} - \text{Current Date}}{1000 \times 60 \times 60 \times 24} \right\rceil$$
- Positive number = days remaining until deadline.
- Negative number = days past deadline (overdue).

#### Formula 5: Budget Utilization
$$\text{Budget Utilization (\%)} = \left(\frac{\text{Spent Capital Budget}}{\text{Allocated Capital Budget}}\right) \times 100$$

#### Formula 6: Overall Portfolio Completion
$$\text{Overall Completion (\%)} = \text{round}\left(\frac{\sum \text{Project Completion \%}}{\text{Total Projects Count}}\right)$$

---

### 7.2 Aggregated Metric Summary Comparison

| Metric / KPI Card | Demonstration Dataset (`seed.ts`) | Live Vercel Deployment (`civictrack-jade`) | Calculation Logic |
| :--- | :---: | :---: | :--- |
| **Total Projects** | **5** | **1** | Total non-deleted projects in database (`countDocuments`) |
| **Active Projects** | **3** | **0** | Projects with `status === "IN_PROGRESS"` |
| **Completed Projects** | **1** | **0** | Projects with `status === "COMPLETED"` |
| **Delayed / Risk** | **1** | **0** | `health.isOverdue \|\| health.isAtRisk \|\| status === "DELAYED"` |
| **Total Budget** | **$2,840,000** | **$10,000** | Sum of `allocatedBudget` across all active projects |
| **Total Spent** | **$1,268,500** | **$0** | Sum of `spentBudget` across all active projects |
| **Average Progress** | **48%** | **0%** | Average of `completionPercentage` across all projects |

---

### 7.3 Budget Distribution by Sector (Demonstration Dataset)

| Infrastructure Category | Projects | Total Allocated | Total Spent | Sector Utilization % |
| :--- | :---: | :---: | :---: | :---: |
| **ROAD_INFRASTRUCTURE** | 1 | $950,000 | $420,000 | 44.2% |
| **WASTE_MANAGEMENT** | 1 | $1,250,000 | $580,000 | 46.4% |
| **WATER_FACILITIES** | 1 | $320,000 | $15,000 | 4.7% |
| **SANITATION** | 1 | $180,000 | $115,000 | 63.9% |
| **LIGHTING** | 1 | $140,000 | $138,500 | 98.9% |
| **TOTALS** | **5** | **$2,840,000** | **$1,268,500** | **44.7% (Avg)** |

---

## 8. Alerts & Bottleneck Notifications

Alerts are modelled in `src/models/Alert.ts` and queried via `/api/dashboard` (filtering `isResolved: false`).

### 8.1 Primary Seeded Alert Record (`scripts/seed.ts`)
- **Alert Title:** `Subsurface Utility Discrepancy Causing Timeline Slip`
- **Severity Level:** `CRITICAL` (Displayed with red indicator badge)
- **Affected Project:** `[DEMO] Road Repair and Infrastructure Overhaul - Zone 3 Arterial`
- **Message Description:**  
  *"DEMONSTRATION ALERT: Uncharted underground high-voltage conduit detected at Mile 16.2 requiring emergency municipal gas & electric coordination. Project is currently 32% behind schedule."*
- **Resolution Status:** `isResolved: false` (Active Bottleneck)
- **Created Timestamp:** October 28, 2026

### 8.2 Dynamic Alert Generation
In addition to stored database alerts, CivicTrack dynamically generates visual risk alerts across the UI:
1. **Red At-Risk Badges:** Rendered on any project whose actual field progress is more than 10 percentage points behind its expected progress curve.
2. **Overdue Indicators:** Highlighted in red in the **Upcoming Milestones** card if the deadline has passed without completion (e.g., `X days overdue`).

---

## 9. Reports & Analytics Capabilities

### 9.1 Phase 1 Built-in Analytics
- **Dual-Bar Progress Tracking:** Visual comparison of actual work delivered against timeline targets on `/dashboard` and `/projects/[id]`.
- **Category Expenditure Allocation:** Graphical budget utilization breakdown across all municipal infrastructure categories.
- **Multivariate Tabular Filtering:** Live filtering of projects on `/projects` by Search Query, Status, and Category with server-side sorting and pagination.
- **Project Audit Dossier:** Complete timeline, budget, task, and telemetry log for individual projects at `/projects/[id]`.

### 9.2 Phase 2 Planned Reporting Extensions
- **PDF Executive Dossier Export:** One-click formatted PDF export of project status and vendor performance cards.
- **CSV/Excel Capital Ledger:** Tabular export of budget allocations, disbursements, and variance columns.
- **Automated Email/SMS Dispatch:** Notification triggers for contractors and officials when projects enter `AT_RISK` status.

---

## 10. Technical Stack & Architecture

### 10.1 Technology Specification
- **Frontend Framework:** Next.js 15.1.12 (App Router, React 19, Server & Client Components)
- **Styling & Theme:** Tailwind CSS 3.4.1 (Custom municipal light theme: `#0f52ba` primary blue, white surfaces, subtle slate borders)
- **Icons:** Lucide React (1.67.0)
- **Data Visualization:** Recharts (3.10.1)
- **Form Handling:** React Hook Form (7.91.0) with `@hookform/resolvers/zod`
- **Validation Engine:** Zod (4.6.7)
- **Backend Architecture:** Next.js Route Handlers (Node.js runtime)
- **Database Engine:** MongoDB Atlas (Mongoose 9.11.4 ORM)
- **Connection Management:** Global cached connection pooling with DNS bootstrap (`8.8.8.8`, `1.1.1.1`)
- **Authentication & Security:**
  - Stateless JWT signing and verification via `jose` (6.2.15)
  - HTTP-only, SameSite=Lax, Secure-in-production cookies (`civictrack_session`)
  - Salted password hashing via `bcryptjs` (salt rounds: 10)
  - Route protection via Next.js Edge Middleware (`src/middleware.ts`)
- **Testing Suite:** Vitest (5.1.0) with strict unit test coverage for calculations, auth, and validations

---

### 10.2 Complete API Route Registry

| HTTP Method | API Route Path | Auth Requirement | Allowed Roles | Query Params / Body | Primary Purpose |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `POST` | `/api/auth/login` | Public | All | Body: `{ email, password }` | Authenticates user, signs JWT, sets session cookie |
| `POST` | `/api/auth/logout` | Public | All | None | Clears HTTP-only session cookie |
| `GET` | `/api/auth/me` | Required | All | None | Returns active user session profile |
| `GET` | `/api/dashboard` | Required | All | None | MongoDB aggregations for executive analytics |
| `GET` | `/api/projects` | Required | All | `search`, `status`, `category`, `sortBy`, `sortOrder`, `page`, `limit` | Paginated, filtered project listing |
| `POST` | `/api/projects` | Required | `ADMIN`, `OFFICIAL` | Body: Complete Project schema | Validates and creates a new municipal project |
| `GET` | `/api/projects/[id]` | Required | All | URL param: `id` | Detailed project record with tasks, telemetry & alerts |
| `PATCH` | `/api/projects/[id]` | Required | `ADMIN`, `OFFICIAL` | Body: Partial Project schema | Updates project parameters and logs progress |
| `DELETE` | `/api/projects/[id]` | Required | `ADMIN` only | URL param: `id` | Executes soft deletion (`isDeleted: true`) |
| `GET` | `/api/vendors` | Required | All | None | Returns active qualified vendor directory |
| `GET` | `/api/officials` | Required | All | None | Returns responsible municipal officials |
| `GET` | `/api/health` | Public | All | None | Verifies MongoDB Atlas ping and latency |

---

## 11. Data Completeness & Collection Audit

### 11.1 MongoDB Collection Audit

| Collection Name | Mongoose Model | Active in Seed Script (`seed.ts`) | Status in Live Deployment (`civictrack-jade`) | Discrepancy & Remarks |
| :--- | :--- | :---: | :---: | :--- |
| `users` | `User` | **5 records** | **3 records** | Seeded with Admin, Infrastructure Official, and Field Staff. |
| `projects` | `Project` | **5 records** | **1 record** | Live database contains `project test`; running `npm run seed` populates all 5 demo projects. |
| `vendors` | `Vendor` | **5 records** | **0 records** (until seeded) | Pre-qualified contractor entities defined in seed script. |
| `tasks` | `Task` | **1 record** | **0 records** (until seeded) | Greywater milestone task defined in seed script. |
| `progressupdates` | `ProgressUpdate` | **2 records** | **0 records** (until seeded) | Field observation reports defined in seed script. |
| `alerts` | `Alert` | **1 record** | **0 records** (until seeded) | Critical subsurface utility alert defined in seed script. |
| `assets` | `Asset` | None | 0 records | Schema ready; full registry planned for Phase 2. |
| `maintenances` | `Maintenance` | None | 0 records | Schema ready; maintenance logs planned for Phase 2. |
| `contractors` | Legacy | None | 0 records | Replaced by `vendors` collection in modern schema. |
| `progress_updates`| Legacy | None | 0 records | Normalised to `progressupdates` collection. |
| `documents` | Planned | None | 0 records | Cloudinary photo attachments scheduled for Phase 2. |
| `payments` | Planned | None | 0 records | Milestone disbursement ledger scheduled for Phase 2. |
| `audit_logs` | Planned | None | 0 records | System-wide event audit logs scheduled for Phase 2. |
| `milestones` | Legacy | None | 0 records | Integrated into `tasks` collection. |
| `inspections` | Legacy | None | 0 records | Integrated into `progressupdates` collection. |

---

### 11.2 Important Disclosures for Screen Recording
1. **Live Environment vs Local Seeder:**  
   The live Vercel app (`https://civictrack-jade.vercel.app`) was provisioned with demonstration users and an initial test project (`project test`). The full 5-project demonstration dataset (including the At-Risk Road Repair project and Critical Alert) is defined in `scripts/seed.ts` and can be populated into any target database via `npm run seed`.
2. **Demonstration Quick-Fill:**  
   During recording, use the 1-click account selectors on the sign-in page (`/login`) to easily demonstrate logging in as an `ADMIN`, `OFFICIAL`, or `FIELD_STAFF`.
3. **Soft Deletion Demonstration:**  
   To demonstrate data governance and soft deletion, log in as `admin@civictrack.gov`, navigate to `/projects`, click the delete button on any project, and confirm. The record is excluded from all user views while remaining protected in the database (`isDeleted: true`).

---
*End of Complete Project Data Reference Document.*
