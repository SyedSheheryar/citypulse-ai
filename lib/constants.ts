export const CATEGORIES = [
  { id: "pothole", en: "Pothole / road damage", ur: "کھڈا / سڑک کی خرابی", icon: "🕳️", color: "#dc2626",
    department: "Roads & Infrastructure", baseSeverity: 4, baseSafety: 4, costMin: 15000, costMax: 80000 },
  { id: "garbage", en: "Garbage overflow", ur: "کچرے کا ڈھیر", icon: "🗑️", color: "#16a34a",
    department: "Sanitation & Waste", baseSeverity: 3, baseSafety: 2, costMin: 3000, costMax: 15000 },
  { id: "streetlight", en: "Broken streetlight", ur: "خراب اسٹریٹ لائٹ", icon: "💡", color: "#d97706",
    department: "Street Lighting", baseSeverity: 3, baseSafety: 3, costMin: 5000, costMax: 25000 },
  { id: "drainage", en: "Drainage / water leak", ur: "نکاسی / پانی کا رساؤ", icon: "💧", color: "#2563eb",
    department: "Water & Sewerage", baseSeverity: 4, baseSafety: 3, costMin: 20000, costMax: 150000 },
  { id: "parking", en: "Illegal parking", ur: "غیر قانونی پارکنگ", icon: "🚗", color: "#7c3aed",
    department: "Traffic & Parking", baseSeverity: 2, baseSafety: 3, costMin: 1000, costMax: 5000 },
  { id: "other", en: "Other civic fault", ur: "دیگر شہری مسئلہ", icon: "⚠️", color: "#475569",
    department: "Parks & Public Spaces", baseSeverity: 2, baseSafety: 2, costMin: 5000, costMax: 50000 },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]["id"];
export const categoryById = (id: string) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[5];
export const DEPARTMENTS = ["Roads & Infrastructure","Sanitation & Waste","Street Lighting","Water & Sewerage","Traffic & Parking","Parks & Public Spaces"];
export const STATUSES = ["reported","verified","assigned","in_progress","resolved","rejected"] as const;
export const STATUS_LABEL: Record<string,string> = {
  reported:"Reported", verified:"Verified", assigned:"Assigned",
  in_progress:"In progress", resolved:"Resolved", rejected:"Rejected",
};
export const STATUS_UR: Record<string,string> = {
  reported:"رپورٹ ہو گیا", verified:"تصدیق شدہ", assigned:"تفویض شدہ",
  in_progress:"کام جاری ہے", resolved:"حل ہو گیا", rejected:"مسترد",
};
export const OPEN_STATUSES = ["reported","verified","assigned","in_progress"];
export const SAHIWAL = { lat: 30.6682, lng: 73.1114 };
export function trackingCode(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return "CP-" + s;
}
export const fmtPKR = (n: number) => "Rs. " + n.toLocaleString("en-PK");
