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
  const [gpsBusy, setGpsBusy] = useState(false); const [copied, setCopied] = useState(false);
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
    setGpsBusy(true); setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => { setPin({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setGpsBusy(false); },
      () => { setError("GPS permission denied — tap the map to drop the pin instead."); setGpsBusy(false); },
      { timeout: 10000 });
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
        <div className="card space-y-3">
          <h1 className="page-title">{result.merged
            ? "✅ Thanks — your report was merged with an existing issue nearby"
            : "✅ Report submitted"}</h1>
          {result.merged && <p className="text-sm text-slate-600">Another citizen already reported the same
            fault within ~150 m, so we added yours as report #{i.reportCount}. More reports raise its priority.</p>}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">Tracking code:</span>
            <span className="rounded-lg bg-pulse-900 px-3 py-1 font-mono text-lg font-bold tracking-wide text-white">{i.trackingCode}</span>
            <button type="button" className="btn-ghost px-3 py-1 text-sm"
              onClick={async () => { try { await navigator.clipboard.writeText(i.trackingCode); setCopied(true); } catch {} }}>
              {copied ? "✓ Copied" : "Copy code"}</button>
          </div>
          <p className="helper">Save this code — it is how you follow the repair on the Track page, no account needed.</p>
          <p className="font-bold">{i.title}</p>
          <div className="flex flex-wrap gap-2"><BandBadge band={i.priorityBand} score={i.priorityScore} /></div>
          <AiStatusLabel issue={i} />
          {i.aiEvidence && <p className="text-sm text-slate-600"><b>AI evidence:</b> {i.aiEvidence}</p>}
          <div className="flex flex-wrap gap-3">
            <Link href={`/track?code=${i.trackingCode}`} className="btn-amber">Track this issue</Link>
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
        <h1 className="page-title">{t.title}</h1>
        <div dir="ltr" role="group" aria-label="Language / زبان" className="flex shrink-0 overflow-hidden rounded-xl border border-line bg-white text-sm font-bold shadow-calm">
          <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")} className={"min-h-[44px] px-3.5 py-2 transition " + (lang === "en" ? "bg-pulse-900 text-white" : "bg-white text-slate-600 hover:bg-pulse-50")}>English</button>
          <button type="button" aria-pressed={lang === "ur"} onClick={() => setLang("ur")} className={"min-h-[44px] px-3.5 py-2 transition " + (lang === "ur" ? "bg-pulse-900 text-white" : "bg-white text-slate-600 hover:bg-pulse-50")}>اردو</button>
        </div>
      </div>
      <p className="page-sub">{t.sub}</p>
      <form onSubmit={submit} className="card space-y-5">
        <ol className="flex items-center gap-2" aria-label={lang === "ur" ? "پیش رفت" : "Report progress"}>
          {[[lang === "ur" ? "تصویر" : "Photo", !!photo],
            [lang === "ur" ? "مقام" : "Location", !!pin],
            [lang === "ur" ? "تفصیل" : "Details", !!form.title.trim()]].map(([label, done], idx) => (
            <li key={label as string} className="flex flex-1 items-center gap-2" aria-current={idx === 0 && !photo || idx === 1 && photo && !pin || idx === 2 && photo && !!pin ? "step" : undefined}>
              <span aria-hidden className={"grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-extrabold " +
                (done ? "bg-pulse-900 text-white" : "bg-[#f0ece3] text-slate-500")}>{done ? "✓" : idx + 1}</span>
              <span className={"text-[13px] font-bold " + (done ? "text-pulse-900" : "text-slate-500")}>{label as string}</span>
              {idx < 2 && <span aria-hidden className={"h-px flex-1 " + (done ? "bg-pulse-600" : "bg-line")} />}
            </li>))}
        </ol>
        <div className="step-head pt-1">
          <span aria-hidden className="step-num">1</span>
          <div><h2 className="section-title">{lang === "ur" ? "تصویر" : "Photo"}</h2>
          <p className="helper !mt-0">{lang === "ur" ? "اے آئی اس تصویر سے خرابی پہچانے گی۔" : "AI reads the fault from this photo."}</p></div>
        </div>
        <div>
          <label className="label" htmlFor="report-photo">{t.photo} <span aria-hidden className="text-red-600">*</span></label>
          <label htmlFor="report-photo"
            className={"flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition hover:border-pulse-400 hover:bg-pulse-50 " +
              (photo ? "border-pulse-600 bg-pulse-50" : "border-[#d8d2c6] bg-[#fbf9f5]")}>
            <span aria-hidden className="text-3xl">{photo ? "✅" : "📸"}</span>
            <span className="font-semibold text-pulse-800">{photo ? (lang === "ur" ? "تصویر منتخب ہے — بدلنے کے لیے کلک کریں" : "Photo selected — tap to change") : (lang === "ur" ? "تصویر لینے یا منتخب کرنے کے لیے کلک کریں" : "Tap to take or choose a photo")}</span>
            <span className="text-xs text-slate-500">{t.photoHint}</span>
          </label>
          <input id="report-photo" type="file" accept="image/jpeg,image/png,image/webp" capture="environment"
            onChange={onPhoto} className="sr-only" aria-required="true" />
          {photo && (
            <div className="relative mt-2">
              <img src={photo} alt="Evidence preview" className="max-h-56 w-full rounded-2xl border border-line object-cover" />
              <button type="button" onClick={() => setPhoto("")}
                className="absolute right-2 top-2 inline-flex min-h-[44px] items-center rounded-full bg-black/65 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-black/80">
                ✕ {lang === "ur" ? "ہٹائیں" : "Remove"}</button>
            </div>)}
        </div>
        <div className="step-head pt-1">
          <span aria-hidden className="step-num">2</span>
          <div><h2 className="section-title">{lang === "ur" ? "مقام" : "Location"}</h2>
          <p className="helper !mt-0">{lang === "ur" ? "علاقہ منتخب کریں، پھر پن لگائیں یا GPS استعمال کریں۔" : "Pick the area, then drop the pin or use GPS."}</p></div>
        </div>
        <div>
          <label className="label" htmlFor="report-area">{t.area} <span aria-hidden className="text-red-600">*</span></label>
            <select id="report-area" className="input" value={form.areaId}
              onChange={(e) => { const a = areas.find((x) => x.id === e.target.value);
                setForm({ ...form, areaId: e.target.value });
                if (a && !pin) setPin({ lat: a.lat, lng: a.lng }); }}>
              {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
        </div>
        <div>
          <span className="label">{t.pin} <span aria-hidden className="text-red-600">*</span></span>
          <MapView pins={[]} height={300} pick={pin}
            center={area ? { lat: area.lat, lng: area.lng } : SAHIWAL}
            onPick={(lat, lng) => setPin({ lat, lng })} />
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button type="button" onClick={useGps} disabled={gpsBusy} aria-busy={gpsBusy} className="btn-ghost">
              {gpsBusy && <span className="spinner" aria-hidden />}{gpsBusy ? "…" : t.gps}</button>
            {pin
              ? <span className="text-sm font-semibold text-pulse-700">✓ {lang === "ur" ? "پن لگ گیا" : "Pin set"} <span dir="ltr" className="font-mono text-xs font-normal text-slate-500">{pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}</span></span>
              : <span className="text-sm font-semibold text-amber-700">{lang === "ur" ? "ابھی پن نہیں لگا" : "No pin yet — tap the map or use GPS"}</span>}
          </div>
        </div>
        <div className="step-head pt-1">
          <span aria-hidden className="step-num">3</span>
          <div><h2 className="section-title">{lang === "ur" ? "تفصیل" : "Details"}</h2>
          <p className="helper !mt-0">{lang === "ur" ? "قسم، مختصر عنوان، اور جو بھی مددگار ہو۔" : "Category, a short title, anything else that helps."}</p></div>
        </div>
        <div>
          <span className="label" id="report-category-label">{t.category} <span aria-hidden className="text-red-600">*</span></span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-labelledby="report-category-label">
            {CATEGORIES.map((c) => (
              <button type="button" key={c.id} aria-pressed={form.category === c.id} onClick={() => setForm({ ...form, category: c.id })}
                className={"min-h-[48px] rounded-xl border px-3 py-2.5 text-start text-sm font-semibold transition " +
                  (form.category === c.id ? "border-pulse-900 bg-pulse-900 text-white" : "border-line bg-white text-slate-700 hover:border-pulse-300 hover:bg-pulse-50")}>
                <span aria-hidden>{c.icon}</span> {lang === "ur" ? c.ur : c.en}{form.category === c.id ? " ✓" : ""}</button>))}
          </div>
        </div>
        <div><label className="label" htmlFor="report-title">{t.issueTitle} <span aria-hidden className="text-red-600">*</span></label>
          <input id="report-title" className="input" placeholder={t.titlePh} value={form.title} required aria-required="true" maxLength={120}
            onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
        <div><label className="label" htmlFor="report-desc">{t.desc}</label>
          <textarea id="report-desc" className="input" rows={3} placeholder={t.descPh} value={form.description} maxLength={1000}
            onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        <div><label className="label" htmlFor="report-name">{t.name}</label>
            <input id="report-name" className="input" autoComplete="name" value={form.reporterName}
              onChange={(e) => setForm({ ...form, reporterName: e.target.value })} /></div>
        {error && <p className="error-box" role="alert">{error}</p>}
        <button className="btn-amber w-full text-base" disabled={busy} aria-busy={busy}>{busy && <span className="spinner" aria-hidden />}{busy ? t.analysing : t.submit}</button>
        <p className="helper text-center"><span aria-hidden className="text-red-600">*</span> {lang === "ur" ? "ضروری خانے" : "Required fields"}</p>
      </form>
    </div>
  );
}
