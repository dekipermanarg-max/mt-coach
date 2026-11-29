"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../lib/supabase";

type MasterRow = { id: string; name: string };
type MonitoringRow = {
  id: string; created_at: string; planning_date: string; branch_id: string; mt_id: string | null; rombel_id: string | null; mapel_id: string | null;
  jenis_sesi: string; auvi_tv: boolean; ld: boolean; topik_sub_topik: string | null; topik_sub_topik_done: boolean;
  attendance: boolean; starchamps: boolean; activity_score: boolean; report_sessions: boolean; foto_kbm: boolean; report_wa: boolean; gadget_collection_status: string | null;
  auvi_tv_status: string | null; ld_status: string | null;
};

const AUVISTATUSES = ["Tidak connect ke TV", "Connect ke TV"];
const LDSTATUSES = ["Belum report ke CMS", "Sudah report ke CMS"];
const ADMIN_KEYS = ["topik_sub_topik_done", "attendance", "starchamps", "activity_score", "report_sessions", "foto_kbm", "report_wa"] as const;
const GADGET_STATUSES = ["Ada", "Tidak ada", "Online"] as const;

function formatDate(date: string) {
  return new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(`${date}T00:00:00`));
}

export default function Monitoring() {
  const [rows, setRows] = useState<MonitoringRow[]>([]);
  const [branches, setBranches] = useState<MasterRow[]>([]);
  const [mts, setMts] = useState<MasterRow[]>([]);
  const [rombels, setRombels] = useState<MasterRow[]>([]);
  const [mapels, setMapels] = useState<MasterRow[]>([]);
  const [branchId, setBranchId] = useState("all");
  const [selectedMT, setSelectedMT] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const dateSelectionMade = useRef(false);
  const startDateRef = useRef("");
  const endDateRef = useRef("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [showWaReport, setShowWaReport] = useState(false);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState("");
  const [waDate, setWaDate] = useState(() => new Date().toISOString().slice(0, 10));

  async function load() {
    setLoading(true);

    // Pastikan auth session sudah direstore sebelum memanggil RPC/RLS-protected masters.
    // Tanpa ini, initial load bisa balapan dengan Supabase Auth dan menghasilkan 0 sesi.
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setRows([]);
      setMessage("Sesi login belum siap. Silakan refresh halaman Monitoring.");
      setLoading(false);
      return;
    }

    const [b, mt, r, m] = await Promise.all([
      supabase.from("branches").select("id,name").eq("active", true).order("name"),
      supabase.from("master_mt").select("id,name").eq("active", true).order("name"),
      supabase.from("master_rombel").select("id,name").eq("active", true).order("name"),
      supabase.from("master_mapel").select("id,name").eq("active", true).order("name"),
    ]);
    setBranches(b.data || []); setMts(mt.data || []); setRombels(r.data || []); setMapels(m.data || []);
    // Monitoring reads Finalized Weekly Planning through a SECURITY DEFINER RPC.
    // The RPC enforces branch access with private.has_branch_access(), so this page
    // does not depend on PostgREST applying weekly_planning RLS correctly.
    // Supabase/PostgREST membatasi response API menjadi maksimal 1.000 row per request.
    // Monitoring sudah >1.000 Finalized, jadi ambil bertahap agar sesi tanggal terbaru tidak terpotong.
    const pageSize = 1000;
    const allRows: MonitoringRow[] = [];
    let page = 0;
    let loadError: string | null = null;
    while (true) {
      const from = page * pageSize;
      const to = from + pageSize - 1;
      const { data, error } = await supabase
        .rpc("get_monitoring_finalized")
        .range(from, to);
      if (error) {
        console.error("[Monitoring] get_monitoring_finalized RPC failed:", error);
        loadError = error.message;
        break;
      }
      const pageRows = (data || []) as MonitoringRow[];
      allRows.push(...pageRows);
      if (pageRows.length < pageSize) break;
      page += 1;
    }

    if (loadError) {
      setRows([]);
      setMessage(`Gagal memuat Monitoring: ${loadError}`);
    } else {
      const nextRows = allRows;
      setRows(nextRows);
      if (nextRows.length) {
        // Only initialize the date range once. Never overwrite a date range
        // the user has already selected while the initial data request was loading.
        if (!dateSelectionMade.current && !startDateRef.current && !endDateRef.current) {
          const dates = nextRows.map(x => x.planning_date).sort();
          startDateRef.current = dates[0];
          endDateRef.current = dates[dates.length - 1];
          dateSelectionMade.current = true;
          setStartDate(dates[0]);
          setEndDate(dates[dates.length - 1]);
        }
        setMessage("");
      } else {
        if (!dateSelectionMade.current) {
          setStartDate("");
          setEndDate("");
        }
        setMessage("Tidak ada sesi Finalized yang dapat diakses akun ini.");
      }
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);
  const nameOf = (list: MasterRow[], id: string | null) => list.find(x => x.id === id)?.name || "—";
  const isSimpleSession = (r: MonitoringRow) => r.jenis_sesi === "Klinik PR" || r.jenis_sesi === "Trial Class";

  // AuVi TV dan LD hanya menjadi kewajiban monitoring jika dipilih di Weekly Planning.
  const isAuviComplete = (r: MonitoringRow) => !r.auvi_tv || String(r.auvi_tv_status || "").trim() === "Connect ke TV";
  const isLdComplete = (r: MonitoringRow) => !r.ld || String(r.ld_status || "").trim() === "Sudah report ke CMS";

  const getMissingAdmin = (r: MonitoringRow) => {
    if (isSimpleSession(r)) return [
      !r.attendance && "Attendance",
      r.auvi_tv && !isAuviComplete(r) && "AuVi TV",
      r.ld && !isLdComplete(r) && "LD",
    ].filter(Boolean) as string[];
    return [
      !r.topik_sub_topik_done && "Topik/Subtopik",
      !r.attendance && "Attendance",
      !r.starchamps && "Starchamps",
      !r.activity_score && "Activity Score",
      !r.report_sessions && "Report Sessions",
      !r.foto_kbm && "Foto KBM",
      !r.report_wa && "Report WA",
      !["Ada", "Online"].includes(String(r.gadget_collection_status || "")) && "Foto pengumpulan gadget",
      r.auvi_tv && !isAuviComplete(r) && "AuVi TV",
      r.ld && !isLdComplete(r) && "LD",
    ].filter(Boolean) as string[];
  };

  const adminDone = (r: MonitoringRow) => {
    if (isSimpleSession(r)) return (r.attendance ? 1 : 0) + (r.auvi_tv && isAuviComplete(r) ? 1 : 0) + (r.ld && isLdComplete(r) ? 1 : 0);
    return ADMIN_KEYS.filter(k => Boolean(r[k])).length +
      (["Ada", "Online"].includes(String(r.gadget_collection_status || "")) ? 1 : 0) +
      (r.auvi_tv && isAuviComplete(r) ? 1 : 0) +
      (r.ld && isLdComplete(r) ? 1 : 0);
  };
  const adminTotal = (r: MonitoringRow) => isSimpleSession(r)
    ? 1 + (r.auvi_tv ? 1 : 0) + (r.ld ? 1 : 0)
    : ADMIN_KEYS.length + 1 + (r.auvi_tv ? 1 : 0) + (r.ld ? 1 : 0);
  const adminPercent = (r: MonitoringRow) => Math.round((adminDone(r) / adminTotal(r)) * 100);

  const filtered = useMemo(() => rows.filter(r =>
    (!startDate || r.planning_date >= startDate) && (!endDate || r.planning_date <= endDate) &&
    (branchId === "all" || r.branch_id === branchId) && (selectedMT === "all" || r.mt_id === selectedMT) &&
    `${nameOf(mts, r.mt_id)} ${nameOf(rombels, r.rombel_id)} ${nameOf(mapels, r.mapel_id)} ${r.jenis_sesi}`.toLowerCase().includes(search.toLowerCase())
  ).sort((a, b) => {
    const byCreatedAt = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    return byCreatedAt || a.id.localeCompare(b.id);
  }), [rows, mts, rombels, mapels, branchId, selectedMT, startDate, endDate, search]);

  const avgAdmin = filtered.length ? Math.round(filtered.reduce((a, r) => a + adminPercent(r), 0) / filtered.length) : 0;
  const completeCount = filtered.filter(r => adminDone(r) === adminTotal(r)).length;
  const incompleteRows = filtered.filter(r => adminDone(r) < adminTotal(r));
  const incompleteCount = incompleteRows.length;

  const reportRows = useMemo(() => rows.filter(r =>
    r.planning_date === waDate && (branchId === "all" || r.branch_id === branchId) &&
    (selectedMT === "all" || r.mt_id === selectedMT) &&
    `${nameOf(mts, r.mt_id)} ${nameOf(rombels, r.rombel_id)} ${nameOf(mapels, r.mapel_id)} ${r.jenis_sesi}`.toLowerCase().includes(search.toLowerCase())
  ), [rows, waDate, branchId, selectedMT, mts, rombels, mapels, search]);
  const reportCompleteCount = reportRows.filter(r => adminDone(r) === adminTotal(r)).length;
  const reportIncompleteRows = reportRows.filter(r => adminDone(r) < adminTotal(r));
  const reportIncompleteCount = reportIncompleteRows.length;

  const waReport = useMemo(() => {
    const byMt = new Map<string, MonitoringRow[]>();
    reportIncompleteRows.forEach(row => {
      const key = row.mt_id || "unknown";
      if (!byMt.has(key)) byMt.set(key, []);
      byMt.get(key)!.push(row);
    });
    const branchLabel = branchId === "all" ? "Semua Cabang" : nameOf(branches, branchId);
    const lines: string[] = [
      "📋 *REPORT ADMINISTRASI MT*",
      `📅 ${formatDate(waDate)}`,
      `🏫 ${branchLabel}`,
      `📊 *${reportCompleteCount} lengkap · ${reportIncompleteCount} belum lengkap*`,
      "",
    ];
    if (!reportIncompleteRows.length) {
      lines.push("🎉 *Semua sesi sudah lengkap!*", "🙏 Terima kasih, teman-teman MT.");
      return lines.join("\n");
    }
    lines.push("⚠️ *Mohon segera lengkapi administrasi sesi berikut:*", "");
    let number = 1;
    Array.from(byMt.entries()).sort((a, b) => nameOf(mts, a[0]).localeCompare(nameOf(mts, b[0]))).forEach(([mtId, mtRows]) => {
      lines.push(`*${nameOf(mts, mtId)}*`);
      mtRows.forEach(row => {
        const missing = getMissingAdmin(row);
        lines.push(
          `${number++}. ${nameOf(rombels, row.rombel_id)} · ${nameOf(mapels, row.mapel_id)} · ${row.jenis_sesi}`,
          `   📱 Foto pengumpulan gadget: ${row.gadget_collection_status || "Belum diisi"}${["Ada", "Online"].includes(String(row.gadget_collection_status || "")) ? " ✅" : " ❌"}`,
          `   ❌ ${missing.join(" · ")}`,
          "👉 Bantu kerjakan drill ... soal benar dan share bukti pengerjaannya di grup ini.",
        );
        if (!row.attendance) {
          lines.push("Jangan lupa isi form keterlambatan mengisi presensi di tinyurl.com/laporpresensibac");
        }
        lines.push("");
      });
    });
    // Check the raw Attendance field from all sessions included in this WA report.
    // This is intentionally independent of the formatted missing-admin labels.
    const hasMissingAttendance = reportRows.some(row => !row.attendance);
    if (hasMissingAttendance) {
      lines.push("Jangan lupa isi form keterlambatan mengisi presensi di tinyurl.com/laporpresensibac", "");
    }
    lines.push("🙏 *Yuk, segera dilengkapi agar administrasi sesi tercatat lengkap.*");
    return lines.join("\n");
  }, [reportIncompleteRows, waDate, reportCompleteCount, reportIncompleteCount, mts, branches, rombels, mapels, branchId]);

  async function copyWaReport() { try { await navigator.clipboard.writeText(waReport); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setMessage("Tidak bisa menyalin otomatis. Silakan blok teks laporan lalu copy."); } }
  function openWhatsApp() { window.open(`https://wa.me/?text=${encodeURIComponent(waReport)}`, "_blank", "noopener,noreferrer"); }

  async function handleExport() {
    setExporting(true); setExportMessage("");
    try {
      let scriptUrl = window.localStorage.getItem("MT_COACH_SHEET_EXPORT_URL") || window.localStorage.getItem("MT_COACH_SLIDES_EXPORT_URL") || "";
      scriptUrl = window.prompt("Masukkan URL Web App Google Apps Script untuk export Google Sheets:", scriptUrl) || "";
      if (!scriptUrl) { setExporting(false); return; }
      scriptUrl = scriptUrl.trim();
      const exportRows = filtered.map(row => ({
        tanggal: row.planning_date,
        cabang: nameOf(branches, row.branch_id),
        mt: nameOf(mts, row.mt_id),
        rombel: nameOf(rombels, row.rombel_id),
        mapel: nameOf(mapels, row.mapel_id),
        jenisSesi: row.jenis_sesi,
        topikSubtopik: row.topik_sub_topik || "",
        topikSubtopikDone: Boolean(row.topik_sub_topik_done),
        attendance: Boolean(row.attendance),
        starchamps: Boolean(row.starchamps),
        activityScore: Boolean(row.activity_score),
        reportSessions: Boolean(row.report_sessions),
        fotoKbm: Boolean(row.foto_kbm),
        fotoPengumpulanGadget: row.gadget_collection_status || "",
        reportWa: Boolean(row.report_wa),
        auviTvStatus: row.auvi_tv_status || "",
        ldStatus: row.ld_status || "",
        adminPercent: adminPercent(row),
        status: adminDone(row) === adminTotal(row) ? "Lengkap" : "Belum lengkap",
      }));
      const report = {
        title: "Kelengkapan Administrasi Monitoring",
        startDate, endDate,
        branch: branchId === "all" ? "Semua Cabang" : nameOf(branches, branchId),
        mt: selectedMT === "all" ? "Semua MT" : nameOf(mts, selectedMT),
        search: search || "",
        summary: { total: filtered.length, complete: completeCount, incomplete: incompleteCount, avgAdmin },
        rows: exportRows,
      };
      window.localStorage.setItem("MT_COACH_SHEET_EXPORT_URL", scriptUrl);
      const exportUrl = `${scriptUrl}${scriptUrl.includes("?") ? "&" : "?"}action=export_monitoring_sheet&payload=${encodeURIComponent(JSON.stringify(report))}`;
      setExportMessage("✓ Menyiapkan Google Sheets…");
      window.open(exportUrl, "_blank", "noopener,noreferrer");
    } catch (e) {
      setExportMessage(`Export gagal: ${e instanceof Error ? e.message : "Unknown error"}`);
    } finally { setExporting(false); }
  }

  async function saveRow(row: MonitoringRow, patch: Partial<MonitoringRow>) {
    setSaving(row.id); setMessage("");
    const { error } = await supabase.from("weekly_planning").update(patch as never).eq("id", row.id).eq("status", "Finalized");
    if (error) setMessage(`Gagal menyimpan: ${error.message}`); else setRows(prev => prev.map(x => x.id === row.id ? { ...x, ...patch } : x));
    setSaving(null);
  }
  function clearDates() { if (!rows.length) return; const dates = rows.map(x => x.planning_date).sort(); dateSelectionMade.current = true; startDateRef.current = dates[0]; endDateRef.current = dates[dates.length - 1]; setStartDate(dates[0]); setEndDate(dates[dates.length - 1]); }

  async function completeAllCheckboxes(row: MonitoringRow) {
    if (saving === row.id) return;
    setSaving(row.id); setMessage("");
    const patch = {
      topik_sub_topik_done: true,
      attendance: true,
      starchamps: true,
      activity_score: true,
      report_sessions: true,
      foto_kbm: true,
      report_wa: true,
      gadget_collection_status: "Ada",
    };
    const { error } = await supabase.from("weekly_planning").update(patch as never).eq("id", row.id).eq("status", "Finalized");
    if (error) setMessage(`Gagal melengkapi administrasi: ${error.message}`);
    else setRows(prev => prev.map(x => x.id === row.id ? { ...x, ...patch } : x));
    setSaving(null);
  }

  const checkboxItems = [
    ["topik_sub_topik_done", "Topik/Subtopik"], ["attendance", "Attendance"], ["starchamps", "Starchamps"], ["activity_score", "Activity Score"],
    ["report_sessions", "Report Sessions"], ["foto_kbm", "Foto KBM"], ["report_wa", "Report WA"],
  ] as const;

  return <div className="page-wrap">
    <style>{`.wa-report-btn{white-space:nowrap}.monitoring-admin-title-actions{display:flex;align-items:center;gap:8px}.complete-all-btn{border:1px solid #bbf7d0;background:#f0fdf4;color:#15803d;border-radius:8px;padding:5px 9px;font-size:10px;font-weight:800;cursor:pointer;white-space:nowrap}.complete-all-btn:hover{background:#dcfce7}.complete-all-btn:disabled{opacity:.55;cursor:not-allowed}.wa-modal-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.48);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:20px;z-index:1000}.wa-modal{width:min(760px,100%);max-height:90vh;overflow:auto;background:#fff;border:1px solid #e5e7eb;border-radius:20px;box-shadow:0 24px 70px rgba(15,23,42,.22);padding:22px}.wa-modal-head{display:flex;justify-content:space-between;gap:18px;align-items:flex-start}.wa-modal-head h2{margin:5px 0 5px;font-size:20px}.wa-modal-head p{margin:0;color:#64748b;font-size:12px}.wa-close{width:34px;height:34px;border:0;border-radius:10px;background:#f1f5f9;color:#475569;font-size:24px;line-height:1;cursor:pointer}.wa-report-summary{display:flex;gap:8px;margin:18px 0 10px}.wa-report-text{width:100%;min-height:360px;resize:vertical;border:1px solid #d8dee8;border-radius:12px;background:#f8fafc;padding:14px;font:13px/1.55 Inter,Arial,sans-serif;color:#172033;outline:none}.wa-report-text:focus{border-color:#93c5fd;box-shadow:0 0 0 3px rgba(37,99,235,.08)}.wa-modal-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:12px}.wa-modal-note{color:#94a3b8;font-size:11px;text-align:right;margin-top:8px}@media(max-width:700px){.monitoring-summary{justify-content:flex-start}.wa-report-btn{width:100%}.wa-modal{padding:16px}.wa-modal-actions{flex-direction:column}.wa-modal-actions button{width:100%}}`}</style>
    <section className="planning-hero"><div className="planning-hero-row"><div><div className="eyebrow">MT COACH · OPERATIONS</div><h1>Monitoring</h1><p>Sesi yang sudah Finalize dari Weekly Planning muncul di sini untuk dilengkapi administrasinya.</p></div><span className="badge planning-status">🔒 {filtered.length} sesi Finalized</span></div></section>
    <section className="planning-control-card">
      <div className="control-box"><span className="control-label">Tanggal Awal</span><input className="date-input" type="date" value={startDate} onInput={e => { const v = e.currentTarget.value; dateSelectionMade.current = true; startDateRef.current = v; setStartDate(v); }} onChange={e => { const v = e.target.value; dateSelectionMade.current = true; startDateRef.current = v; setStartDate(v); }} /></div>
      <div className="control-box"><span className="control-label">Tanggal Akhir</span><input className="date-input" type="date" value={endDate} min={startDate || undefined} onInput={e => { const v = e.currentTarget.value; dateSelectionMade.current = true; endDateRef.current = v; setEndDate(v); }} onChange={e => { const v = e.target.value; dateSelectionMade.current = true; endDateRef.current = v; setEndDate(v); }} /></div>
      <div className="control-box"><span className="control-label">Cabang</span><select className="branch-select" value={branchId} onChange={e => setBranchId(e.target.value)}><option value="all">Semua Cabang</option>{branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
      <div className="control-box"><span className="control-label">MT</span><select className="branch-select" value={selectedMT} onChange={e => setSelectedMT(e.target.value)}><option value="all">Semua MT</option>{mts.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
      <div className="control-box"><span className="control-label">Cari</span><input className="date-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="MT / rombel / mapel..." /></div>
      <button type="button" className="secondary-btn" onClick={clearDates}>↻ Reset Tanggal</button>
    </section>
    <div className="grid planning-kpis"><div className="card planning-kpi"><div className="kpi-label">Finalized Session</div><div className="kpi-value">{filtered.length}</div><div className="kpi-note">Sesi siap dimonitor</div></div><div className="card planning-kpi"><div className="kpi-label">Admin Completion</div><div className="kpi-value">{avgAdmin}%</div><div className="kpi-note">Mengikuti aturan jenis sesi</div></div><div className="card planning-kpi"><div className="kpi-label">Lengkap</div><div className="kpi-value">{completeCount}</div><div className="kpi-note">Sesuai administrasi wajib</div></div></div>
    {message && <div className="card" style={{ marginBottom: 16, padding: 14 }}>{message}</div>}
    {exportMessage && <div className="card" style={{ marginBottom: 16, padding: 14, borderLeft: "4px solid #22c55e" }}>{exportMessage}</div>}
    <section className="card monitoring-card-list">
      <div className="planning-table-head monitoring-list-head"><div><h2>📊 Kelengkapan Administrasi</h2><p>KBM wajib lengkap. Klinik PR dan Trial Class cukup Attendance.</p></div><div className="monitoring-summary"><span className="badge green">✅ {completeCount} Lengkap</span><span className="badge yellow">🟡 {incompleteCount} Belum lengkap</span><button type="button" className="secondary-btn" onClick={handleExport} disabled={exporting}>{exporting ? "⏳ Menyiapkan..." : "⬇️ Export ke Google Sheets"}</button><button type="button" className="primary-btn wa-report-btn" onClick={() => { setCopied(false); setShowWaReport(true); }}>📲 Generate Report WA Hari Ini</button></div></div>
      <div className="monitoring-cards">
        {loading ? <div className="empty-state"><strong>Memuat data…</strong></div> : filtered.length === 0 ? <div className="empty-state"><div className="empty-icon">📋</div><strong>Belum ada sesi Finalized</strong><p>Sesuaikan tanggal atau filter untuk melihat sesi.</p></div> : filtered.map(row => {
          const done = adminDone(row); const total = adminTotal(row); const complete = done === total; const open = openId === row.id; const simple = isSimpleSession(row);
          return <article key={row.id} className={`monitoring-session-card ${complete ? "is-complete" : "is-incomplete"}`}>
            <button type="button" className="monitoring-card-header" onClick={() => setOpenId(open ? null : row.id)} aria-expanded={open}><div className="monitoring-session-info"><div className="monitoring-mt"><span className="monitoring-status-dot">{complete ? "✓" : "!"}</span>{nameOf(mts, row.mt_id)}</div><div className="monitoring-meta">{formatDate(row.planning_date)} · {nameOf(branches, row.branch_id)}</div><div className="monitoring-submeta">{nameOf(rombels, row.rombel_id)} · {nameOf(mapels, row.mapel_id)} · {row.jenis_sesi}</div></div><div className="monitoring-card-status"><span className={`monitoring-status ${complete ? "complete" : "incomplete"}`}>{complete ? "✅ Lengkap" : "🟡 Belum lengkap"}</span><strong>{done}/{total}</strong><span className="monitoring-chevron">{open ? "⌃" : "⌄"}</span></div></button>
            {open && <div className="monitoring-card-body"><div className="monitoring-admin-title"><span>KELENGKAPAN ADMINISTRASI</span><div className="monitoring-admin-title-actions"><span>{done}/{total} selesai</span>{!complete && <button type="button" className="complete-all-btn" disabled={saving === row.id} onClick={() => completeAllCheckboxes(row)}>✓ Semua Lengkap</button>}</div></div>{simple && <div className="card" style={{ marginBottom: 12, padding: 10, fontSize: 12, background: "#f8fafc" }}>ℹ️ Untuk {row.jenis_sesi}, cukup <strong>Attendance</strong> yang wajib diisi. Administrasi lainnya tidak memengaruhi status kelengkapan.</div>}<div className="monitoring-admin-grid">{checkboxItems.filter(([key]) => !simple || key === "attendance").map(([key, label]) => <label key={key} className={`admin-item ${row[key] ? "done" : "todo"}`}><input type="checkbox" checked={row[key]} disabled={saving === row.id} onChange={e => saveRow(row, { [key]: e.target.checked })} /><span>{label}</span><b>{row[key] ? "✓" : "—"}</b></label>)}{!simple && <label className={`admin-item select-item ${row.gadget_collection_status ? "done" : "todo"}`}><span>📱 Foto pengumpulan gadget</span><select className="select monitoring-select" value={row.gadget_collection_status || ""} disabled={saving === row.id} onChange={e => saveRow(row, { gadget_collection_status: e.target.value || null })}><option value="">— Pilih status —</option>{GADGET_STATUSES.map(x => <option key={x} value={x}>{x}</option>)}</select></label>}{row.auvi_tv && <label className={`admin-item select-item ${isAuviComplete(row) ? "done" : "todo"}`}><span>📺 AuVi TV</span><select className="select monitoring-select" value={row.auvi_tv_status || ""} disabled={saving === row.id} onChange={e => saveRow(row, { auvi_tv_status: e.target.value || null })}><option value="">— Pilih status —</option>{AUVISTATUSES.map(x => <option key={x} value={x}>{x}</option>)}</select></label>}{row.ld && <label className={`admin-item select-item ${isLdComplete(row) ? "done" : "todo"}`}><span>👥 LD</span><select className="select monitoring-select" value={row.ld_status || ""} disabled={saving === row.id} onChange={e => saveRow(row, { ld_status: e.target.value || null })}><option value="">— Pilih status —</option>{LDSTATUSES.map(x => <option key={x} value={x}>{x}</option>)}</select></label>}</div><div className="monitoring-save-note">{saving === row.id ? "Menyimpan perubahan…" : "Perubahan tersimpan otomatis ke shared database."}</div></div>}
          </article>;
        })}
      </div>
    </section>
    <div className="finalize-bar"><div><strong>Monitoring tersimpan otomatis</strong><small>Administrasi dapat dilengkapi kapan saja setelah sesi Finalized.</small></div><div style={{ display: "flex", gap: 10 }}><Link className="secondary-btn" href="/planning">📅 Kembali ke Planning</Link></div></div>
    {showWaReport && <div className="wa-modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setShowWaReport(false); }}><section className="wa-modal" role="dialog" aria-modal="true" aria-labelledby="wa-report-title"><div className="wa-modal-head"><div><div className="eyebrow">MONITORING · WHATSAPP</div><h2 id="wa-report-title">📲 Report Administrasi MT</h2><p>Generate pesan untuk satu tanggal. Cabang, MT, dan pencarian tetap mengikuti filter yang sedang aktif.</p></div><button type="button" className="wa-close" onClick={() => setShowWaReport(false)} aria-label="Tutup">×</button></div><div className="wa-report-summary"><span className="badge green">✅ {reportCompleteCount} Lengkap</span><span className="badge yellow">🟡 {reportIncompleteCount} Belum lengkap</span><label className="control-box" style={{ minWidth: 180 }}><span className="control-label">Tanggal Report</span><input className="date-input" type="date" value={waDate} onChange={e => setWaDate(e.target.value)} /></label></div><textarea className="wa-report-text" value={waReport} readOnly aria-label="Preview report WhatsApp" /><div className="wa-modal-actions"><button type="button" className="secondary-btn" onClick={copyWaReport}>{copied ? "✅ Tersalin!" : "📋 Copy Pesan"}</button><button type="button" className="primary-btn" onClick={openWhatsApp}>💬 Buka WhatsApp</button></div><div className="wa-modal-note">WhatsApp akan dibuka dengan pesan sudah terisi. Pilih grup WA MT lalu kirim.</div></section></div>}
  </div>;