# CivicTrack – Municipal GIS Mapping Architecture & Operations Guide

## Executive Overview
CivicTrack Phase 2 Step 2 introduces a full-scale, interactive municipal **Geographic Information System (GIS)** powered by **MapLibre GL JS** (v5.16.0). The system provides municipal administrators, engineers, and public stakeholders with real-time geospatial visualization of capital infrastructure schemes, asset distributions, and administrative ward boundaries across Vijayawada Municipal Corporation (VMC).

---

## 1. Architectural Highlights

```
+---------------------------------------------------------------------------------+
|                                Frontend (Client)                                |
|  - MapLibre GL JS Canvas (GPU-accelerated vector/raster rendering)              |
|  - DashboardMap (Marker clustering, custom status styling, popups, filters)     |
|  - LocationCoordinatePicker (Interactive pin drag/click, landmark quick-snap)   |
|  - GeoJsonImportModal (Validation & import of verified ward boundaries)         |
+---------------------------------------+-----------------------------------------+
                                        | Fetch GeoJSON / Mutation APIs
                                        v
+---------------------------------------------------------------------------------+
|                               Next.js App Router API                            |
|  - GET /api/gis/projects (GeoJSON Point FeatureCollection + telemetry)          |
|  - GET /api/gis/boundaries (Verified ward polygons or unmapped notice)         |
|  - POST /api/gis/boundaries (RBAC-enforced GeoJSON polygon ingestion)           |
|  - PATCH /api/projects/[id]/coordinates (Role-checked GPS coordinate updates)   |
+---------------------------------------+-----------------------------------------+
                                        | Mongoose ODM / 2dsphere Spatial Index
                                        v
+---------------------------------------------------------------------------------+
|                                MongoDB Database                                 |
|  - projects collection: coordinates.latitude, coordinates.longitude             |
|  - ward_boundaries collection: GeoJSON Polygon / MultiPolygon + metadata        |
+---------------------------------------------------------------------------------+
```

- **Client-Side Rendering Only**: MapLibre GL is dynamically imported and mounted strictly in browser contexts (`use client` + container refs), preventing SSR hydration mismatches.
- **Lightweight & Zero-Key Default**: Configured to use CartoDB Positron and OpenStreetMap basemaps by default, requiring **zero paid API keys or external developer accounts**.
- **High Performance Clustering**: Automatically aggregates dense project clusters at low zoom levels and expands smoothly on click.
- **Strict Data Integrity**: Reuses existing schema fields (`coordinates.latitude`, `coordinates.longitude`) without destructive database alterations.

---

## 2. Basemap & Tile Configuration

CivicTrack is themed around a crisp, high-contrast municipal blue-and-white visual palette. The default style uses CartoDB Positron raster tiles.

### Environment Variable Overrides
You can customize the map basemap style or tile provider in `.env.local` or Vercel Environment Variables:

```env
# Optional: Set a custom MapLibre/Mapbox vector style JSON URL
NEXT_PUBLIC_MAP_STYLE_URL="https://demotiles.maplibre.org/style.json"

# Optional: Set an alternate raster tile source URL template
NEXT_PUBLIC_MAP_TILE_URL="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
```

If neither environment variable is configured, CivicTrack falls back to **CartoDB Positron**:
`https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png`
with OpenStreetMap attribution.

---

## 3. Geographic Coordinate Validation Rules

The coordinate validation engine in `src/lib/gis/validation.ts` enforces the following mathematical constraints:

| Metric | Valid Range | Failure Behavior |
| :--- | :--- | :--- |
| **Latitude** | `-90.000000°` to `+90.000000°` | Rejects with `Latitude must be a valid number between -90 and 90` |
| **Longitude** | `-180.000000°` to `+180.000000°` | Rejects with `Longitude must be a valid number between -180 and 180` |
| **Coordinate Presence** | Both `lat` and `lng` must be non-null and numeric | Returns `{ isValid: false }` |
| **Display Formatting** | Formatted to 4 decimal places with cardinal symbols (e.g. `16.5062° N, 80.6480° E`) | Used in badges and table views |

### Municipal Center & Landmark Quick Snapping
For Vijayawada Municipal Corporation:
- **Default Center**: `[80.6480, 16.5062]` (Longitude, Latitude)
- **Default Zoom**: `12`
- **Key Municipal Landmarks Included in Coordinate Pickers**:
  - VMC Headquarters: `[80.6480, 16.5062]`
  - Pandit Nehru Bus Station (PNBS): `[80.6200, 16.5180]`
  - Vijayawada Junction Railway Station: `[80.6204, 16.5175]`
  - Prakasam Barrage: `[80.6050, 16.5090]`
  - Benz Circle: `[80.6550, 16.4980]`
  - Ramavarappadu Ring: `[80.6720, 16.5260]`
  - Bhavanipuram: `[80.5900, 16.5300]`
  - Auto Nagar Industrial Zone: `[80.6800, 16.4900]`

---

## 4. Ward Boundary Policy & GeoJSON Validation

### Absolute Prohibition of Fabricated Boundaries
In strict compliance with municipal audit standards:
> **CivicTrack does NOT fabricate Vijayawada ward boundaries.** When official municipal boundary shapefiles or GeoJSON datasets are not uploaded, the dashboard explicitly surfaces an informative notice:
> `Official Ward Boundaries: Dataset unavailable. Showing project location coordinates.`

### Validating Uploaded GeoJSON Boundaries
When an authorized official (`ADMIN` or `OFFICIAL`) uploads or pastes a boundary dataset via `GeoJsonImportModal`, `validateGeoJsonBoundary()` validates:
1. **Format**: Root object must be either a GeoJSON `FeatureCollection` or a single `Feature`.
2. **Geometry Type**: Must be `Polygon` or `MultiPolygon`.
3. **Ring Closure**: Every polygon linear ring must be closed (`first coordinate === last coordinate`).
4. **Vertex Count**: Every linear ring must contain at least 4 coordinate pairs (triangle + closure).
5. **Bounding Range**: Every coordinate vertex must fall within valid geographic bounds (`-180 <= lng <= 180`, `-90 <= lat <= 90`).
6. **Payload Defense Limits**: Enforces a maximum of **500 features per import** and **50,000 vertices per ring** to prevent memory exhaustion and DoS attacks.
7. **Duplicate Prevention & Upsert**: The ingestion endpoint performs bulk upsert operations indexed on `code` (or `name` if code is omitted), updating existing survey coordinates without duplicating polygon layers or corrupting the map canvas. Optional `replaceExisting: true` is supported for wholesale dataset replacements.

Uploaded boundaries are persisted into the `ward_boundaries` MongoDB collection with a `2dsphere` spatial index on `geometry`.

---

## 5. Security & Role-Based Access Control (RBAC)

Geographic telemetry and project locations are accessible for viewing by all authenticated roles, but spatial editing is strictly restricted:

| Action | Path | ADMIN | OFFICIAL | FIELD_STAFF | Unauthenticated |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **View GIS Dashboard Map** | `/dashboard` | Allowed | Allowed | Allowed | Redirected to `/login` |
| **View Project Map View** | `/projects` | Allowed | Allowed | Allowed | Redirected to `/login` |
| **Fetch GIS GeoJSON** | `GET /api/gis/projects` | Allowed | Allowed | Allowed | 401 Unauthorized |
| **Fetch Ward Boundaries** | `GET /api/gis/boundaries` | Allowed | Allowed | Allowed | 401 Unauthorized |
| **Edit Project GPS Coordinates** | `PATCH /api/projects/[id]/coordinates` | Allowed | Allowed | **403 Forbidden** | 401 Unauthorized |
| **Save New Project with Coordinates** | `POST /api/projects` | Allowed | Allowed | **403 Forbidden** | 401 Unauthorized |
| **Import Ward GeoJSON** | `POST /api/gis/boundaries` | Allowed | Allowed | **403 Forbidden** | 401 Unauthorized |
| **Delete All Ward Boundaries** | `DELETE /api/gis/boundaries` | Allowed | **403 Forbidden** | **403 Forbidden** | 401 Unauthorized |

---

## 6. Frontend Components Guide

### 1. `DashboardMap.tsx` (`src/components/gis/DashboardMap.tsx`)
- **Location**: Top of Executive Dashboard (`/dashboard`) and switchable view on `/projects`.
- **Key Features**:
  - Search input filtering projects by title, code, or location string.
  - Multi-status filter dropdown (`IN_PROGRESS`, `COMPLETED`, `DELAYED`, `PLANNED`, `ON_HOLD`).
  - Sector/Category filter dropdown (Road Infrastructure, Water, Sanitation, etc.).
  - "Reset Filters" action button.
  - "Fit Projects" button that dynamically computes and fits map bounds around all visible project coordinates.
  - Clustered marker layer with expansion zoom on click.
  - Individual project markers styled by status color.
  - Interactive popup displaying project code, status badge, title, location string, formatted allocated budget, progress bar, and a direct link to the project detail page.
  - Floating layer visibility controls (toggle markers, toggle clustering, toggle ward boundaries).
  - Floating status color legend.
  - Dynamic indicator banner showing verified boundary status.

### 2. `LocationCoordinatePicker.tsx` (`src/components/gis/LocationCoordinatePicker.tsx`)
- **Location**: Embedded in `projects/new`, `projects/[id]/edit`, and `projects/[id]` quick-edit modal.
- **Key Features**:
  - Interactive MapLibre pin that can be dragged or placed by clicking anywhere on the map.
  - Real-time two-way synchronization between manual decimal inputs (Latitude/Longitude) and map pin position.
  - Municipal landmark quick-snap dropdown for immediate selection of known municipal zones.
  - Client-side range validation with helpful guidance messages.
  - Coordinate reset and quick-save integration.

### 3. `GeoJsonImportModal.tsx` (`src/components/gis/GeoJsonImportModal.tsx`)
- **Location**: Accessible from Dashboard Map header for `ADMIN` and `OFFICIAL` roles.
- **Key Features**:
  - Supports dragging-and-dropping `.json` or `.geojson` files, or raw JSON text pasting.
  - Client-side validation preview displaying feature count, detected geometry types, and coordinate bounds before submitting.
  - Submits to `POST /api/gis/boundaries` and refreshes map layers automatically on success.

---

## 7. Verification & Test Suite Results

The GIS mapping implementation is verified by automated unit and integration tests:

| Test Suite | File | Tests | Status |
| :--- | :--- | :---: | :---: |
| Coordinate & GeoJSON Validation | `src/lib/gis/validation.test.ts` | 26 | PASSED |
| Calculations & Earned Value | `src/lib/calculations.test.ts` | 14 | PASSED |
| AWS S3 & Presigned Storage | `src/lib/storage/s3.test.ts` | 17 | PASSED |
| Project Schema Validation | `src/lib/validations/project.test.ts` | 4 | PASSED |
| Authentication & Session Security | `src/lib/auth/session.test.ts` | 3 | PASSED |
| MongoDB Client & Spatial Support | `src/lib/mongodb.test.ts` | 3 | PASSED |
| **Total Test Suite** | **6 Test Files** | **67 Tests** | **100% PASSED** |

### Compilation & Build Verification
- **TypeScript Check**: `npm run typecheck` (`tsc --noEmit`) -> `0 errors`
- **Lint Check**: `npm run lint` (`next lint`) -> `✔ No ESLint warnings or errors`
- **Production Build**: `npm run build` (`next build`) -> `34/34 routes compiled and statically optimized successfully`

---

## 8. Database Integration & Troubleshooting Guide

### MongoDB Atlas IP Whitelisting Requirement
In cloud and local WSL2 development environments, database health checks and seed commands connect to MongoDB Atlas over port 27017:
- **Atlas Error**: `Could not connect to any servers in your MongoDB Atlas cluster... Make sure your current IP address is on your Atlas cluster's IP whitelist`.
- **Resolution**: In MongoDB Atlas console -> **Network Access** -> **IP Access List**:
  - Add your current workstation public IP, OR
  - Allow access from anywhere (`0.0.0.0/0`) with strong user credentials for staging/demo environments.
- **DNS / WSL2 SRV Resolution**:
  - `src/lib/mongodb.ts` includes an automatic DNS fallback that registers public resolvers (`8.8.8.8`, `1.1.1.1`) to resolve `mongodb+srv://` clusters seamlessly under WSL2.
- **Connection Diagnostics**:
  - Run `npm run test:db` for a bounded 8-second connection health verification that cleanly terminates sockets without lingering background tasks.
