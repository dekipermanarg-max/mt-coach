"use client";

import { useEffect, useMemo, useState, FormEvent } from "react";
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
 const mtId=profile?.mt_id || profile?.id;
 const [menu,setMenu]=useState("overview");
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

 const nav=[["overview","Ringkasan"],["calendar","Kalender TO"],["progress","Progress TO"],["drill","Pengerjaan Drill"],["sessions","Kelengkapan Sesi"],["leaderboard","Leaderboard"],["improve","What Can I Improve?"],["disputes","Ajukan Keberatan"],["history","Riwayat Keberatan"]];
 return <main style={{maxWidth:1180,margin:"0 auto",padding:"26px 18px 56px",color:"#172033"}}>
  <header style={{background:"linear-gradient(120deg,#102a56,#1d4ed8)",color:"#fff",borderRadius:20,padding:"28px 26px",marginBottom:18}}>
   <div style={{fontSize:10,fontWeight:800,letterSpacing:".15em",opacity:.75}}>UTBK MASTER RACE</div><h1 style={{fontSize:30,margin:"7px 0"}}>MY RACE</h1><p style={{margin:0,color:"#dbeafe",fontSize:13}}>Halo, {profile?.display_name||"Master Teacher"}! Pantau kontribusi dan progres kelas yang kamu ajarkan.</p>
  </header>
  <nav style={{display:"flex",gap:7,overflowX:"auto",padding:"8px 2px 14px",marginBottom:14}}>{nav.map(([key,label])=><button key={key} onClick={()=>setMenu(key)} style={{whiteSpace:"nowrap",border:"1px solid "+(menu===key?"#bfdbfe":"#e2e8f0"),background:menu===key?"#eff6ff":"#fff",color:menu===key?"#1d4ed8":"#475569",borderRadius:10,padding:"10px 13px",fontWeight:800,fontSize:11,cursor:"pointer"}}>{label}</button>)}</nav>
  {error&&<div style={{padding:12,background:"#fef2f2",color:"#991b1b",borderRadius:10,fontSize:12,marginBottom:12}}>{error}</div>}
  {loading?<div style={{padding:40,textAlign:"center",color:"#64748b"}}>Memuat data MY RACE…</div>:<>
   {menu==="overview"&&<><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:12,marginBottom:16}}>{[[ "Sesi mengajar",sessions.length,"Total sesi tercatat"],["Administrasi lengkap",adminPercent+"%","Kelengkapan laporan sesi"],["Drill ≥5 benar",drillTarget,"Dari "+drills.length+" catatan drill"],["Rata-rata progress TO",episodes.length?fmt(episodes[episodes.length-1].avg):"—","Data kelas yang pernah diajar"]].map(([a,b,c])=><article key={String(a)} style={{background:"#fff",border:"1px solid #e2e8f0",borderRadius:15,padding:18}}><div style={{fontSize:11,color:"#64748b"}}>{a}</div><strong style={{fontSize:27,display:"block",margin:"8px 0"}}>{b}</strong><small style={{fontSize:10,color:"#94a3b8"}}>{c}</small></article>)}</div><section style={panel}><h2 style={h2}>Aktivitas mengajar terbaru</h2>{sessions.slice(0,5).map(s=><div key={s.id} style={listRow}><b>{s.master_rombel?.name||"Rombel"}</b><span>{s.branches?.name||"Cabang"} · {s.jenis_sesi}</span><small>{new Date(s.planning_date+"T00:00:00").toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"})}</small></div>)}{!sessions.length&&<p style={muted}>Belum ada sesi yang tercatat atas akun ini.</p>}</section></>}
   {menu==="calendar"&&<section style={panel}><h2 style={h2}>Kalender TO 2026/2027</h2>{TO_CALENDAR.map(m=><div key={m.month} style={{marginBottom:18}}><h3 style={{fontSize:14,margin:"8px 0"}}>{m.month}</h3><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:8}}>{m.items.map(x=><div key={x} style={{padding:13,borderRadius:10,background:"#fff7df",border:"1px solid #f3df9b",fontSize:12,fontWeight:700}}>{x}</div>)}</div></div>)}</section>}
   {menu==="progress"&&<section style={panel}><h2 style={h2}>Detail Progress TO</h2><p style={muted}>Ringkasan rata-rata subtes siswa pada rombel yang pernah kamu ajar. Nilai ini menggambarkan progres kelas, bukan atribusi individual MT.</p>{episodes.map((r,i)=><div key={r.label} style={listRow}><b>{r.label}</b><span>Rata-rata subtes: {fmt(r.avg)}</span><small>{r.count} catatan nilai</small></div>)}{!episodes.length&&<p style={muted}>Belum ada hasil TO yang terhubung dengan rombel sesi mengajarmu.</p>}</section>}
   {menu==="drill"&&<section style={panel}><h2 style={h2}>Detail Pengerjaan Drill Siswa</h2>{drills.map(d=><div key={d.id} style={listRow}><b>{d.race_students?.full_name||"Siswa"}</b><span>{d.correct_count}/{d.total_questions} benar</span><small>{d.weekly_planning?.planning_date?new Date(d.weekly_planning.planning_date+"T00:00:00").toLocaleDateString("id-ID"):"Tanggal sesi"}</small></div>)}{!drills.length&&<p style={muted}>Belum ada catatan drill pada sesi yang kamu ajarkan.</p>}</section>}
   {menu==="sessions"&&<section style={panel}><h2 style={h2}>Kelengkapan Sesi yang Kamu Ajarkan</h2>{sessions.map(s=><div key={s.id} style={listRow}><b>{s.master_rombel?.name||"Rombel"} · {s.jenis_sesi}</b><span>{s.branches?.name||"Cabang"} · {new Date(s.planning_date+"T00:00:00").toLocaleDateString("id-ID")}</span><small style={{color:adminOk(s)?"#15803d":"#b45309",fontWeight:800}}>{adminOk(s)?"Administrasi lengkap":"Perlu dilengkapi"}</small></div>)}</section>}
   {menu==="leaderboard"&&<section style={panel}><h2 style={h2}>Leaderboard UTBK Master Race</h2><p style={muted}>Leaderboard akan menampilkan peringkat setelah komponen skor resmi (Growth TO, Target Drill, dan Administrasi KBM) tersinkron penuh dengan data sumber. Angka peringkat belum ditampilkan agar tidak menyesatkan.</p></section>}
   {menu==="improve"&&<section style={panel}><h2 style={h2}>What Can I Improve?</h2><p style={muted}>Saran otomatis berdasarkan data kontribusi yang sudah tercatat.</p>{adminPercent<100&&<div style={tip}><b>Lengkapi administrasi sesi.</b><p>Persentase kelengkapanmu saat ini {adminPercent}%. Periksa absensi, topik, laporan sesi, foto KBM, report WA, dan status aktivitas lain sebelum sesi ditutup.</p></div>}{drills.length>0&&drillPercent<100&&<div style={tip}><b>Dorong lebih banyak siswa mencapai target drill.</b><p>Saat ini {drillPercent}% catatan drill mencapai minimal 5 jawaban benar. Beri penguatan pada siswa yang masih di bawah target.</p></div>}{delta!==null&&delta<0&&<div style={tip}><b>Perkuat tindak lanjut hasil TO.</b><p>Rata-rata nilai pada episode terbaru turun {Math.abs(delta).toFixed(1)} poin dibanding episode awal yang tersedia.</p></div>}{adminPercent===100&&(!drills.length||drillPercent===100)&&(delta===null||delta>=0)&&<p style={muted}>Belum ada prioritas perbaikan yang menonjol dari data yang tersedia. Pertahankan konsistensi dan terus pantau progres siswa.</p>}</section>}
   {menu==="disputes"&&<section style={panel}><h2 style={h2}>Ajukan Keberatan Data</h2><p style={muted}>Laporkan jika data TO, drill, atau administrasi sesi yang memengaruhi penilaianmu tidak sesuai. Sertakan detail agar mudah diverifikasi.</p><form onSubmit={submitDispute} style={{display:"grid",gap:12,maxWidth:720}}><label style={label}>Jenis data<select value={dataType} onChange={e=>setDataType(e.target.value)} style={input}><option value="TO_RESULT">Hasil TO</option><option value="DRILL">Pengerjaan drill</option><option value="SESSION_ADMIN">Kelengkapan sesi</option><option value="SCORING">Perhitungan skor</option><option value="OTHER">Lainnya</option></select></label><label style={label}>Episode / tanggal terkait<input value={episode} onChange={e=>setEpisode(e.target.value)} placeholder="Contoh: Premium #12 / 19 Desember" style={input}/></label><label style={label}>Jelaskan keberatanmu<textarea required minLength={10} maxLength={3000} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Tuliskan data yang menurutmu keliru dan data yang seharusnya..." style={{...input,minHeight:120,padding:12,resize:"vertical"}}/></label><button disabled={sending} style={{background:"#2563eb",color:"#fff",border:0,borderRadius:10,padding:13,fontWeight:800,cursor:"pointer",width:"fit-content"}}>{sending?"Mengirim…":"Kirim Laporan Keberatan"}</button>{message&&<p style={{fontSize:12,color:message.startsWith("Gagal")?"#b91c1c":"#15803d"}}>{message}</p>}</form></section>}
   {menu==="history"&&<section style={panel}><h2 style={h2}>Riwayat Pengajuan Keberatan</h2>{historyLoading?<p style={muted}>Memuat riwayat…</p>:disputes.map(d=><div key={d.id} style={listRow}><b>{d.data_type} · {d.episode_label||"Tanpa episode"}</b><span>{d.description}</span><small>Status: {d.status} · {new Date(d.created_at).toLocaleDateString("id-ID")}</small>{d.admin_response&&<small>Respons: {d.admin_response}</small>}</div>)}{!historyLoading&&!disputes.length&&<p style={muted}>Belum ada pengajuan keberatan.</p>}</section>}
  </>}
 </main>
}
const panel:React.CSSProperties={background:"#fff",border:"1px solid #e2e8f0",borderRadius:16,padding:22};
const h2:React.CSSProperties={fontSize:17,margin:"0 0 12px"};
const muted:React.CSSProperties={fontSize:12,color:"#64748b",lineHeight:1.7};
const listRow:React.CSSProperties={display:"flex",flexWrap:"wrap",justifyContent:"space-between",gap:10,padding:"13px 0",borderTop:"1px solid #eef2f7",fontSize:12};
const tip:React.CSSProperties={padding:15,border:"1px solid #bfdbfe",background:"#f8fbff",borderRadius:12,marginTop:10,fontSize:12,lineHeight:1.6};
const label:React.CSSProperties={display:"grid",gap:6,fontSize:11,fontWeight:800,color:"#475569"};
const input:React.CSSProperties={width:"100%",boxSizing:"border-box",border:"1px solid #dbe2ea",borderRadius:9,padding:"11px 12px",fontSize:12,color:"#172033",background:"#fff"};
