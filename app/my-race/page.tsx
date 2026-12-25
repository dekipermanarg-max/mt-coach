"use client";

import { useEffect, useMemo, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../components/AuthProvider";

type Session = { id:string; planning_date:string; branch_id:string; rombel_id:string|null; jenis_sesi:string; status:string|null; attendance:boolean; topik_sub_topik_done:boolean; starchamps:boolean; activity_score:boolean; report_sessions:boolean; foto_kbm:boolean; report_wa:boolean; gadget_collection_status:string|null; auvi_tv_status:string|null; ld_status:string|null; branches?:{name:string}|null; master_rombel?:{name:string}|null };
type Drill = { id:string; session_id:string; student_id:string; correct_count:number; total_questions:number; created_at:string; race_students?:{full_name:string}|null; weekly_planning?:{planning_date:string;rombel_id:string|null}|null };
type Result = { event_name:string; event_series:string; episode_number:number; pu:number|null; ppu:number|null; pbm:number|null; pk:number|null; lbi_saintek:number|null; lbi_soshum:number|null; lbe:number|null; pm:number|null };
const TO_CALENDAR = [
 {month:"Desember 2026",items:["Premium #10 · 5 Desember","Premium #11 · 12 Desember","Premium #12 · 19 Desember"]},
 {month:"Januari 2027",items:["Reguler #5 (Mega TO Vol. 2) · 9 Januari","Premium #13 · 16 Januari","Premium #14 · 23 Januari","Premium #15 · 30 Januari"]},
 {month:"Februari 2027",items:["Reguler #6 · 6 Februari (tentatif)","Premium #16 · 13 Februari","Premium #17 · 20 Februari","Reguler #7 · 27 Februari"]},
 {month:"Maret 2027",items:["Premium #18 · 20 Maret"]}
];
const average=(r:Result)=>{const v=[r.pu,r.ppu,r.pbm,r.pk,r.lbi_saintek,r.lbi_soshum,r.lbe,r.pm].filter((x):x is number=>x!==null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
const fmt=(v:number|null)=>v===null?"—":v.toFixed(1);
const adminOk=(s:Session)=>s.attendance&&s.topik_sub_topik_done&&s.starchamps&&s.activity_score&&s.report_sessions&&s.foto_kbm&&s.report_wa&&["Ada","Online"].includes(String(s.gadget_collection_status||""))&&Boolean(s.auvi_tv_status)&&Boolean(s.ld_status);

export default function MyRacePage(){
 const {profile}=useAuth();
 const router=useRouter();
 const mtId=profile?.mt_id || profile?.id;
 useEffect(()=>{if(!profile?.auth_user_id)return;let live=true;(async()=>{const {data}=await supabase.from("mt_race_accounts").select("must_change_password").eq("auth_user_id",profile.auth_user_id).eq("active",true).maybeSingle();if(live&&data?.must_change_password)router.replace("/my-race/change-password")})();return()=>{live=false}},[profile?.auth_user_id,router]);
 const [menu,setMenu]=useState("overview");
 const [pointsMonth,setPointsMonth]=useState("2027-01");
 const [sessions,setSessions]=useState<Session[]>([]);
 const [drills,setDrills]=useState<Drill[]>([]);
 const [results,setResults]=useState<Result[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [dataType,setDataType]=useState("TO_RESULT");
 const [episode,setEpisode]=useState("");
 const [description,setDescription]=useState("");
 const [sending,setSending]=useState(false);
 const [message,setMessage]=useState("");
 const [disputes,setDisputes]=useState<any[]>([]);
 const [historyLoading,setHistoryLoading]=useState(false);

 useEffect(()=>{if(!mtId)return;let live=true;(async()=>{
   setLoading(true);setError("");
   const {data:s,error:se}=await supabase.from("weekly_planning").select("id,planning_date,branch_id,rombel_id,jenis_sesi,status,attendance,topik_sub_topik_done,starchamps,activity_score,report_sessions,foto_kbm,report_wa,gadget_collection_status,auvi_tv_status,ld_status,branches(name),master_rombel(name)").eq("mt_id",mtId).order("planning_date",{ascending:false}).limit(250);
   if(!live)return;
   if(se){setError(se.message);setLoading(false);return;}
   const ownSessions=(s||[]) as unknown as Session[];setSessions(ownSessions);
   const ids=ownSessions.map(x=>x.id);
   if(ids.length){
     const [d,studentRows]=await Promise.all([
       supabase.from("race_drill_records").select("id,session_id,student_id,correct_count,total_questions,created_at,race_students(full_name),weekly_planning!inner(planning_date,rombel_id)").in("session_id",ids).order("created_at",{ascending:false}),
       supabase.from("race_students").select("id,rombel_id").in("rombel_id",[...new Set(ownSessions.map(x=>x.rombel_id).filter(Boolean))])
     ]);
     if(!live)return;
     setDrills((d.data||[]) as unknown as Drill[]);
     const studentIds=(studentRows.data||[]).map((x:any)=>x.id);
     if(studentIds.length){const {data:rr}=await supabase.from("race_to_results").select("event_name,event_series,episode_number,pu,ppu,pbm,pk,lbi_saintek,lbi_soshum,lbe,pm").in("student_id",studentIds);if(live)setResults((rr||[]) as Result[]);}
   }
   if(live)setLoading(false);
 })();return()=>{live=false}},[mtId]);

 useEffect(()=>{if(menu!=="disputes"&&menu!=="history")return;let live=true;setHistoryLoading(true);supabase.from("mt_race_disputes").select("id,data_type,episode_label,description,status,admin_response,created_at").order("created_at",{ascending:false}).then(({data,error})=>{if(!live)return;if(error)setError(error.message);setDisputes(data||[]);setHistoryLoading(false)});return()=>{live=false}},[menu]);

 const adminPercent=sessions.length?Math.round(sessions.filter(adminOk).length/sessions.length*100):0;
 const drillTarget=drills.filter(d=>d.correct_count>=5).length;
 const drillPercent=drills.length?Math.round(drillTarget/drills.length*100):0;
 const episodes=useMemo(()=>{const m=new Map<string,{label:string;avg:number|null;count:number}>();for(const r of results){const key=r.event_name;const old=m.get(key);const val=average(r);if(!old)m.set(key,{label:key,avg:val,count:val===null?0:1});else if(val!==null){old.avg=((old.avg||0)*old.count+val)/(old.count+1);old.count++}}return [...m.values()]},[results]);
 const delta=episodes.length>1&&episodes[0].avg!==null&&episodes[episodes.length-1].avg!==null?episodes[episodes.length-1].avg!-episodes[0].avg!:null;

 async function submitDispute(e:FormEvent){e.preventDefault();if(!mtId||description.trim().length<10)return;setSending(true);setMessage("");const user=(await supabase.auth.getUser()).data.user;if(!user){setMessage("Sesi login tidak ditemukan.");setSending(false);return}
 const {data,error:insertError}=await supabase.from("mt_race_disputes").insert({mt_id:mtId,submitted_by:user.id,data_type:dataType,episode_label:episode.trim()||null,description:description.trim()}).select("id").single();
 if(insertError){setMessage("Gagal mengirim laporan: "+insertError.message);setSending(false);return}
 await supabase.from("mt_race_dispute_events").insert({dispute_id:data.id,actor_user_id:user.id,event_type:"SUBMITTED",body:"Laporan keberatan diajukan oleh MT."});
 setDescription("");setEpisode("");setMessage("Laporan berhasil dikirim. Kamu bisa memantau tindak lanjutnya di Riwayat Keberatan.");setSending(false);
 }

 const nav=[["overview","Race Control","Pusat kendali program, aktivitas, dan informasi utama.","🏁"],["calendar","Race Calendar","Jadwal lengkap TO, pelatihan, dan agenda program.","🗓️"],["progress","Race Performance","Pantau progress TO, drill, administrasi, dan performa kelas.","📊"],["leaderboard","Championship","Klasemen, perolehan poin, dan peringkat MT.","🏆"],["improve","Rider Development","Pengembangan kompetensi, coaching, dan pelatihan MT.","🏎️"],["disputes","Race Appeal","Pengajuan, klarifikasi, dan riwayat keberatan.","⚖️"]];
 const menuGroups:Record<string,string[]>={progress:["progress","drill","sessions","points"],disputes:["disputes","history"]};
 const activeTop=menuGroups.progress.includes(menu)?"progress":menuGroups.disputes.includes(menu)?"disputes":menu;
 const subnav=menuGroups.progress.includes(menu)?[["progress","Progress TO"],["drill","Practice Session"],["sessions","Pit Check"],["points","Point Breakdown"]]:menuGroups.disputes.includes(menu)?[["disputes","Ajukan Keberatan"],["history","Riwayat Keberatan"]]:[];
 return <main className="my-race-page" style={{maxWidth:1180,margin:"0 auto",padding:"26px 18px 56px",color:"#e5edf8"}}>
  <header className="race-hero race-hero-balanced" style={{background:"linear-gradient(112deg,#101b31 0%,#182b49 52%,#401827 100%)",color:"#fff",borderRadius:20,padding:"26px 28px",marginBottom:18,border:"1px solid #334155",textAlign:"center"}}>
   <div className="race-hero-logos" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:22,flexWrap:"wrap",marginBottom:18}}>
    <img src="/brain-academy.png" alt="Brain Academy by Ruangguru" style={{width:112,maxHeight:66,objectFit:"contain"}} />
    <div style={{width:1,height:54,background:"rgba(255,255,255,.25)"}} />
    <img src="/utbk-master-race.png" alt="UTBK Master Race" style={{width:220,maxWidth:"65%",maxHeight:76,objectFit:"contain"}} />
   </div>
   <div style={{fontSize:10,fontWeight:800,letterSpacing:".15em",color:"#fb7185"}}>BRAIN ACADEMY CENTER · REGIONAL SUMBAR</div><h1 style={{fontSize:32,fontStyle:"italic",margin:"7px 0"}}>MY RACE</h1><p style={{margin:0,color:"#dbeafe",fontSize:13}}>Halo, {profile?.display_name||"Master Teacher"}! Pantau kontribusi dan progres kelas yang kamu ajarkan.</p>
   {profile?.role==="SUPERADMIN"&&profile?.module_scope==="ALL"&&<div style={{marginTop:16}}><a href="/my-race/accounts" style={{display:"inline-block",padding:"10px 14px",borderRadius:9,background:"#b91c1c",color:"#fff",fontSize:11,fontWeight:900,textDecoration:"none"}}>Manajemen Akun MT</a></div>}
  </header>
  <section className="race-menu-wrap" aria-label="Navigasi utama MY RACE">
   <div className="race-menu-heading">MY RACE <span>▰▰</span></div>
   <nav className="race-tabs" aria-label="Menu utama MY RACE">{nav.map(([key,label,description,emoji])=><button key={key} className="race-menu-card" onClick={()=>setMenu(key)} aria-current={activeTop===key?"page":undefined}><span className="race-menu-icon">{emoji}</span><span className="race-menu-copy"><strong>{label}</strong><small>{description}</small></span><span className="race-menu-arrow">›</span></button>)}</nav>
  </section>
  {subnav.length>0&&<nav className="race-subtabs" aria-label="Submenu" style={{display:"flex",gap:7,overflowX:"auto",padding:"5px 2px 14px",marginBottom:8}}>{subnav.map(([key,label])=><button key={key} onClick={()=>setMenu(key)} style={{whiteSpace:"nowrap",border:"1px solid "+(menu===key?"#fb7185":"#29394f"),background:menu===key?"linear-gradient(120deg,#b91c1c,#ef4444)":"#101a2a",color:menu===key?"#fff":"#9aabc0",borderRadius:8,padding:"8px 12px",fontWeight:700,fontSize:10,cursor:"pointer"}}>{label}</button>)}</nav>}
  {error&&<div style={{padding:12,background:"#fef2f2",color:"#991b1b",borderRadius:10,fontSize:12,marginBottom:12}}>{error}</div>}
  {loading?<div style={{padding:40,textAlign:"center",color:"#64748b"}}>Memuat data MY RACE…</div>:<>
   {menu==="overview"&&<><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:12,marginBottom:16}}>{[[ "Sesi mengajar",sessions.length,"Total sesi tercatat"],["Administrasi lengkap",adminPercent+"%","Kelengkapan laporan sesi"],["Drill ≥5 benar",drillTarget,"Dari "+drills.length+" catatan drill"],["Rata-rata progress TO",episodes.length?fmt(episodes[episodes.length-1].avg):"—","Data kelas yang pernah diajar"]].map(([a,b,c])=><article key={String(a)} style={{background:"#fff",border:"1px solid #e2e8f0",borderRadius:15,padding:18}}><div style={{fontSize:11,color:"#64748b"}}>{a}</div><strong style={{fontSize:27,display:"block",margin:"8px 0"}}>{b}</strong><small style={{fontSize:10,color:"#94a3b8"}}>{c}</small></article>)}</div><section style={panel}><h2 style={h2}>Race Control · Aktivitas Terbaru</h2>{sessions.slice(0,5).map(s=><div key={s.id} style={listRow}><b>{s.master_rombel?.name||"Rombel"}</b><span>{s.branches?.name||"Cabang"} · {s.jenis_sesi}</span><small>{new Date(s.planning_date+"T00:00:00").toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"})}</small></div>)}{!sessions.length&&<p style={muted}>Belum ada sesi yang tercatat atas akun ini.</p>}</section></>}
   {menu==="points"&&(()=>{const [year,month]=pointsMonth.split("-").map(Number);const inPeriod=(v:string)=>{const d=new Date(v+"T00:00:00");return d>=new Date(year,month-1,1)&&d<=new Date(year,month,0)};const ps=sessions.filter(s=>inPeriod(s.planning_date));const pd=drills.filter(d=>!!d.weekly_planning?.planning_date&&inPeriod(d.weekly_planning.planning_date));const complete=ps.filter(adminOk).length;const achieved=pd.filter(d=>d.correct_count>=5).length;const adminUnit=ps.length?15/ps.length:0;const drillUnit=pd.length?25/pd.length:0;const fmtP=(v:number)=>v.toLocaleString("id-ID",{minimumFractionDigits:2,maximumFractionDigits:2});const ledger=[...ps.map(s=>({id:"a"+s.id,date:s.planning_date,kind:"Administrasi KBM",title:(s.master_rombel?.name||"Rombel")+" · "+s.jenis_sesi,detail:(s.branches?.name||"Cabang")+" · "+(adminOk(s)?"Administrasi lengkap":"Administrasi belum lengkap"),points:adminOk(s)?adminUnit:0,rule:"15 poin dibagi "+ps.length+" sesi"})),...pd.map(d=>({id:"d"+d.id,date:d.weekly_planning!.planning_date,kind:"Target Drill",title:d.race_students?.full_name||"Siswa",detail:d.correct_count+"/"+d.total_questions+" benar · "+(d.correct_count>=5?"Target tercapai":"Target belum tercapai"),points:d.correct_count>=5?drillUnit:0,rule:"25 poin dibagi "+pd.length+" catatan drill"}))].sort((a,b)=>b.date.localeCompare(a.date));const ap=complete*adminUnit,dp=achieved*drillUnit,total=ap+dp;return <section style={panel}><div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",flexWrap:"wrap"}}><div><h2 style={h2}>Point Breakdown · Buku Besar Poin</h2><p style={muted}>Setiap sesi dan catatan drill ditampilkan satu per satu, termasuk yang menghasilkan 0 poin.</p></div><label style={{...label,minWidth:190}}>Periode<select value={pointsMonth} onChange={e=>setPointsMonth(e.target.value)} style={input}>{["2026-12","2027-01","2027-02","2027-03","2027-04"].map(v=><option key={v} value={v}>{new Date(Number(v.slice(0,4)),Number(v.slice(5))-1,1).toLocaleDateString("id-ID",{month:"long",year:"numeric"})}</option>)}</select></label></div><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,marginTop:14}}><article style={{...panel,padding:15}}><small style={muted}>Administrasi KBM</small><strong style={{fontSize:24,display:"block",margin:"6px 0"}}>{fmtP(ap)} / 15</strong><small style={muted}>{complete}/{ps.length} sesi lengkap</small></article><article style={{...panel,padding:15}}><small style={muted}>Target Drill</small><strong style={{fontSize:24,display:"block",margin:"6px 0"}}>{fmtP(dp)} / 25</strong><small style={muted}>{achieved}/{pd.length} catatan mencapai target</small></article><article style={{...panel,padding:15}}><small style={muted}>Growth TO Siswa</small><strong style={{fontSize:20,display:"block",margin:"6px 0"}}>Belum dihitung</strong><small style={muted}>Formula konversi dan atribusi poin belum tersedia.</small></article></div><div style={{...panel,marginTop:12,background:"#eff6ff"}}><div style={{display:"flex",justifyContent:"space-between",gap:10,alignItems:"center",flexWrap:"wrap"}}><b>Total poin terhitung</b><strong style={{fontSize:25,color:"#1d4ed8"}}>{fmtP(total)} / 40</strong></div><p style={{...muted,marginBottom:0}}>Alokasi per transaksi dibagi proporsional dari bobot komponen pada periode terpilih. Growth TO tidak dimasukkan agar tidak menampilkan angka yang belum tervalidasi.</p></div><h3 style={{fontSize:15,margin:"20px 0 8px"}}>Riwayat transaksi poin ({ledger.length})</h3><div style={{display:"grid",gap:8}}>{ledger.map(item=><details key={item.id} style={{border:"1px solid #e2e8f0",borderRadius:10,padding:"11px 13px",background:"#fff"}}><summary style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,cursor:"pointer",listStyle:"none"}}><span style={{minWidth:0}}><small style={{display:"block",color:"#64748b"}}>{new Date(item.date+"T00:00:00").toLocaleDateString("id-ID",{day:"2-digit",month:"short",year:"numeric"})} · {item.kind}</small><b style={{display:"block",fontSize:12,marginTop:3}}>{item.title}</b></span><strong style={{whiteSpace:"nowrap",color:item.points>0?"#15803d":"#64748b"}}>{item.points>0?"+":""}{fmtP(item.points)} poin</strong></summary><div style={{marginTop:10,paddingTop:9,borderTop:"1px solid #e2e8f0",fontSize:11,color:"#64748b"}}>{item.detail}<div style={{marginTop:5}}>Dasar alokasi: {item.rule}. {item.points===0?"Transaksi ini belum menghasilkan poin.":"Poin dialokasikan berdasarkan capaian periode."}</div></div></details>)}</div>{!ledger.length&&<p style={muted}>Belum ada sesi atau catatan drill pada periode ini.</p>}<p style={{...muted,marginTop:14}}>Belum termasuk Growth TO, bonus, penalti, atau koreksi manual. Setiap baris di atas merupakan rincian alokasi dari data sumber, bukan transaksi poin yang sudah dicatat permanen.</p></section>})()}
   {menu==="calendar"&&<section style={panel}><h2 style={h2}>Race Calendar · TO 2026/2027</h2>{TO_CALENDAR.map(m=><div key={m.month} style={{marginBottom:18}}><h3 style={{fontSize:14,margin:"8px 0"}}>{m.month}</h3><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:8}}>{m.items.map(x=><div key={x} style={{padding:13,borderRadius:10,background:"#fff7df",border:"1px solid #f3df9b",fontSize:12,fontWeight:700}}>{x}</div>)}</div></div>)}</section>}
   {menu==="progress"&&<section style={panel}><h2 style={h2}>Detail Progress TO</h2><p style={muted}>Ringkasan rata-rata subtes siswa pada rombel yang pernah kamu ajar. Nilai ini menggambarkan progres kelas, bukan atribusi individual MT.</p>{episodes.map((r,i)=><div key={r.label} style={listRow}><b>{r.label}</b><span>Rata-rata subtes: {fmt(r.avg)}</span><small>{r.count} catatan nilai</small></div>)}{!episodes.length&&<p style={muted}>Belum ada hasil TO yang terhubung dengan rombel sesi mengajarmu.</p>}</section>}
   {menu==="drill"&&<section style={panel}><h2 style={h2}>Practice Session · Drill Siswa</h2>{drills.map(d=><div key={d.id} style={listRow}><b>{d.race_students?.full_name||"Siswa"}</b><span>{d.correct_count}/{d.total_questions} benar</span><small>{d.weekly_planning?.planning_date?new Date(d.weekly_planning.planning_date+"T00:00:00").toLocaleDateString("id-ID"):"Tanggal sesi"}</small></div>)}{!drills.length&&<p style={muted}>Belum ada catatan drill pada sesi yang kamu ajarkan.</p>}</section>}
   {menu==="sessions"&&<section style={panel}><h2 style={h2}>Kelengkapan Sesi yang Kamu Ajarkan</h2>{sessions.map(s=><div key={s.id} style={listRow}><b>{s.master_rombel?.name||"Rombel"} · {s.jenis_sesi}</b><span>{s.branches?.name||"Cabang"} · {new Date(s.planning_date+"T00:00:00").toLocaleDateString("id-ID")}</span><small style={{color:adminOk(s)?"#15803d":"#b45309",fontWeight:800}}>{adminOk(s)?"Administrasi lengkap":"Perlu dilengkapi"}</small></div>)}</section>}
   {menu==="leaderboard"&&<section style={panel}><h2 style={h2}>Championship Standings</h2><p style={muted}>Leaderboard akan menampilkan peringkat setelah komponen skor resmi (Growth TO, Target Drill, dan Administrasi KBM) tersinkron penuh dengan data sumber. Angka peringkat belum ditampilkan agar tidak menyesatkan.</p></section>}
   {menu==="improve"&&<section style={panel}><h2 style={h2}>Rider Development</h2><p style={muted}>Saran otomatis berdasarkan data kontribusi yang sudah tercatat.</p>{adminPercent<100&&<div style={tip}><b>Lengkapi administrasi sesi.</b><p>Persentase kelengkapanmu saat ini {adminPercent}%. Periksa absensi, topik, laporan sesi, foto KBM, report WA, dan status aktivitas lain sebelum sesi ditutup.</p></div>}{drills.length>0&&drillPercent<100&&<div style={tip}><b>Dorong lebih banyak siswa mencapai target drill.</b><p>Saat ini {drillPercent}% catatan drill mencapai minimal 5 jawaban benar. Beri penguatan pada siswa yang masih di bawah target.</p></div>}{delta!==null&&delta<0&&<div style={tip}><b>Perkuat tindak lanjut hasil TO.</b><p>Rata-rata nilai pada episode terbaru turun {Math.abs(delta).toFixed(1)} poin dibanding episode awal yang tersedia.</p></div>}{adminPercent===100&&(!drills.length||drillPercent===100)&&(delta===null||delta>=0)&&<p style={muted}>Belum ada prioritas perbaikan yang menonjol dari data yang tersedia. Pertahankan konsistensi dan terus pantau progres siswa.</p>}</section>}
   {menu==="disputes"&&<section style={panel}><h2 style={h2}>Race Appeal · Pengajuan Keberatan</h2><p style={muted}>Laporkan jika data TO, drill, atau administrasi sesi yang memengaruhi penilaianmu tidak sesuai. Sertakan detail agar mudah diverifikasi.</p><form onSubmit={submitDispute} style={{display:"grid",gap:12,maxWidth:720}}><label style={label}>Jenis data<select value={dataType} onChange={e=>setDataType(e.target.value)} style={input}><option value="TO_RESULT">Hasil TO</option><option value="DRILL">Pengerjaan drill</option><option value="SESSION_ADMIN">Kelengkapan sesi</option><option value="SCORING">Perhitungan skor</option><option value="OTHER">Lainnya</option></select></label><label style={label}>Episode / tanggal terkait<input value={episode} onChange={e=>setEpisode(e.target.value)} placeholder="Contoh: Premium #12 / 19 Desember" style={input}/></label><label style={label}>Jelaskan keberatanmu<textarea required minLength={10} maxLength={3000} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Tuliskan data yang menurutmu keliru dan data yang seharusnya..." style={{...input,minHeight:120,padding:12,resize:"vertical"}}/></label><button disabled={sending} style={{background:"#2563eb",color:"#fff",border:0,borderRadius:10,padding:13,fontWeight:800,cursor:"pointer",width:"fit-content"}}>{sending?"Mengirim…":"Kirim Laporan Keberatan"}</button>{message&&<p style={{fontSize:12,color:message.startsWith("Gagal")?"#b91c1c":"#15803d"}}>{message}</p>}</form></section>}
   {menu==="history"&&<section style={panel}><h2 style={h2}>Riwayat Pengajuan Keberatan</h2>{historyLoading?<p style={muted}>Memuat riwayat…</p>:disputes.map(d=><div key={d.id} style={listRow}><b>{d.data_type} · {d.episode_label||"Tanpa episode"}</b><span>{d.description}</span><small>Status: {d.status} · {new Date(d.created_at).toLocaleDateString("id-ID")}</small>{d.admin_response&&<small>Respons: {d.admin_response}</small>}</div>)}{!historyLoading&&!disputes.length&&<p style={muted}>Belum ada pengajuan keberatan.</p>}</section>}
  </>}
 
  <style jsx global>{`
    body:has(.my-race-page){background:#080f1d!important;color:#e5edf8!important}
    .my-race-page{max-width:1240px!important;padding:30px 24px 64px!important;color:#e5edf8!important}
    .my-race-page .race-hero{position:relative;isolation:isolate;overflow:hidden;background:linear-gradient(112deg,#101b31 0%,#182b49 54%,#401827 100%)!important;border:1px solid rgba(148,163,184,.25)!important;border-radius:22px!important;padding:28px 30px!important;box-shadow:0 18px 48px rgba(0,0,0,.28),inset 0 1px rgba(255,255,255,.06)!important}
    .my-race-page .race-hero:after{content:"";position:absolute;z-index:-1;width:340px;height:340px;right:-120px;top:-180px;border:1px solid rgba(255,255,255,.12);border-radius:50%;box-shadow:0 0 0 28px rgba(255,255,255,.025),0 0 0 58px rgba(255,255,255,.02)}
    .my-race-page .race-hero h1{font-size:34px!important;letter-spacing:-.04em!important;text-shadow:0 5px 24px rgba(0,0,0,.35)}
    .my-race-page .race-hero-balanced{min-height:250px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:0!important;text-align:center!important;position:relative!important}
    .my-race-page .race-hero-balanced:after{right:50%!important;transform:translateX(50%)!important;top:-220px!important;width:440px!important;height:440px!important;opacity:.55!important}
    .my-race-page .race-hero-balanced .race-hero-logos{width:100%!important;justify-content:center!important;position:relative!important;z-index:1!important}
    .my-race-page .race-hero-balanced>div:not(.race-hero-logos),.my-race-page .race-hero-balanced h1,.my-race-page .race-hero-balanced p{position:relative!important;z-index:1!important}
    .my-race-page .race-hero-balanced h1{font-size:36px!important;margin:8px 0!important}
    @media(max-width:620px){.my-race-page .race-hero-balanced{min-height:220px!important;padding:22px 16px!important}.my-race-page .race-hero-balanced .race-hero-logos{gap:14px!important;margin-bottom:15px!important}.my-race-page .race-hero-balanced .race-hero-logos img:first-child{width:90px!important}.my-race-page .race-hero-balanced .race-hero-logos img:last-child{width:175px!important}.my-race-page .race-hero-balanced h1{font-size:30px!important}}
    .my-race-page .race-menu-wrap{margin:8px 0 16px;padding:16px;border:1px solid #263a55;border-radius:17px;background:linear-gradient(145deg,#081321,#050b15);box-shadow:inset 0 1px rgba(255,255,255,.035),0 12px 30px rgba(0,0,0,.16)}
    .my-race-page .race-menu-heading{font-size:14px;font-weight:900;font-style:italic;letter-spacing:.06em;color:#f8fafc;margin:0 0 12px 2px}
    .my-race-page .race-menu-heading span{color:#ef4444;letter-spacing:-.12em;margin-left:4px}
    .my-race-page .race-tabs{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px!important;padding:0!important;margin:0!important;overflow:visible!important}
    .my-race-page .race-menu-card{display:flex;align-items:center;gap:13px;width:100%;min-width:0;min-height:88px;padding:13px 14px!important;text-align:left;border:1px solid #263b58!important;border-radius:13px!important;background:linear-gradient(110deg,#101d30,#0c1727)!important;color:#e5edf8!important;cursor:pointer;transition:border-color .18s ease,background .18s ease,box-shadow .18s ease,transform .18s ease}
    .my-race-page .race-menu-card:hover{border-color:#64748b!important;background:linear-gradient(110deg,#172941,#101d30)!important;transform:translateY(-1px)}
    .my-race-page .race-menu-icon{display:grid;place-items:center;flex:0 0 48px;width:48px;height:48px;border-radius:11px;background:linear-gradient(145deg,#1a263b,#211a2c);border:1px solid #343047;font-size:23px}
    .my-race-page .race-menu-copy{display:flex;flex:1;min-width:0;flex-direction:column;gap:5px}
    .my-race-page .race-menu-copy strong{font-size:14px;line-height:1.25;color:#fb7185!important;font-weight:850}
    .my-race-page .race-menu-copy small{font-size:11px;line-height:1.45;color:#aebed2!important;font-weight:500}
    .my-race-page .race-menu-arrow{display:grid;place-items:center;flex:0 0 28px;width:28px;height:28px;border-radius:8px;background:#1a2b43;color:#dbeafe;font-size:25px;line-height:1}
    .my-race-page .race-menu-card[aria-current="page"]{border-color:#fb5360!important;background:linear-gradient(110deg,#351923,#172238)!important;box-shadow:0 0 0 1px rgba(251,83,96,.22),0 7px 20px rgba(220,38,38,.12)!important}
    .my-race-page .race-menu-card[aria-current="page"] .race-menu-icon{background:linear-gradient(145deg,#58202b,#26243a);border-color:#a33b4b}
    .my-race-page .race-menu-card[aria-current="page"] .race-menu-copy strong{color:#ff6674!important}
    .my-race-page .race-menu-card[aria-current="page"] .race-menu-arrow{background:#9f2636;color:#fff}
    .my-race-page .race-subtabs button[style*="#fb7185"]{background:linear-gradient(120deg,#b91c1c,#ef4444)!important;border-color:#fb7185!important;color:#fff!important;box-shadow:0 4px 14px rgba(239,68,68,.2)!important}
    @media(max-width:620px){.my-race-page .race-menu-wrap{padding:12px}.my-race-page .race-tabs{grid-template-columns:1fr!important}.my-race-page .race-menu-card{min-height:76px}.my-race-page .race-menu-icon{width:42px;height:42px;flex-basis:42px;font-size:20px}.my-race-page .race-menu-copy strong{font-size:13px}.my-race-page .race-menu-copy small{font-size:10px}}
    .my-race-page article,.my-race-page section{background:linear-gradient(145deg,#121e31,#101a2a)!important;border:1px solid #2a3a50!important;border-radius:16px!important;color:#e5edf8!important;box-shadow:0 8px 24px rgba(0,0,0,.16)}
    .my-race-page article{position:relative;overflow:hidden;padding:20px!important}
    .my-race-page article:before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:linear-gradient(#ef4444,#f59e0b)}
    .my-race-page article div,.my-race-page article small,.my-race-page section p,.my-race-page section small{color:#9aabc0!important}
    .my-race-page article strong{color:#fff!important;font-size:30px!important}
    .my-race-page section{padding:22px!important}
    .my-race-page section h2,.my-race-page section h3,.my-race-page section b{color:#f1f5f9!important}
    .my-race-page section [style*="border-top"]{border-color:#29394f!important}
    .my-race-page input,.my-race-page select,.my-race-page textarea{background:#0b1525!important;border-color:#34445b!important;color:#e5edf8!important}
    .my-race-page button:focus-visible,.my-race-page a:focus-visible{outline:2px solid #fb7185!important;outline-offset:3px}
    @media(max-width:700px){.my-race-page{padding:18px 12px 44px!important}.my-race-page .race-hero{padding:20px!important;border-radius:17px!important}.my-race-page .race-hero img:last-of-type{width:175px!important}.my-race-page .race-hero h1{font-size:28px!important}.my-race-page section{padding:16px!important}}
  `}</style>
</main>
}
const panel:React.CSSProperties={background:"#fff",border:"1px solid #e2e8f0",borderRadius:16,padding:22};
const h2:React.CSSProperties={fontSize:17,margin:"0 0 12px"};
const muted:React.CSSProperties={fontSize:12,color:"#64748b",lineHeight:1.7};
const listRow:React.CSSProperties={display:"flex",flexWrap:"wrap",justifyContent:"space-between",gap:10,padding:"13px 0",borderTop:"1px solid #eef2f7",fontSize:12};
const tip:React.CSSProperties={padding:15,border:"1px solid #bfdbfe",background:"#f8fbff",borderRadius:12,marginTop:10,fontSize:12,lineHeight:1.6};
const label:React.CSSProperties={display:"grid",gap:6,fontSize:11,fontWeight:800,color:"#475569"};
const input:React.CSSProperties={width:"100%",boxSizing:"border-box",border:"1px solid #dbe2ea",borderRadius:9,padding:"11px 12px",fontSize:12,color:"#172033",background:"#fff"};
