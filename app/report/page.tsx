"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api, compressPhoto } from "@/lib/client";
import MapView from "@/components/MapView";
import { CATEGORIES, SAHIWAL } from "@/lib/constants";
import { BandBadge, AiStatusLabel } from "@/components/IssueBits";

const T = {
  en: { title: "Report a civic fault", sub: "Photo + location is enough. AI will classify the fault and estimate severity; the authority verifies before assigning a repair team.",
    photo: "Evidence photo", photoHint: "JPG/PNG/WebP, max 8 MB. Compressed automatically. Do not include faces or number plates if avoidable.",
    category: "Category", area: "Area", pin: "Location — tap the map to drop the pin",
    gps: "📍 Use my GPS location", issueTitle: "Short title", titlePh: "e.g. Large pothole near Jinnah Chowk",
    desc: "Description (optional)", descPh: "What is wrong, since when, any danger?",
    name: "Your name (optional)", submit: "Submit report", analysing: "Analysing photo with AI…",
    needPhoto: "Please add a photo — AI needs it to classify the fault." },
  ur: { title: "شہری مسئلہ رپورٹ کریں", sub: "تصویر اور مقام کافی ہے۔ اے آئی خرابی کی قسم اور شدت کا اندازہ لگائے گی؛ مرمت سے پہلے اتھارٹی تصدیق کرے گی۔",
    photo: "ثبوت کی تصویر", photoHint: "JPG/PNG/WebP، زیادہ سے زیادہ 8 MB۔ تصویر خودکار طور پر چھوٹی ہو جائے گی۔",
    category: "قسم", area: "علاقہ", pin: "مقام — نقشے پر کلک کر کے پن لگائیں",
    gps: "📍 میری GPS لوکیشن استعمال کریں", issueTitle: "مختصر عنوان", titlePh: "مثلاً جناح چوک کے قریب بڑا کھڈا",
    desc: "تفصیل (اختیاری)", descPh: "مسئلہ کیا ہے، کب سے ہے، کوئی خطرہ؟",
    name: "آپ کا نام (اختیاری)", submit: "رپورٹ بھیجیں", analysing: "اے آئی تصویر کا تجزیہ کر رہی ہے…",
    needPhoto: "براہ کرم تصویر شامل کریں — اے آئی کو اس کی ضرورت ہے۔" },
};
export default function Report() {
  const [lang, setLang] = useState<"en" | "ur">("en");
  const t = T[lang];
  const [areas, setAreas] = useState<any[]>([]);
  const [form, setForm] = useState({ title: "", description: "", category: "pothole", areaId: "", reporterName: "" });
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [photo, setPhoto] = useState<string>("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);
  useEffect(() => { api("/api/areas").then((d) => { setAreas(d.areas);
    if (d.areas[0]) setForm((f) => ({ ...f, areaId: d.areas[0].id })); }).catch(() => {}); }, []);
  const area = useMemo(() => areas.find((a) => a.id === form.areaId), [areas, form.areaId]);
  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    try { setPhoto(await compressPhoto(file)); setError(""); }
    catch (err: any) { setError(err.message); }
  }
  function useGps() {
    if (!navigator.geolocation) return setError("GPS is not available in this browser — tap the map instead.");
    navigator.geolocation.getCurrentPosition(
      (pos) => setPin({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setError("GPS permission denied — tap the map to drop the pin instead."));
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError("");
    if (!photo) return setError(t.needPhoto);
    if (!pin) return setError("Please drop a pin on the map (or use GPS).");
    setBusy(true);
    try {
      const d = await api("/api/issues", { method: "POST",
        body: JSON.stringify({ ...form, lat: pin.lat, lng: pin.lng, photoData: photo }) });
      setResult(d);
    } catch (err: any) { setError(err.message); } finally { setBusy(false); }
  }
  if (result) {
    const i = result.issue;
    return (
      <div className="mx-auto max-w-2xl space-y-4" dir={lang === "ur" ? "rtl" : "ltr"}>
        <div className="card space-y-3 border-pulse-300 bg-pulse-50">
          <h1 className="text-2xl font-extrabold">{result.merged
            ? "✅ Thanks — your report was merged with an existing issue nearby"
            : "✅ Report submitted"}</h1>
          {result.merged && <p className="text-sm text-slate-600">Another citizen already reported the same
            fault within ~150 m, so we added yours as report #{i.reportCount}. More reports raise its priority.</p>}
          <p>Tracking code: <span className="rounded-lg bg-pulse-900 px-3 py-1 font-mono text-lg font-bold text-white">{i.trackingCode}</span></p>
          <p className="font-bold">{i.title}</p>
          <div className="flex flex-wrap gap-2"><BandBadge band={i.priorityBand} score={i.priorityScore} /></div>
          <AiStatusLabel issue={i} />
          {i.aiEvidence && <p className="text-sm text-slate-600"><b>AI evidence:</b> {i.aiEvidence}</p>}
          <div className="flex flex-wrap gap-3">
            <Link href={`/track?code=${i.trackingCode}`} className="btn">Track this issue</Link>
            <Link href={`/issues/${i.id}`} className="btn-ghost">View full detail</Link>
            <button className="btn-ghost" onClick={() => { setResult(null); setPhoto(""); setPin(null);
              setForm((f) => ({ ...f, title: "", description: "" })); }}>Report another</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-3xl space-y-4" dir={lang === "ur" ? "rtl" : "ltr"}>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">{t.title}</h1>
        <div className="flex overflow-hidden rounded-xl border border-pulse-200 text-sm font-bold">
          <button onClick={() => setLang("en")} className={"px-3 py-1.5 " + (lang === "en" ? "bg-pulse-600 text-white" : "bg-white")}>English</button>
          <button onClick={() => setLang("ur")} className={"px-3 py-1.5 " + (lang === "ur" ? "bg-pulse-600 text-white" : "bg-white")}>اردو</button>
        </div>
      </div>
      <p className="text-slate-600">{t.sub}</p>
      <form onSubmit={submit} className="card space-y-4">
        <div>
          <label className="label">{t.photo}</label>
          <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment"
            onChange={onPhoto} className="input" />
          <p className="mt-1 text-xs text-slate-500">{t.photoHint}</p>
          {photo && <img src={photo} alt="Evidence preview" className="mt-2 max-h-56 rounded-xl border" />}
        </div>
        <div>
          <label className="label">{t.category}</label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {CATEGORIES.map((c) => (
              <button type="button" key={c.id} onClick={() => setForm({ ...form, category: c.id })}
                className={"rounded-xl border px-3 py-2.5 text-left text-sm font-semibold " +
                  (form.category === c.id ? "border-pulse-600 bg-pulse-100 text-pulse-800" : "border-slate-300 bg-white")}>
                {c.icon} {lang === "ur" ? c.ur : c.en}</button>))}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">{t.area}</label>
            <select className="input" value={form.areaId}
              onChange={(e) => { const a = areas.find((x) => x.id === e.target.value);
                setForm({ ...form, areaId: e.target.value });
                if (a && !pin) setPin({ lat: a.lat, lng: a.lng }); }}>
              {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select></div>
          <div><label className="label">{t.name}</label>
            <input className="input" value={form.reporterName}
              onChange={(e) => setForm({ ...form, reporterName: e.target.value })} /></div>
        </div>
        <div>
          <label className="label">{t.pin}</label>
          <MapView pins={[]} height={300} pick={pin}
            center={area ? { lat: area.lat, lng: area.lng } : SAHIWAL}
            onPick={(lat, lng) => setPin({ lat, lng })} />
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button type="button" onClick={useGps} className="btn-ghost">{t.gps}</button>
            {pin && <span className="font-mono text-xs text-slate-500">{pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}</span>}
          </div>
        </div>
        <div><label className="label">{t.issueTitle}</label>
          <input className="input" placeholder={t.titlePh} value={form.title} required
            onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
        <div><label className="label">{t.desc}</label>
          <textarea className="input" rows={3} placeholder={t.descPh} value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
        <button className="btn w-full text-lg" disabled={busy}>{busy ? t.analysing : t.submit}</button>
      </form>
    </div>
  );
}
