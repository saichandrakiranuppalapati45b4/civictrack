import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// Parse .env.local or .env if present
function loadEnv() {
  const envFiles = [".env.local", ".env"];
  for (const file of envFiles) {
    const fullPath = path.resolve(process.cwd(), file);
    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, "utf-8");
      content.split("\n").forEach((line) => {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith("#")) {
          const [key, ...values] = trimmed.split("=");
          if (key && values.length > 0) {
            const val = values.join("=").replace(/^["']|["']$/g, "");
            if (!process.env[key.trim()]) {
              process.env[key.trim()] = val.trim();
            }
          }
        }
      });
    }
  }
}

loadEnv();

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/civictrack";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@civictrack.gov";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin@CivicTrack2026!";

async function runSeed() {
  console.log("==================================================");
  console.log("CIVICTRACK DATABASE SEEDER (DEMONSTRATION DATA)");
  console.log("==================================================");
  console.log(`Connecting to: ${MONGODB_URI.replace(/\/\/([^:]+):([^@]+)@/, "//$1:****@")}`);

  await mongoose.connect(MONGODB_URI, {
    bufferCommands: false,
    serverSelectionTimeoutMS: 5000,
  });

  const db = mongoose.connection;
  console.log("Connected to MongoDB successfully.\n");

  const usersCollection = db.collection("users");
  const vendorsCollection = db.collection("vendors");
  const projectsCollection = db.collection("projects");
  const tasksCollection = db.collection("tasks");
  const progressCollection = db.collection("progressupdates");
  const alertsCollection = db.collection("alerts");

  // 1. Seed Admin & Staff Users
  console.log("1. Seeding administrative and official user accounts...");
  const salt = await bcrypt.genSalt(10);
  const adminHash = await bcrypt.hash(ADMIN_PASSWORD, salt);
  const staffHash = await bcrypt.hash("Official@Civic2026!", salt);

  const adminUser = {
    name: "Municipal System Administrator",
    email: ADMIN_EMAIL.toLowerCase(),
    passwordHash: adminHash,
    role: "ADMIN",
    department: "Executive Municipal Administration",
    isActive: true,
    updatedAt: new Date(),
  };

  const adminResult = await usersCollection.findOneAndUpdate(
    { email: adminUser.email },
    {
      $set: adminUser,
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true, returnDocument: "after" }
  );
  const adminId = adminResult?._id || (await usersCollection.findOne({ email: adminUser.email }))?._id;

  const demoOfficials = [
    {
      name: "Marcus Chen",
      email: "official.utilities@civictrack.gov",
      passwordHash: staffHash,
      role: "OFFICIAL",
      department: "Water & Energy Utilities",
      isActive: true,
      updatedAt: new Date(),
    },
    {
      name: "Elena Rostova",
      email: "official.sanitation@civictrack.gov",
      passwordHash: staffHash,
      role: "OFFICIAL",
      department: "Health & Public Sanitation",
      isActive: true,
      updatedAt: new Date(),
    },
    {
      name: "John Vance",
      email: "official.infrastructure@civictrack.gov",
      passwordHash: staffHash,
      role: "OFFICIAL",
      department: "Civil Roads & Bridges",
      isActive: true,
      updatedAt: new Date(),
    },
    {
      name: "Sarah Jenkins",
      email: "staff.zone1@civictrack.gov",
      passwordHash: staffHash,
      role: "FIELD_STAFF",
      department: "Municipal Field Inspection Unit",
      isActive: true,
      updatedAt: new Date(),
    },
  ];

  const officialIds: Record<string, mongoose.Types.ObjectId> = {};
  for (const off of demoOfficials) {
    const res = await usersCollection.findOneAndUpdate(
      { email: off.email },
      {
        $set: off,
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true, returnDocument: "after" }
    );
    const doc = res || (await usersCollection.findOne({ email: off.email }));
    if (doc) officialIds[off.email] = doc._id;
  }
  console.log(`✓ 1 Admin and ${demoOfficials.length} Staff/Officials seeded.`);

  // 2. Seed Vendors
  console.log("\n2. Seeding qualified municipal vendors...");
  const demoVendors = [
    {
      name: "Apex Civic Infrastructure Ltd.",
      contactPerson: "David Miller",
      email: "contracts@apexcivic.com",
      phone: "+1 (555) 019-2831",
      licenseNumber: "LIC-CIV-2024-8841",
      category: "Road & Heavy Infrastructure",
      rating: 4.8,
      status: "ACTIVE",
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "AquaPure Municipal Utilities Inc.",
      contactPerson: "Rachel Adams",
      email: "projects@aquapureutil.com",
      phone: "+1 (555) 019-3329",
      licenseNumber: "LIC-WTR-2023-1102",
      category: "Water Treatment & Distribution",
      rating: 4.9,
      status: "ACTIVE",
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "CleanUrban Sanitation Solutions",
      contactPerson: "Tariq Mansoor",
      email: "bids@cleanurbansolutions.org",
      phone: "+1 (555) 019-9041",
      licenseNumber: "LIC-SAN-2025-4921",
      category: "Public Sanitation & Modular Units",
      rating: 4.6,
      status: "ACTIVE",
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "LumenCity Public Lighting & Grid",
      contactPerson: "Grace Hooper",
      email: "support@lumencity.net",
      phone: "+1 (555) 019-7612",
      licenseNumber: "LIC-ELE-2022-7719",
      category: "Street Lighting & Electrical",
      rating: 4.7,
      status: "ACTIVE",
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "EcoCycle Solid Waste Technologies",
      contactPerson: "Arthur Pendelton",
      email: "ops@ecocyclewaste.com",
      phone: "+1 (555) 019-5510",
      licenseNumber: "LIC-WST-2024-3019",
      category: "Waste Processing & Materials Recovery",
      rating: 4.5,
      status: "ACTIVE",
      isDemo: true,
      updatedAt: new Date(),
    },
  ];

  const vendorIds: Record<string, mongoose.Types.ObjectId> = {};
  for (const v of demoVendors) {
    const res = await vendorsCollection.findOneAndUpdate(
      { licenseNumber: v.licenseNumber },
      {
        $set: v,
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true, returnDocument: "after" }
    );
    const doc = res || (await vendorsCollection.findOne({ licenseNumber: v.licenseNumber }));
    if (doc) vendorIds[v.name] = doc._id;
  }
  console.log(`✓ ${demoVendors.length} Demonstration vendors seeded.`);

  // 3. Seed Projects (Demonstration records explicitly tagged)
  console.log("\n3. Seeding 5 Core Municipal Demonstration Projects...");
  const demoProjects = [
    {
      name: "[DEMO] Temporary Public Toilet Construction - Central Commercial Ward",
      description:
        "DEMONSTRATION RECORD: Installation of 8 prefabricated, water-efficient public sanitation units with automated sensor flushes, accessible ramps, and greywater recycling for high-density pedestrian zone.",
      category: "SANITATION",
      location: "Commercial Market Square, Central Ward, Sector 4",
      coordinates: { latitude: 40.7128, longitude: -74.006 },
      startDate: new Date("2026-08-01T00:00:00Z"),
      deadline: new Date("2026-12-15T00:00:00Z"),
      allocatedBudget: 180000,
      spentBudget: 115000,
      assignedVendor: vendorIds["CleanUrban Sanitation Solutions"],
      responsibleOfficial: officialIds["official.sanitation@civictrack.gov"],
      status: "IN_PROGRESS",
      completionPercentage: 65,
      priority: "HIGH",
      isDeleted: false,
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "[DEMO] Road Repair and Infrastructure Overhaul - Zone 3 Arterial",
      description:
        "DEMONSTRATION RECORD: Major roadway resurfacing, stormwater drainage reinforcement, and concrete curb restoration along 4.8 km of critical arterial transit route.",
      category: "ROAD_INFRASTRUCTURE",
      location: "North-South Expressway Corridor, Mile 14 to 18",
      coordinates: { latitude: 40.7282, longitude: -73.9942 },
      startDate: new Date("2026-04-01T00:00:00Z"),
      deadline: new Date("2026-11-20T00:00:00Z"),
      allocatedBudget: 950000,
      spentBudget: 420000,
      assignedVendor: vendorIds["Apex Civic Infrastructure Ltd."],
      responsibleOfficial: officialIds["official.infrastructure@civictrack.gov"],
      status: "IN_PROGRESS",
      completionPercentage: 28, // Significantly behind expected progress -> AT RISK!
      priority: "URGENT",
      isDeleted: false,
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "[DEMO] Public Drinking Water Facilities & Filtration Kiosks",
      description:
        "DEMONSTRATION RECORD: Construction of 6 solar-powered public drinking water kiosks featuring multi-stage reverse osmosis filtration and real-time TDS purity telemetry.",
      category: "WATER_FACILITIES",
      location: "North Residential Sector, Community Park & School Clusters",
      coordinates: { latitude: 40.7484, longitude: -73.9857 },
      startDate: new Date("2026-11-15T00:00:00Z"),
      deadline: new Date("2027-04-30T00:00:00Z"),
      allocatedBudget: 320000,
      spentBudget: 15000,
      assignedVendor: vendorIds["AquaPure Municipal Utilities Inc."],
      responsibleOfficial: officialIds["official.utilities@civictrack.gov"],
      status: "PLANNED",
      completionPercentage: 0,
      priority: "MEDIUM",
      isDeleted: false,
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "[DEMO] Event Lighting & Energy-Efficient Street Light Grid",
      description:
        "DEMONSTRATION RECORD: Deployment of 350 smart LED street luminaires with automated dimming sensors and event illumination rigging along civic parade avenue.",
      category: "LIGHTING",
      location: "Civic Center Plaza & Memorial Boulevard",
      coordinates: { latitude: 40.7589, longitude: -73.9851 },
      startDate: new Date("2026-06-01T00:00:00Z"),
      deadline: new Date("2026-10-15T00:00:00Z"),
      allocatedBudget: 140000,
      spentBudget: 138500,
      assignedVendor: vendorIds["LumenCity Public Lighting & Grid"],
      responsibleOfficial: officialIds["official.utilities@civictrack.gov"],
      status: "COMPLETED",
      completionPercentage: 100,
      priority: "MEDIUM",
      isDeleted: false,
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "[DEMO] Integrated Solid Waste Management & Composting Facility",
      description:
        "DEMONSTRATION RECORD: Engineering and construction of municipal organic waste sorting, automated shredding, and aerobic windrow composting facility capable of 50 tons/day.",
      category: "WASTE_MANAGEMENT",
      location: "Industrial District West, Eco-Park Section B",
      coordinates: { latitude: 40.7028, longitude: -74.016 },
      startDate: new Date("2026-02-15T00:00:00Z"),
      deadline: new Date("2026-12-30T00:00:00Z"),
      allocatedBudget: 1250000,
      spentBudget: 580000,
      assignedVendor: vendorIds["EcoCycle Solid Waste Technologies"],
      responsibleOfficial: officialIds["official.sanitation@civictrack.gov"],
      status: "IN_PROGRESS",
      completionPercentage: 48,
      priority: "HIGH",
      isDeleted: false,
      isDemo: true,
      updatedAt: new Date(),
    },
  ];

  const projectMap: Record<string, mongoose.Types.ObjectId> = {};
  for (const proj of demoProjects) {
    const res = await projectsCollection.findOneAndUpdate(
      { name: proj.name },
      {
        $set: proj,
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true, returnDocument: "after" }
    );
    const doc = res || (await projectsCollection.findOne({ name: proj.name }));
    if (doc) projectMap[proj.name] = doc._id;
  }
  console.log(`✓ ${demoProjects.length} Demonstration projects seeded.`);

  // 4. Seed Progress Updates & Alerts for Demonstration
  console.log("\n4. Seeding progress telemetry and critical municipal alerts...");
  const roadProjId = projectMap["[DEMO] Road Repair and Infrastructure Overhaul - Zone 3 Arterial"];
  const toiletProjId = projectMap["[DEMO] Temporary Public Toilet Construction - Central Commercial Ward"];

  if (roadProjId) {
    // Critical Alert for Road Project (Delayed)
    await alertsCollection.findOneAndUpdate(
      {
        projectId: roadProjId,
        title: "Subsurface Utility Discrepancy Causing Timeline Slip",
      },
      {
        $set: {
          projectId: roadProjId,
          severity: "CRITICAL",
          title: "Subsurface Utility Discrepancy Causing Timeline Slip",
          message:
            "DEMONSTRATION ALERT: Uncharted underground high-voltage conduit detected at Mile 16.2 requiring emergency municipal gas & electric coordination. Project is currently 32% behind schedule.",
          isResolved: false,
          isDemo: true,
          updatedAt: new Date(),
        },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true }
    );

    // Progress Update
    await progressCollection.findOneAndUpdate(
      {
        projectId: roadProjId,
        percentage: 28,
      },
      {
        $set: {
          projectId: roadProjId,
          submittedBy: officialIds["staff.zone1@civictrack.gov"] || adminId,
          percentage: 28,
          notes:
            "DEMONSTRATION RECORD: Milling complete between Mile 14 and 15.5. Work paused on drainage box at Mile 16.2 pending municipal utility clearance.",
          mediaUrls: [],
          recordedAt: new Date("2026-10-28T14:30:00Z"),
          isDemo: true,
          updatedAt: new Date(),
        },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true }
    );
  }

  if (toiletProjId) {
    await progressCollection.findOneAndUpdate(
      {
        projectId: toiletProjId,
        percentage: 65,
      },
      {
        $set: {
          projectId: toiletProjId,
          submittedBy: officialIds["official.sanitation@civictrack.gov"] || adminId,
          percentage: 65,
          notes:
            "DEMONSTRATION RECORD: Prefabricated structures placed on concrete footings. Water connections and plumbing manifold inspections passed municipal code.",
          mediaUrls: [],
          recordedAt: new Date("2026-10-31T09:15:00Z"),
          isDemo: true,
          updatedAt: new Date(),
        },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true }
    );

    await tasksCollection.findOneAndUpdate(
      {
        projectId: toiletProjId,
        title: "Connect municipal greywater line to storm cistern",
      },
      {
        $set: {
          projectId: toiletProjId,
          title: "Connect municipal greywater line to storm cistern",
          description: "Install 4-inch backflow valve and connect to municipal cistern.",
          assignedTo: officialIds["official.sanitation@civictrack.gov"],
          status: "IN_PROGRESS",
          priority: "HIGH",
          dueDate: new Date("2026-11-12T00:00:00Z"),
          isDemo: true,
          updatedAt: new Date(),
        },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true }
    );
  }

  console.log("✓ Demonstration alerts and progress milestones configured.");
  console.log("\n==================================================");
  console.log("SEEDING COMPLETED SUCCESSFULLY");
  console.log("Admin credentials:");
  console.log(`Email:    ${ADMIN_EMAIL}`);
  console.log(`Password: ${ADMIN_PASSWORD}`);
  console.log("==================================================");

  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error("Seeding failed:", err.message);
  process.exit(1);
});
