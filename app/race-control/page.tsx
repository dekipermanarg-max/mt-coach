"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../components/AuthProvider";
import { MonitoringModule, DrillModule } from "./operational-modules";
import { getDefaultMtEmail } from "../../lib/mt-email-directory";

type Branch = { id: string; name: string };
type RaceSubtest = { key: string; label: string };
type Student = { id: string; external_user_id: string; full_name: string; email: string | null; branch_id: string | null; school: string | null };
type Result = { id: string; student_id: string; event_name: string; event_series: string; episode_number: number; completion_status: string; pu: number | null; ppu: number | null; pbm: number | null; pk: number | null; lbi_saintek: number | null; lbi_soshum: number | null; lbe: number | null; pm: number | null };
const SUBTESTS = [{key:"pu",label:"PU"},{key:"ppu",label:"PPU"},{key:"pbm",label:"PBM"},{key:"pk",label:"PK"},{key:"lbi_saintek",label:"LBI Saintek"},{key:"lbi_soshum",label:"LBI Soshum"},{key:"lbe",label:"LBE"},{key:"pm",label:"PM"}] as const;
type ScoreKey = typeof SUBTESTS[number]["key"];
const score = (r: Result | undefined, key: ScoreKey): number | null => r ? r[key] ?? null : null;
const avg = (r: Result | undefined) => { const values = SUBTESTS.map(s => score(r,s.key)).filter((v): v is number => v !== null); return values.length ? values.reduce((a,b)=>a+b,0)/values.length : null; };
const fmt = (v: number | null) => v === null ? "—" : Number.isInteger(v) ? String(v) : v.toFixed(1);
const eventLabel = (r: Pick<Result,"event_series"|"episode_number">) => `${r.event_series} Episode ${r.episode_number}`;

type CalendarEvent={id:string;month_label:string;event_type:string;episode_label:string;date_range:string;sort_order:number};

export default function RaceControl() {
  const { profile, branches: accessibleBranches } = useAuth();
  const [branches,setBranches] = useState<Branch[]>([]);
  const [students,setStudents] = useState<Student[]>([]);
  const [results,setResults] = useState<Result[]>([]);
  const [calendarEvents,setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [branchId,setBranchId] = useState("all");
  const [eventA,setEventA] = useState("");
  const [eventB,setEventB] = useState("");
  const [summaryEvent,setSummaryEvent] = useState("");
  const [search,setSearch] = useState("");
  const [loading,setLoading] = useState(true);
  const [activeMenu,setActiveMenu] = useState("overview");
  const [error,setError] = useState("");
  const [csvFile,setCsvFile] = useState<File|null>(null);
  const [csvInfo,setCsvInfo] = useState<{headers:string[];rowCount:number}|null>(null);
  const [csvError,setCsvError] = useState("");
  const [disputes,setDisputes] = useState<any[]>([]);
  const [evidenceUrls,setEvidenceUrls] = useState<Record<string,string>>({});
  const [disputeLoading,setDisputeLoading] = useState(false);
  const [disputeError,setDisputeError] = useState("");
  const [disputeFilter,setDisputeFilter] = useState("ALL");
  const [mtCandidates,setMtCandidates] = useState<any[]>([]);
  const [accessBranches,setAccessBranches] = useState<Branch[]>([]);
  const [selectedBranchIds,setSelectedBranchIds] = useState<Record<string,string[]>>({});
  const [selectedSubtests,setSelectedSubtests] = useState<Record<string,string[]>>({});
  const accessSubtests:RaceSubtest[] = [{key:"PU",label:"PU"},{key:"PPU",label:"PPU"},{key:"PBM",label:"PBM"},{key:"PK",label:"PK"},{key:"LBI",label:"LBI"},{key:"LBE",label:"LBE"},{key:"PM",label:"PM"}];
  const [inviteEmails,setInviteEmails] = useState<Record<string,string>>({});
  const [inviteBusy,setInviteBusy] = useState<string|null>(null);
  const [inviteMessage,setInviteMessage] = useState("");

  useEffect(() => { let alive=true; supabase.from("race_calendar_events").select("id,month_label,event_type,episode_label,date_range,sort_order").eq("active",true).order("sort_order").then(({data,error})=>{if(!alive)return;if(error)setError("Kalender TO: "+error.message);else setCalendarEvents((data||[]) as CalendarEvent[]);}); return()=>{alive=false}; },[]);
  useEffect(() => {
    let active = true;
    async function load() {
      if (!profile || profile.module_scope !== "ALL" || !["SUPERADMIN","ATASAN","MTC"].includes(profile.role)) {
        setLoading(false);
        return;
      }
      setLoading(true); setError("");
      const [b,s,r] = await Promise.all([
        supabase.from("branches").select("id,name").eq("active",true).order("name"),
        supabase.from("race_students").select("id,external_user_id,full_name,email,branch_id,school").eq("active",true).order("full_name"),
        supabase.from("race_to_results").select("id,student_id,event_name,event_series,episode_number,completion_status,pu,ppu,pbm,pk,lbi_saintek,lbi_soshum,lbe,pm").order("episode_number")
      ]);
      if (!active) return;
      const issue = b.error || s.error || r.error;
      if (issue) setError(issue.message);
      setBranches((b.data || []) as Branch[]);
      setStudents((s.data || []) as Student[]);
      setResults((r.data || []) as Result[]);
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [profile]);

  useEffect(() => { if (activeMenu !== "disputes" || !profile) return; let alive=true; setDisputeLoading(true); setDisputeError(""); supabase.from("mt_race_disputes").select("id,mt_id,submitted_by,data_type,episode_label,description,evidence_path,status,admin_response,created_at,master_mt(name)").order("created_at",{ascending:false}).then(({data,error})=>{if(!alive)return;if(error)setDisputeError(error.message);setDisputes(data||[]);setDisputeLoading(false);}); return ()=>{alive=false;}; },[activeMenu,profile]);
  useEffect(()=>{let alive=true;(async()=>{const entries=await Promise.all(disputes.filter(d=>d.evidence_path).map(async d=>{const {data}=await supabase.storage.from("race-appeal-evidence").createSignedUrl(d.evidence_path,3600);return [d.id,data?.signedUrl||""] as const;}));if(alive)setEvidenceUrls(Object.fromEntries(entries));})();return()=>{alive=false;};},[disputes]);
  async function updateDisputeStatus(item:any,nextStatus:string){const actor=(await supabase.auth.getUser()).data.user?.id;const {error:updateError}=await supabase.from("mt_race_disputes").update({status:nextStatus,reviewed_by:actor,reviewed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",item.id);if(updateError){setDisputeError(updateError.message);return;}if(actor)await supabase.from("mt_race_dispute_events").insert({dispute_id:item.id,actor_user_id:actor,event_type:"STATUS_CHANGED",from_status:item.status,to_status:nextStatus,body:"Status diperbarui melalui Race Center."});setDisputes(current=>current.map(d=>d.id===item.id?{...d,status:nextStatus}:d));}

  useEffect(() => { if(activeMenu!=="mt-access" || profile?.role!=="SUPERADMIN") return; let alive=true; (async()=>{ const [branchData,wp,ss,accounts]=await Promise.all([supabase.from("branches").select("id,name").eq("active",true).order("name"),supabase.from("weekly_planning").select("mt_id").not("mt_id","is",null),supabase.from("sessions").select("mt_id").not("mt_id","is",null),supabase.from("mt_race_accounts").select("mt_id,active")]); const ids=[...new Set([...(wp.data||[]).map((x:any)=>x.mt_id),...(ss.data||[]).map((x:any)=>x.mt_id)].filter(Boolean))]; if(!alive)return;setAccessBranches((branchData.data||[]) as Branch[]);if(!ids.length){setMtCandidates([]);return;} const [mts]=await Promise.all([supabase.from("master_mt").select("id,name,branch_id,active,branches(name)").in("id",ids).eq("active",true).order("name")]); const existing=new Set((accounts.data||[]).map((x:any)=>x.mt_id)); if(alive){const candidates=(mts.data||[]).filter((x:any)=>!existing.has(x.id));setMtCandidates(candidates);setInviteEmails(prev=>{const next={...prev};candidates.forEach((mt:any)=>{if(!next[mt.id])next[mt.id]=getDefaultMtEmail(mt.name)});return next});setSelectedBranchIds(prev=>{const next={...prev};candidates.forEach((mt:any)=>{if(!next[mt.id]?.length&&mt.branch_id)next[mt.id]=[mt.branch_id]});return next});setSelectedSubtests(prev=>{const next={...prev};candidates.forEach((mt:any)=>{if(!next[mt.id]?.length&&mt.name==="Yogi Nabilla Fitra")next[mt.id]=["PU"]});return next})} })(); return()=>{alive=false}; },[activeMenu,profile]);
  async function inviteMt(mtId:string){ const email=(inviteEmails[mtId]||"").trim(); const branch_ids=selectedBranchIds[mtId]||[]; const subtests=selectedSubtests[mtId]||[]; if(!email){setInviteMessage("Masukkan email MT terlebih dahulu.");return;} if(!branch_ids.length||!subtests.length){setInviteMessage("Pilih minimal satu cabang dan satu subtes untuk setiap MT.");return;} setInviteBusy(mtId);setInviteMessage(""); const {data,error}=await supabase.functions.invoke("invite-mt-race",{body:{mt_id:mtId,email,branch_ids,subtests}}); if(error||data?.error){setInviteMessage(data?.error||error?.message||"Undangan gagal dikirim.");setInviteBusy(null);return;} setInviteMessage("Undangan MY RACE berhasil dikirim ke "+email+".");setMtCandidates(current=>current.filter(x=>x.id!==mtId));setInviteBusy(null); }
  // MTC may view every branch in Race Control; write permissions remain enforced by branch-scoped RLS policies.
  const allowedIds = useMemo(() => new Set(profile?.role === "MTC" ? branches.map(b=>b.id) : accessibleBranches.map(b=>b.id)),[branches,accessibleBranches,profile?.role]);
  const scopedStudents = useMemo(() => students.filter(s => s.branch_id ? allowedIds.has(s.branch_id) : profile?.role === "SUPERADMIN"),[students,allowedIds,profile?.role]);
  const visibleStudents = useMemo(() => scopedStudents.filter(s => branchId === "all" || s.branch_id === branchId).filter(s => !search || `${s.full_name} ${s.external_user_id} ${s.school || ""}`.toLowerCase().includes(search.toLowerCase())),[scopedStudents,branchId,search]);
  const scopedResults = useMemo(() => { const ids = new Set(scopedStudents.map(s=>s.id)); return results.filter(r=>ids.has(r.student_id)); },[results,scopedStudents]);
  const events = useMemo(() => {
    const map = new Map<string,{event_name:string;event_series:string;episode_number:number}>();
    scopedResults.forEach(r=>map.set(r.event_name,{event_name:r.event_name,event_series:r.event_series,episode_number:r.episode_number}));
    return [...map.values()].sort((a,b)=>a.event_series.localeCompare(b.event_series) || a.episode_number-b.episode_number);
  },[scopedResults]);
  useEffect(() => {
    if (!events.length) return;
    if (!eventA || !events.some(e=>e.event_name===eventA)) setEventA(events[0].event_name);
    if (!eventB || !events.some(e=>e.event_name===eventB)) setEventB(events[events.length-1].event_name);
  },[events,eventA,eventB]);
  useEffect(() => {
    if (!events.length) return;
    if (!summaryEvent || !events.some(e=>e.event_name===summaryEvent)) setSummaryEvent(events[events.length-1].event_name);
  },[events,summaryEvent]);
  const branchName = (id:string|null) => branches.find(b=>b.id===id)?.name || "Belum dipetakan";
  const resultMap = useMemo(() => {
    const map = new Map<string,Map<string,Result>>();
    scopedResults.forEach(r=>{ if(!map.has(r.student_id)) map.set(r.student_id,new Map()); map.get(r.student_id)!.set(r.event_name,r); });
    return map;
  },[scopedResults]);
  const rows = useMemo(() => visibleStudents.map(s=>({student:s,a:resultMap.get(s.id)?.get(eventA),b:resultMap.get(s.id)?.get(eventB)})).filter(x=>x.a || x.b).sort((x,y)=>x.student.full_name.localeCompare(y.student.full_name)),[visibleStudents,resultMap,eventA,eventB]);
  // Compare like-for-like: only students with both TO records contribute to the headline delta.
  const pairedRows = rows.filter(x => x.a && x.b);
  const avgA = pairedRows.map(x=>avg(x.a)).filter((v):v is number=>v!==null);
  const avgB = pairedRows.map(x=>avg(x.b)).filter((v):v is number=>v!==null);
  const mean = (xs:number[]) => xs.length ? xs.reduce((a,b)=>a+b,0)/xs.length : null;
  const delta = mean(avgA)!==null && mean(avgB)!==null ? mean(avgB)!-mean(avgA)! : null;
  const completed = scopedResults.filter(r=>r.completion_status==="COMPLETED").length;
  const attempts = scopedResults.filter(r=>r.completion_status==="ATTEMPT").length;
  const selectedA = events.find(e=>e.event_name===eventA);
  const selectedB = events.find(e=>e.event_name===eventB);
  const summaryRows = scopedResults.filter(r => r.event_name===summaryEvent && (branchId==="all" || scopedStudents.find(s=>s.id===r.student_id)?.branch_id===branchId));
  const subtestAverages = SUBTESTS.map(subtest => {
    const values = summaryRows.map(r=>r[subtest.key]).filter((v): v is number=>v!==null);
    return { ...subtest, average: mean(values), count: values.length };
  });
  const summaryStudents = new Set(summaryRows.map(r=>r.student_id)).size;
  const selectedSummaryEvent = events.find(e=>e.event_name===summaryEvent);
  const canAccess = Boolean(profile && profile.module_scope==="ALL" && ["SUPERADMIN","ATASAN","MTC"].includes(profile.role));

  if (!canAccess) return <main className="race-wrap"><div className="race-empty"><h2>Akses Race Control terbatas</h2><p>Modul ini tersedia untuk SUPERADMIN, ATASAN, dan MTC dengan cakupan akses ALL.</p></div></main>;

  return <main className="race-wrap">
    <section className="planning-hero"><div className="planning-hero-row"><div><div className="eyebrow">UTBK MASTER RACE · LIVE DATA</div><h1>Race Control</h1><p>Analisis perkembangan nilai siswa berdasarkan hasil Try Out yang sudah diimpor.</p></div><span className="race-live-pill">● Terhubung ke database</span></div></section>

    <nav className="race-menu" aria-label="Menu Race Control">
      {[["overview","Overview","Ringkasan"],["monitoring","Monitoring Sesi","Sesi & administrasi"],["drill","Input Drill","Pencapaian siswa"],["import","Import TO","Unggah hasil TO"],["scoring","Scoring","Poin & bobot"],["leaderboard","Leaderboard","Peringkat MT"],["analysis","Analisis TO","Perbandingan nilai"],["disputes","Pusat Keberatan Data","Laporan MT"],...(profile?.role==="SUPERADMIN"?[["mt-access","Akun MY RACE","Aktivasi MT"]]:[])].map(([key,label,sub])=><button type="button" key={key} className={activeMenu===key?"active":""} onClick={()=>setActiveMenu(key)}><strong>{label}</strong><small>{sub}</small></button>)}
    </nav>
    {activeMenu === "mt-access" && profile?.role === "SUPERADMIN" ? <>
      <section className="race-panel">
        <div className="race-panel-head"><div><h2>Aktivasi Akun MY RACE</h2><p>Hanya MT yang memiliki riwayat sesi mengajar yang bisa diundang. MT akan menerima email untuk membuat password sendiri.</p></div><span className="race-count">{mtCandidates.length} MT eligible</span></div>
        {inviteMessage&&<div className="race-footnote">{inviteMessage}</div>}
        <div style={{padding:18,display:"grid",gap:10}}>
          {mtCandidates.map(mt=><div key={mt.id} style={{display:"grid",gridTemplateColumns:"minmax(150px,.85fr) minmax(190px,1.2fr) minmax(170px,1fr) minmax(190px,1.15fr) auto",gap:12,alignItems:"center",padding:14,border:"1px solid #e5e7eb",borderRadius:12}}>
            <div><strong style={{display:"block",fontSize:13}}>{mt.name}</strong><small style={{fontSize:10,color:"#64748b"}}>Homebase: {mt.branches?.name||"Belum dipetakan"}</small></div>
            <div><strong style={{fontSize:11}}>Cabang penugasan</strong><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(125px,1fr))",gap:6,marginTop:7}}>{accessBranches.map(b=><label key={b.id} style={{display:"flex",gap:5,alignItems:"center",fontSize:10}}><input type="checkbox" checked={(selectedBranchIds[mt.id]||[]).includes(b.id)} onChange={e=>setSelectedBranchIds(v=>({...v,[mt.id]:e.target.checked?[...(v[mt.id]||[]),b.id]:(v[mt.id]||[]).filter(x=>x!==b.id)}))}/>{b.name}</label>)}</div></div>
            <div><strong style={{fontSize:11}}>Subtes</strong><div style={{display:"flex",flexWrap:"wrap",gap:7,marginTop:7}}>{accessSubtests.map(st=><label key={st.key} style={{display:"flex",gap:4,alignItems:"center",fontSize:10,whiteSpace:"nowrap"}}><input type="checkbox" checked={(selectedSubtests[mt.id]||[]).includes(st.key)} onChange={e=>setSelectedSubtests(v=>({...v,[mt.id]:e.target.checked?[...(v[mt.id]||[]),st.key]:(v[mt.id]||[]).filter(x=>x!==st.key)}))}/>{st.label}</label>)}</div></div>
            <div><label style={{display:"block",fontSize:11,fontWeight:700}}>Email aktif MT</label><input type="email" placeholder="Masukkan email aktif MT" value={inviteEmails[mt.id]||""} onChange={e=>setInviteEmails(v=>({...v,[mt.id]:e.target.value}))} style={{height:38,width:"100%",boxSizing:"border-box",border:"1px solid #dbe2ea",borderRadius:8,padding:"0 10px",fontSize:12,marginTop:7}}/><small style={{display:"block",fontSize:10,color:"#64748b",lineHeight:1.4,marginTop:5}}>Email terisi otomatis dari data MT. Mau ganti email? Ubah langsung pada kolom ini.</small></div>
            <button type="button" disabled={inviteBusy===mt.id} onClick={()=>void inviteMt(mt.id)} style={{height:39,padding:"0 14px",border:0,borderRadius:8,background:"#2563eb",color:"#fff",fontWeight:800,fontSize:11,cursor:"pointer",whiteSpace:"nowrap"}}>{inviteBusy===mt.id?"Mengirim…":"Kirim Undangan"}</button>
          </div>)}
          {!mtCandidates.length&&<div className="race-empty">Belum ada MT eligible yang membutuhkan aktivasi akun.</div>}
        </div>
        <div className="race-footnote">Akun yang sudah aktif tidak ditampilkan kembali. Jika MT belum pernah mengajar, namanya tidak akan muncul di daftar ini.</div>
      </section>
    </> : activeMenu === "disputes" ? <>
      <div className="race-kpis">
        <article className="race-kpi"><span>Menunggu</span><strong>{disputes.filter(d=>d.status==="PENDING").length}</strong><small>Laporan baru masuk</small></article>
        <article className="race-kpi"><span>Diproses</span><strong>{disputes.filter(d=>["IN_REVIEW","NEEDS_INFO"].includes(d.status)).length}</strong><small>Sedang ditindaklanjuti</small></article>
        <article className="race-kpi"><span>Selesai</span><strong>{disputes.filter(d=>["ACCEPTED","REJECTED","RESOLVED"].includes(d.status)).length}</strong><small>Sudah ada keputusan</small></article>
        <article className="race-kpi"><span>Total laporan</span><strong>{disputes.length}</strong><small>Seluruh laporan keberatan</small></article>
      </div>
      <section className="race-panel">
        <div className="race-panel-head"><div><h2>Pusat Keberatan Data</h2><p>Tinjau laporan dari MT. Persetujuan tidak otomatis mengubah nilai sumber.</p></div><span className="race-count">LAPORAN MT</span></div>
        <div className="race-filters" style={{gridTemplateColumns:"1fr"}}><label><span>Status laporan</span><select value={disputeFilter} onChange={e=>setDisputeFilter(e.target.value)}><option value="ALL">Semua status</option><option value="PENDING">Menunggu</option><option value="IN_REVIEW">Sedang ditinjau</option><option value="NEEDS_INFO">Butuh informasi</option><option value="ACCEPTED">Disetujui</option><option value="REJECTED">Ditolak</option><option value="RESOLVED">Selesai</option></select></label></div>
        {disputeLoading&&<div className="race-empty">Memuat laporan keberatan…</div>}{disputeError&&<div className="race-error">Gagal memuat/memperbarui laporan: {disputeError}</div>}
        {!disputeLoading&&<div className="race-table-scroll"><table className="race-table" style={{minWidth:900}}><thead><tr><th>MT</th><th>Jenis data</th><th>Episode</th><th>Uraian keberatan</th><th>Bukti</th><th>Tanggal</th><th>Status</th></tr></thead><tbody>
          {disputes.filter(d=>disputeFilter==="ALL"||d.status===disputeFilter).map(d=><tr key={d.id}><td><strong>{d.master_mt?.name||"MT tidak ditemukan"}</strong></td><td>{d.data_type}</td><td>{d.episode_label||"—"}</td><td style={{whiteSpace:"normal",minWidth:240,maxWidth:360}}>{d.description}{d.admin_response&&<small style={{display:"block",color:"#64748b",marginTop:6}}>Respons: {d.admin_response}</small>}</td><td>{d.evidence_path&&evidenceUrls[d.id]?<a href={evidenceUrls[d.id]} target="_blank" rel="noreferrer">Lihat bukti</a>:d.evidence_path?"Menyiapkan tautan…":"—"}</td><td>{new Date(d.created_at).toLocaleDateString("id-ID")}</td><td><select aria-label="Ubah status laporan" value={d.status} onChange={e=>void updateDisputeStatus(d,e.target.value)} style={{padding:8,border:"1px solid #dbe2ea",borderRadius:8,fontSize:11}}><option value="PENDING">Menunggu</option><option value="IN_REVIEW">Sedang ditinjau</option><option value="NEEDS_INFO">Butuh informasi</option><option value="ACCEPTED">Disetujui</option><option value="REJECTED">Ditolak</option><option value="RESOLVED">Selesai</option></select></td></tr>)}
          {disputes.filter(d=>disputeFilter==="ALL"||d.status===disputeFilter).length===0&&<tr><td colSpan={7} className="race-no-data">Belum ada laporan pada status ini.</td></tr>}
        </tbody></table></div>}
        <div className="race-footnote">Riwayat perubahan status dicatat. Koreksi nilai TO, drill, atau skor MT tetap dilakukan pada modul sumber setelah pemeriksaan.</div>
      </section>
    </> : activeMenu === "analysis" ? <>
    <div className="race-kpis">
      <article className="race-kpi"><span>Siswa dalam cakupan</span><strong>{scopedStudents.length.toLocaleString("id-ID")}</strong><small>Master siswa aktif</small></article>
      <article className="race-kpi"><span>Rekaman hasil TO</span><strong>{scopedResults.length.toLocaleString("id-ID")}</strong><small>{events.length} episode tersedia</small></article>
      <article className="race-kpi"><span>Completed</span><strong>{completed.toLocaleString("id-ID")}</strong><small>Hasil selesai dikerjakan</small></article>
      <article className="race-kpi"><span>Attempt</span><strong>{attempts.toLocaleString("id-ID")}</strong><small>Pengerjaan belum selesai</small></article>
    </div>
    <section className="race-panel race-subtest-panel">
      <div className="race-panel-head"><div><h2>Ringkasan Rata-rata per Subtes</h2><p>Pilih cabang dan satu episode TO untuk melihat rata-rata nilai setiap subtes.</p></div><span className="race-count">{summaryStudents} siswa memiliki hasil</span></div>
      <div className="race-filters race-summary-filters">
        <label><span>Cabang</span><select value={branchId} onChange={e=>setBranchId(e.target.value)}><option value="all">Semua cabang yang dapat diakses</option>{branches.filter(b=>allowedIds.has(b.id)).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        <label><span>Episode TO</span><select value={summaryEvent} onChange={e=>setSummaryEvent(e.target.value)}><option value="">Pilih episode TO</option>{events.map(e=><option key={e.event_name} value={e.event_name}>{e.event_name}</option>)}</select></label>
      </div>
      <div className="race-subtest-grid">{subtestAverages.map(s=><article className="race-subtest-card" key={s.key}><span>{s.label}</span><strong>{fmt(s.average)}</strong><small>{s.count} siswa memiliki nilai</small></article>)}</div>
      <div className="race-footnote">Rata-rata dihitung dari nilai yang tersedia pada episode terpilih. Data kosong tidak dihitung sebagai nol. Episode: {selectedSummaryEvent?.event_name || "Belum dipilih"}.</div>
    </section>
    <section className="race-panel">
      <div className="race-panel-head"><div><h2>Perbandingan Hasil TO</h2><p>Bandingkan dua episode pada siswa yang memiliki hasil di keduanya. Perubahan dihitung dari rata-rata subtes yang memiliki nilai.</p></div><span className="race-count">{rows.length} siswa ditemukan</span></div>
      <div className="race-filters">
        <label><span>Cabang</span><select value={branchId} onChange={e=>setBranchId(e.target.value)}><option value="all">Semua cabang yang dapat diakses</option>{branches.filter(b=>allowedIds.has(b.id)).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        <label><span>TO A · Pembanding awal</span><select value={eventA} onChange={e=>setEventA(e.target.value)}>{events.map(e=><option key={e.event_name} value={e.event_name}>{e.event_name}</option>)}</select></label>
        <label><span>TO B · Pembanding akhir</span><select value={eventB} onChange={e=>setEventB(e.target.value)}>{events.map(e=><option key={e.event_name} value={e.event_name}>{e.event_name}</option>)}</select></label>
        <label><span>Cari siswa</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nama atau User ID..." /></label>
      </div>
      <div className="race-summary">
        <div><small>Rata-rata TO A</small><strong>{fmt(mean(avgA))}</strong><span>{selectedA?.event_name || "—"}</span></div>
        <div><small>Rata-rata TO B</small><strong>{fmt(mean(avgB))}</strong><span>{selectedB?.event_name || "—"}</span></div>
        <div><small>Perubahan rata-rata</small><strong className={delta===null?"":delta>=0?"positive":"negative"}>{delta===null?"—":`${delta>0?"+":""}${delta.toFixed(1)}`}</strong><span>{pairedRows.length} siswa dengan hasil di kedua TO</span></div>
      </div>
      {loading && <div className="race-empty">Memuat data Race Control…</div>}
      {error && <div className="race-error">Gagal memuat data: {error}</div>}
      {!loading && !error && <div className="race-table-scroll"><table className="race-table"><thead><tr><th className="race-sticky">Siswa</th><th>Cabang</th><th>Status A</th><th>Rata-rata A</th><th>Status B</th><th>Rata-rata B</th><th>Δ Rata-rata</th>{SUBTESTS.map(s=><th key={s.key}>{s.label}</th>)}</tr></thead><tbody>
        {rows.map(({student,a,b})=>{const av=avg(a),bv=avg(b),d=av!==null&&bv!==null?bv-av:null;return <tr key={student.id}><td className="race-sticky"><strong>{student.full_name}</strong><small>{student.external_user_id}</small></td><td>{branchName(student.branch_id)}</td><td><span className={a?.completion_status==="COMPLETED"?"race-status done":"race-status"}>{a?.completion_status||"—"}</span></td><td>{fmt(av)}</td><td><span className={b?.completion_status==="COMPLETED"?"race-status done":"race-status"}>{b?.completion_status||"—"}</span></td><td>{fmt(bv)}</td><td className={d===null?"":d>=0?"positive":"negative"}>{d===null?"—":`${d>0?"+":""}${d.toFixed(1)}`}</td>{SUBTESTS.map(s=>{const x=score(b,s.key),y=score(a,s.key),diff=x!==null&&y!==null?x-y:null;return <td key={s.key} className={diff===null?"":diff>=0?"positive":"negative"}>{x===null?"—":fmt(x)}{diff!==null&&<small className="race-delta">{diff>0?"+":""}{fmt(diff)}</small>}</td>})}</tr>})}
        {!rows.length&&<tr><td colSpan={7+SUBTESTS.length} className="race-no-data">Belum ada hasil TO untuk filter ini.</td></tr>}
      </tbody></table></div>}
      <div className="race-footnote">Catatan: LBI Saintek, LBI Soshum, dan PM dihitung sebagai subtes terpisah. Nilai kosong tidak dihitung dalam rata-rata. Baris ATTEMPT tetap ditampilkan sebagai status pengerjaan, bukan otomatis dianggap nilai nol.</div>
    </section>

    </> : activeMenu === "overview" ? <>
      <div className="race-kpis">
        <article className="race-kpi"><span>Siswa dalam cakupan</span><strong>{scopedStudents.length.toLocaleString("id-ID")}</strong><small>Master siswa aktif</small></article>
        <article className="race-kpi"><span>Rekaman hasil TO</span><strong>{scopedResults.length.toLocaleString("id-ID")}</strong><small>{events.length} episode tersedia</small></article>
        <article className="race-kpi"><span>Completed</span><strong>{completed.toLocaleString("id-ID")}</strong><small>Hasil selesai dikerjakan</small></article>
        <article className="race-kpi"><span>Attempt</span><strong>{attempts.toLocaleString("id-ID")}</strong><small>Pengerjaan belum selesai</small></article>
      </div>
      <section className="race-panel"><div className="race-panel-head"><div><h2>Race Control Overview</h2><p>Pusat kendali performa UTBK Master Race. Gunakan menu di atas untuk membuka tiap alur kerja.</p></div><span className="race-count">LIVE DATA</span></div>
      <div className="race-calendar"><div className="race-calendar-head"><div><h3>Kalender TO UTBK Premium & Regular 2026/2027</h3><p>Jadwal episode TO sebagai acuan periode penilaian. Scoring dan rekap pemenang bulanan dimulai Januari 2027.</p></div><span>START PENILAIAN · JANUARI 2027</span></div><div className="race-calendar-month-list">{[...new Set(calendarEvents.filter(e=>{const m=e.month_label.match(/^(\D+)\s+(\d{4})$/);if(!m)return false;const months=["januari","februari","maret","april","mei","juni","juli","agustus","september","oktober","november","desember"];const index=months.indexOf(m[1].trim().toLowerCase());return Number(m[2])>2027||(Number(m[2])===2027&&index>=0)}).map(e=>e.month_label))].map(month=><section className="race-calendar-month-row" key={month}><h4>{month}</h4><div className="race-calendar-events">{calendarEvents.filter(e=>e.month_label===month).map(e=><div className={e.event_type==="Premium"?"race-calendar-item premium":"race-calendar-item regular"} key={e.id}><b>{e.event_type.toUpperCase()} EPS. {e.episode_label}</b><small>{e.date_range}</small></div>)}</div></section>)}</div><p className="race-calendar-note">Catatan: Jadwal Regular masih dapat berubah.</p></div>
</section>
    </> : activeMenu === "monitoring" ? <MonitoringModule /> : activeMenu === "drill" ? <DrillModule /> : activeMenu === "scoring" ? <>
      <section className="race-panel">
        <div className="race-panel-head"><div><h2>Scoring UTBK Master Race</h2><p>Kerangka penilaian per episode TO. Bobot resmi: Growth 60, Target Drill 25, Administrasi KBM 15.</p></div><span className="race-count">KERANGKA SCORING</span></div>
        <div className="race-filters race-summary-filters">
          <label><span>Episode TO</span><select defaultValue=""><option value="">Pilih episode TO</option>{calendarEvents.map(e=><option key={e.id}>{e.event_type} Episode {e.episode_label}</option>)}</select></label>
          <label><span>Cabang</span><select defaultValue="all"><option value="all">Semua cabang</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        </div>
        <div className="race-score-demo-banner"><b>CONTOH TAMPILAN · DATA ILUSTRASI</b><span>Contoh perhitungan untuk preview integrasi MY RACE</span></div>
        <div className="race-scoring-grid">
          <article className="race-score-card"><div className="race-score-top"><span>01 · GROWTH TO SISWA</span><b>60 POIN</b></div><h3>Perubahan rata-rata skor</h3><p>Bandingkan siswa dan subtes yang setara dengan episode TO sebelumnya.</p><div className="race-score-demo-value"><strong>83%</strong><span>50 / 60 poin</span><i><b style={{width:"83%"}}/></i></div><small>Contoh: rata-rata skor meningkat dibanding episode sebelumnya.</small></article>
          <article className="race-score-card"><div className="race-score-top"><span>02 · TARGET DRILL</span><b>25 POIN</b></div><h3>Penyelesaian target drill</h3><p>Persentase siswa eligible yang mencapai minimal 5 jawaban benar.</p><div className="race-score-demo-value"><strong>80%</strong><span>20 / 25 poin</span><i><b style={{width:"80%"}}/></i></div><small>Contoh: 80% siswa eligible mencapai target drill.</small></article>
          <article className="race-score-card"><div className="race-score-top"><span>03 · ADMINISTRASI KBM</span><b>15 POIN</b></div><h3>Kelengkapan administrasi</h3><p>Persentase sesi KBM yang administrasinya lengkap.</p><div className="race-score-demo-value"><strong>80%</strong><span>12 / 15 poin</span><i><b style={{width:"80%"}}/></i></div><small>Contoh: 12 dari 15 sesi tercatat lengkap.</small></article>
        </div>
        <div className="race-score-total"><div><b>Total Scoring MT · Contoh</b><span>Growth + Target Drill + Administrasi</span></div><strong>82 / 100</strong></div>
        <div className="race-panel-footnote">Seluruh angka pada panel ini hanya ilustrasi visual. Belum dihitung, disimpan, atau digunakan untuk penilaian MT.</div>
      </section>
    </> : activeMenu === "leaderboard" ? <>
      <section className="race-panel">
        <div className="race-panel-head"><div><h2>Leaderboard UTBK Master Race</h2><p>Peringkat MT per episode dan pemenang bulanan berdasarkan rata-rata skor episode yang diikuti.</p></div><span className="race-count">KERANGKA LEADERBOARD</span></div>
        <div className="race-filters race-summary-filters">
          <label><span>Mode peringkat</span><select defaultValue="monthly"><option value="monthly">Pemenang bulanan</option><option value="episode">Per episode TO</option></select></label>
          <label><span>Periode</span><select defaultValue="2027-01"><option value="2027-01">Januari 2027</option><option value="2027-02">Februari 2027</option><option value="2027-03">Maret 2027</option><option value="2027-04">April 2027</option></select></label>
          <label><span>Cabang</span><select defaultValue="all"><option value="all">Semua cabang</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        </div>
        <div className="race-leaderboard-podium">
          {[1,2,3].map(n=><article key={n} className={"race-podium-card podium-"+n}><span>#{n}</span><b>{n===1?"JUARA 1":n===2?"JUARA 2":"JUARA 3"}</b><strong>—</strong><small>Nama MT · menunggu data</small></article>)}
        </div>
        <div className="race-table-scroll"><table className="race-table race-leaderboard-table"><thead><tr><th>Peringkat</th><th>Nama MT</th><th>Cabang</th><th>Episode diikuti</th><th>Growth</th><th>Drill</th><th>Administrasi</th><th>Rata-rata skor</th></tr></thead><tbody><tr><td colSpan={8} className="race-no-data">Leaderboard akan terisi setelah data Scoring tersedia.</td></tr></tbody></table></div>
        <div className="race-panel-footnote">Hanya MT yang memiliki kontribusi pada minimal satu episode dalam bulan terpilih yang masuk peringkat. Skor bulanan adalah rata-rata skor episode yang diikuti. Penilaian dimulai Januari 2027.</div>
      </section>
    </> : activeMenu === "import" ? <>
      <section className="race-panel race-module-panel">
        <div className="race-panel-head"><div><h2>Import TO</h2><p>Unggah hasil Try Out dalam format CSV untuk pemeriksaan awal.</p></div><span className="race-count">UPLOAD CSV</span></div>
        <div className="race-module-body">
          <div className="race-module-icon">⇧</div><h3>Import hasil Try Out</h3>
          <p>Pilih file CSV dari perangkat. File akan dibaca untuk menampilkan ringkasan dan header kolom.</p>
          <label className="race-upload-button" htmlFor="race-to-csv">PILIH FILE CSV</label>
          <input id="race-to-csv" type="file" accept=".csv,text/csv" style={{display:"none"}} onChange={async e=>{const file=e.target.files?.[0]||null;setCsvFile(file);setCsvInfo(null);setCsvError("");if(!file)return;if(!file.name.toLowerCase().endsWith(".csv")){setCsvError("Format file harus .csv");return;}try{const content=await file.text();const lines=content.replace(/^\\uFEFF/,"").split(/\\r?\\n/).filter(line=>line.trim().length>0);if(!lines.length){setCsvError("File CSV kosong.");return;}const parse=(line:string)=>{const out:string[]=[];let cell="",quoted=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'&&line[i+1]==='"'&&quoted){cell+='"';i++;}else if(ch==='"'){quoted=!quoted;}else if(ch===","&&!quoted){out.push(cell.trim());cell="";}else{cell+=ch;}}out.push(cell.trim());return out;};setCsvInfo({headers:parse(lines[0]),rowCount:Math.max(0,lines.length-1)});}catch{setCsvError("File CSV tidak dapat dibaca.");}}} />
          {csvFile&&<div className="race-csv-result"><b>{csvFile.name}</b><span>{(csvFile.size/1024).toFixed(1)} KB</span>{csvInfo&&<><span>{csvInfo.rowCount} baris data terdeteksi</span><div className="race-csv-headers">{csvInfo.headers.map((h,i)=><code key={i}>{h||"(kolom kosong)"}</code>)}</div><small>File berhasil dibaca. Validasi identitas dan penyimpanan ke database belum diaktifkan.</small></>}</div>}
          {csvError&&<p className="race-csv-error">{csvError}</p>}
        </div>
      </section>
    </> : <>
      <section className="race-panel race-module-panel"><div className="race-panel-head"><div><h2>Analisis TO</h2><p>Bandingkan hasil dua episode dan perubahan per subtes.</p></div><span className="race-count">TAHAP BERIKUTNYA</span></div><div className="race-module-body"><div className="race-module-icon">◎</div><h3>Analisis hasil TO</h3><p>Modul ini akan diaktifkan pada tahap berikutnya.</p></div></section>
    </>}
    <style jsx global>{`
      .race-wrap{max-width:1280px;margin:0 auto;padding:28px 22px 48px;color:#172033}.race-menu{display:flex;gap:8px;overflow-x:auto;padding:10px;margin:16px 0;background:#fff;border:1px solid #e5e7eb;border-radius:14px}.race-menu button{flex:1;min-width:112px;text-align:left;border:1px solid transparent;background:transparent;border-radius:10px;padding:10px 12px;cursor:pointer;color:#334155}.race-menu button strong,.race-menu button small{display:block}.race-menu button strong{font-size:12px}.race-menu button small{font-size:10px;color:#94a3b8;margin-top:4px}.race-menu button.active{background:#eff6ff;border-color:#bfdbfe;color:#1d4ed8}.race-summary-filters{grid-template-columns:1fr 1fr}.race-subtest-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;padding:18px 22px}.race-subtest-card{border:1px solid #e5e7eb;border-radius:13px;padding:16px;background:linear-gradient(180deg,#fff,#f8fbff);min-width:0}.race-subtest-card span,.race-subtest-card small{display:block;color:#64748b;font-size:11px}.race-subtest-card strong{display:block;font-size:28px;letter-spacing:-.04em;margin:7px 0 4px;color:#172033}.race-subtest-card small{font-size:10px}.race-subtest-panel{margin-bottom:16px}.race-calendar{display:block;width:100%;box-sizing:border-box;padding:24px!important;border-top:1px solid #eef2f7;background:#fff}.race-calendar-head{width:100%;box-sizing:border-box;align-items:center;margin-bottom:18px}.race-calendar-head>div{min-width:0}.race-calendar-head h3{line-height:1.35}.race-calendar-head p{max-width:760px}.race-calendar-grid{width:100%;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}.race-calendar-month{min-width:0;box-shadow:0 1px 3px rgba(15,23,42,.04)}.race-calendar-month h4{padding:11px 13px;font-size:12px}.race-calendar-item{padding:10px 12px;min-height:48px;justify-content:center}.race-calendar-item b,.race-calendar-item small{font-size:11px;line-height:1.45}.race-calendar-note{padding:11px 13px;margin-top:16px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:9px}.race-calendar-head span{flex-shrink:0}@media(max-width:1000px){.race-calendar-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:760px){.race-calendar{padding:16px!important}.race-calendar-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.race-calendar-head{align-items:flex-start;flex-direction:column}}@media(max-width:460px){.race-calendar-grid{grid-template-columns:1fr}} .race-calendar-month-list{display:flex;flex-direction:column;gap:14px}.race-calendar-month-row{min-width:0}.race-calendar-month-row h4{margin:0 0 7px;font-size:13px;font-weight:800;color:#26364a}.race-calendar-events{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;align-items:stretch}.race-calendar-events .race-calendar-item{min-width:0;min-height:42px;padding:10px 12px;border:1px solid #e4eaf2;border-radius:10px;display:flex;flex-direction:column;justify-content:center;gap:3px;box-shadow:0 2px 5px rgba(15,23,42,.05)}.race-calendar-events .race-calendar-item b{font-size:10px;line-height:1.4;color:#334155}.race-calendar-events .race-calendar-item small{font-size:10px;line-height:1.4;color:#64748b}.race-calendar-events .race-calendar-item.premium{background:#fff8df;border-color:#f1e5b6}.race-calendar-events .race-calendar-item.regular{background:#eef5ff;border-color:#d7e4f4}@media(max-width:1000px){.race-calendar-events{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:760px){.race-calendar{padding:18px!important}.race-calendar-events{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:520px){.race-calendar-events{grid-template-columns:1fr}}.race-calendar-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:14px}.race-calendar-head h3{font-size:15px;margin:0 0 5px}.race-calendar-head p,.race-calendar-note{font-size:11px;color:#64748b;margin:0;line-height:1.6}.race-calendar-head span{font-size:9px;font-weight:900;color:#1d4ed8;background:#eff6ff;padding:8px 10px;border-radius:999px;white-space:nowrap}.race-calendar-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.race-calendar-month{border:1px solid #e5e7eb;border-radius:11px;overflow:hidden}.race-calendar-month h4{margin:0;padding:9px 11px;background:#f8fafc;font-size:11px}.race-calendar-item{padding:8px 10px;border-top:1px solid rgba(255,255,255,.65);display:flex;flex-direction:column;gap:3px}.race-calendar-item b{font-size:10px}.race-calendar-item small{font-size:10px}.race-calendar-item.premium{background:#ffdf78;color:#493b13}.race-calendar-item.regular{background:#fff2cc;color:#493b13}.race-calendar-note{margin-top:12px}@media(max-width:760px){.race-calendar-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.race-calendar-head{flex-direction:column}}@media(max-width:460px){.race-calendar-grid{grid-template-columns:1fr}}\n      .race-scoring-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;padding:20px 22px}.race-score-card{border:1px solid #e5e7eb;border-radius:14px;padding:16px;background:linear-gradient(180deg,#fff,#f8fbff);min-width:0}.race-score-top{display:flex;justify-content:space-between;gap:8px;align-items:center;color:#2563eb;font-size:10px;font-weight:900}.race-score-top b{background:#eff6ff;padding:6px 8px;border-radius:8px}.race-score-card h3{font-size:14px;margin:14px 0 6px}.race-score-card p,.race-score-card small{font-size:11px;line-height:1.6;color:#64748b}.race-score-placeholder{margin:14px 0;padding:18px 10px;text-align:center;border:1px dashed #cbd5e1;border-radius:10px;background:#f8fafc;color:#64748b;font-size:11px}.race-score-total{margin:0 22px 16px;padding:16px;border-radius:13px;background:#172f59;color:#fff;display:flex;justify-content:space-between;align-items:center;gap:12px}.race-score-total b,.race-score-total span{display:block}.race-score-total span{font-size:10px;color:#cbd5e1;margin-top:4px}.race-score-total strong{font-size:22px}.race-panel-footnote{padding:13px 22px;border-top:1px solid #eef2f7;color:#64748b;font-size:10px;line-height:1.6}.race-leaderboard-podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:20px 22px}.race-podium-card{border:1px solid #e5e7eb;border-radius:13px;padding:17px;text-align:center;background:#f8fafc;display:flex;flex-direction:column;align-items:center;gap:6px}.race-podium-card span{font-size:12px;font-weight:900;color:#2563eb}.race-podium-card b{font-size:10px;color:#64748b}.race-podium-card strong{font-size:26px}.race-podium-card small{font-size:10px;color:#94a3b8}.race-leaderboard-table{min-width:900px}@media(max-width:760px){.race-scoring-grid{grid-template-columns:1fr}.race-leaderboard-podium{grid-template-columns:1fr}.race-score-total{margin-left:12px;margin-right:12px}}
            .race-upload-button{display:inline-flex;align-items:center;justify-content:center;margin-top:12px;padding:12px 22px;border-radius:10px;background:#2563eb;color:#fff;font-size:12px;font-weight:800;cursor:pointer}.race-upload-button:hover{background:#1d4ed8}.race-csv-result{display:flex;flex-direction:column;align-items:center;gap:7px;margin-top:18px;padding:16px;width:min(100%,620px);border:1px solid #bfdbfe;background:#f8fbff;border-radius:12px;color:#334155;font-size:12px}.race-csv-result>span,.race-csv-result small{color:#64748b;font-size:11px}.race-csv-headers{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}.race-csv-headers code{padding:5px 8px;border-radius:6px;background:#e2e8f0;color:#334155;font-size:10px}.race-csv-error{color:#dc2626!important;font-size:12px!important}\n      .race-overview-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:20px}.race-overview-grid button{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:8px;background:#fff;border:1px solid #e5e7eb;border-radius:13px;padding:16px;cursor:pointer}.race-overview-grid button b{font-size:13px;color:#172033}.race-overview-grid button span{font-size:11px;line-height:1.5;color:#64748b;min-height:34px}.race-overview-grid button em{font-size:10px;font-style:normal;font-weight:800;color:#2563eb}.race-module-body{padding:46px 24px;text-align:center;max-width:680px;margin:auto}.race-module-icon{width:52px;height:52px;border-radius:16px;background:#eff6ff;color:#2563eb;display:grid;place-items:center;font-size:24px;margin:0 auto 14px}.race-module-body h3{margin:0 0 8px;font-size:18px}.race-module-body p{font-size:12px;color:#64748b;line-height:1.7;margin:0 auto 16px}.race-module-status{display:inline-block;background:#f1f5f9;color:#475569;padding:8px 12px;border-radius:999px;font-size:10px;font-weight:800}.race-live-pill{font-size:11px;font-weight:800;color:#dbeafe;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);padding:9px 12px;border-radius:999px;white-space:nowrap}.race-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px;margin:18px 0}.race-kpi{background:#fff;border:1px solid #e5e7eb;border-radius:15px;padding:16px 18px;min-width:0}.race-kpi span,.race-kpi small{display:block;color:#64748b;font-size:11px}.race-kpi strong{display:block;font-size:26px;letter-spacing:-.03em;margin:6px 0 2px}.race-panel{background:#fff;border:1px solid #e5e7eb;border-radius:18px;overflow:hidden;box-shadow:0 8px 28px rgba(15,23,42,.035)}.race-panel-head{padding:20px 22px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid #eef2f7}.race-panel-head h2{margin:0;font-size:18px}.race-panel-head p{margin:5px 0 0;color:#64748b;font-size:12px}.race-count{background:#eff6ff;color:#1d4ed8;border-radius:999px;padding:7px 10px;font-size:11px;font-weight:800;white-space:nowrap}.race-filters{display:grid;grid-template-columns:1.1fr 1fr 1fr 1.2fr;gap:12px;padding:17px 22px;background:#f8fafc;border-bottom:1px solid #eef2f7}.race-filters label{display:flex;flex-direction:column;gap:7px;min-width:0}.race-filters label span{font-size:10px;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:.04em}.race-filters select,.race-filters input{height:41px;min-width:0;width:100%;border:1px solid #dbe2ea;border-radius:9px;background:#fff;padding:0 10px;color:#172033;font-size:12px;font-weight:600}.race-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:16px 22px}.race-summary>div{border:1px solid #e8edf3;border-radius:12px;padding:12px 14px}.race-summary small,.race-summary span{display:block;color:#64748b;font-size:10px}.race-summary strong{display:block;font-size:22px;margin:4px 0}.race-table-scroll{overflow:auto;max-height:68vh;border-top:1px solid #eef2f7}.race-table{min-width:1250px;border-collapse:separate;border-spacing:0}.race-table th,.race-table td{white-space:nowrap;padding:11px 12px;font-size:11px;border-bottom:1px solid #eef2f7}.race-table th{position:sticky;top:0;z-index:2;background:#f8fafc;color:#64748b;font-weight:800}.race-table .race-sticky{position:sticky;left:0;z-index:1;background:#fff;min-width:190px;max-width:220px}.race-table th.race-sticky{z-index:3;background:#f8fafc}.race-sticky strong,.race-sticky small{display:block}.race-sticky small{font-size:9px;color:#94a3b8;margin-top:3px}.race-status{display:inline-block;padding:4px 7px;border-radius:999px;background:#fff7ed;color:#c2410c;font-size:9px;font-weight:800}.race-status.done{background:#ecfdf5;color:#15803d}.positive{color:#15803d!important;font-weight:800}.negative{color:#dc2626!important;font-weight:800}.race-delta{display:block;font-size:9px;color:#94a3b8;font-weight:700}.race-no-data,.race-empty{text-align:center;padding:42px 20px;color:#64748b;font-size:13px}.race-error{margin:16px 22px;padding:12px;border-radius:10px;background:#fef2f2;color:#b91c1c;font-size:12px}.race-footnote{padding:13px 22px;color:#64748b;font-size:10px;line-height:1.6;border-top:1px solid #eef2f7}.race-empty{max-width:800px;margin:40px auto;background:#fff;border:1px solid #e5e7eb;border-radius:16px}.race-empty h2{color:#172033}.race-empty p{margin-bottom:0}@media(max-width:900px){.race-subtest-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.race-overview-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.race-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.race-filters{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:600px){.race-subtest-grid{grid-template-columns:repeat(2,minmax(0,1fr));padding:12px;gap:8px}.race-subtest-card{padding:12px}.race-subtest-card strong{font-size:23px}.race-overview-grid{grid-template-columns:1fr;padding:12px}.race-menu button{min-width:105px}.race-wrap{padding:18px 12px 32px}.race-kpis{gap:8px}.race-kpi{padding:12px}.race-kpi strong{font-size:22px}.race-panel-head{align-items:flex-start;padding:16px}.race-filters{grid-template-columns:1fr;padding:14px 16px}.race-summary{padding:12px;gap:7px}.race-summary>div{padding:9px}.race-summary strong{font-size:18px}.race-live-pill{font-size:9px}.planning-hero{padding:22px 20px}.planning-hero h1{font-size:25px}}
      .race-score-demo-banner{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 14px;margin:12px 0;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;color:#1e40af;font-size:10px}.race-score-demo-banner b{letter-spacing:.12em;font-size:9px}.race-score-demo-value{margin:14px 0 10px;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:6px 10px}.race-score-demo-value strong{font-size:25px;color:#1d4ed8}.race-score-demo-value span{text-align:right;font-size:11px;font-weight:800;color:#334155}.race-score-demo-value i{grid-column:1/-1;height:10px;background:#dbe4f0;border-radius:99px;overflow:hidden}.race-score-demo-value i b{display:block;height:100%;background:linear-gradient(90deg,#3b82f6,#60a5fa);border-radius:99px}
@media(max-width:650px){.race-score-demo-banner{align-items:flex-start;flex-direction:column}}
    `}

</style>
  </main>;
}
