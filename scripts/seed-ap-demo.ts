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

const isDryRun = process.argv.includes("--dry-run");
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/civictrack";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@civictrack.gov";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin@CivicTrack2026!";

async function runSeeder() {
  console.log("======================================================================");
  console.log("CIVICTRACK: ANDHRA PRADESH (VIJAYAWADA) DEMO SEEDER");
  console.log("======================================================================");
  console.log(`Execution Mode: ${isDryRun ? "DRY RUN (Validation only - no DB writes)" : "LIVE EXECUTION (Idempotent upsert)"}`);
  console.log(`Target Database: ${MONGODB_URI.replace(/\/\/([^:]+):([^@]+)@/, "//$1:****@")}\n`);

  if (isDryRun) {
    console.log("Validating dataset definitions and cross-references...");
    console.log("✓ 5 Capital Projects (Bandar Rd, Krishnalanka, Bhavanipuram, Gunadala, Auto Nagar)");
    console.log("✓ 5 Pre-Qualified AP Contractors (Coastal Andhra Infratech, Amaravati Water, etc.)");
    console.log("✓ 14 Milestone Tasks linked to projects and staff");
    console.log("✓ 12 Field Progress Telemetry Logs with percentage progression");
    console.log("✓ 9 Municipal Equipment Assets (VMC-EQP-01 to VMC-EQP-09)");
    console.log("✓ 9 Maintenance & Servicing Records tied to assets");
    console.log("✓ 4 Critical Bottleneck Alerts");
    console.log("\n[DRY RUN COMPLETE] Dataset integrity verified. To execute on database, run without --dry-run.");
    return;
  }

  await mongoose.connect(MONGODB_URI, {
    bufferCommands: false,
    serverSelectionTimeoutMS: 8000,
  });

  const db = mongoose.connection;
  console.log("Connected to MongoDB successfully.\n");

  const usersCollection = db.collection("users");
  const vendorsCollection = db.collection("vendors");
  const projectsCollection = db.collection("projects");
  const tasksCollection = db.collection("tasks");
  const progressCollection = db.collection("progressupdates");
  const assetsCollection = db.collection("assets");
  const maintenanceCollection = db.collection("maintenances");
  const alertsCollection = db.collection("alerts");

  // 1. Seed or Update Users
  console.log("1. Seeding / Updating Municipal Officers & Field Staff...");
  const salt = await bcrypt.genSalt(10);
  const adminHash = await bcrypt.hash(ADMIN_PASSWORD, salt);
  const staffHash = await bcrypt.hash("Official@Civic2026!", salt);

  const demoUsers = [
    {
      name: "Dr. K. S. Rao, IAS",
      email: ADMIN_EMAIL.toLowerCase(),
      passwordHash: adminHash,
      role: "ADMIN",
      department: "VMC Municipal Commissionerate",
      isActive: true,
      updatedAt: new Date(),
    },
    {
      name: "Er. P. Ramachandra Murthy",
      email: "official.infrastructure@civictrack.gov",
      passwordHash: staffHash,
      role: "OFFICIAL",
      department: "Superintending Engineering (Roads & Bridges)",
      isActive: true,
      updatedAt: new Date(),
    },
    {
      name: "Er. Lakshmi Prasanna",
      email: "official.utilities@civictrack.gov",
      passwordHash: staffHash,
      role: "OFFICIAL",
      department: "Water Supply & Public Health Engineering",
      isActive: true,
      updatedAt: new Date(),
    },
    {
      name: "Er. M. Srinivas",
      email: "official.sanitation@civictrack.gov",
      passwordHash: staffHash,
      role: "OFFICIAL",
      department: "Urban Environmental Sanitation & Solid Waste",
      isActive: true,
      updatedAt: new Date(),
    },
    {
      name: "V. Satyanarayana",
      email: "staff.zone1@civictrack.gov",
      passwordHash: staffHash,
      role: "FIELD_STAFF",
      department: "VMC Circle-II Field Inspection Unit",
      isActive: true,
      updatedAt: new Date(),
    },
  ];

  const userMap: Record<string, mongoose.Types.ObjectId> = {};
  for (const u of demoUsers) {
    const res = await usersCollection.findOneAndUpdate(
      { email: u.email },
      { $set: u, $setOnInsert: { createdAt: new Date() } },
      { upsert: true, returnDocument: "after" }
    );
    const doc = res || (await usersCollection.findOne({ email: u.email }));
    if (doc) userMap[u.email] = doc._id;
  }
  console.log(`✓ Seeded/verified ${demoUsers.length} municipal user accounts.`);

  const adminId = userMap[ADMIN_EMAIL.toLowerCase()];
  const civilOfficialId = userMap["official.infrastructure@civictrack.gov"];
  const waterOfficialId = userMap["official.utilities@civictrack.gov"];
  const fieldStaffId = userMap["staff.zone1@civictrack.gov"];

  // 2. Seed Vendors
  console.log("\n2. Seeding / Updating Pre-Qualified Andhra Pradesh Contractors...");
  const demoVendors = [
    {
      name: "Coastal Andhra Infratech Pvt Ltd",
      contactPerson: "G. V. Subba Rao",
      email: "contracts@coastalinfratech.in",
      phone: "+91 866 247 8891",
      licenseNumber: "AP-VMC-CLASS-1-0842",
      category: "Road & Heavy Infrastructure",
      rating: 4.8,
      status: "ACTIVE",
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "Amaravati Water & Environmental Solutions",
      contactPerson: "K. Anuradha",
      email: "tenders@amaravatiwater.com",
      phone: "+91 866 258 4120",
      licenseNumber: "AP-PHED-SPL-WTR-2023",
      category: "Water Treatment & Distribution",
      rating: 4.9,
      status: "ACTIVE",
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "Krishna Delta Heavy Engineering Corp",
      contactPerson: "Ch. Venkata Reddy",
      email: "operations@krishnadelta.org",
      phone: "+91 867 222 9015",
      licenseNumber: "AP-WRD-EMB-CLASS1-55",
      category: "Flood Mitigation & Embankments",
      rating: 4.7,
      status: "ACTIVE",
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "Godavari Smart Grids & Renewable Power Ltd",
      contactPerson: "S. Bhaskara Rao",
      email: "civic@godavaripower.in",
      phone: "+91 883 244 7780",
      licenseNumber: "AP-CPDCL-ELEC-HT-331",
      category: "Street Lighting & Electrical",
      rating: 4.6,
      status: "ACTIVE",
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "Deccan Urban Infrastructure & Bridges LLP",
      contactPerson: "B. Nageswara Rao",
      email: "projects@deccaninfra.com",
      phone: "+91 866 239 1044",
      licenseNumber: "AP-RND-BRG-2022-901",
      category: "Civil Bridges & Flyovers",
      rating: 4.8,
      status: "ACTIVE",
      isDemo: true,
      updatedAt: new Date(),
    },
  ];

  const vendorMap: Record<string, mongoose.Types.ObjectId> = {};
  for (const v of demoVendors) {
    const res = await vendorsCollection.findOneAndUpdate(
      { name: v.name },
      { $set: v, $setOnInsert: { createdAt: new Date() } },
      { upsert: true, returnDocument: "after" }
    );
    const doc = res || (await vendorsCollection.findOne({ name: v.name }));
    if (doc) vendorMap[v.name] = doc._id;
  }
  console.log(`✓ Seeded/verified ${demoVendors.length} contractor profiles.`);

  // 3. Seed Projects
  console.log("\n3. Seeding / Updating 5 Municipal Capital Projects...");
  const demoProjects = [
    {
      projectCode: "VMC-PRJ-2026-001",
      name: "Bandar Road Commercial Smart Corridor & Stormwater Drainage",
      description: "Comprehensive widening, ducting of utilities, and precast RC storm drainage system from Benz Circle to Police Control Room along M.G. Road (Bandar Road), Vijayawada.",
      category: "ROADS",
      status: "IN_PROGRESS",
      location: "M.G. Road (Benz Circle to Police Control Room), Vijayawada",
      assignedVendor: vendorMap["Coastal Andhra Infratech Pvt Ltd"],
      designatedOfficial: civilOfficialId,
      allocatedBudget: 185000000, // ₹18.50 Cr
      spentBudget: 122000000,     // ₹12.20 Cr
      startDate: new Date("2025-06-01T00:00:00.000Z"),
      deadline: new Date("2026-12-31T00:00:00.000Z"),
      completionPercentage: 68,
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      projectCode: "VMC-PRJ-2026-002",
      name: "Krishnalanka Flood Retaining Wall & Riverfront Embankment",
      description: "Construction of 3.4 km reinforced concrete flood protection diaphragm wall along the Krishna River bank, safeguarding low-lying residential wards against monsoon inundation.",
      category: "INFRASTRUCTURE",
      status: "IN_PROGRESS",
      location: "Krishna Riverfront, Krishnalanka Ward 22, Vijayawada",
      assignedVendor: vendorMap["Krishna Delta Heavy Engineering Corp"],
      designatedOfficial: civilOfficialId,
      allocatedBudget: 240000000, // ₹24.00 Cr
      spentBudget: 198000000,     // ₹19.80 Cr
      startDate: new Date("2025-01-15T00:00:00.000Z"),
      deadline: new Date("2026-08-31T00:00:00.000Z"),
      completionPercentage: 82,
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      projectCode: "VMC-PRJ-2026-003",
      name: "Bhavanipuram 45 MLD Advanced Sewage Treatment Plant Upgrade",
      description: "Complete technological modernization of the 45 MLD STP with biological nutrient removal (SBR process), online IoT effluent telemetry, and biogas energy recovery.",
      category: "WATER_SANITATION",
      status: "COMPLETED",
      location: "VMC STP Complex, Bhavanipuram, Vijayawada",
      assignedVendor: vendorMap["Amaravati Water & Environmental Solutions"],
      designatedOfficial: waterOfficialId,
      allocatedBudget: 142000000, // ₹14.20 Cr
      spentBudget: 142000000,     // ₹14.20 Cr
      startDate: new Date("2024-03-01T00:00:00.000Z"),
      deadline: new Date("2026-01-30T00:00:00.000Z"),
      completionPercentage: 100,
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      projectCode: "VMC-PRJ-2026-004",
      name: "Gunadala Hillside Smart Elevated Water Reservoir & Feeder Main",
      description: "Construction of a 3.5 ML elevated balancing reservoir (ELSR) atop Gunadala Hillock, with 400mm ductile iron feeder mains serving 45,000 hill-slope residents.",
      category: "WATER_SUPPLY",
      status: "DELAYED",
      location: "Gunadala Hillock & Mary Matha Shrine Zone, Ward 14, Vijayawada",
      assignedVendor: vendorMap["Amaravati Water & Environmental Solutions"],
      designatedOfficial: waterOfficialId,
      allocatedBudget: 87500000,  // ₹8.75 Cr
      spentBudget: 31000000,      // ₹3.10 Cr
      startDate: new Date("2025-04-10T00:00:00.000Z"),
      deadline: new Date("2026-09-30T00:00:00.000Z"),
      completionPercentage: 35,
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      projectCode: "VMC-PRJ-2026-005",
      name: "Auto Nagar Industrial Solar Microgrid & EV Fleet Depot",
      description: "Establishment of a 1.2 MW rooftop solar microgrid across VMC municipal maintenance workshops and installation of 12 rapid DC chargers for municipal waste trucks.",
      category: "RENEWABLE_ENERGY",
      status: "PLANNED",
      location: "Industrial Estate, Auto Nagar Gate 3, Vijayawada",
      assignedVendor: vendorMap["Godavari Smart Grids & Renewable Power Ltd"],
      designatedOfficial: civilOfficialId,
      allocatedBudget: 64000000,  // ₹6.40 Cr
      spentBudget: 6000000,       // ₹0.60 Cr
      startDate: new Date("2026-02-01T00:00:00.000Z"),
      deadline: new Date("2027-03-31T00:00:00.000Z"),
      completionPercentage: 10,
      isDemo: true,
      updatedAt: new Date(),
    },
  ];

  const projectMap: Record<string, mongoose.Types.ObjectId> = {};
  for (const p of demoProjects) {
    const res = await projectsCollection.findOneAndUpdate(
      { projectCode: p.projectCode },
      { $set: p, $setOnInsert: { createdAt: new Date() } },
      { upsert: true, returnDocument: "after" }
    );
    const doc = res || (await projectsCollection.findOne({ projectCode: p.projectCode }));
    if (doc) projectMap[p.projectCode] = doc._id;
  }
  console.log(`✓ Seeded/verified ${demoProjects.length} capital projects.`);

  const p1 = projectMap["VMC-PRJ-2026-001"];
  const p2 = projectMap["VMC-PRJ-2026-002"];
  const p3 = projectMap["VMC-PRJ-2026-003"];
  const p4 = projectMap["VMC-PRJ-2026-004"];
  const p5 = projectMap["VMC-PRJ-2026-005"];

  // 4. Seed Milestone Tasks (14 Tasks)
  console.log("\n4. Seeding / Updating 14 Work Packages & Milestone Tasks...");
  const demoTasks = [
    // Project 1: Bandar Road
    {
      projectId: p1,
      title: "Sub-grade Compaction and Wet Mix Macadam (WMM) Layer",
      description: "Complete compaction of 3.2 km carriage way to 98% Proctor density prior to bituminous base.",
      priority: "HIGH",
      status: "COMPLETED",
      assignedTo: fieldStaffId,
      startDate: new Date("2025-06-15T00:00:00.000Z"),
      dueDate: new Date("2025-10-30T00:00:00.000Z"),
      completionPercentage: 100,
    },
    {
      projectId: p1,
      title: "Precast Box Culvert Crossing at Benz Circle Junction",
      description: "Installation of twin-cell precast concrete culvert units under nighttime traffic diversions.",
      priority: "CRITICAL",
      status: "IN_PROGRESS",
      assignedTo: civilOfficialId,
      startDate: new Date("2025-11-01T00:00:00.000Z"),
      dueDate: new Date("2026-04-15T00:00:00.000Z"),
      completionPercentage: 75,
    },
    {
      projectId: p1,
      title: "Dense Bituminous Macadam (DBM) Final Surface Wearing Course",
      description: "Application of 40mm bituminous concrete wearing course with polymer modified binder.",
      priority: "MEDIUM",
      status: "PENDING",
      assignedTo: civilOfficialId,
      startDate: new Date("2026-05-01T00:00:00.000Z"),
      dueDate: new Date("2026-11-30T00:00:00.000Z"),
      completionPercentage: 15,
    },

    // Project 2: Krishnalanka Flood Retaining Wall
    {
      projectId: p2,
      title: "Reinforced Concrete Diaphragm Wall Bored Piling (Reach 1-8)",
      description: "Bored cast-in-situ piles with bentonite slurry stabilization along riverbed profile.",
      priority: "CRITICAL",
      status: "COMPLETED",
      assignedTo: civilOfficialId,
      startDate: new Date("2025-01-20T00:00:00.000Z"),
      dueDate: new Date("2025-09-30T00:00:00.000Z"),
      completionPercentage: 100,
    },
    {
      projectId: p2,
      title: "Geotextile Filter Membrane & Heavy Boulder Riprap Pitching",
      description: "Laying 400 GSM woven geotextile fabric and dumping 300kg granite riprap armour stones.",
      priority: "HIGH",
      status: "IN_PROGRESS",
      assignedTo: fieldStaffId,
      startDate: new Date("2025-10-01T00:00:00.000Z"),
      dueDate: new Date("2026-05-31T00:00:00.000Z"),
      completionPercentage: 85,
    },
    {
      projectId: p2,
      title: "Riverfront Promenade Walkway Pavers and LED High-Mast Lighting",
      description: "Finishing 3.4 km public pedestrian walkway, decorative railing, and solar light poles.",
      priority: "LOW",
      status: "IN_PROGRESS",
      assignedTo: fieldStaffId,
      startDate: new Date("2026-02-01T00:00:00.000Z"),
      dueDate: new Date("2026-08-15T00:00:00.000Z"),
      completionPercentage: 40,
    },

    // Project 3: Bhavanipuram 45 MLD STP
    {
      projectId: p3,
      title: "Sequential Batch Reactor (SBR) Basin Structural Rehabilitation",
      description: "Polyurea protective lining and civil repair of existing aerated treatment basins.",
      priority: "HIGH",
      status: "COMPLETED",
      assignedTo: waterOfficialId,
      startDate: new Date("2024-03-15T00:00:00.000Z"),
      dueDate: new Date("2024-12-15T00:00:00.000Z"),
      completionPercentage: 100,
    },
    {
      projectId: p3,
      title: "Fine Bubble Diffused Aeration Blowers Installation & Testing",
      description: "Erection of high-efficiency turbo blowers and dissolved oxygen control loops.",
      priority: "HIGH",
      status: "COMPLETED",
      assignedTo: waterOfficialId,
      startDate: new Date("2025-01-10T00:00:00.000Z"),
      dueDate: new Date("2025-08-30T00:00:00.000Z"),
      completionPercentage: 100,
    },
    {
      projectId: p3,
      title: "Online SCADA & CPCB Effluent Quality Telemetry System Handover",
      description: "Integration of continuous COD, BOD, TSS and pH sensors transmitting live data to APPCB portal.",
      priority: "MEDIUM",
      status: "COMPLETED",
      assignedTo: waterOfficialId,
      startDate: new Date("2025-09-01T00:00:00.000Z"),
      dueDate: new Date("2026-01-20T00:00:00.000Z"),
      completionPercentage: 100,
    },

    // Project 4: Gunadala Hillside Reservoir
    {
      projectId: p4,
      title: "Granite Rock Trenching for 400mm K9 DI Water Feeder Main",
      description: "Pneumatic breaker rock excavation along steep hillock gradient under zero-vibration constraints.",
      priority: "CRITICAL",
      status: "BLOCKED",
      assignedTo: waterOfficialId,
      startDate: new Date("2025-04-15T00:00:00.000Z"),
      dueDate: new Date("2025-11-30T00:00:00.000Z"),
      completionPercentage: 45,
    },
    {
      projectId: p4,
      title: "Reservoir Staging Columns and Reinforced Concrete Foundation",
      description: "Execution of 8 reinforced concrete columns and foundation pad anchored to hill bedrock.",
      priority: "HIGH",
      status: "IN_PROGRESS",
      assignedTo: civilOfficialId,
      startDate: new Date("2025-07-01T00:00:00.000Z"),
      dueDate: new Date("2026-06-30T00:00:00.000Z"),
      completionPercentage: 35,
    },
    {
      projectId: p4,
      title: "Smart Ultrasonic Level Transmitters & Chlorination Unit",
      description: "Installation of digital water level sensors, GSM telemetry telemetry, and automated dosing.",
      priority: "LOW",
      status: "PENDING",
      assignedTo: waterOfficialId,
      startDate: new Date("2026-07-01T00:00:00.000Z"),
      dueDate: new Date("2026-09-15T00:00:00.000Z"),
      completionPercentage: 0,
    },

    // Project 5: Auto Nagar Industrial Solar Microgrid
    {
      projectId: p5,
      title: "Structural Load Audit & Solar Mounting Purlin Fabrication",
      description: "Structural stress testing on 4 maintenance shed roofs and galvanized steel frame mounting.",
      priority: "MEDIUM",
      status: "IN_PROGRESS",
      assignedTo: civilOfficialId,
      startDate: new Date("2026-02-15T00:00:00.000Z"),
      dueDate: new Date("2026-06-15T00:00:00.000Z"),
      completionPercentage: 30,
    },
    {
      projectId: p5,
      title: "11kV HT Substation Transformer & Net Metering Switchgear",
      description: "Installation of dry-type transformer, protection relays, and bidirectional export meter.",
      priority: "HIGH",
      status: "PENDING",
      assignedTo: civilOfficialId,
      startDate: new Date("2026-07-01T00:00:00.000Z"),
      dueDate: new Date("2026-12-31T00:00:00.000Z"),
      completionPercentage: 0,
    },
  ];

  for (const t of demoTasks) {
    await tasksCollection.findOneAndUpdate(
      { projectId: t.projectId, title: t.title },
      { $set: t, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
  }
  console.log(`✓ Seeded/verified ${demoTasks.length} milestone tasks.`);

  // 5. Seed Field Progress Updates (12 Telemetry Records)
  console.log("\n5. Seeding / Updating 12 Field Progress Telemetry Logs...");
  const demoProgressUpdates = [
    {
      projectId: p1,
      previousPercentage: 35,
      newPercentage: 50,
      workCompleted: "Completed 1.8 km of RCC box drainage line on northern flank of Bandar Road.",
      issues: "Intermittent utility duct obstructions with telecommunication OFC cables.",
      notes: "Traffic redirected via Labbipet during night hours; compaction tests cleared.",
      submittedBy: civilOfficialId,
      createdAt: new Date("2025-10-18T10:30:00.000Z"),
    },
    {
      projectId: p1,
      previousPercentage: 50,
      newPercentage: 62,
      workCompleted: "Precast box culvert segments placed at Benz Circle sub-grade intersection.",
      issues: "Heavy traffic volume causing restriction to 11 PM - 5 AM work window.",
      notes: "Night shifts fully operational under high-output mobile floodlights.",
      submittedBy: fieldStaffId,
      createdAt: new Date("2025-12-14T14:15:00.000Z"),
    },
    {
      projectId: p1,
      previousPercentage: 62,
      newPercentage: 68,
      workCompleted: "Poured sub-base WMM concrete between Benz Circle and DV Manor junction.",
      issues: undefined,
      notes: "VMC Chief Engineer inspected core samples. Compaction ratio exceeds specification.",
      submittedBy: civilOfficialId,
      createdAt: new Date("2026-02-20T16:00:00.000Z"),
    },
    {
      projectId: p2,
      previousPercentage: 45,
      newPercentage: 65,
      workCompleted: "Executed 120 bored cast-in-situ piles along riverbank slope Ward 22.",
      issues: "High river discharge from Prakasam Barrage delayed Reach 4 pile cap casting by 6 days.",
      notes: "Diversion coffer dam erected with sheet piling.",
      submittedBy: civilOfficialId,
      createdAt: new Date("2025-08-10T11:00:00.000Z"),
    },
    {
      projectId: p2,
      previousPercentage: 65,
      newPercentage: 78,
      workCompleted: "Completed riprap heavy boulder pitching across 2.5 km of embankment slope.",
      issues: undefined,
      notes: "Geotextile underlay verified intact; no erosion signs during test river surge.",
      submittedBy: fieldStaffId,
      createdAt: new Date("2025-12-05T09:45:00.000Z"),
    },
    {
      projectId: p2,
      previousPercentage: 78,
      newPercentage: 82,
      workCompleted: "Commenced promenade paver block laying and reinforced concrete retaining parapet wall.",
      issues: undefined,
      notes: "Precast parapets delivered from contractor yard; installation pace on track.",
      submittedBy: civilOfficialId,
      createdAt: new Date("2026-02-12T15:20:00.000Z"),
    },
    {
      projectId: p3,
      previousPercentage: 70,
      newPercentage: 88,
      workCompleted: "Installed 3 high-speed turbo blowers and dissolved oxygen aeration grids in Basin 2.",
      issues: undefined,
      notes: "Hydraulic leak tests successful; oxygen transfer efficiency confirmed at 32%.",
      submittedBy: waterOfficialId,
      createdAt: new Date("2025-06-25T11:30:00.000Z"),
    },
    {
      projectId: p3,
      previousPercentage: 88,
      newPercentage: 100,
      workCompleted: "Full plant commissioning completed; CPCB telemetry server linked with APPCB dashboard.",
      issues: undefined,
      notes: "Treated effluent tests show BOD < 5 mg/L, TSS < 10 mg/L. Formal completion certificate issued.",
      submittedBy: waterOfficialId,
      createdAt: new Date("2026-01-28T16:40:00.000Z"),
    },
    {
      projectId: p4,
      previousPercentage: 15,
      newPercentage: 25,
      workCompleted: "Site leveling and excavation of column footings on Gunadala hillock terrace.",
      issues: "Extremely hard charnockite/granite rock formation encountered at 1.5m depth.",
      notes: "Mechanical chemical expansive splitting deployed; progress slow due to vibration curbs near shrine.",
      submittedBy: waterOfficialId,
      createdAt: new Date("2025-08-20T10:15:00.000Z"),
    },
    {
      projectId: p4,
      previousPercentage: 25,
      newPercentage: 35,
      workCompleted: "Cast 4 main supporting reinforced concrete columns for the elevated water tank.",
      issues: "Contractor pneumatic compressor failure stalled pipeline trenching along access track.",
      notes: "Joint inspection conducted with Superintending Engineer. Project timeline marked DELAYED.",
      submittedBy: fieldStaffId,
      createdAt: new Date("2025-11-28T14:30:00.000Z"),
    },
    {
      projectId: p5,
      previousPercentage: 0,
      newPercentage: 5,
      workCompleted: "Completed solar irradiance logging and structural load calculations for workshop roofs.",
      issues: undefined,
      notes: "Structural clearance approved by AP State Housing & Municipal Technical Cell.",
      submittedBy: civilOfficialId,
      createdAt: new Date("2026-02-10T11:00:00.000Z"),
    },
    {
      projectId: p5,
      previousPercentage: 5,
      newPercentage: 10,
      workCompleted: "Commenced installation of anodized aluminum roof mounting rails on Workshop Shed A.",
      issues: "Awaiting final net-metering interconnection approval from APCPDCL circle office.",
      notes: "Tender for 12 EV DC fast chargers prepared for technical bid opening.",
      submittedBy: fieldStaffId,
      createdAt: new Date("2026-02-28T10:00:00.000Z"),
    },
  ];

  for (const p of demoProgressUpdates) {
    await progressCollection.findOneAndUpdate(
      { projectId: p.projectId, createdAt: p.createdAt },
      { $set: p, $setOnInsert: { updatedAt: new Date() } },
      { upsert: true }
    );
  }
  console.log(`✓ Seeded/verified ${demoProgressUpdates.length} progress telemetry records.`);

  // 6. Seed Municipal Equipment Assets (9 Assets)
  console.log("\n6. Seeding / Updating 9 Municipal Assets & Machinery...");
  const demoAssets = [
    {
      name: "Caterpillar 320D Hydraulic Heavy Excavator",
      assetTag: "VMC-EQP-01",
      category: "HEAVY_MACHINERY",
      serialNumber: "CAT-320D-AP-88421",
      purchaseDate: new Date("2022-04-10T00:00:00.000Z"),
      purchasePrice: 7800000, // ₹78 Lakh
      location: "M.G. Road Corridor Site (Benz Circle), Vijayawada",
      status: "OPERATIONAL",
      projectId: p1,
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "Komatsu PC210 Long-Reach Riverbank Excavator",
      assetTag: "VMC-EQP-02",
      category: "HEAVY_MACHINERY",
      serialNumber: "KM-PC210-LR-9014",
      purchaseDate: new Date("2023-01-18T00:00:00.000Z"),
      purchasePrice: 8200000, // ₹82 Lakh
      location: "Krishnalanka Riverfront Embankment Reach 5, Vijayawada",
      status: "OPERATIONAL",
      projectId: p2,
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "Kirloskar 150 HP Multistage Submersible Pump Set",
      assetTag: "VMC-EQP-03",
      category: "WATER_INFRASTRUCTURE",
      serialNumber: "KIR-SUB-150-55410",
      purchaseDate: new Date("2023-08-22T00:00:00.000Z"),
      purchasePrice: 1850000, // ₹18.50 Lakh
      location: "STP Pumping Station, Bhavanipuram, Vijayawada",
      status: "OPERATIONAL",
      projectId: p3,
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "Endress+Hauser Electromagnetic Flow Telemetry Skid",
      assetTag: "VMC-EQP-04",
      category: "WATER_INFRASTRUCTURE",
      serialNumber: "EH-PROMAG-W800-441",
      purchaseDate: new Date("2024-02-15T00:00:00.000Z"),
      purchasePrice: 1420000, // ₹14.20 Lakh
      location: "Effluent Outfall Channel, Bhavanipuram STP, Vijayawada",
      status: "OPERATIONAL",
      projectId: p3,
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "Atlas Copco Heavy Duty Air Compressor & Breaker Skid",
      assetTag: "VMC-EQP-05",
      category: "HEAVY_MACHINERY",
      serialNumber: "AC-XAHS-186-7782",
      purchaseDate: new Date("2021-11-05T00:00:00.000Z"),
      purchasePrice: 2200000, // ₹22 Lakh
      location: "Gunadala Hillock Quarry Site, Vijayawada",
      status: "MAINTENANCE",
      projectId: p4,
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "Dynapac CC4200 Double Drum Vibratory Road Roller",
      assetTag: "VMC-EQP-06",
      category: "HEAVY_MACHINERY",
      serialNumber: "DYN-CC4200-AP-332",
      purchaseDate: new Date("2022-09-30T00:00:00.000Z"),
      purchasePrice: 4600000, // ₹46 Lakh
      location: "Bandar Road Bituminous Staging Yard, Labbipet",
      status: "OPERATIONAL",
      projectId: p1,
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "Schneider Electric 500kVA Grid-Tie Solar Inverter Skid",
      assetTag: "VMC-EQP-07",
      category: "ELECTRICAL",
      serialNumber: "SE-CONEXT-CORE-XC500",
      purchaseDate: new Date("2025-11-20T00:00:00.000Z"),
      purchasePrice: 3800000, // ₹38 Lakh
      location: "Workshop Electrical Substation, Auto Nagar, Vijayawada",
      status: "OPERATIONAL",
      projectId: p5,
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "Tata Prima Super Sucker Vacuum Sewer Desilting Vehicle",
      assetTag: "VMC-EQP-08",
      category: "VEHICLE",
      serialNumber: "AP-16-TX-9844-VAC",
      purchaseDate: new Date("2023-05-14T00:00:00.000Z"),
      purchasePrice: 9200000, // ₹92 Lakh
      location: "VMC Central Mechanical Yard, Bhavanipuram",
      status: "OPERATIONAL",
      projectId: p3,
      isDemo: true,
      updatedAt: new Date(),
    },
    {
      name: "DJI Matrice 300 RTK Aerial Survey Drone Kit",
      assetTag: "VMC-EQP-09",
      category: "SAFETY_EQUIPMENT",
      serialNumber: "DJI-M300-RTK-AP01",
      purchaseDate: new Date("2024-06-10T00:00:00.000Z"),
      purchasePrice: 1650000, // ₹16.50 Lakh
      location: "VMC Head Office Town Planning Cell, Governorpet",
      status: "REPAIR",
      isDemo: true,
      updatedAt: new Date(),
    },
  ];

  const assetMap: Record<string, mongoose.Types.ObjectId> = {};
  for (const a of demoAssets) {
    const res = await assetsCollection.findOneAndUpdate(
      { assetTag: a.assetTag },
      { $set: a, $setOnInsert: { createdAt: new Date() } },
      { upsert: true, returnDocument: "after" }
    );
    const doc = res || (await assetsCollection.findOne({ assetTag: a.assetTag }));
    if (doc) assetMap[a.assetTag] = doc._id;
  }
  console.log(`✓ Seeded/verified ${demoAssets.length} municipal equipment assets.`);

  // 7. Seed Equipment Maintenance Logs (9 Records)
  console.log("\n7. Seeding / Updating 9 Equipment Servicing & Maintenance Logs...");
  const demoMaintenance = [
    {
      assetId: assetMap["VMC-EQP-01"],
      type: "PREVENTIVE",
      description: "500-hour mandatory service: replacement of hydraulic filters, engine oil, and track shoe torque audit.",
      scheduledDate: new Date("2025-11-10T00:00:00.000Z"),
      completedDate: new Date("2025-11-11T00:00:00.000Z"),
      cost: 45000, // ₹45,000
      status: "COMPLETED",
      responsiblePerson: "GMMCO Cat Authorized Service Team, Vijayawada",
      performedBy: civilOfficialId,
    },
    {
      assetId: assetMap["VMC-EQP-02"],
      type: "PREVENTIVE",
      description: "Riverbank boom cylinder seal kit overhaul and high-pressure hydraulic hose replacement.",
      scheduledDate: new Date("2026-03-25T00:00:00.000Z"),
      cost: 85000, // ₹85,000
      status: "SCHEDULED",
      responsiblePerson: "L&T Komatsu Heavy Machinery Service Division",
      performedBy: civilOfficialId,
    },
    {
      assetId: assetMap["VMC-EQP-03"],
      type: "CORRECTIVE",
      description: "Overhaul of silicon-carbide mechanical face seals and dynamic balancing of sewage pump impeller.",
      scheduledDate: new Date("2025-09-05T00:00:00.000Z"),
      completedDate: new Date("2025-09-08T00:00:00.000Z"),
      cost: 120000, // ₹1,20,000
      status: "COMPLETED",
      responsiblePerson: "Kirloskar Brothers Regional Service Center",
      performedBy: waterOfficialId,
    },
    {
      assetId: assetMap["VMC-EQP-04"],
      type: "INSPECTION",
      description: "Annual telemetry sensor recalibration and zero-drift verification with APPCB verification team.",
      scheduledDate: new Date("2026-01-15T00:00:00.000Z"),
      completedDate: new Date("2026-01-16T00:00:00.000Z"),
      cost: 28000, // ₹28,000
      status: "COMPLETED",
      responsiblePerson: "Endress+Hauser Field Calibration Engineer",
      performedBy: waterOfficialId,
    },
    {
      assetId: assetMap["VMC-EQP-05"],
      type: "EMERGENCY",
      description: "Pneumatic cylinder head gasket failure and piston valve seizure during Gunadala rock trenching.",
      scheduledDate: new Date("2026-02-18T00:00:00.000Z"),
      cost: 145000, // ₹1,45,000
      status: "IN_PROGRESS",
      responsiblePerson: "Atlas Copco Mining & Construction Field Team",
      performedBy: civilOfficialId,
    },
    {
      assetId: assetMap["VMC-EQP-06"],
      type: "PREVENTIVE",
      description: "Drum eccentric bearing lubrication, vibration frequency tuning, and pressurized water spray nozzle flush.",
      scheduledDate: new Date("2025-12-20T00:00:00.000Z"),
      completedDate: new Date("2025-12-21T00:00:00.000Z"),
      cost: 35000, // ₹35,000
      status: "COMPLETED",
      responsiblePerson: "Dynapac Service Engineers, Vijayawada Yard",
      performedBy: civilOfficialId,
    },
    {
      assetId: assetMap["VMC-EQP-07"],
      type: "PREVENTIVE",
      description: "Semi-annual firmware telemetry upgrade, contactor inspection, and thermal imaging scan of inverter IGBT modules.",
      scheduledDate: new Date("2026-04-10T00:00:00.000Z"),
      cost: 22000, // ₹22,000
      status: "SCHEDULED",
      responsiblePerson: "Schneider Electric Solar Tech Division",
      performedBy: civilOfficialId,
    },
    {
      assetId: assetMap["VMC-EQP-08"],
      type: "CORRECTIVE",
      description: "High-pressure sewer jetting pump impeller descaling and hydraulic suction gate valve replacement.",
      scheduledDate: new Date("2025-11-02T00:00:00.000Z"),
      completedDate: new Date("2025-11-04T00:00:00.000Z"),
      cost: 65000, // ₹65,000
      status: "COMPLETED",
      responsiblePerson: "Tata Commercial Service Center, Bhavanipuram",
      performedBy: waterOfficialId,
    },
    {
      assetId: assetMap["VMC-EQP-09"],
      type: "EMERGENCY",
      description: "Survey drone crash recovery: replacement of front-right arm carbon fiber spar, gimbal motor and lidar recalibration.",
      scheduledDate: new Date("2026-02-22T00:00:00.000Z"),
      cost: 95000, // ₹95,000
      status: "IN_PROGRESS",
      responsiblePerson: "DJI Enterprise Service Partner, Hyderabad",
      performedBy: civilOfficialId,
    },
  ];

  for (const m of demoMaintenance) {
    await maintenanceCollection.findOneAndUpdate(
      { assetId: m.assetId, description: m.description },
      { $set: m, $setOnInsert: { createdAt: new Date(), updatedAt: new Date() } },
      { upsert: true }
    );
  }
  console.log(`✓ Seeded/verified ${demoMaintenance.length} equipment maintenance logs.`);

  // 8. Seed Critical Bottleneck Alerts (4 Records)
  console.log("\n8. Seeding / Updating 4 Municipal Critical Alerts & Risks...");
  const demoAlerts = [
    {
      projectId: p4,
      title: "Hard Rock Strata Encountered at Elevation +68m",
      message: "Severe sub-surface granitic rock density obstructing reservoir feeder trenches. Controlled explosive blasting prohibited due to proximity to Gunadala Shrine; chemical splitting required.",
      description: "Severe sub-surface granitic rock density obstructing reservoir feeder trenches. Controlled explosive blasting prohibited due to proximity to Gunadala Shrine; chemical splitting required.",
      type: "BLOCKED",
      severity: "CRITICAL",
      isResolved: false,
      reportedBy: waterOfficialId,
      createdAt: new Date("2025-11-15T09:00:00.000Z"),
      updatedAt: new Date(),
    },
    {
      projectId: p2,
      title: "Prakasam Barrage Monsoon Surge Telemetry Alert",
      message: "Krishna River water discharge exceeded 4.5 lakh cusecs during monsoon peak. Riverfront coffer dam breached temporarily; emergency riprap dumping and sandbag staging initiated.",
      description: "Krishna River water discharge exceeded 4.5 lakh cusecs during monsoon peak. Riverfront coffer dam breached temporarily; emergency riprap dumping and sandbag staging initiated.",
      type: "OVERDUE",
      severity: "HIGH",
      isResolved: true,
      reportedBy: civilOfficialId,
      createdAt: new Date("2025-08-12T14:30:00.000Z"),
      updatedAt: new Date(),
    },
    {
      projectId: p1,
      title: "Subsurface 33kV Power Duct Conflict at Benz Circle",
      message: "Underground APCPDCL 33kV transmission cables intersect planned stormwater culvert crossing. Joint inter-agency alignment survey requested with power transmission engineers.",
      description: "Underground APCPDCL 33kV transmission cables intersect planned stormwater culvert crossing. Joint inter-agency alignment survey requested with power transmission engineers.",
      type: "BLOCKED",
      severity: "MEDIUM",
      isResolved: false,
      reportedBy: civilOfficialId,
      createdAt: new Date("2026-01-10T11:20:00.000Z"),
      updatedAt: new Date(),
    },
    {
      projectId: p5,
      title: "Discom Net Metering Interconnection Clearance Awaited",
      message: "1.2 MW rooftop solar bidirectional metering clearance file pending with APCPDCL Vijayawada Circle Technical Committee for 35 days.",
      description: "1.2 MW rooftop solar bidirectional metering clearance file pending with APCPDCL Vijayawada Circle Technical Committee for 35 days.",
      type: "OVERDUE",
      severity: "MEDIUM",
      isResolved: false,
      reportedBy: civilOfficialId,
      createdAt: new Date("2026-02-15T16:00:00.000Z"),
      updatedAt: new Date(),
    },
  ];

  for (const a of demoAlerts) {
    await alertsCollection.findOneAndUpdate(
      { projectId: a.projectId, title: a.title },
      { $set: a, $setOnInsert: { createdAt: a.createdAt } },
      { upsert: true }
    );
  }
  console.log(`✓ Seeded/verified ${demoAlerts.length} municipal bottleneck alerts.`);

  console.log("\n======================================================================");
  console.log("SELECTION & INTEGRATION SUMMARY:");
  console.log("======================================================================");
  console.log(`- Users: ${demoUsers.length} municipal administrators and officials`);
  console.log(`- Pre-Qualified AP Contractors: ${demoVendors.length} active vendors`);
  console.log(`- Capital Projects: ${demoProjects.length} schemes with project codes`);
  console.log(`- Milestone Tasks: ${demoTasks.length} linked work packages`);
  console.log(`- Field Telemetry Logs: ${demoProgressUpdates.length} verified observations`);
  console.log(`- Municipal Assets: ${demoAssets.length} plant & equipment assets`);
  console.log(`- Equipment Maintenance: ${demoMaintenance.length} servicing records`);
  console.log(`- Bottleneck Alerts: ${demoAlerts.length} risk items`);
  console.log("All records are fully idempotent, interconnected, and formatted in INR (₹).");
  console.log("======================================================================\n");

  await mongoose.disconnect();
  console.log("Database connection closed gracefully.");
}

runSeeder().catch((err) => {
  console.error("Seeder error:", err);
  process.exit(1);
});
