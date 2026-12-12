import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../lib/password";
import { categoryById, DEPARTMENTS } from "../lib/constants";
import { priorityFor } from "../lib/issues";
import { samplePhoto } from "../lib/placeholder";

const prisma = new PrismaClient();
const day = 864e5;
const daysAgo = (n: number) => new Date(Date.now() - n * day);
// Deterministic jitter so seed coordinates are stable between runs.
let seedN = 42;
const rand = () => { seedN = (seedN * 1103515245 + 12345) % 2147483648; return seedN / 2147483648; };

const AREAS = [
  ["Jinnah Chowk / GT Road", 0.95, 30.6689, 73.1055, "Main arterial road, heavy traffic"],
  ["Civil Hospital Road", 0.90, 30.6641, 73.1089, "Hospital access road"],
  ["Ghalla Mandi", 0.85, 30.6715, 73.0998, "Grain market, drainage load"],
  ["Railway Road", 0.80, 30.6738, 73.1137, "Station approach, parking pressure"],
  ["University Road (CUI)", 0.80, 30.6412, 73.1289, "University route, student traffic"],
  ["Noor Shah Road", 0.70, 30.6555, 73.0950, "Link road"],
  ["Farid Town", 0.65, 30.6590, 73.1220, "Residential, waste collection"],
  ["Tariq Bin Ziyad Colony", 0.60, 30.6805, 73.1205, "Residential"],
  ["Shadab Town", 0.55, 30.6860, 73.1040, "Residential"],
  ["Kot Khadim Ali Shah", 0.50, 30.6500, 73.0850, "Peri-urban"],
] as const;

// [title, category, area, status, createdDaysAgo, reports, severity, safety, resolvedDaysAgo|null, assigneeEmail|null]
const ISSUES: [string,string,string,string,number,number,number,number,number|null,string|null][] = [
  // Open, high priority — the live queue
  ["Large pothole at Jinnah Chowk turning", "pothole", "Jinnah Chowk / GT Road", "reported", 2, 9, 5, 5, null, null],
  ["Sewer water standing on Civil Hospital Road", "drainage", "Civil Hospital Road", "verified", 4, 7, 5, 4, null, null],
  ["Garbage heap blocking Farid Town main street", "garbage", "Farid Town", "assigned", 5, 6, 4, 3, null, "field@citypulse.demo"],
  ["Streetlights out on University Road stretch", "streetlight", "University Road (CUI)", "in_progress", 6, 5, 3, 4, null, "field@citypulse.demo"],
  ["Cars parked on footpath near Railway Station", "parking", "Railway Road", "reported", 1, 4, 2, 4, null, null],
  ["Broken road edge near Ghalla Mandi gate", "pothole", "Ghalla Mandi", "verified", 8, 5, 4, 4, null, null],
  ["Overflowing drain in Tariq Bin Ziyad Colony", "drainage", "Tariq Bin Ziyad Colony", "reported", 3, 3, 4, 3, null, null],
  ["Garbage container overflowing, Shadab Town", "garbage", "Shadab Town", "assigned", 7, 4, 3, 2, null, "field2@citypulse.demo"],
  ["Flickering streetlight, Noor Shah Road", "streetlight", "Noor Shah Road", "reported", 9, 2, 2, 3, null, null],
  ["Water leak at Kot Khadim Ali Shah chowk", "drainage", "Kot Khadim Ali Shah", "in_progress", 11, 3, 3, 3, null, "field2@citypulse.demo"],
  ["Potholes cluster on GT Road service lane", "pothole", "Jinnah Chowk / GT Road", "assigned", 12, 8, 4, 5, null, "field@citypulse.demo"],
  ["Illegal parking outside Civil Hospital gate", "parking", "Civil Hospital Road", "verified", 2, 6, 3, 5, null, null],
  // Historical resolved — predictive patterns (recurring hotspots)
  ["Drain blockage, Ghalla Mandi (recurring)", "drainage", "Ghalla Mandi", "resolved", 18, 5, 4, 3, 12, "field2@citypulse.demo"],
  ["Drain overflow after rain, Ghalla Mandi", "drainage", "Ghalla Mandi", "resolved", 34, 6, 5, 3, 27, "field2@citypulse.demo"],
  ["Sewer choke, Ghalla Mandi inner street", "drainage", "Ghalla Mandi", "resolved", 52, 4, 4, 3, 45, "field@citypulse.demo"],
  ["Pothole patched, GT Road near Jinnah Chowk", "pothole", "Jinnah Chowk / GT Road", "resolved", 22, 7, 5, 5, 16, "field@citypulse.demo"],
  ["Road crater repaired, GT Road", "pothole", "Jinnah Chowk / GT Road", "resolved", 47, 8, 5, 4, 40, "field@citypulse.demo"],
  ["Garbage cleared, Farid Town Block C", "garbage", "Farid Town", "resolved", 15, 5, 3, 2, 13, "field2@citypulse.demo"],
  ["Waste heap removed, Farid Town market", "garbage", "Farid Town", "resolved", 29, 6, 4, 2, 25, "field@citypulse.demo"],
  ["Garbage overflow cleared, Farid Town", "garbage", "Farid Town", "resolved", 58, 4, 3, 2, 54, "field2@citypulse.demo"],
  ["Streetlight replaced, University Road", "streetlight", "University Road (CUI)", "resolved", 26, 3, 3, 4, 20, "field@citypulse.demo"],
  ["Dark stretch fixed, University Road", "streetlight", "University Road (CUI)", "resolved", 63, 4, 3, 4, 55, "field2@citypulse.demo"],
  ["Parking cleared, Railway Road", "parking", "Railway Road", "resolved", 20, 5, 2, 4, 18, "field@citypulse.demo"],
  ["Footpath parking removed, Railway Road", "parking", "Railway Road", "resolved", 44, 4, 2, 3, 41, "field2@citypulse.demo"],
  ["Water leak repaired, Civil Hospital Road", "drainage", "Civil Hospital Road", "resolved", 38, 5, 4, 4, 31, "field@citypulse.demo"],
  ["Pothole filled, Noor Shah Road", "pothole", "Noor Shah Road", "resolved", 55, 3, 4, 4, 48, "field@citypulse.demo"],
  ["Streetlight repaired, Shadab Town", "streetlight", "Shadab Town", "resolved", 70, 2, 2, 3, 64, "field2@citypulse.demo"],
  ["Garbage cleared, Tariq Bin Ziyad Colony", "garbage", "Tariq Bin Ziyad Colony", "resolved", 76, 3, 3, 2, 72, "field@citypulse.demo"],
  ["Drain desilted, Kot Khadim Ali Shah", "drainage", "Kot Khadim Ali Shah", "resolved", 84, 2, 3, 2, 76, "field2@citypulse.demo"],
  ["Broken bench and litter, Farid Town park", "other", "Farid Town", "resolved", 33, 2, 2, 1, 28, "field@citypulse.demo"],
];

async function main() {
  await prisma.aiLog.deleteMany(); await prisma.statusEvent.deleteMany();
  await prisma.report.deleteMany(); await prisma.issue.deleteMany();
  await prisma.user.deleteMany(); await prisma.area.deleteMany();
  await prisma.department.deleteMany();

  const pw = hashPassword("demo1234");
  const users: Record<string, any> = {};
  for (const [name, email, role] of [
    ["Ayesha Khan", "citizen@citypulse.demo", "citizen"],
    ["Bilal Ahmed", "citizen2@citypulse.demo", "citizen"],
    ["Municipal Officer", "authority@citypulse.demo", "authority"],
    ["Imran — Field Lead", "field@citypulse.demo", "field"],
    ["Usman — Field Technician", "field2@citypulse.demo", "field"],
  ]) users[email] = await prisma.user.create({ data: { name, email, role, passwordHash: pw } });

  const areas: Record<string, any> = {};
  for (const [name, importance, lat, lng, note] of AREAS)
    areas[name] = await prisma.area.create({ data: { name, importance, lat, lng, note } });
  const depts: Record<string, any> = {};
  for (const name of DEPARTMENTS)
    depts[name] = await prisma.department.create({ data: { name } });

  let n = 0;
  for (const [title, category, areaName, status, createdAgo, reports, severity, safety, resolvedAgo, assignee] of ISSUES) {
    n++;
    const area = areas[areaName]; const cat = categoryById(category);
    const createdAt = daysAgo(createdAgo);
    const p = priorityFor({ severity, safetyRisk: safety, category,
      importance: area.importance, reportCount: reports, createdAt });
    const issue = await prisma.issue.create({ data: {
      trackingCode: "CP-S" + String(n).padStart(4, "0"),
      title, description: "Seeded sample issue for demonstration (simulated data).",
      category, aiCategory: category, status,
      lat: area.lat + (rand() - 0.5) * 0.006, lng: area.lng + (rand() - 0.5) * 0.006,
      areaId: area.id, reporterName: "Sample citizen", isSample: true,
      photoData: samplePhoto(category, cat.en),
      severity, safetyRisk: safety, aiConfidence: 0.82,
      aiEvidence: "Sample seeded analysis (simulated): fault pattern consistent with " + cat.en.toLowerCase() + ".",
      aiLimitations: "Seeded sample data — not a real AI call. Live reports use Gemini vision when a key is configured.",
      aiStatus: "sample", recommendedDepartment: cat.department,
      departmentId: ["assigned","in_progress","resolved"].includes(status) ? depts[cat.department].id : null,
      assignedToId: assignee ? users[assignee].id : null,
      priorityScore: p.score, priorityBand: p.band, scoreBreakdown: JSON.stringify(p.breakdown),
      reportCount: reports, estimatedCostMin: cat.costMin, estimatedCostMax: cat.costMax,
      createdAt, resolvedAt: resolvedAgo !== null ? daysAgo(resolvedAgo) : null,
    }});
    const flow = ["reported","verified","assigned","in_progress","resolved"];
    const upto = status === "rejected" ? 0 : flow.indexOf(status);
    for (let s = 0; s <= upto; s++) {
      const at = s === flow.length - 1 && resolvedAgo !== null
        ? daysAgo(resolvedAgo) : new Date(createdAt.getTime() + s * day * 0.8);
      await prisma.statusEvent.create({ data: { issueId: issue.id,
        fromStatus: s === 0 ? null : flow[s - 1], toStatus: flow[s],
        actorLabel: s === 0 ? "Sample citizen" : s <= 2 ? "Municipal Officer (authority)" : "Field team",
        note: s === 0 ? "Sample seeded report." : undefined, createdAt: at } });
    }
    await prisma.aiLog.create({ data: { issueId: issue.id, kind: "vision",
      model: "seed", status: "sample", detail: "Seeded sample analysis (simulated data)" } });
  }
  console.log(`Seeded ${Object.keys(users).length} users, ${AREAS.length} areas, ${DEPARTMENTS.length} departments, ${ISSUES.length} sample issues.`);
  console.log("Demo logins (password demo1234): citizen@ / citizen2@ / authority@ / field@ / field2@citypulse.demo");
}
main().finally(() => prisma.$disconnect());
