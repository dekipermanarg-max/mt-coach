"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../components/AuthProvider";

type SessionRow = {
  id: string; branch_id: string; planning_date: string; mt_id: string;
  rombel_id: string; mapel_id: string; jenis_sesi: string | null;
  status: string; attendance: boolean | null; starchamps: boolean | null;
  activity_score: boolean | null; report_sessions: boolean | null;
  foto_kbm: boolean | null; report_wa: boolean | null;
  topik_sub_topik_done: boolean | null;
};
type Named = { id: string; name: string };
type Student = { id: string; full_name: string; external_user_id: string; branch_id: string; rombel_id: string };
type DrillRow = { id?: string; student_id: string; correct_count: number; total_questions: number; notes?: string | null };

const adminFields: [keyof SessionRow, string][] = [
  ["attendance", "Absensi"], ["starchamps", "StarChamps"], ["activity_score", "Activity Score"],
  ["report_sessions", "Report sesi"], ["foto_kbm", "Foto KBM"], ["report_wa", "Report WA"],
  ["topik_sub_topik_done", "Topik selesai"]
];

const pct = (n: number, d: number) => d ? Math.round(n / d * 100) : 0;
async function fetchAllFinalizedSessions(): Promise<{data:any[];error:{message:string}|null}> {
  const pageSize = 1000;
  const allRows:any[] = [];
  for (let page=0; ; page+=1) {
    const from = page * pageSize;
    const {data,error} = await supabase.rpc("get_monitoring_finalized").range(from,from+pageSize-1);
    if (error) return {data:[],error:{message:error.message}};
    const batch = data || [];
    allRows.push(...batch);
    if (batch.length < pageSize) break;
  }
  return {data:allRows,error:null};
}

const dateLabel = (v: string) => new Date(v + "T00:00:00").toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
const monitoringRombelsByBranch: Record<string, string[]> = {
  "Padang - Ujung Gurun": ["12 CHAMP R4.01"],
  "Padang - Tarandam": ["12 CHAMP R4.01", "12 CHAMP R4.02"],
  "Padang - Sutomo": ["12 KURMER R4.01"],
  "Padang - Gajah Mada": ["12 KURMER R4.01", "12 KURMER R4.02", "12 KURMER R4.03"],
  "Padang - S. Parman": ["12 CHAMP R4.01", "SIAP SNBT R5.01"],
  "Bukittinggi - Jambu Air": ["12 KURMER R4.01", "12 KURMER R4.02", "SIAP SNBT R4.01"],
  "Bukittinggi - Manggis Ganting": ["12 KURMER R4.01"],
  "Painan - Pagaruyung": ["12 KURMER R4.01", "SNBT Kedinasan Master + R4.01"],
  "Payakumbuh - Simpang Benteng": ["12 CHAMP R4.01", "SIAP SNBT R4.01", "SNBT Kedinasan Intensive R4.01"],
  "Solok - Pandan": ["12 KURMER R4.01", "12 KURMER R4.02"]
};

export function MonitoringModule() {
  const { profile, branches: accessibleBranches } = useAuth();
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [branches, setBranches] = useState<Named[]>([]);
  const [mts, setMts] = useState<Named[]>([]);
  const [rombels, setRombels] = useState<Named[]>([]);
  const [mapels, setMapels] = useState<Named[]>([]);
  const [branch, setBranch] = useState("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    (async () => {
      setLoading(true); setError("");
      const [s,b,m,r,p] = await Promise.all([
        fetchAllFinalizedSessions(),
        supabase.from("branches").select("id,name").eq("active", true).order("name"),
        supabase.from("master_mt").select("id,name"),
        supabase.from("master_rombel").select("id,name"),
        supabase.from("master_mapel").select("id,name")
      ]);
      if (!live) return;
      const issue = s.error || b.error || m.error || r.error || p.error;
      if (issue) setError(issue.message);
      setSessions((s.data || []) as SessionRow[]);
      setBranches((b.data || []) as Named[]);
      setMts((m.data || []) as Named[]);
      setRombels((r.data || []) as Named[]);
      setMapels((p.data || []) as Named[]);
      setLoading(false);
    })();
    return () => { live = false; };
  }, []);

  const allowed = useMemo(() => new Set(profile?.role === "MTC" ? branches.map(x => x.id) : accessibleBranches.map((x: any) => x.id)), [profile?.role, branches, accessibleBranches]);
  const visible = sessions.filter(x => {
    const branchName = nameOf(branches, x.branch_id);
    const rombelName = nameOf(rombels, x.rombel_id);
    const permittedRombels = monitoringRombelsByBranch[branchName];
    return allowed.has(x.branch_id) && Boolean(permittedRombels?.includes(rombelName)) && (branch === "all" || x.branch_id === branch);
  }).filter(x => !query || [nameOf(mts,x.mt_id),nameOf(rombels,x.rombel_id),nameOf(mapels,x.mapel_id)].join(" ").toLowerCase().includes(query.toLowerCase()))
    .sort((a,b) => b.planning_date.localeCompare(a.planning_date) || b.created_at.localeCompare(a.created_at));
  const complete = (s: SessionRow) => adminFields.every(([key]) => s[key] === true);
  const branchOptions = branches.filter(x => allowed.has(x.id) && Object.prototype.hasOwnProperty.call(monitoringRombelsByBranch, x.name));
  return <section className="race-panel">
    <div className="race-panel-head"><div><h2>Monitoring Sesi KBM</h2><p>Data sesi Finalized dari ADM Monitoring. Administrasi lengkap dihitung jika seluruh 7 indikator terpenuhi.</p></div><span className="race-count">{visible.length} sesi</span></div>
    <div className="race-filters" style={{gridTemplateColumns:"1fr 1fr"}}>
      <label><span>Cabang</span><select value={branch} onChange={e=>setBranch(e.target.value)}><option value="all">Semua cabang terakses</option>{branchOptions.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      <label><span>Cari MT / rombel / mapel</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ketik kata kunci..." /></label>
    </div>
    <div className="race-summary">
      <div><small>Total sesi</small><strong>{visible.length}</strong><span>Sesi finalized</span></div>
      <div><small>Administrasi lengkap</small><strong>{visible.filter(complete).length}</strong><span>{pct(visible.filter(complete).length,visible.length)}% dari sesi</span></div>
      <div><small>Perlu dilengkapi</small><strong>{visible.filter(x=>!complete(x)).length}</strong><span>Minimal satu indikator belum lengkap</span></div>
    </div>
    {loading && <div className="race-empty">Memuat sesi monitoring…</div>}
    {error && <div className="race-error">Gagal memuat: {error}</div>}
    {!loading && !error && <div className="race-table-scroll"><table className="race-table" style={{minWidth:900}}><thead><tr><th>Tanggal</th><th>Cabang</th><th>MT</th><th>Rombel</th><th>Mapel</th><th>Jenis sesi</th><th>Administrasi</th><th>Indikator</th></tr></thead><tbody>
      {visible.map(s=>{const done=adminFields.filter(([k])=>s[k]===true).length;return <tr key={s.id}><td>{dateLabel(s.planning_date)}</td><td>{nameOf(branches,s.branch_id)}</td><td>{nameOf(mts,s.mt_id)}</td><td>{nameOf(rombels,s.rombel_id)}</td><td>{nameOf(mapels,s.mapel_id)}</td><td>{s.jenis_sesi||"—"}</td><td><span className={complete(s)?"race-status done":"race-status"}>{complete(s)?"Lengkap":"Belum lengkap"}</span></td><td>{done}/7</td></tr>})}
      {!visible.length && <tr><td colSpan={8} className="race-no-data">Belum ada sesi finalized pada filter ini.</td></tr>}
    </tbody></table></div>}
    <div className="race-footnote">Persentase administrasi menggunakan sesi Finalized dalam cakupan cabang. Indikator yang dihitung: absensi, StarChamps, Activity Score, report sesi, foto KBM, report WA, dan topik selesai.</div>
  </section>;
}

export function DrillModule() {
  const { profile, branches: accessibleBranches } = useAuth();
  const [sessions,setSessions] = useState<SessionRow[]>([]);
  const [students,setStudents] = useState<Student[]>([]);
  const [branches,setBranches] = useState<Named[]>([]);
  const [rombels,setRombels] = useState<Named[]>([]);
  const [mapels,setMapels] = useState<Named[]>([]);
  const [selectedDate,setSelectedDate] = useState("");
  const [records,setRecords] = useState<Record<string,DrillRow>>({});
  const [sessionId,setSessionId] = useState("");
  const [branch,setBranch] = useState("all");
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");

  useEffect(() => {
    let live = true;
    (async () => {
      const [s,st,b,r,m] = await Promise.all([
        fetchAllFinalizedSessions(),
        supabase.from("race_students").select("id,full_name,external_user_id,branch_id,rombel_id").eq("active",true).order("full_name"),
        supabase.from("branches").select("id,name").eq("active",true).order("name"),
        supabase.from("master_rombel").select("id,name"),
        supabase.from("master_mapel").select("id,name")
      ]);
      if (!live) return;
      const issue = s.error || st.error || b.error || r.error || m.error;
      if (issue) setError(issue.message);
      setSessions((s.data||[]) as SessionRow[]);
      setStudents((st.data||[]) as Student[]);
      setBranches((b.data||[]) as Named[]);
      setRombels((r.data||[]) as Named[]);
      setMapels((m.data||[]) as Named[]);
      setLoading(false);
    })();
    return () => { live = false; };
  }, []);

  const allowed = useMemo(() => new Set(profile?.role === "MTC" ? branches.map(x=>x.id) : accessibleBranches.map((x:any)=>x.id)),[profile?.role,branches,accessibleBranches]);
  const eligibleSessions = sessions.filter(s => {
    const branchName = nameOf(branches,s.branch_id);
    const rombelName = nameOf(rombels,s.rombel_id);
    return allowed.has(s.branch_id) && Boolean(monitoringRombelsByBranch[branchName]?.includes(rombelName)) && (branch==="all" || s.branch_id===branch);
  });
  const availableDates = Array.from(new Set(eligibleSessions.map(s=>s.planning_date))).sort((a,b)=>b.localeCompare(a));
  const datedSessions = selectedDate ? eligibleSessions.filter(s=>s.planning_date===selectedDate) : [];
  const usableSessions = datedSessions;
  const selected = usableSessions.find(s=>s.id===sessionId);
  const selectedRombelName = selected ? nameOf(rombels,selected.rombel_id) : "";
  // Match the roster by branch + rombel name: some sessions reference a duplicate
  // master_rombel row, while race_students may reference its sibling row.
  const roster = selected ? students.filter(s=>s.branch_id===selected.branch_id && nameOf(rombels,s.rombel_id)===selectedRombelName) : [];
  useEffect(() => {
    if (!selected) { setRecords({}); return; }
    let live = true;
    (async () => {
      const {data,error:e} = await supabase.from("race_drill_records").select("id,student_id,correct_count,total_questions,notes").eq("session_id",selected.id);
      if (!live) return;
      if (e) { setError(e.message); return; }
      const next:Record<string,DrillRow> = {};
      (data||[]).forEach((x:any)=>{next[x.student_id]={id:x.id,student_id:x.student_id,correct_count:x.correct_count,total_questions:x.total_questions,notes:x.notes};});
      roster.forEach(s=>{if(!next[s.id])next[s.id]={student_id:s.id,correct_count:0,total_questions:5,notes:""};});
      setRecords(next);
    })();
    return () => { live = false; };
  }, [sessionId,selected?.id,students.length]);

  const update = (studentId:string, field:"correct_count"|"total_questions", value:number) => setRecords(old=>({...old,[studentId]:{...old[studentId],student_id:studentId,[field]:value}}));
  const markAllTargets = () => setRecords(old=>{const next={...old};roster.forEach(s=>{const current=next[s.id]||{student_id:s.id,correct_count:0,total_questions:5};next[s.id]={...current,student_id:s.id,correct_count:5,total_questions:Math.max(5,current.total_questions||5)};});return next;});
  const eligible = roster.filter(s=>records[s.id]?.total_questions>0);
  const achieved = eligible.filter(s=>(records[s.id]?.correct_count||0)>=5).length;
  const percentage = pct(achieved,eligible.length);
  const save = async () => {
    if (!selected || !roster.length) return;
    setSaving(true); setError(""); setNotice("");
    const payload = roster.map(s=>({session_id:selected.id,student_id:s.id,correct_count:Math.max(0,records[s.id]?.correct_count||0),total_questions:Math.max(1,records[s.id]?.total_questions||5),notes:records[s.id]?.notes||null}));
    const invalid = payload.find(x=>x.correct_count>x.total_questions);
    if (invalid) { setError("Jumlah benar tidak boleh melebihi total soal."); setSaving(false); return; }
    const {error:e} = await supabase.from("race_drill_records").upsert(payload,{onConflict:"session_id,student_id"});
    if (e) setError(e.message); else setNotice("Data drill berhasil disimpan.");
    setSaving(false);
  };

  return <section className="race-panel">
    <div className="race-panel-head"><div><h2>Input Drill Siswa</h2><p>Masukkan jumlah jawaban benar. Siswa mencapai target jika benar minimal 5 soal.</p></div><span className="race-count">{roster.length} siswa</span></div>
    <div className="race-filters" style={{gridTemplateColumns:"1fr 1fr 2fr"}}>
      <label><span>Cabang</span><select value={branch} onChange={e=>{setBranch(e.target.value);setSelectedDate("");setSessionId("");}}><option value="all">Semua cabang terakses</option>{branches.filter(x=>allowed.has(x.id) && Object.prototype.hasOwnProperty.call(monitoringRombelsByBranch,x.name)).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      <label><span>Pilih tanggal</span><select value={selectedDate} onChange={e=>{setSelectedDate(e.target.value);setSessionId("");}} disabled={!availableDates.length}><option value="">Pilih tanggal…</option>{availableDates.map(d=><option key={d} value={d}>{dateLabel(d)}</option>)}</select></label>
      <label><span>Pilih sesi KBM finalized</span><select value={sessionId} onChange={e=>setSessionId(e.target.value)} disabled={!selectedDate}><option value="">{selectedDate?"Pilih sesi…":"Pilih tanggal terlebih dahulu…"}</option>{usableSessions.map(s=><option key={s.id} value={s.id}>{nameOf(rombels,s.rombel_id)} · {nameOf(mapels,s.mapel_id)}{s.jenis_sesi?" · "+s.jenis_sesi:""}</option>)}</select></label>
    </div>
    {loading && <div className="race-empty">Memuat data…</div>}
    {error && <div className="race-error">{error}</div>}
    {notice && <div className="race-footnote" style={{color:"#15803d",fontWeight:800}}>{notice}</div>}
    {selected && <>
      <div className="race-summary"><div><small>Siswa eligible</small><strong>{eligible.length}</strong><span>Terdaftar pada rombel</span></div><div><small>Mencapai ≥5 benar</small><strong>{achieved}</strong><span>Siswa mencapai target</span></div><div><small>Penyelesaian target drill</small><strong>{percentage}%</strong><span>Persentase sementara</span></div></div>
      <div style={{display:"flex",justifyContent:"flex-end",padding:"12px 16px 0"}}><button type="button" disabled={!roster.length||saving} onClick={markAllTargets} style={{background:"#16a34a",color:"#fff",border:0,borderRadius:10,padding:"10px 16px",fontWeight:800,cursor:"pointer"}}>SEMUA TARGET TERCAPAI</button></div>
      <div className="race-table-scroll"><table className="race-table" style={{minWidth:560}}><thead><tr><th>Siswa</th><th>Benar</th><th>Status target</th></tr></thead><tbody>
        {roster.map(s=>{const v=records[s.id]||{student_id:s.id,correct_count:0,total_questions:5};const hit=v.correct_count>=5;return <tr key={s.id}><td><strong>{s.full_name}</strong></td><td><input aria-label={"Jumlah benar "+s.full_name} type="number" min="0" max={v.total_questions} value={v.correct_count} onChange={e=>update(s.id,"correct_count",Math.max(0,Number(e.target.value)||0))} style={{width:78,padding:7,border:"1px solid #dbe2ea",borderRadius:8}} /></td><td><span className={hit?"race-status done":"race-status"}>{hit?"Target tercapai":"Belum tercapai"}</span></td></tr>})}
        {!roster.length && <tr><td colSpan={3} className="race-no-data">Belum ada siswa aktif yang cocok dengan cabang dan rombel sesi ini.</td></tr>}
      </tbody></table></div>
      <div style={{display:"flex",justifyContent:"flex-end",padding:16}}><button type="button" disabled={saving||!roster.length} onClick={save} style={{background:"#2563eb",color:"#fff",border:0,borderRadius:10,padding:"11px 18px",fontWeight:800,cursor:"pointer"}}>{saving?"Menyimpan…":"Simpan data drill"}</button></div>
    </>}
    <div className="race-footnote">Siswa tanpa kesempatan drill harus dikecualikan dari roster sebelum perhitungan final. Input drill hanya tersedia untuk sesi Finalized dan mengikuti pembatasan cabang dari database.</div>
  </section>;
}

function nameOf(items:Named[], id:string|null|undefined) { return items.find(x=>x.id===id)?.name || "—"; }
