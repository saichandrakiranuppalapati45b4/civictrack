# CivicTrack — MongoDB Atlas Integration & Database Configuration Guide

This document describes how to configure, secure, and maintain the MongoDB Atlas connection for the CivicTrack municipal project monitoring platform.

---

## 1. Database Specifications

- **Database Engine**: MongoDB 6.0+ (MongoDB Atlas recommended)
- **Database Name**: `civictrack`
- **Driver**: Mongoose 9.x with cached connection pooling
- **Connection Module**: `src/lib/mongodb.ts`

### Municipal Collections Preserved:
The platform operates on the `civictrack` database across the following dedicated collection domains:
- `users` — Municipal officials, administrators, and field inspectors.
- `projects` — Civil infrastructure and municipal projects.
- `contractors` / `vendors` — Pre-qualified municipal service vendors.
- `assets` — Heavy equipment, vehicles, and civil machinery.
- `tasks` — Work packages and milestone checklists.
- `milestones` — Scheduled phase benchmarks.
- `inspections` / `progress_updates` — Field telemetry reports.
- `documents` — Engineering drawings and municipal contracts.
- `payments` — Capital disbursements and vendor vouchers.
- `audit_logs` — Immutable compliance and access logs.

> [!IMPORTANT]
> Automatic destructive synchronization is disabled. CivicTrack preserves all existing collections and records.

---

## 2. MongoDB Atlas Configuration

### Step 1: Create a Cluster
1. Log in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create or select a cluster in your target cloud region (e.g., AWS us-east-1 or equivalent).

### Step 2: Configure Database Access (User Credentials)
1. In the Atlas navigation menu under **Security**, navigate to **Database Access**.
2. Click **Add New Database User**.
3. Choose **Password** authentication:
   - Provide a username (e.g. `civictrack_app`).
   - Generate or supply a secure password.
4. Under **Database User Privileges**, assign the user `readWrite` permission on the `civictrack` database.
5. Save the user.

### Step 3: Configure Network Access (IP Whitelisting)
1. Under **Security**, navigate to **Network Access**.
2. Click **Add IP Address**:
   - For local development: Click **Add Current IP Address**.
   - For serverless deployment (Vercel): Add `0.0.0.0/0` (Allow Access from Anywhere) as Vercel functions run on dynamic IP ranges. Ensure strong database passwords are used.

### Step 4: Retrieve the Connection String
1. In **Deployments** > **Database**, click **Connect**.
2. Select **Drivers** > **Node.js** (Version 5.5 or later).
3. Copy the SRV URI. It will resemble:
   ```
   mongodb+srv://<username>:<password>@cluster0.mongodb.net/civictrack?retryWrites=true&w=majority
   ```

---

## 3. Environment Variable Setup

### Local Development (`.env.local`)
Create or edit `.env.local` in the project root:
```env
# MongoDB Atlas Connection URI
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/civictrack?retryWrites=true&w=majority

# Session Encryption Secret (minimum 32 characters)
SESSION_SECRET=civictrack_super_secure_production_secret_key_2026_at_least_32_chars

# Admin User Seed Credentials
ADMIN_EMAIL=admin@civictrack.gov
ADMIN_PASSWORD=Admin@CivicTrack2026!
```

> [!CAUTION]
> `.env.local` contains sensitive credentials and is git-ignored. Never commit `.env.local` to public or private source control.

---

## 4. Production Configuration (Vercel)

When deploying to Vercel:
1. Open your project settings in the Vercel dashboard.
2. Navigate to **Settings** > **Environment Variables**.
3. Add the following keys:
   - `MONGODB_URI`: The production connection string containing the `civictrack` database name.
   - `SESSION_SECRET`: A cryptographically random 32+ character hex string (e.g., generated via `openssl rand -hex 32`).
   - `ADMIN_EMAIL`: Designated administrator email.
   - `ADMIN_PASSWORD`: Secure initial admin password.
4. Set the environment targets to **Production**, **Preview**, and **Development**.

---

## 5. Connection Architecture & Pool Settings

In `src/lib/mongodb.ts`:
- **Connection Caching**: Leverages `globalThis.mongooseCache` to reuse the existing connection across Next.js API route invocations and hot-reload cycles.
- **Connection Options**:
  - `bufferCommands: false` — Fails fast with descriptive errors rather than silently queuing operations if disconnected.
  - `dbName: "civictrack"` — Enforces strict connection to the `civictrack` database.
  - `maxPoolSize`: 10 in production (5 in development) to maintain optimal socket utilization on serverless platforms.
  - `serverSelectionTimeoutMS`: 5000 (5 seconds) to avoid indefinite request timeouts.
  - `socketTimeoutMS`: 45000 (45 seconds) for durable network calls.

---

## 6. Health-Check Utility

CivicTrack exposes a reusable connection diagnostic helper and an automated health check endpoint:

### Programmatic Usage
```typescript
import { checkDatabaseHealth } from "@/lib/mongodb";

const health = await checkDatabaseHealth();
// Returns:
// {
//   isConnected: boolean,
//   status: "connected" | "disconnected" | "connecting" | "disconnecting",
//   databaseName: "civictrack",
//   readyState: 1,
//   latencyMs?: number
// }
```

### HTTP Health Endpoint
Send a `GET` request to `/api/health`:
- **HTTP 200 OK**: Database is reachable and verified via an administrative ping.
- **HTTP 503 Service Unavailable**: Database is disconnected or unreachable.

*Note: The health check output sanitizes all internal error messages to ensure database credentials and host credentials are never leaked.*

---

## 7. Troubleshooting Connection Errors

### `ECONNREFUSED`
- **Cause**: Application is attempting to connect to `mongodb://localhost:27017` when a local MongoDB daemon is not running.
- **Resolution**: Provide a live MongoDB Atlas connection URI in `.env.local`.

### `MongoServerSelectionError: connection timed out`
- **Cause**: MongoDB Atlas Network Access whitelist does not allow connections from your current IP address.
- **Resolution**: Open Atlas Network Access and add your current IP address (or `0.0.0.0/0` for cloud deployment).

### `MongoServerError: bad auth : Authentication failed`
- **Cause**: Invalid database username or password in `MONGODB_URI`. Special characters (e.g. `@`, `:`, `/`, `#`) in passwords must be percent-encoded.
- **Resolution**: Verify credentials in Atlas Database Access. If special characters are present in the password, encode them (e.g., `#` becomes `%23`).

### Duplicate Connections during Next.js Development
- **Cause**: Re-instantiating Mongoose connections on every code edit.
- **Resolution**: CivicTrack's `src/lib/mongodb.ts` caches the connection on `globalThis.mongooseCache`, completely preventing duplicate connections.
