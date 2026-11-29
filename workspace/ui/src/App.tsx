import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { Icon } from "./icons";
import { Operations, EmailStatus } from "./Operations";
import { AgentWorkspace } from "./AgentWorkspace";
import { DueList } from "./FollowUps";
import { TodayView } from "./Today";
import { QuoteCompare, SaveQuote } from "./Procurement";
import { computeLanded } from "../../src/lib/landed";

type View = "today" | "home" | "landed" | "ai" | "assistant" | "supplier" | "klinik" | "email";
const NAV: { id: View; label: string; icon: string }[] = [
  { id: "today", label: "Hari ini", icon: "home" },
  { id: "home", label: "Beranda", icon: "home" },
  { id: "landed", label: "Landed Cost", icon: "calc" },
  { id: "ai", label: "Draf AI", icon: "ai" },
  { id: "assistant", label: "Personal Assistant", icon: "ai" },
  { id: "supplier", label: "Supplier", icon: "box" },
  { id: "klinik", label: "Klinik", icon: "users" },
  { id: "email", label: "Email", icon: "mail" },
];

/* Kartu kaca dengan tilt 3D halus (hanya mouse/pen). */
function Tilt({ children, className = "card" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0), y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 22 }), sy = useSpring(y, { stiffness: 220, damping: 22 });
  const rx = useTransform(sy, [-0.5, 0.5], [5, -5]), ry = useTransform(sx, [-0.5, 0.5], [-5, 5]);
  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      whileHover={{ y: -3 }}
      onPointerMove={(e) => {
        if (e.pointerType === "touch" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - r.left) / r.width - 0.5);
        y.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onPointerLeave={() => { x.set(0); y.set(0); }}
    >
      {children}
    </motion.div>
  );
}

/* CGI stage — penuh React Motion: parallax pointer, orbit kontinu, drag, reduced-motion. */
function CgiStage() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const mx = useMotionValue(0), my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 90, damping: 18 });
  const sy = useSpring(my, { stiffness: 90, damping: 18 });
  const ry = useTransform(sx, [-0.5, 0.5], [-22, 22]);
  const rx = useTransform(sy, [-0.5, 0.5], [16, -16]);
  const float = useTransform(sy, [-0.5, 0.5], [10, -10]);

  return (
    <motion.div
      ref={ref}
      className="cgi-stage"
      aria-hidden="true"
      onPointerMove={(e) => {
        if (e.pointerType === "touch" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width - 0.5);
        my.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onPointerLeave={() => { mx.set(0); my.set(0); }}
    >
      <motion.div className="cgi-rig" style={{ rotateX: reduce ? 0 : rx, rotateY: reduce ? 0 : ry, y: reduce ? 0 : float }}>
        <motion.i className="cgi-ring r1" style={{ rotateX: 68 }} animate={reduce ? {} : { rotateZ: 360 }} transition={{ duration: 26, repeat: Infinity, ease: "linear" }} />
        <motion.i className="cgi-ring r2" style={{ rotateY: 66 }} animate={reduce ? {} : { rotateZ: -360 }} transition={{ duration: 19, repeat: Infinity, ease: "linear" }} />
        <motion.i className="cgi-ring r3" style={{ rotateX: 72 }} animate={reduce ? {} : { rotateZ: 360 }} transition={{ duration: 34, repeat: Infinity, ease: "linear" }} />
        <motion.div
          className="cgi-core"
          drag={!reduce}
          style={{ z: 40 }}
          dragConstraints={ref}
          dragElastic={0.12}
          animate={reduce ? {} : { y: [0, -12, 0], scale: [1, 1.04, 1] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
        >
          <span>S3</span>
        </motion.div>
        <motion.span className="cgi-node n1" animate={reduce ? {} : { opacity: [0.35, 1, 0.35], scale: [1, 1.4, 1] }} transition={{ duration: 3.2, repeat: Infinity }} />
        <motion.span className="cgi-node n2" animate={reduce ? {} : { opacity: [1, 0.35, 1], scale: [1.3, 1, 1.3] }} transition={{ duration: 4.1, repeat: Infinity }} />
      </motion.div>
      <motion.span className="cgi-label l1" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>Sourcing</motion.span>
      <motion.span className="cgi-label l2" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 }}>Support</motion.span>
      <motion.span className="cgi-label l3" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }}>Supply</motion.span>
    </motion.div>
  );
}

const stagger = { show: { transition: { staggerChildren: 0.06 } } };
const rise = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const } } };

function Header({ title, sub, right }: { title: string; sub: string; right?: React.ReactNode }) {
  return (
    <div className="top">
      <div><h1>{title}</h1><p className="sub">{sub}</p></div>
      {right}
    </div>
  );
}

/* ---------------- Beranda ---------------- */
function Home({ go }: { go: (v: View) => void }) {
  const [api, setApi] = useState<"cek" | "ok" | "bad" | "unk">("cek");
  const [db, setDb] = useState<"cek" | "ok" | "bad" | "unk">("cek");
  useEffect(() => {
    const ac = new AbortController();
    fetch("/api/health", { signal: ac.signal })
      .then(async (r) => { const j = await r.json().catch(() => ({})); const reachable = r.ok || r.status === 401; setApi(r.ok ? "ok" : r.status === 401 ? "unk" : "bad"); setDb(r.ok ? (j.db ? "ok" : "bad") : reachable ? "unk" : "bad"); })
      .catch(() => { if (!ac.signal.aborted) { setApi("bad"); setDb("bad"); } });
    return () => ac.abort();
  }, []);
  const [sum, setSum] = useState<{ suppliers: Record<string, number>; clinics: Record<string, number>; followups: { overdue: number; soon: number } } | null>(null);
  useEffect(() => {
    const ac = new AbortController();
    fetch("/api/ops/summary", { signal: ac.signal }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) setSum(j); }).catch(() => { /* ringkasan opsional */ });
    return () => ac.abort();
  }, []);
  const total = (o?: Record<string, number>) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
  const st = (s: string) => (s === "ok" ? "Aktif" : s === "bad" ? "Tidak terhubung" : s === "unk" ? "Perlu login" : "Memeriksa…");
  const mods: { id: View; t: string; d: string; tag: string; soon?: boolean }[] = [
    { id: "landed", t: "Kalkulator Landed Cost", d: "Hitung biaya mendarat per unit dan harga jual dari target margin.", tag: "Aktif" },
    { id: "ai", t: "Asisten AI", d: "Menyusun draf balasan supplier dan ringkasan. Tidak pernah mengirim sendiri.", tag: "Backend tersedia" },
    { id: "supplier", t: "Pelacak Supplier & Sampel", d: "Status negosiasi, sampel, dan dokumen tiap supplier.", tag: "Aktif" },
    { id: "klinik", t: "CRM Klinik", d: "Daftar klinik, tindak lanjut WhatsApp, dan pesanan.", tag: "Aktif" },
  ];
  return (
    <motion.div variants={stagger} initial="hidden" animate="show">
      <motion.div variants={rise}><Header title="Intelligence overview" sub="Ruang kendali operasional AIL LABS — workflow bisnis, supplier, klinik, dan intelligence dalam satu workspace." /></motion.div>
      <motion.section variants={rise} className="home-hero">
        <div className="hero-copy"><div className="eyebrow"><span className="pulse-dot" /> AIL INTELLIGENCE ENVIRONMENT</div><h2>One workspace.<br/><span>More intelligent operations.</span></h2><p>Connect your business workflows with a private AI workspace built for clarity, control, and execution.</p><button className="btn primary" onClick={() => go("assistant")}>Open AI Command Center <span aria-hidden="true">↗</span></button></div>
        <CgiStage />
        <div className="hero-foot"><span>PRIVATE BY DESIGN</span><span>HUMAN-LED AUTOMATION</span><span>AIL LABS / OS 01</span></div>
      </motion.section>
      <motion.div variants={rise} className="grid g3" style={{ marginBottom: 16 }}>
        <Tilt><h3>Layanan API</h3><div className="kpi" style={{ display: "flex", alignItems: "center", gap: 10 }}><span className={`dot ${api}`} />{st(api)}</div></Tilt>
        <Tilt><h3>Database</h3><div className="kpi" style={{ display: "flex", alignItems: "center", gap: 10 }}><span className={`dot ${db}`} />{st(db)}</div></Tilt>
        <Tilt><h3>Mode email</h3><div className="kpi">Dry-run</div><p style={{ marginTop: 6 }}>Pengiriman nyata baru aktif setelah Rady mengubahnya.</p></Tilt>
      </motion.div>
      {sum && (
        <motion.div variants={rise} className="grid g3" style={{ marginBottom: 16 }}>
          <Tilt><h3>Klinik</h3><div className="kpi">{total(sum.clinics)}</div><p style={{ marginTop: 6 }}>{sum.clinics.customer ?? 0} pelanggan · {sum.clinics.lead ?? 0} lead · {sum.clinics.follow_up ?? 0} perlu tindak lanjut</p></Tilt>
          <Tilt><h3>Supplier</h3><div className="kpi">{total(sum.suppliers)}</div><p style={{ marginTop: 6 }}>{sum.suppliers.negotiating ?? 0} negosiasi · {sum.suppliers.sample ?? 0} sampel · {sum.suppliers.approved ?? 0} disetujui</p></Tilt>
          <Tilt><h3>Tindak lanjut</h3><div className="kpi" style={sum.followups.overdue ? { color: "var(--orange)" } : undefined}>{sum.followups.overdue}</div><p style={{ marginTop: 6 }}>terlambat · {sum.followups.soon} jatuh tempo 7 hari ke depan</p></Tilt>
        </motion.div>
      )}
      <motion.div variants={rise} style={{ marginBottom: 16 }}><DueList go={go} /></motion.div>
      <motion.div variants={rise} className="grid g2">
        {mods.map((m) => (
          <Tilt key={m.id}>
            <button className="btn" style={{ all: "unset", cursor: "pointer", display: "block", width: "100%" }} onClick={() => go(m.id)} aria-label={m.t}>
              <span className={`tag ${m.soon ? "soon" : ""}`}>{m.tag}</span>
              <h3 style={{ marginTop: 12 }}>{m.t}</h3><p>{m.d}</p>
            </button>
          </Tilt>
        ))}
      </motion.div>
    </motion.div>
  );
}

/* ---------------- Landed cost ---------------- */
const idr = (n: number) => (isFinite(n) ? "Rp " + Math.round(n).toLocaleString("id-ID") : "—");
function Num({ label, v, set, step = "any", suffix }: { label: string; v: number; set: (n: number) => void; step?: string; suffix?: string }) {
  return (
    <label className="f">{label}{suffix ? ` (${suffix})` : ""}
      <input className="in" type="number" inputMode="decimal" min="0" step={step} value={Number.isFinite(v) ? v : 0} onChange={(e) => set(parseFloat(e.target.value) || 0)} />
    </label>
  );
}
function Landed() {
  const [f, setF] = useState({ fob: 0, qty: 1, kurs: 16000, freight: 0, insPct: 0.5, dutyPct: 0, ppnPct: 11, pphPct: 0, other: 0, margin: 30, taxCost: true });
  const u = <K extends keyof typeof f>(k: K) => (v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));
  const { goods, freight, ins, cif, duty, ppn, pph, total, unit, price } = computeLanded(f);
  const [quotesKey, setQuotesKey] = useState(0);
  const [copied, setCopied] = useState(false);
  async function copy() {
    const t = [`Landed cost (${f.qty} unit @ USD ${f.fob}, kurs ${f.kurs})`, `Total mendarat: ${idr(total)}`, `Per unit: ${idr(unit)}`, `Harga jual min. margin ${f.margin}%: ${idr(price)}`].join("\n");
    try { await navigator.clipboard.writeText(t); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); }
  }
  return (
    <motion.div variants={stagger} initial="hidden" animate="show">
      <motion.div variants={rise}><Header title="Landed Cost" sub="Hitung biaya mendarat per unit. Tarif diisi manual: verifikasi HS code dan tarif resmi sebelum dipakai untuk keputusan." /></motion.div>
      <motion.div variants={rise} className="grid g2">
        <div className="card">
          <div className="grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <Num label="Harga FOB / unit" suffix="USD" v={f.fob} set={u("fob")} />
            <Num label="Jumlah unit" v={f.qty} set={u("qty")} step="1" />
            <Num label="Kurs" suffix="IDR/USD" v={f.kurs} set={u("kurs")} />
            <Num label="Ongkir total" suffix="USD" v={f.freight} set={u("freight")} />
            <Num label="Asuransi" suffix="%" v={f.insPct} set={u("insPct")} />
            <Num label="Bea masuk" suffix="%" v={f.dutyPct} set={u("dutyPct")} />
            <Num label="PPN" suffix="%" v={f.ppnPct} set={u("ppnPct")} />
            <Num label="PPh 22" suffix="%" v={f.pphPct} set={u("pphPct")} />
            <Num label="Biaya lain total" suffix="IDR" v={f.other} set={u("other")} />
            <Num label="Target margin" suffix="%" v={f.margin} set={u("margin")} />
          </div>
          <label style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 14, fontSize: 13, color: "var(--muted)" }}>
            <input type="checkbox" checked={f.taxCost} onChange={(e) => u("taxCost")(e.target.checked)} /> Masukkan PPN dan PPh ke biaya (konservatif)
          </label>
        </div>
        <div className="card">
          <div className="row"><span>Nilai barang</span><b>{idr(goods)}</b></div>
          <div className="row"><span>Ongkir + asuransi</span><b>{idr(freight + ins)}</b></div>
          <div className="row"><span>CIF</span><b>{idr(cif)}</b></div>
          <div className="row"><span>Bea masuk</span><b>{idr(duty)}</b></div>
          <div className="row"><span>PPN + PPh 22</span><b>{idr(ppn + pph)}</b></div>
          <div className="row"><span>Biaya lain</span><b>{idr(f.other)}</b></div>
          <div className="row"><span>Total biaya mendarat</span><b>{idr(total)}</b></div>
          <div className="row"><span>Landed cost / unit</span><b className="big">{idr(unit)}</b></div>
          <div className="row"><span>Harga jual minimum untuk margin {f.margin}%</span><b>{idr(price)}</b></div>
          <p style={{ marginTop: 12 }}>Hasil ini alat bantu hitung. Harga jual final tetap Rady yang menentukan.</p>
          <button className="chip" type="button" style={{ marginTop: 10 }} onClick={() => void copy()}>{copied ? "✓ Tersalin" : "⎘ Salin ringkasan"}</button>
        </div>
      </motion.div>
      <motion.div variants={rise}><SaveQuote inputs={f} onSaved={() => setQuotesKey((k) => k + 1)} /><QuoteCompare refreshKey={quotesKey} /></motion.div>
    </motion.div>
  );
}

/* ---------------- Asisten AI ---------------- */
const KINDS = [
  { id: "supplier", label: "Balasan supplier", hint: "Tempel pesan dari supplier. AI menyusun draf mengikuti Aturan Emas AIL LABS." },
  { id: "email", label: "Ringkas email", hint: "Tempel email masuk untuk diringkas dan diberi usulan tindakan." },
  { id: "landed", label: "Analisis biaya", hint: "Tempel penawaran supplier untuk diperiksa komponen biayanya." },
];
type RuleFinding = { id: string; severity: "blokir" | "peringatan"; message: string; evidence: string };
type RuleCheck = { ok: boolean; blocking: number; findings: RuleFinding[] };
function RuleReport({ title, check }: { title: string; check: RuleCheck }) {
  return (
    <div style={{ marginTop: 16 }} role="region" aria-label={title}>
      <h3>{title}</h3>
      {check.findings.length === 0
        ? <p style={{ marginTop: 6 }}>Tidak ada pelanggaran Aturan Emas yang terdeteksi. Ini bukan persetujuan: pemeriksaan hanya berbasis kata kunci.</p>
        : <ul style={{ margin: "8px 0 0", paddingLeft: 18, display: "grid", gap: 8 }}>
            {check.findings.map((f, i) => (
              <li key={`${f.id}-${i}`}>
                <strong style={{ color: f.severity === "blokir" ? "var(--orange)" : "inherit" }}>{f.severity === "blokir" ? "Blokir: " : "Periksa: "}</strong>{f.message}
                {f.evidence && <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>“{f.evidence}”</div>}
              </li>
            ))}
          </ul>}
    </div>
  );
}
function AI() {
  const [kind, setKind] = useState("supplier");
  const [draftCheck, setDraftCheck] = useState<RuleCheck | null>(null);
  const [inCheck, setInCheck] = useState<RuleCheck | null>(null);
  const [text, setText] = useState("");
  const inputLength = Array.from(text.trim()).length;
  const inputTooLong = inputLength > 800;
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState("");
  async function run() {
    setBusy(true); setErr(""); setDraft(""); setDraftCheck(null);
    try {
      const r = await fetch("/api/ai/draft", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, input: text }) });
      if (r.status === 404) throw new Error("Endpoint /api/ai/draft belum ada di backend. Tombol ini aktif setelah backend AI dipasang.");
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j?.error?.message || `Gagal (${r.status}).`);
      setDraft(String(j.draft ?? ""));
      setDraftCheck(j.checks && Array.isArray(j.checks.findings) ? (j.checks as RuleCheck) : null);
    } catch (e) { setErr(e instanceof Error ? e.message : "Gagal menghubungi server."); }
    finally { setBusy(false); }
  }
  async function checkIncoming() {
    setErr(""); setInCheck(null);
    try {
      const r = await fetch("/api/proc/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, direction: "incoming" }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j?.error?.message || `Gagal memeriksa (${r.status}).`);
      setInCheck(j.data as RuleCheck);
    } catch (e) { setErr(e instanceof Error ? e.message : "Gagal menghubungi server."); }
  }
  const cur = KINDS.find((k) => k.id === kind)!;
  return (
    <motion.div variants={stagger} initial="hidden" animate="show">
      <motion.div variants={rise}><Header title="Asisten AI" sub="Menyusun draf dan ringkasan. AI tidak bisa menyetujui pembelian, kontrak, atau pembayaran, dan tidak mengirim pesan keluar." /></motion.div>
      <motion.div variants={rise} className="grid g2">
        <div className="card">
          <div className="seg" role="group" aria-label="Jenis tugas" style={{ marginBottom: 14, flexWrap: "wrap" }}>
            {KINDS.map((k) => <button key={k.id} aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</button>)}
          </div>
          <p style={{ marginBottom: 12 }}>{cur.hint}</p>
          <label className="f">Teks sumber<textarea className="in" value={text} maxLength={1600} aria-describedby="ai-input-count" onChange={(e) => setText(e.target.value)} placeholder="Tempel teks di sini…" /></label>
          <div id="ai-input-count" style={{ marginTop: 6, fontSize: 12, color: inputTooLong ? "var(--orange)" : "var(--muted)" }}>
            {inputLength}/800 karakter setelah trim
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
            <motion.button whileTap={{ scale: 0.96 }} className="btn primary" disabled={busy || !text.trim() || inputTooLong} onClick={run}>{busy ? "Menyusun…" : "Susun draf"}</motion.button>
            <motion.button whileTap={{ scale: 0.96 }} className="btn" disabled={!text.trim() || inputTooLong} onClick={checkIncoming}>Periksa Aturan Emas</motion.button>
          </div>
          {inCheck && <RuleReport title="Pemeriksaan pesan supplier" check={inCheck} />}
        </div>
        <div className="card">
          <h3>Draf</h3>
          <AnimatePresence mode="wait">
            {err ? <motion.div key="e" className="notice" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ marginTop: 10 }}>{err}</motion.div>
              : draft ? <motion.pre key="d" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ whiteSpace: "pre-wrap", font: "inherit", fontSize: 14, lineHeight: 1.6, margin: "10px 0 0" }}>{draft}</motion.pre>
              : <motion.p key="n" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ marginTop: 10 }}>Draf akan tampil di sini.</motion.p>}
          </AnimatePresence>
          {draft && draftCheck && <RuleReport title="Pemeriksaan Aturan Emas atas draf" check={draftCheck} />}
          <div className="notice" style={{ marginTop: 16 }}>Gerbang persetujuan: draf tidak dikirim otomatis. Kirim hanya setelah Rady menyetujui, dan atas nama Alexa.</div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------------- Modul yang belum aktif ---------------- */
function Soon({ title, sub }: { title: string; sub: string }) {
  return (
    <motion.div variants={stagger} initial="hidden" animate="show">
      <motion.div variants={rise}><Header title={title} sub={sub} /></motion.div>
      <motion.div variants={rise} className="card"><span className="tag soon">Segera</span><h3 style={{ marginTop: 12 }}>Menunggu endpoint backend</h3><p>Modul ini terhubung ke data setelah endpoint-nya tersedia di backend Workspace. Tidak ada data contoh yang ditampilkan.</p></motion.div>
    </motion.div>
  );
}

/* ---------------- Cangkang aplikasi ---------------- */
export default function App() {
  const [view, setView] = useState<View>("today");
  const [theme, setTheme] = useState<"midnight" | "frost">(() => {
    try { const s = localStorage.getItem("ail-theme"); if (s === "midnight" || s === "frost") return s; } catch { /* abaikan */ }
    return matchMedia("(prefers-color-scheme: light)").matches ? "frost" : "midnight";
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("ail-theme", theme); } catch { /* abaikan */ }
  }, [theme]);
  const nav = (inTab: boolean) => NAV.map((n) => (
    <button key={n.id} className="nav" aria-current={view === n.id ? "page" : undefined} onClick={() => setView(n.id)}>
      {view === n.id && <motion.span layoutId={inTab ? "pill-tab" : "pill-side"} className="pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
      <Icon name={n.icon} /><span>{n.label}</span>
    </button>
  ));
  return (
    <div className="app os-shell">
      <aside className="side os-sidebar" aria-label="Navigasi utama">
        <div className="brand os-brand">
          <span className="brand-mark"><i /><i /><i /></span>
          <span className="brand-copy"><strong>AIL<span>LABS</span></strong><small>INTELLIGENCE OS</small></span>
        </div>
        <div className="workspace-switcher">
          <span className="workspace-avatar">A</span>
          <span><b>AIL Workspace</b><small>Personal environment</small></span>
          <span className="switch-chevron">⌄</span>
        </div>
        <div className="nav-caption">WORKSPACE</div>
        {nav(false)}
        <div className="sidebar-spacer" />
        <div className="system-card">
          <div className="system-card-head">WORKSPACE CONTEXT</div>
          <strong>Actor-scoped workspace</strong>
          <small>Data access follows account scope</small>
        </div>
        <div className="sidebar-bottom">
          <div className="profile-avatar">R</div>
          <span><b>Workspace owner</b><small>Administrator</small></span>
          <span className="profile-more">···</span>
        </div>
        <div className="theme-switch seg" role="group" aria-label="Tema">
          <button aria-pressed={theme === "midnight"} onClick={() => setTheme("midnight")}>◐ Dark</button>
          <button aria-pressed={theme === "frost"} onClick={() => setTheme("frost")}>☼ Light</button>
        </div>
      </aside>
      <main className="main os-main">
        <header className="os-topbar">
          <div className="breadcrumb"><span>AIL LABS</span><b>/</b><strong>{NAV.find(n => n.id === view)?.label || "Workspace"}</strong></div>
          <div className="topbar-actions">
            <span className="secure-indicator">PRIVATE WORKSPACE</span>
            <button className="chip theme-mobile" onClick={() => setTheme(theme === "midnight" ? "frost" : "midnight")} aria-label="Ganti tema"><Icon name={theme === "midnight" ? "sun" : "moon"} /></button>
          </div>
        </header>
        <div className="page-content">
          <AnimatePresence mode="wait">
            <motion.div key={view} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
              {view === "today" && <TodayView go={setView} />}
              {view === "home" && <Home go={setView} />}
              {view === "landed" && <Landed />}
              {view === "ai" && <AI />}
              {view === "assistant" && <AgentWorkspace />}
              {view === "supplier" && <Operations kind="suppliers" />}
              {view === "klinik" && <Operations kind="clinics" />}
              {view === "email" && <EmailStatus />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
      <nav className="tabbar os-mobile-nav" aria-label="Navigasi">{nav(true)}</nav>
    </div>
  );
}
