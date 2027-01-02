"use client";

import { useEffect, useMemo, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../components/AuthProvider";

type Session = { id:string; planning_date:string; branch_id:string; rombel_id:string|null; mapel_id:string|null; jenis_sesi:string; status:string|null; attendance:boolean; topik_sub_topik_done:boolean; starchamps:boolean; activity_score:boolean; report_sessions:boolean; foto_kbm:boolean; report_wa:boolean; gadget_collection_status:string|null; auvi_tv_status:string|null; ld_status:string|null; branches?:{name:string}|null; master_rombel?:{name:string}|null; master_mapel?:{name:string}|null };
type Drill = { id:string; session_id:string; student_id:string; correct_count:number; total_questions:number; created_at:string; race_students?:{full_name:string}|null; weekly_planning?:{planning_date:string;rombel_id:string|null}|null };
type Result = { id:string; student_id:string; event_name:string; event_series:string; episode_number:number; pu:number|null; ppu:number|null; pbm:number|null; pk:number|null; lbi_saintek:number|null; lbi_soshum:number|null; lbe:number|null; pm:number|null; race_students?:{full_name:string;master_rombel?:{name:string}|null;branches?:{name:string}|null}|null };
type CalendarEvent={id:string;month_label:string;event_type:string;episode_label:string;date_range:string;sort_order:number};
const average=(r:Result)=>{const v=[r.pu,r.ppu,r.pbm,r.pk,r.lbi_saintek,r.lbi_soshum,r.lbe,r.pm].filter((x):x is number=>x!==null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
const fmt=(v:number|null)=>v===null?"—":Number.isInteger(v)?String(v):v.toFixed(1);
const adminOk=(s:Session)=>s.attendance&&s.topik_sub_topik_done&&s.starchamps&&s.activity_score&&s.report_sessions&&s.foto_kbm&&s.report_wa&&["Ada","Online"].includes(String(s.gadget_collection_status||""))&&Boolean(s.auvi_tv_status)&&Boolean(s.ld_status);

export default function MyRacePage(){
 const {profile}=useAuth();
 const router=useRouter();
 const mtId=profile?.mt_id || profile?.id;
 useEffect(()=>{let live=true;(async()=>{const {data,error}=await supabase.from("race_calendar_events").select("id,month_label,event_type,episode_label,date_range,sort_order").eq("active",true).order("sort_order");if(!live)return;if(error)setError("Kalender TO: "+error.message);else setCalendarEvents((data||[]) as CalendarEvent[]);})();return()=>{live=false}},[]);
 useEffect(()=>{if(!profile?.auth_user_id)return;let live=true;(async()=>{const {data}=await supabase.from("mt_race_accounts").select("must_change_password").eq("auth_user_id",profile.auth_user_id).eq("active",true).maybeSingle();if(live&&data?.must_change_password)router.replace("/my-race/change-password")})();return()=>{live=false}},[profile?.auth_user_id,router]);
 const [menu,setMenu]=useState("overview");
 const [pointsMonth,setPointsMonth]=useState("2027-01");
 const [championshipPeriod,setChampionshipPeriod]=useState("2027-01");
 const [sessions,setSessions]=useState<Session[]>([]);
 const [calendarEvents,setCalendarEvents]=useState<CalendarEvent[]>([]);
 const [drills,setDrills]=useState<Drill[]>([]);
 const [results,setResults]=useState<Result[]>([]);
 const [assignedSubtests,setAssignedSubtests]=useState<string[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [dataType,setDataType]=useState("TO_RESULT");
 const [episode,setEpisode]=useState("");
 const [description,setDescription]=useState("");
 const [otherDetail,setOtherDetail]=useState("");
 const [evidenceFile,setEvidenceFile]=useState<File|null>(null);
 const [selectedDispute,setSelectedDispute]=useState<any|null>(null);
 const [sending,setSending]=useState(false);
 const [message,setMessage]=useState("");
 const [disputes,setDisputes]=useState<any[]>([]);
 const [historyLoading,setHistoryLoading]=useState(false);
 const [studentsCount,setStudentsCount]=useState(0);
 const [appealCount,setAppealCount]=useState<number|null>(null);
 const [resultEpisode,setResultEpisode]=useState("ALL");
 const [resultSearch,setResultSearch]=useState("");
 const [drillMonth,setDrillMonth]=useState("2027-01");
 const [drillSubtest,setDrillSubtest]=useState("ALL");
 const [drillPage,setDrillPage]=useState(1);
 const drillPageSize=5;

 useEffect(()=>{if(!mtId || profile?.role==="SUPERADMIN")return;let live=true;(async()=>{
   setLoading(true);setError("");
   const {data:s,error:se}=await supabase.from("weekly_planning").select("id,planning_date,branch_id,rombel_id,mapel_id,jenis_sesi,status,attendance,topik_sub_topik_done,starchamps,activity_score,report_sessions,foto_kbm,report_wa,gadget_collection_status,auvi_tv_status,ld_status,branches(name),master_rombel(name),master_mapel(name)").eq("mt_id",mtId).order("planning_date",{ascending:false}).limit(250);
   if(!live)return;
   if(se){setError(se.message);setLoading(false);return;}
   const ownSessions=(s||[]) as unknown as Session[];setSessions(ownSessions);
   const {data:raceAccount}=await supabase.from("mt_race_accounts").select("id").eq("auth_user_id",profile?.auth_user_id||"").eq("active",true).maybeSingle();
   if(live&&raceAccount){const {data:accessRows}=await supabase.from("mt_race_account_subtests").select("subtest_key").eq("account_id",raceAccount.id);setAssignedSubtests((accessRows||[]).map((x:any)=>x.subtest_key));}
   const ids=ownSessions.map(x=>x.id);
   const {count:appeals}=await supabase.from("mt_race_disputes").select("*",{count:"exact",head:true}).eq("mt_id",mtId);
   if(live)setAppealCount(appeals??0);
   if(ids.length){
     const {data:d,error:drillError}=await supabase.from("race_drill_records").select("id,session_id,student_id,correct_count,total_questions,created_at,race_students(full_name),weekly_planning!inner(planning_date,rombel_id)").in("session_id",ids).order("created_at",{ascending:false});
     if(!live)return;
     if(drillError)setError(drillError.message);
     setDrills((d||[]) as unknown as Drill[]);
   }
   const {data:toRows,error:toError}=await supabase.rpc("get_my_race_to_results");
   if(!live)return;
   if(toError){setError("Gagal memuat hasil TO cabang: "+toError.message);setResults([]);}
   else {
     const enriched=(toRows||[]).map((r:any)=>({...r,race_students:{full_name:r.full_name||"Nama tidak tersedia"}})) as Result[];
     setResults(enriched);
     setError("");
     setStudentsCount(new Set(enriched.map(r=>r.student_id)).size);
   }
   if(live)setLoading(false);
 })();return()=>{live=false}},[mtId,profile?.role,profile?.auth_user_id]);

 useEffect(()=>{if(menu!=="disputes"&&menu!=="history")return;let live=true;setHistoryLoading(true);supabase.from("mt_race_disputes").select("id,data_type,episode_label,description,status,admin_response,created_at").order("created_at",{ascending:false}).then(({data,error})=>{if(!live)return;if(error)setError(error.message);setDisputes(data||[]);setHistoryLoading(false)});return()=>{live=false}},[menu]);

 const adminPercent=sessions.length?Math.round(sessions.filter(adminOk).length/sessions.length*100):0;
 const drillTarget=drills.filter(d=>d.correct_count>=5).length;
 const drillPercent=drills.length?Math.round(drillTarget/drills.length*100):0;
 const episodes=useMemo(()=>{const m=new Map<string,{label:string;avg:number|null;count:number}>();for(const r of results){const key=r.event_name;const old=m.get(key);const val=average(r);if(!old)m.set(key,{label:key,avg:val,count:val===null?0:1});else if(val!==null){old.avg=((old.avg||0)*old.count+val)/(old.count+1);old.count++}}return [...m.values()]},[results]);
 const delta=episodes.length>1&&episodes[0].avg!==null&&episodes[episodes.length-1].avg!==null?episodes[episodes.length-1].avg!-episodes[0].avg!:null;
 const subtestStats=useMemo(()=>{const defs:[string,(r:Result)=>number|null][]=[["PU",r=>r.pu],["PPU",r=>r.ppu],["PBM",r=>r.pbm],["PK",r=>r.pk],["LBI",r=>{const v=[r.lbi_saintek,r.lbi_soshum].filter((x):x is number=>x!==null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null}],["LBE",r=>r.lbe]];return defs.map(([name,get])=>{const vals=results.map(get).filter((x):x is number=>x!==null);return {name,value:vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:null,count:vals.length}})},[results]);
 const taughtSubtests=assignedSubtests;
 const drillSessionById=useMemo(()=>new Map(sessions.map(s=>[s.id,s])),[sessions]);
 const drillRows=useMemo(()=>drills.map(d=>{const session=drillSessionById.get(d.session_id);const raw=String(session?.master_mapel?.name||"").toUpperCase();const subtest=taughtSubtests.find(t=>raw.includes(t))||(raw.includes("PENALARAN MATEMATIKA")?"PM":raw.includes("LITERASI BAHASA INDONESIA")?"LBI":raw.includes("LITERASI BAHASA INGGRIS")?"LBE":raw.includes("PENGETAHUAN KUANTITATIF")?"PK":raw.includes("PENGETAHUAN DAN PEMAHAMAN UMUM")?"PPU":raw.includes("PEMAHAMAN BACAAN")||raw.includes("MEMAHAMI BACAAN")?"PBM":raw.includes("PENALARAN UMUM")?"PU":"—");return {...d,sessionDate:session?.planning_date||d.weekly_planning?.planning_date||"",subtest}}).filter(d=>d.sessionDate>="2027-01-04"&&d.sessionDate<="2027-04-17"),[drills,drillSessionById,taughtSubtests]);
 const filteredDrillRows=useMemo(()=>drillRows.filter(d=>(drillMonth==="ALL"||d.sessionDate.slice(0,7)===drillMonth)&&(drillSubtest==="ALL"||d.subtest===drillSubtest)),[drillRows,drillMonth,drillSubtest]);
 const achievedDrills=filteredDrillRows.filter(d=>d.correct_count>=5).length;
 const notAchievedDrills=filteredDrillRows.length-achievedDrills;
 const drillAchievement=filteredDrillRows.length?Math.round(achievedDrills/filteredDrillRows.length*1000)/10:0;
 const drillPageCount=Math.max(1,Math.ceil(filteredDrillRows.length/drillPageSize));
 const pagedDrillRows=filteredDrillRows.slice((drillPage-1)*drillPageSize,drillPage*drillPageSize);
 const episodesBySubtest=useMemo(()=>taughtSubtests.map(subtest=>({subtest,episodes:episodes.map(ep=>{const rows=results.filter(r=>r.event_name===ep.label);const values=rows.flatMap(r=>{const v=subtest==="LBI"?[r.lbi_saintek,r.lbi_soshum]:[r[subtest.toLowerCase() as "pu"|"ppu"|"pbm"|"pk"|"lbe"|"pm"]];return v.filter((x):x is number=>x!==null)});return {...ep,avg:values.length?values.reduce((a,b)=>a+b,0)/values.length:null,count:values.length}})})),[episodes,results,taughtSubtests]);
 const trendMin=Math.min(...episodes.map(x=>x.avg??0).filter(x=>x>0),0);
 const trendMax=Math.max(...episodes.map(x=>x.avg??0),1);
 const trendCoords=episodes.map((x,i)=>{const y=x.avg===null?trendMax:(x.avg-trendMin)/(trendMax-trendMin||1);return `${episodes.length<2?300:i*560/(episodes.length-1)},${150-y*120}`}).join(" ");
 const nextRace=useMemo(()=>{const monthIndex:Record<string,number>={januari:0,februari:1,maret:2,april:3,mei:4,juni:5,juli:6,agustus:7,september:8,oktober:9,november:10,desember:11};const today=new Date();today.setHours(0,0,0,0);const upcoming=calendarEvents.map(event=>{const monthMatch=event.month_label.match(/^(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\\s+(\\d{4})$/i);const dayMatch=event.date_range.match(/^(\\d{1,2})/);if(!monthMatch||!dayMatch)return null;const start=new Date(Number(monthMatch[2]),monthIndex[monthMatch[1].toLowerCase()],Number(dayMatch[1]));return {...event,start}}).filter((event):event is CalendarEvent&{start:Date}=>!!event&&event.start>=today).sort((a,b)=>a.start.getTime()-b.start.getTime())[0];const fallbackStart=new Date(2027,0,7);const fallback={title:"REGULAR EPS. 5 (Mega TO Vol. 2)",date:"7–14 Januari 2027"};return upcoming?{title:upcoming.event_type.toUpperCase()+" EPS. "+upcoming.episode_label,date:upcoming.date_range}:today<=fallbackStart?fallback:{title:"Belum ada jadwal",date:"Pantau pembaruan Race Calendar"}},[calendarEvents]);
 const resultEpisodes=useMemo(()=>[...new Set(results.map(r=>r.event_name))].sort((a,b)=>{const ra=results.find(x=>x.event_name===a),rb=results.find(x=>x.event_name===b);return (ra?.episode_number??0)-(rb?.episode_number??0)}),[results]);
 const latestEpisode=useMemo(()=>results.reduce((best,r)=>!best||r.episode_number>best.episode_number?r:best,null as Result|null),[results]);
 const latestResults=useMemo(()=>latestEpisode?results.filter(r=>r.event_name===latestEpisode.event_name):[],[results,latestEpisode]);
 const previousEpisode=useMemo(()=>{if(!latestEpisode)return null;return results.reduce((best,r)=>r.episode_number<latestEpisode.episode_number&&(!best||r.episode_number>best.episode_number)?r:best,null as Result|null)},[results,latestEpisode]);
 const previousResults=useMemo(()=>previousEpisode?results.filter(r=>r.event_name===previousEpisode.event_name):[],[results,previousEpisode]);
 const filteredResults=useMemo(()=>results.filter(r=>(resultEpisode==="ALL"||r.event_name===resultEpisode)&&(!resultSearch.trim()||r.race_students?.full_name?.toLowerCase().includes(resultSearch.toLowerCase().trim()))),[results,resultEpisode,resultSearch]);
 const selectedEpisodeData=useMemo(()=>resultEpisode==="ALL"?latestEpisode:results.find(r=>r.event_name===resultEpisode)||null,[resultEpisode,results,latestEpisode]);
 const selectedEpisodeResults=useMemo(()=>selectedEpisodeData?results.filter(r=>r.event_name===selectedEpisodeData.event_name):[],[results,selectedEpisodeData]);
 const selectedPreviousEpisode=useMemo(()=>{if(!selectedEpisodeData)return null;return results.reduce((best,r)=>r.episode_number<selectedEpisodeData.episode_number&&(!best||r.episode_number>best.episode_number)?r:best,null as Result|null)},[results,selectedEpisodeData]);
 const selectedPreviousResults=useMemo(()=>selectedPreviousEpisode?results.filter(r=>r.event_name===selectedPreviousEpisode.event_name):[],[results,selectedPreviousEpisode]);
 const selectedScoreChange=(key:"pu"|"ppu"|"pbm"|"pk"|"lbi_saintek"|"lbi_soshum"|"lbe"|"pm")=>{const current=resultAverage(key,selectedEpisodeResults),previous=resultAverage(key,selectedPreviousResults);return current===null||previous===null?null:current-previous};

 const resultAverage=(key:"pu"|"ppu"|"pbm"|"pk"|"lbi_saintek"|"lbi_soshum"|"lbe"|"pm",rows:Result[]=latestResults)=>{const vals=rows.map(r=>r[key]).filter((x):x is number=>x!==null);return vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:null};
 const scoreChange=(key:"pu"|"ppu"|"pbm"|"pk"|"lbi_saintek"|"lbi_soshum"|"lbe"|"pm")=>{const current=resultAverage(key,latestResults),previous=resultAverage(key,previousResults);return current===null||previous===null?null:current-previous};


 async function submitDispute(e:FormEvent){e.preventDefault();if(!mtId||description.trim().length<10||(dataType==="OTHER"&&!otherDetail.trim()))return;setSending(true);setMessage("");const user=(await supabase.auth.getUser()).data.user;if(!user){setMessage("Sesi login tidak ditemukan.");setSending(false);return}
 let evidencePath:string|null=null;
 if(evidenceFile){const safeName=evidenceFile.name.replace(/[^a-zA-Z0-9._-]/g,"_");const path=`${mtId}/${crypto.randomUUID()}-${safeName}`;const {error:uploadError}=await supabase.storage.from("race-appeal-evidence").upload(path,evidenceFile,{upsert:false,contentType:evidenceFile.type||"application/octet-stream"});if(uploadError){setMessage("Gagal mengunggah bukti: "+uploadError.message);setSending(false);return;}evidencePath=path;}
 const fullDescription=dataType==="OTHER"?`[Detail lainnya: ${otherDetail.trim()}]\n\n${description.trim()}`:description.trim();
 const {data,error:insertError}=await supabase.from("mt_race_disputes").insert({mt_id:mtId,submitted_by:user.id,data_type:dataType,episode_label:episode.trim()||null,description:fullDescription,evidence_path:evidencePath}).select("id").single();
 if(insertError){if(evidencePath)await supabase.storage.from("race-appeal-evidence").remove([evidencePath]);setMessage("Gagal mengirim laporan: "+insertError.message);setSending(false);return}
 await supabase.from("mt_race_dispute_events").insert({dispute_id:data.id,actor_user_id:user.id,event_type:"SUBMITTED",body:"Laporan keberatan diajukan oleh MT."});
 setDescription("");setOtherDetail("");setEpisode("");setEvidenceFile(null);setMessage("Laporan berhasil dikirim. Kamu bisa memantau tindak lanjutnya di Riwayat Keberatan.");setSending(false);
 }

 const nav=[["rules","Race Rules","Panduan aturan, scoring, dan ketentuan kompetisi.","📘"],["overview","Race Control","Ringkasan progres race MT.","🏁"],["calendar","Race Calendar","Pantau jadwal TO dan periode race.","🗓️"],["progress","Race Performance","Evaluasi skor TO, drill soal siswa, dan performa mengajar MT.","📊"],["leaderboard","Championship","Pantau pencapaian MT dan leaderboard.","🏆"],["improve","Rider Development","Rekomendasi perbaikan.","🏎️"],["disputes","Race Appeal","Ajukan klarifikasi, keberatan, dan peninjauan poin.","⚖️"]];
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
   {menu==="overview"&&<div className="race-overview">
    <div className="race-overview-heading"><div><span className="race-eyebrow">LIVE RACE TELEMETRY</span><h2>Race Control</h2><p>Ringkasan kontribusi dan progres kelas yang kamu ajarkan.</p></div><span className="race-live-pill"><i/> DATA TERHUBUNG</span></div>
    <div className="race-kpis">
     {[[ "Sesi Perencanaan",sessions.length,"Total sesi tercatat","◷"],["Data Siswa",studentsCount,"Siswa di rombel yang kamu ajar","♟"],["Hasil TO",results.length,"Catatan hasil TO terhubung","▤"],["Catatan Drill",drills.length,"Catatan pengerjaan siswa","◎"],["Data Keberatan",appealCount??"—","Pengajuan keberatan akunmu","⚑"]].map(([a,b,c,d])=><article className="race-kpi" key={String(a)}><span className="race-kpi-icon">{d}</span><div><small>{a}</small><strong>{b}</strong><em>{c}</em></div></article>)}
    </div>
    <div className="race-overview-grid">
     <section className="race-panel race-progress-panel"><div className="race-panel-title"><span>◈</span><div><h3>Progress Kelas Saya</h3><small>Ringkasan kualitas sesi dan capaian kelas</small></div></div>
      <div className="race-progress-content"><div className="race-donut" style={{"--progress":adminPercent+"%"} as React.CSSProperties}><div><strong>{adminPercent}%</strong><small>Administrasi</small></div></div><div className="race-progress-list">
       <div><span className="race-status-dot green"/> <span>Administrasi Lengkap</span><b>{adminPercent}%</b></div>
       <div><span className="race-status-dot blue"/> <span>Rata-rata Nilai TO</span><b>{episodes.length?fmt(episodes[episodes.length-1].avg):"—"}</b></div>
       <div><span className="race-status-dot amber"/> <span>Perubahan rata-rata TO</span><b>{delta===null?"—":(delta>0?"+":"")+delta.toFixed(1)}</b></div>
       <div><span className="race-status-dot red"/> <span>Drill ≥5 benar</span><b>{drillPercent}%</b></div>
      </div></div>
     </section>
     <section className="race-panel race-trend-panel"><div className="race-panel-title"><span>⌁</span><div><h3>Tren Rata-rata Skor TO</h3><small>Rata-rata hasil siswa pada episode yang terhubung</small></div></div>
      {episodes.length?<><div className="race-trend-chart"><svg viewBox="0 0 600 180" role="img" aria-label="Grafik tren rata-rata nilai TO"><defs><linearGradient id="raceTrendFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#fb4058" stopOpacity=".35"/><stop offset="100%" stopColor="#fb4058" stopOpacity="0"/></linearGradient></defs>{[35,75,115,155].map(y=><line key={y} x1="20" x2="580" y1={y} y2={y} stroke="#263951" strokeDasharray="4 6"/>)}<polygon points={`20,160 ${trendCoords} 580,160`} fill="url(#raceTrendFill)"/><polyline points={trendCoords} fill="none" stroke="#fb5267" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>{episodes.map((x,i)=><circle key={x.label} cx={episodes.length<2?300:i*560/(episodes.length-1)} cy={150-((x.avg??trendMin)-trendMin)/(trendMax-trendMin||1)*120} r="5" fill="#fff" stroke="#fb5267" strokeWidth="4"/>)}</svg><div className="race-trend-labels">{episodes.map((x,i)=><span key={x.label}>{x.label.length>15?x.label.slice(0,15)+"…":x.label}</span>)}</div></div><div className="race-trend-foot"><span>{episodes.length} episode terhubung</span><b>{delta===null?"Belum cukup data":(delta>0?"+":"")+delta.toFixed(1)+" poin dari episode awal"}</b></div></>:<p className="race-empty">Belum ada hasil TO yang terhubung dengan rombel sesi mengajarmu.</p>}
     </section>
     <aside className="race-side-stack">
      <section className="race-panel race-next-panel"><div className="race-panel-title"><span>▣</span><div><h3>TO Berikutnya</h3><small>Agenda terdekat dalam kalender</small></div></div><div className="race-next-card"><small>UTBK MASTER RACE</small><strong>{nextRace.title}</strong><span>▣ {nextRace.date}</span></div><button onClick={()=>setMenu("calendar")} className="race-text-action">Lihat Race Calendar →</button></section>
      <section className="race-panel race-announcement"><div className="race-panel-title"><span>◖</span><div><h3>Informasi Program</h3><small>Pengingat untuk Master Teacher</small></div></div><div className="race-announcement-item"><i/> Pastikan administrasi setiap sesi sudah lengkap sebelum periode penilaian ditutup.</div><div className="race-announcement-item"><i/> Pantau hasil TO dan tindak lanjuti subtes yang masih perlu ditingkatkan.</div></section>
     </aside>
     <section className="race-panel race-activity"><div className="race-panel-title"><span>◷</span><div><h3>Aktivitas Terbaru</h3><small>Riwayat sesi mengajar dan pembaruan drill</small></div><button onClick={()=>setMenu("sessions")} className="race-text-action">Lihat semua →</button></div>
      {sessions.slice(0,5).map((s,i)=><div className="race-activity-row" key={s.id}><span className="race-activity-tag">{i===0?"SESI":"KBM"}</span><b>{s.master_rombel?.name||"Rombel"}</b><span>{s.branches?.name||"Cabang"} · {s.jenis_sesi}</span><time>{new Date(s.planning_date+"T00:00:00").toLocaleDateString("id-ID",{day:"numeric",month:"short"})}</time></div>)}{!sessions.length&&<p className="race-empty">Belum ada aktivitas sesi yang tercatat.</p>}
     </section>
     <section className="race-panel race-subtest"><div className="race-panel-title"><span>▥</span><div><h3>Kinerja Subtes</h3><small>Rata-rata dari hasil TO yang terhubung dengan rombelmu</small></div></div><div className="race-subtest-bars">{subtestStats.map(s=><div className="race-subtest-bar" key={s.name}><strong>{s.value===null?"—":fmt(s.value)}</strong><div className="race-bar-track"><i style={{height:(s.value===null?0:Math.max(5,Math.min(100,s.value/800*100)))+"%"}}/></div><b>{s.name}</b><small>{s.count} data</small></div>)}</div>{!results.length&&<p className="race-empty">Belum ada data nilai subtes.</p>}</section>
    </div>
   </div>}
   {menu==="points"&&(()=>{const [year,month]=pointsMonth.split("-").map(Number);const inPeriod=(v:string)=>{const d=new Date(v+"T00:00:00");return d>=new Date(year,month-1,1)&&d<=new Date(year,month,0)};const ps=sessions.filter(s=>inPeriod(s.planning_date));const pd=drills.filter(d=>!!d.weekly_planning?.planning_date&&inPeriod(d.weekly_planning.planning_date));const complete=ps.filter(adminOk).length;const achieved=pd.filter(d=>d.correct_count>=5).length;const adminUnit=ps.length?15/ps.length:0;const drillUnit=pd.length?25/pd.length:0;const fmtP=(v:number)=>v.toLocaleString("id-ID",{minimumFractionDigits:2,maximumFractionDigits:2});const ledger=[...ps.map(s=>({id:"a"+s.id,date:s.planning_date,kind:"Administrasi KBM",title:(s.master_rombel?.name||"Rombel")+" · "+s.jenis_sesi,detail:(s.branches?.name||"Cabang")+" · "+(adminOk(s)?"Administrasi lengkap":"Administrasi belum lengkap"),points:adminOk(s)?adminUnit:0,rule:"15 poin dibagi "+ps.length+" sesi"})),...pd.map(d=>({id:"d"+d.id,date:d.weekly_planning!.planning_date,kind:"Target Drill",title:d.race_students?.full_name||"Siswa",detail:d.correct_count+"/"+d.total_questions+" benar · "+(d.correct_count>=5?"Target tercapai":"Target belum tercapai"),points:d.correct_count>=5?drillUnit:0,rule:"25 poin dibagi "+pd.length+" catatan drill"}))].sort((a,b)=>b.date.localeCompare(a.date));const ap=complete*adminUnit,dp=achieved*drillUnit,total=ap+dp;return <section style={panel}><div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",flexWrap:"wrap"}}><div><h2 style={h2}>Point Breakdown · Buku Besar Poin</h2><p style={muted}>Setiap sesi dan catatan drill ditampilkan satu per satu, termasuk yang menghasilkan 0 poin.</p></div><label style={{...label,minWidth:190}}>Periode<select value={pointsMonth} onChange={e=>setPointsMonth(e.target.value)} style={input}>{["2026-12","2027-01","2027-02","2027-03","2027-04"].map(v=><option key={v} value={v}>{new Date(Number(v.slice(0,4)),Number(v.slice(5))-1,1).toLocaleDateString("id-ID",{month:"long",year:"numeric"})}</option>)}</select></label></div><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,marginTop:14}}><article style={{...panel,padding:15,color:"#172033"}}><small style={{...muted,color:"#475569",opacity:1}}>Administrasi KBM</small><strong style={{fontSize:24,display:"block",margin:"6px 0",color:"#111827"}}>{fmtP(ap)} / 15</strong><small style={{...muted,color:"#475569",opacity:1}}>{complete}/{ps.length} sesi lengkap</small></article><article style={{...panel,padding:15,color:"#172033"}}><small style={{...muted,color:"#475569",opacity:1}}>Target Drill</small><strong style={{fontSize:24,display:"block",margin:"6px 0",color:"#111827"}}>{fmtP(dp)} / 25</strong><small style={{...muted,color:"#475569",opacity:1}}>{achieved}/{pd.length} catatan mencapai target</small></article><article style={{...panel,padding:15,color:"#172033"}}><small style={{...muted,color:"#475569",opacity:1}}>Growth TO Siswa</small><strong style={{fontSize:20,display:"block",margin:"6px 0",color:"#111827"}}>Belum dihitung</strong><small style={{...muted,color:"#475569",opacity:1}}>Formula konversi dan atribusi poin belum tersedia.</small></article></div><div style={{...panel,marginTop:12,background:"#f3f5f7",border:"1px solid #e1e6eb",color:"#475467"}}><div style={{display:"flex",justifyContent:"space-between",gap:10,alignItems:"center",flexWrap:"wrap"}}><b style={{color:"#475467"}}>Total poin terhitung</b><strong style={{fontSize:25,color:"#61758b"}}>{fmtP(total)} / 40</strong></div><p style={{marginBottom:0,color:"#7b8794",fontSize:11,lineHeight:1.6}}>Alokasi per transaksi dibagi proporsional dari bobot komponen pada periode terpilih. Growth TO tidak dimasukkan agar tidak menampilkan angka yang belum tervalidasi.</p></div><h3 style={{fontSize:15,margin:"20px 0 8px"}}>Riwayat transaksi poin ({ledger.length})</h3><div style={{display:"grid",gap:8}}>{ledger.map(item=><details key={item.id} style={{border:"1px solid #e2e8f0",borderRadius:10,padding:"11px 13px",background:"#fff"}}><summary style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,cursor:"pointer",listStyle:"none"}}><span style={{minWidth:0}}><small style={{display:"block",color:"#64748b"}}>{new Date(item.date+"T00:00:00").toLocaleDateString("id-ID",{day:"2-digit",month:"short",year:"numeric"})} · {item.kind}</small><b style={{display:"block",fontSize:12,marginTop:3}}>{item.title}</b></span><strong style={{whiteSpace:"nowrap",color:item.points>0?"#15803d":"#64748b"}}>{item.points>0?"+":""}{fmtP(item.points)} poin</strong></summary><div style={{marginTop:10,paddingTop:9,borderTop:"1px solid #e2e8f0",fontSize:11,color:"#64748b"}}>{item.detail}<div style={{marginTop:5}}>Dasar alokasi: {item.rule}. {item.points===0?"Transaksi ini belum menghasilkan poin.":"Poin dialokasikan berdasarkan capaian periode."}</div></div></details>)}</div>{!ledger.length&&<p style={muted}>Belum ada sesi atau catatan drill pada periode ini.</p>}<p style={{...muted,marginTop:14}}>Belum termasuk Growth TO, bonus, penalti, atau koreksi manual. Setiap baris di atas merupakan rincian alokasi dari data sumber, bukan transaksi poin yang sudah dicatat permanen.</p></section>})()}
   {menu==="calendar"&&<section style={panel}><h2 style={h2}>Race Calendar · TO 2026/2027</h2>{[...new Set(calendarEvents.filter(e=>e.sort_order>=17).map(e=>e.month_label))].map(month=><div key={month} style={{marginBottom:18}}><h3 style={{fontSize:14,margin:"8px 0"}}>{month}</h3><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:8}}>{calendarEvents.filter(e=>e.sort_order>=17&&e.month_label===month).map(e=><div key={e.id} style={{padding:"13px 14px",borderRadius:10,background:e.event_type==="Premium"?"#fff7df":"#eef5ff",border:"1px solid "+(e.event_type==="Premium"?"#f3df9b":"#c8d9f1"),fontSize:12,fontWeight:800,color:"#263449",lineHeight:1.5,boxShadow:"0 2px 7px rgba(0,0,0,.12)"}}>{e.event_type.toUpperCase()} EPS. {e.episode_label} · {e.date_range}</div>)}</div></div>)}</section>}
   {menu==="progress"&&<div className="race-performance">
    <div className="race-performance-head"><div><span className="race-eyebrow">RACE PERFORMANCE · HASIL TO</span><h2>Progress TO Siswa</h2><p>Data nilai TO yang sudah terhubung dengan Master Data Siswa.</p></div><div className="race-data-count"><strong>{results.length}</strong><small>hasil TO tersedia</small></div></div>
    <div className="race-panel" style={{padding:"13px 16px",marginBottom:0}}><div className="race-panel-title" style={{marginBottom:4}}><span>🏁</span><div><h3>Rata-rata Subtes · {selectedEpisodeData?.event_name||"Belum ada TO"}</h3><small>{resultEpisode==="ALL"?"TO terakhir":"Episode terpilih"} di cabang penugasanmu · {selectedEpisodeResults.length} hasil siswa</small></div></div></div>
    <div className="race-performance-summary">
     {[["PU","pu"],["PPU","ppu"],["PBM","pbm"],["PK","pk"],["LBI Saintek","lbi_saintek"],["LBI Soshum","lbi_soshum"],["LBE","lbe"],["PM","pm"]].filter(([label])=>assignedSubtests.includes(label==="LBI Saintek"||label==="LBI Soshum"?"LBI":label)).map(([label,key])=>{const change=selectedScoreChange(key as any);const arrow=change===null?"—":change>0?"↑":change<0?"↓":"→";const tone=change===null?"#94a3b8":change>0?"#34d399":change<0?"#fb7185":"#fbbf24";return <div className="race-score-card" key={key} style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10}}><div style={{display:"grid",gap:4,minWidth:0}}><small>{label}</small><strong>{fmt(resultAverage(key as any,selectedEpisodeResults))}</strong><span>{resultEpisode==="ALL"?"Rata-rata TO terakhir":"Rata-rata episode terpilih"}</span></div><div title={change===null?"Belum ada data pembanding":`${change>0?"+":""}${change.toFixed(1)} poin dibanding ${selectedPreviousEpisode?.event_name||"TO sebelumnya"}`} style={{fontSize:42,lineHeight:1,fontWeight:900,color:tone,flex:"0 0 auto",paddingRight:5}}>{arrow}</div></div>})}
    </div>
    <section className="race-panel race-results-panel"><div className="race-panel-title"><span>▤</span><div><h3>Database Hasil TO</h3><small>Daftar siswa dari cabang penugasanmu beserta riwayat hasil TO yang tersedia</small></div></div>
     <div className="race-results-filters"><label>Filter episode<select value={resultEpisode} onChange={e=>setResultEpisode(e.target.value)}><option value="ALL">Semua episode</option>{resultEpisodes.map(x=><option key={x} value={x}>{x}</option>)}</select></label><label>Cari nama siswa<input value={resultSearch} onChange={e=>setResultSearch(e.target.value)} placeholder="Ketik nama siswa…"/></label><span>{filteredResults.length} dari {results.length} data</span></div>
     <div className="race-results-table-wrap"><table className="race-results-table"><thead><tr><th>Siswa</th><th>Episode</th><th>PU</th><th>PPU</th><th>PBM</th><th>PK</th><th>LBI Saintek</th><th>LBI Soshum</th><th>LBE</th><th>PM</th></tr></thead><tbody>
      {filteredResults.map(r=><tr key={r.id}><td><b>{r.race_students?.full_name||"Nama tidak tersedia"}</b></td><td>{r.event_name}</td><td>{fmt(r.pu)}</td><td>{fmt(r.ppu)}</td><td>{fmt(r.pbm)}</td><td>{fmt(r.pk)}</td><td>{fmt(r.lbi_saintek)}</td><td>{fmt(r.lbi_soshum)}</td><td>{fmt(r.lbe)}</td><td>{fmt(r.pm)}</td></tr>)}
     </tbody></table>{!filteredResults.length&&<p className="race-empty">Tidak ada hasil TO yang cocok dengan filter ini.</p>}</div>
    </section>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(320px,1fr))",gap:14}}>{episodesBySubtest.map(({subtest,episodes:items})=><section className="race-panel" key={subtest}><div className="race-panel-title"><span>⌁</span><div><h3>Perkembangan {subtest} per Episode</h3><small>Rata-rata nilai subtes {subtest} pada setiap episode</small></div></div>{items.map(x=><div className="race-episode-row" key={x.label}><div><b>{x.label}</b><small>{x.count} hasil siswa</small></div><strong>{fmt(x.avg)}</strong><div className="race-episode-track"><i style={{width:Math.max(0,Math.min(100,(x.avg||0)/800*100))+"%"}}/></div></div>)}{!items.length&&<p className="race-empty">Belum ada hasil TO untuk ditampilkan.</p>}</section>)}{!taughtSubtests.length&&<section className="race-panel"><div className="race-panel-title"><span>⌁</span><div><h3>Perkembangan per Episode</h3><small>Subtes yang diampu belum terdeteksi</small></div></div><p className="race-empty">Belum ada mapel UTBK yang terdeteksi dari sesi mengajarmu.</p></section>}</div>
   </div>}
   {menu==="drill"&&<section className="race-panel race-drill-panel">
    <div className="race-drill-head"><div className="race-panel-title"><span>♧</span><div><h3>Practice Session · Drill Siswa</h3><small>Rekap pengerjaan drill siswa pada setiap sesi KBM.</small></div></div>
     <div className="race-drill-filters"><label>Periode<select value={drillMonth} onChange={e=>{setDrillMonth(e.target.value);setDrillPage(1)}}><option value="ALL">Semua periode</option><option value="2027-01">Januari 2027</option><option value="2027-02">Februari 2027</option><option value="2027-03">Maret 2027</option><option value="2027-04">April 2027</option></select></label><label>Subtes<select value={drillSubtest} onChange={e=>{setDrillSubtest(e.target.value);setDrillPage(1)}}><option value="ALL">Semua</option>{taughtSubtests.map(t=><option key={t} value={t}>{t}</option>)}</select></label></div>
    </div>
    <div className="race-drill-kpis">
     <article style={{background:"#f7f8fa",border:"1px solid #e5e9ef",color:"#344054"}}><span style={{color:"#60758d",background:"#e9eef4"}}>♟</span><div><small style={{color:"#667085",opacity:1}}>Total Siswa</small><strong style={{color:"#344054",opacity:1}}>{filteredDrillRows.length}</strong></div></article>
     <article className="achieved" style={{background:"#f1f6f2",border:"1px solid #dce9df",color:"#426653"}}><span style={{color:"#56836a",background:"#e2eee5"}}>✓</span><div><small style={{color:"#688171",opacity:1}}>Achieved <em style={{color:"#688171"}}>(≥5 benar)</em></small><strong style={{color:"#56836a",opacity:1}}>{achievedDrills}</strong></div></article>
     <article className="not-achieved" style={{background:"#f8f2f2",border:"1px solid #eedfe1",color:"#805b62"}}><span style={{color:"#a66d77",background:"#f1e5e7"}}>×</span><div><small style={{color:"#96747a",opacity:1}}>Not Achieved <em style={{color:"#96747a"}}>(&lt;5 benar)</em></small><strong style={{color:"#a66d77",opacity:1}}>{notAchievedDrills}</strong></div></article>
     <article className="target" style={{background:"#f4f2f8",border:"1px solid #e6e1ef",color:"#685d7e"}}><span style={{color:"#82729e",background:"#ebe7f2"}}>◎</span><div><small style={{color:"#81768f",opacity:1}}>Pencapaian Target</small><strong style={{color:"#82729e",opacity:1}}>{drillAchievement.toLocaleString("id-ID",{minimumFractionDigits:1,maximumFractionDigits:1})}%</strong></div></article>
    </div>
    <div className="race-drill-table-wrap"><table className="race-drill-table"><thead><tr><th>No.</th><th>Nama Siswa</th><th>Tanggal Sesi</th><th>Subtes</th><th>Jumlah Soal Benar/5</th><th>Status</th></tr></thead><tbody>{pagedDrillRows.map((d,i)=><tr key={d.id}><td>{(drillPage-1)*drillPageSize+i+1}.</td><td>{d.race_students?.full_name||"Nama tidak tersedia"}</td><td>{new Date(d.sessionDate+"T00:00:00").toLocaleDateString("id-ID")}</td><td>{d.subtest}</td><td>{d.correct_count}/5</td><td><span className={"race-drill-status "+(d.correct_count>=5?"done":"miss")}>{d.correct_count>=5?"✓ Achieved":"× Not Achieved"}</span></td></tr>)}</tbody></table>{!filteredDrillRows.length&&<p className="race-empty">Belum ada catatan drill pada periode dan subtes ini.</p>}</div>
    <div className="race-drill-pagination"><span>Menampilkan {filteredDrillRows.length?((drillPage-1)*drillPageSize+1):0}–{Math.min(drillPage*drillPageSize,filteredDrillRows.length)} dari {filteredDrillRows.length} data</span><div><button disabled={drillPage<=1} onClick={()=>setDrillPage(p=>Math.max(1,p-1))}>‹</button><b>{drillPage} / {drillPageCount}</b><button disabled={drillPage>=drillPageCount} onClick={()=>setDrillPage(p=>Math.min(drillPageCount,p+1))}>›</button></div></div>
   </section>}
   {menu==="sessions"&&<section className="race-panel"><div className="race-panel-title"><span>▤</span><div><h3>Kelengkapan Sesi yang Kamu Ajarkan</h3><small>Monitoring administrasi setiap sesi KBM.</small></div></div><div className="race-drill-table-wrap"><table className="race-drill-table"><thead><tr><th>Sesi</th><th>Cabang</th><th>Tanggal</th><th>Status Adm.</th></tr></thead><tbody>{sessions.map(s=><tr key={s.id}><td>{s.master_mapel?.name||"Subtes belum tercatat"}</td><td>{s.branches?.name||"—"}</td><td>{s.planning_date?new Date(s.planning_date+"T00:00:00").toLocaleDateString("id-ID"):"—"}</td><td><span className={"race-drill-status "+(adminOk(s)?"done":"miss")}>{adminOk(s)?"Lengkap":"Tidak lengkap"}</span></td></tr>)}</tbody></table>{!sessions.length&&<p className="race-empty">Belum ada sesi KBM yang tercatat.</p>}</div></section>}
   {menu==="leaderboard"&&<section className="championship-demo"><div className="championship-demo-head"><div><span>🏁 MY RACE · CHAMPIONSHIP</span><h2>Championship Standings</h2><p>Klasemen sementara MT berdasarkan akumulasi poin Growth TO, Target Drill, dan Administrasi KBM.</p></div><div className="championship-flag">🏆 🏁</div></div><div className="championship-period-bar"><div><b>Periode Penilaian</b><small>{championshipPeriod==="2027-01"?"Periode sedang berjalan":"Arsip leaderboard · periode sebelumnya"}</small></div><select value={championshipPeriod} onChange={e=>setChampionshipPeriod(e.target.value)} aria-label="Pilih periode leaderboard"><option value="2027-01">Januari 2027 · Berjalan</option></select></div><div className="championship-period-caption">{"PERIODE AKTIF · JANUARI 2027"}</div><div className="championship-podium">{[{rank:2,name:"Nicholas Anderson",points:"1.260",avatar:"🧑🏻‍🚀",tone:"silver"},{rank:1,name:"Iqby Gazza",points:"1.320",avatar:"👨🏻‍🚀",tone:"gold"},{rank:3,name:"Keysha Angelica",points:"1.180",avatar:"👩🏻‍🚀",tone:"bronze"}].map(x=><article className={"champion-card "+x.tone} key={x.rank}><div className="champion-rank">{x.rank===1?"👑":x.rank===2?"🥈":"🥉"} <b>{x.rank}</b></div><div className="champion-avatar">{x.avatar}</div><b className="champion-name">{x.name}</b><strong className="champion-points">{x.points} Poin</strong><small>{x.rank===1?"CHAMPION":x.rank===2?"RUNNER UP":"THIRD PLACE"}</small></article>)}</div><div className="championship-demo-note">DATA ILUSTRASI · Nama, avatar, periode, dan poin hanya contoh preview, bukan hasil penilaian aktual.</div></section>}
   {menu==="improve"&&<section className="rider-dev-demo"><div className="rider-dev-title"><div><span>RIDER DEVELOPMENT · ILUSTRASI</span><h2>Rekomendasi Pengembangan</h2><p>Saran pengembangan berdasarkan tiga komponen scoring di Race Control.</p><div className="rider-suggestion-note"><b>ⓘ Catatan:</b> Rekomendasi ini bersifat saran, bukan ketentuan wajib atau target tetap. MT dapat menyesuaikannya dengan kebutuhan dan kondisi siswa.</div></div><div className="rider-helmet">🏎️ 🏁</div></div><div className="rider-dev-recommend"><div className="rider-rec-intro"><span>🏆</span><div><b>Fokus Pengembangan</b><p>Contoh rekomendasi untuk membantu MT meningkatkan performa pada episode berikutnya.</p></div></div>{[{icon:"🎯",title:"Tingkatkan Growth TO",desc:"Fokus pada peningkatan rata-rata skor siswa."},{icon:"🏋️",title:"Optimalkan Drill",desc:"Capai target penyelesaian drill minimal 80%."},{icon:"📋",title:"Lengkapi Administrasi",desc:"Pastikan kelengkapan sesi KBM minimal 90%."}].map(x=><article className="rider-rec-card" key={x.title}><span>{x.icon}</span><b>{x.title}</b><p>{x.desc}</p></article>)}</div><div className="rider-dev-grid"><article className="rider-dev-card rider-score-summary"><h3>Ringkasan Skor · Episode Terakhir</h3><div className="rider-score-number"><strong>82</strong><span>/ 100</span></div><div className="rider-score-legend"><p>📊 Growth TO <b>50 / 60</b></p><p>🏋️ Target Drill <b>20 / 25</b></p><p>📋 Administrasi <b>12 / 15</b></p></div></article></div><section className="rider-student-improvements"><div className="rider-student-head"><div><span>STUDENT-BY-STUDENT ACTION PLAN</span><h3>Fokus Improvement Tiap Siswa</h3><p>Contoh tindak lanjut personal berdasarkan pola hasil TO dan pengerjaan drill.</p><div className="rider-suggestion-note"><b>ⓘ Bukan instruksi wajib.</b> Temuan dan rekomendasi hanya bahan pertimbangan. MT tetap dapat memilih, mengubah, atau tidak menggunakan saran sesuai konteks belajar siswa.</div></div><b>3 CONTOH SISWA</b></div><div className="rider-student-list">{[{name:"Siswa A",rombel:"12 CHAMP R4.01",subtest:"Penalaran Kuantitatif (PK)",issue:"Akurasi hitungan masih rendah dan sering kehabisan waktu.",action:["Latihan 10 soal PK per sesi dengan batas waktu.","Kelompokkan kesalahan: konsep, hitung, atau salah baca.","Review 3 soal yang salah sebelum lanjut ke set berikutnya."],target:"Naikkan akurasi dari 45% menjadi 60%."},{name:"Siswa B",rombel:"12 KURMER R4.01",subtest:"Penalaran Umum (PU)",issue:"Drill belum konsisten; banyak soal tidak diselesaikan sampai tuntas.",action:["Buat target 2 set drill singkat setiap pekan.","Minta siswa menuliskan alasan memilih jawaban.","Pantau jumlah soal benar, bukan sekadar jumlah soal dikerjakan."],target:"Minimal 5 soal benar pada setiap sesi drill."},{name:"Siswa C",rombel:"12 CHAMP R4.02",subtest:"Literasi Bahasa Indonesia (LBI)",issue:"Pemahaman bacaan cukup baik, tetapi sering keliru menyimpulkan ide utama.",action:["Latihan menandai klaim, bukti, dan simpulan teks.","Bahas opsi pengecoh dan alasan opsi lain salah.","Gunakan 1 bacaan panjang dengan 4–5 soal sebagai latihan."],target:"Kurangi kesalahan inferensi dan simpulan."}].map((s,i)=><article className="rider-student-card" key={s.name}><div className="rider-student-top"><div className="rider-student-avatar">{String.fromCharCode(65+i)}</div><div><b>{s.name}</b><small>{s.rombel}</small></div><span className="rider-student-subtest">{s.subtest}</span></div><div className="rider-student-issue"><b>Temuan</b><p>{s.issue}</p></div><div className="rider-student-actions"><b>Rekomendasi tindakan MT</b><ol>{s.action.map(a=><li key={a}>{a}</li>)}</ol></div><div className="rider-student-target"><b>Target berikutnya</b><span>{s.target}</span></div></article>)}</div></section><small className="rider-demo-note">DATA ILUSTRASI · Nama, kondisi, dan rekomendasi siswa bukan data aktual. Rekomendasi personal akan dibuat dari hasil TO dan drill masing-masing siswa setelah integrasi.</small></section>}
   {menu==="rules"&&<section style={{display:"grid",gap:14}}>
    <div className="race-rules-hero" style={{...panel,background:"linear-gradient(120deg,#172b46,#263b59)",borderColor:"#344b6b",color:"#fff"}}>
     <div style={{fontSize:10,fontWeight:900,letterSpacing:".16em",color:"#fda4af"}}>UTBK MASTER RACE 2027</div>
     <h2 style={{fontSize:25,margin:"7px 0",color:"#fff"}}>RULES OF THE GAME</h2>
     <p style={{fontSize:13,fontWeight:700,color:"#e2e8f0",margin:"0 0 8px"}}>Mastering Teaching, Accelerating Student Growth</p>
     <p style={{fontSize:12,lineHeight:1.7,color:"#dbeafe",margin:0}}>Pedoman kompetisi untuk memastikan kualitas pembelajaran berjalan seiring dengan perkembangan hasil belajar siswa.</p>
    </div>
    <section style={panel}><h2 style={h2}>1. Tentang Program</h2><p style={muted}>UTBK MASTER RACE merupakan program evaluasi performa Master Teacher (MT) yang mengintegrasikan kualitas pembelajaran dengan perkembangan hasil belajar siswa.</p><p style={{...muted,fontWeight:800,marginBottom:5}}>Program ini bertujuan untuk:</p><ol style={{...muted,paddingLeft:20,marginTop:5}}><li>Meningkatkan hasil TO UTBK siswa secara berkelanjutan.</li><li>Memastikan ownership MT terhadap subtes dan rombel yang diampu.</li><li>Mendorong pembelajaran yang terarah, terukur, dan konsisten.</li><li>Membangun kompetisi sehat dan kolaborasi antar-MT.</li></ol><div style={{padding:12,background:"#fff5f5",borderLeft:"3px solid #d93650",borderRadius:8,fontSize:12,color:"#7f2939"}}><b>Prinsip utama:</b> Growth siswa merupakan tujuan utama. Kualitas proses pembelajaran menjadi faktor pendukung keberhasilan program.</div></section>
    <section style={panel}><h2 style={h2}>2. Periode Program</h2><div style={{fontSize:19,fontWeight:900,color:"#d93650",marginBottom:8}}>4 Januari – 17 April 2027</div><p style={muted}>Penilaian dilakukan secara berkala berdasarkan hasil TO UTBK, pelaksanaan KBM, pencapaian target drill, dan kelengkapan administrasi.</p></section>
    <section style={panel}><h2 style={h2}>3. Peserta dan Ownership</h2><ol style={{...muted,paddingLeft:20,margin:0}}><li>Peserta program adalah MT yang mendapatkan penugasan resmi untuk mengampu subtes dan rombel tertentu.</li><li>Setiap MT bertanggung jawab terhadap perkembangan pembelajaran pada subtes dan rombel yang menjadi scope penugasannya.</li><li>Ownership MT mencakup pemantauan baseline, identifikasi learning gap, pelaksanaan pembelajaran, pencapaian target drill, serta evaluasi perkembangan siswa.</li><li>MT wajib memahami baseline nilai siswa pada subtes yang diampu sebagai dasar penyusunan strategi pembelajaran.</li><li>Perubahan penugasan atau pergantian MT harus melalui koordinasi dan validasi pihak pengelola program.</li></ol></section>
    <section style={panel}><h2 style={h2}>4. Mekanisme Permainan</h2><div style={{padding:13,background:"#172b46",borderRadius:10,color:"#fff",textAlign:"center",fontWeight:900,fontSize:12,letterSpacing:".02em",marginBottom:13}}>BASELINE → INTERVENSI → CHECKPOINT → SCORING → REVIEW</div><ol style={{...muted,paddingLeft:20,margin:0}}><li><b>Baseline TO:</b> Menetapkan nilai awal siswa pada subtes yang diampu.</li><li><b>Intervensi:</b> MT melaksanakan KBM dan drill berdasarkan kebutuhan serta kelemahan siswa.</li><li><b>Checkpoint TO:</b> Mengukur perubahan hasil belajar siswa melalui episode TO berikutnya.</li><li><b>Scoring:</b> Menghitung poin berdasarkan tiga komponen penilaian.</li><li><b>Review:</b> Melakukan evaluasi performa dan memperbarui leaderboard.</li></ol><p style={{...muted,marginTop:12}}>Siklus ini berlangsung secara berulang selama periode program.</p></section>
    <section style={panel}><h2 style={h2}>5. Komponen Penilaian</h2><p style={muted}>Total penilaian adalah <b>100 poin</b>, dengan rincian:</p><div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8,margin:"12px 0"}}>{[["60","Growth TO Siswa"],["25","Target Drill"],["15","Administrasi KBM"]].map(([v,t])=><div key={t} style={{padding:12,background:"#f8fafc",border:"1px solid #e2e8f0",borderRadius:10,textAlign:"center"}}><strong style={{fontSize:24,color:"#d93650"}}>{v}</strong><div style={{fontSize:10,fontWeight:800,color:"#475569"}}>{t}</div><div style={{fontSize:9,color:"#94a3b8"}}>POIN</div></div>)}</div>
     <div style={{borderTop:"1px solid #e8edf2",paddingTop:13,marginTop:8}}><h3 style={{fontSize:13,margin:"0 0 8px"}}>A. Growth TO Siswa (60 Poin)</h3><p style={muted}>Merupakan komponen utama penilaian yang mengukur peningkatan rata-rata skor subtes siswa dari satu episode TO ke episode berikutnya.</p><p style={{...muted,fontWeight:800,marginBottom:5}}>Ketentuan:</p><ol style={{...muted,paddingLeft:20,marginTop:5}}><li>Penilaian menggunakan perbandingan siswa dan subtes yang setara.</li><li>Growth dihitung berdasarkan selisih rata-rata skor antara checkpoint dan baseline.</li><li>Kenaikan skor dikonversi menjadi poin sesuai tabel scoring program.</li><li>Penurunan skor akan mengurangi poin sesuai besaran penurunannya.</li><li>Poin Growth TO memiliki batas minimum 0 poin.</li></ol><div style={{overflowX:"auto",marginTop:10}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}><thead><tr style={{background:"#edf1f6",textAlign:"left"}}><th style={{padding:9}}>Perubahan Rata-rata Skor</th><th style={{padding:9}}>Poin</th></tr></thead><tbody>{[["Naik lebih dari 40","+60"],["Naik 31–40","+48"],["Naik 21–30","+36"],["Naik 11–20","+24"],["Naik 6–10","+12"],["Naik 1–5","+6"],["Tetap","0"],["Turun 1–5","-6"],["Turun 6–10","-12"],["Turun 11–20","-24"],["Turun 21–30","-36"],["Turun 31–40","-48"],["Turun lebih dari 40","-60"]].map(([a,b])=><tr key={a}><td style={{padding:8,borderBottom:"1px solid #e8edf2"}}>{a}</td><td style={{padding:8,borderBottom:"1px solid #e8edf2",fontWeight:800}}>{b}</td></tr>)}</tbody></table></div></div>
     <div style={{borderTop:"1px solid #e8edf2",paddingTop:13,marginTop:15}}><h3 style={{fontSize:13,margin:"0 0 8px"}}>B. Target Drill (25 Poin)</h3><p style={muted}>Mengukur persentase siswa eligible yang berhasil mengerjakan minimal 5 soal dengan benar.</p><div style={{padding:11,background:"#f8fafc",borderRadius:9,fontSize:11,fontWeight:800,color:"#344054",margin:"10px 0"}}>Rumus: Jumlah siswa dengan minimal 5 jawaban benar ÷ Total siswa eligible × 100%.</div><p style={{...muted,fontWeight:800,marginBottom:5}}>Ketentuan:</p><ol style={{...muted,paddingLeft:20,marginTop:5}}><li>Siswa dinyatakan mencapai target apabila memperoleh minimal 5 jawaban benar.</li><li>Siswa yang tidak mendapatkan kesempatan drill dikecualikan dari perhitungan.</li><li>Data pencapaian drill harus dapat diverifikasi melalui dokumentasi atau laporan pembelajaran.</li><li>Persentase pencapaian dikonversi menjadi poin sesuai tabel scoring program.</li></ol><h4 style={{fontSize:11,color:"#d97706",margin:"13px 0 7px",fontWeight:900}}>TABEL KONVERSI TARGET DRILL</h4><div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}><thead><tr style={{background:"#edf1f6",textAlign:"left"}}><th style={{padding:9}}>Persentase pencapaian</th><th style={{padding:9}}>Poin</th></tr></thead><tbody>{[["96–100%","25 poin"],["91–95%","23 poin"],["86–90%","21 poin"],["81–85%","19 poin"],["76–80%","17 poin"],["71–75%","15 poin"],["66–70%","13 poin"],["61–65%","11 poin"],["56–60%","9 poin"],["51–55%","7 poin"],["46–50%","5 poin"],["41–45%","3 poin"],["31–40%","2 poin"],["1–30%","1 poin"],["0%","0 poin"]].map(([a,b])=><tr key={a}><td style={{padding:8,borderBottom:"1px solid #e8edf2"}}>{a}</td><td style={{padding:8,borderBottom:"1px solid #e8edf2",fontWeight:900,color:"#d97706"}}>{b}</td></tr>)}</tbody></table></div><p style={{fontSize:10,color:"#94a3b8",fontStyle:"italic",marginTop:7}}>Seluruh rentang persentase telah dicantumkan pada tabel konversi.</p></div>
     <div style={{borderTop:"1px solid #e8edf2",paddingTop:13,marginTop:15}}><h3 style={{fontSize:13,margin:"0 0 8px"}}>C. Administrasi KBM (15 Poin)</h3><p style={muted}>Mengukur konsistensi MT dalam melengkapi administrasi setiap sesi KBM.</p><div style={{padding:11,background:"#f8fafc",borderRadius:9,fontSize:11,fontWeight:800,color:"#344054",margin:"10px 0"}}>Rumus: Jumlah sesi dengan administrasi lengkap ÷ Total sesi KBM terlaksana × 100%.</div><p style={{...muted,fontWeight:800,marginBottom:5}}>Ketentuan:</p><ol style={{...muted,paddingLeft:20,marginTop:5}}><li>Setiap sesi KBM wajib dilengkapi administrasi sesuai format yang ditentukan.</li><li>Kelengkapan administrasi mencakup identitas dan kehadiran, dokumentasi kelas, pelaksanaan drill, serta komponen pelaporan lainnya sesuai ketentuan.</li><li>Administrasi harus diisi secara lengkap dan tepat waktu.</li><li>Persentase kelengkapan dikonversi menjadi poin sesuai tabel scoring program.</li></ol><h4 style={{fontSize:11,color:"#d97706",margin:"13px 0 7px",fontWeight:900}}>TABEL KONVERSI ADMINISTRASI KBM</h4><div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}><thead><tr style={{background:"#edf1f6",textAlign:"left"}}><th style={{padding:9}}>Persentase kelengkapan</th><th style={{padding:9}}>Poin</th></tr></thead><tbody>{[["96–100%","15 poin"],["91–95%","14 poin"],["86–90%","13 poin"],["81–85%","12 poin"],["76–80%","11 poin"],["71–75%","10 poin"],["66–70%","9 poin"],["61–65%","8 poin"],["51–60%","7 poin"],["41–50%","5 poin"],["31–40%","3 poin"],["1–30%","1 poin"],["0%","0 poin"]].map(([a,b])=><tr key={a}><td style={{padding:8,borderBottom:"1px solid #e8edf2"}}>{a}</td><td style={{padding:8,borderBottom:"1px solid #e8edf2",fontWeight:900,color:"#d97706"}}>{b}</td></tr>)}</tbody></table></div><p style={{fontSize:10,color:"#94a3b8",fontStyle:"italic",marginTop:7}}>Rentang lainnya mengikuti tabel scoring program. Administrasi lengkap dan tepat waktu membantu memastikan kontribusi MT tercatat.</p></div>
    </section>
    <section style={panel}><h2 style={h2}>6. Ketentuan KBM Replacement</h2><ol style={{...muted,paddingLeft:20,margin:0}}><li>MT pengganti yang menjalankan sesi replacement secara resmi dan tervalidasi memperoleh poin sesi setara dengan KBM reguler.</li><li>Administrasi sesi replacement menjadi bagian dari perhitungan administrasi MT pengganti.</li><li>Growth TO siswa tetap menjadi tanggung jawab MT owner rombel/subtes utama.</li><li>Sesi replacement wajib tercatat dan mendapatkan validasi dari pihak terkait.</li><li>Sesi yang tidak terlaksana atau tidak valid tidak mendapatkan poin.</li></ol></section>
    <section style={panel}><h2 style={h2}>7. Ketentuan Pelaporan</h2><p style={muted}>Setiap MT wajib melakukan pelaporan setelah pelaksanaan KBM melalui format yang telah ditentukan.</p><p style={{...muted,fontWeight:800,marginBottom:5}}>Informasi yang wajib dilaporkan meliputi:</p><ol style={{...muted,paddingLeft:20,marginTop:5}}><li>Identitas pengajar, rombel, dan subtes.</li><li>Materi yang diajarkan.</li><li>Data kehadiran siswa.</li><li>Kelengkapan administrasi KBM.</li><li>Perkembangan penguasaan materi siswa.</li><li>Learning gap atau kendala pembelajaran.</li><li>Siswa yang membutuhkan tindak lanjut.</li><li>Fokus pembelajaran pertemuan berikutnya.</li></ol><p style={muted}>MT juga wajib berkoordinasi dengan Kakak Asuh apabila terdapat siswa yang membutuhkan pendampingan lebih lanjut.</p></section>
    <section style={panel}><h2 style={h2}>8. Leaderboard dan Penentuan Pemenang</h2><ol style={{...muted,paddingLeft:20,margin:0}}><li>Peringkat ditentukan berdasarkan akumulasi poin dari ketiga komponen penilaian.</li><li>Leaderboard diperbarui secara periodik berdasarkan data yang telah divalidasi.</li><li>Data yang digunakan harus memiliki baseline dan checkpoint TO yang jelas.</li><li>Perbandingan nilai wajib menggunakan siswa dan subtes yang setara.</li><li>Data drill, administrasi, dan replacement harus memiliki bukti pendukung.</li><li>Hasil penilaian akhir menjadi dasar penentuan peringkat peserta.</li></ol><div style={{marginTop:13,padding:13,background:"#fff5f5",borderLeft:"3px solid #d93650",borderRadius:8}}><div style={{fontSize:10,fontWeight:900,color:"#d93650",letterSpacing:".1em"}}>PEMENANG PROGRAM</div><p style={{fontSize:12,lineHeight:1.7,color:"#7f2939",margin:"6px 0 0"}}>MT dengan total poin tertinggi dan data penilaian yang telah tervalidasi akan menempati posisi <b>TOP 1 UTBK MASTER RACE.</b></p></div></section>
    <section style={panel}><h2 style={h2}>9. Reward</h2><div style={{display:"flex",alignItems:"center",gap:12,padding:14,borderRadius:11,background:"linear-gradient(110deg,#fff5f5,#fff9f0)",border:"1px solid #f3d8d5"}}><span style={{fontSize:30}}>🏆</span><div><div style={{fontSize:10,fontWeight:900,color:"#a12b40"}}>TOP 1 – UTBK MASTER RACE</div><strong style={{fontSize:15,color:"#7f2939"}}>Makan Siang Eksklusif</strong></div></div><p style={{...muted,marginTop:10}}>Pemberian reward dilakukan setelah proses validasi dan penetapan hasil akhir program.</p></section>
    <section style={panel}><h2 style={h2}>10. Prinsip dan Ketentuan Umum</h2><ol style={{...muted,paddingLeft:20,margin:0}}><li>Setiap peserta wajib mengikuti mekanisme program sesuai penugasan masing-masing.</li><li>Penilaian dilakukan berdasarkan data aktual dan dapat dipertanggungjawabkan.</li><li>Setiap MT bertanggung jawab atas keakuratan laporan dan data yang disampaikan.</li><li>Data yang belum tervalidasi tidak dapat dijadikan dasar penilaian.</li><li>Program mengedepankan kompetisi sehat, kolaborasi, dan peningkatan kualitas pembelajaran.</li><li>Hal-hal yang belum diatur dalam dokumen ini akan ditetapkan lebih lanjut oleh pengelola program.</li></ol></section>
    <div style={{textAlign:"center",padding:"12px 8px 4px"}}><div style={{fontSize:12,fontWeight:900,letterSpacing:".12em",color:"#d93650"}}>UTBK MASTER RACE 2027</div><div style={{fontSize:11,fontStyle:"italic",color:"#64748b",marginTop:5}}>Race for Growth. Compete with Purpose. Teach for Impact.</div></div>
   </section>}
   {menu==="disputes"&&<section style={panel}><h2 style={h2}>Race Appeal · Pengajuan Keberatan</h2><p style={muted}>Laporkan jika data TO, drill, atau administrasi sesi yang memengaruhi penilaianmu tidak sesuai. Sertakan detail agar mudah diverifikasi.</p><form onSubmit={submitDispute} style={{display:"grid",gap:12,maxWidth:720}}><label style={label}>Jenis data<select value={dataType} onChange={e=>setDataType(e.target.value)} style={input}><option value="TO_RESULT">Hasil TO</option><option value="DRILL">Pengerjaan drill</option><option value="SESSION_ADMIN">Kelengkapan sesi</option><option value="SCORING">Perhitungan skor</option><option value="OTHER">Lainnya</option></select></label>{dataType==="OTHER"&&<label style={label}>Jenis / detail data yang ingin dipersoalkan<input required value={otherDetail} onChange={e=>setOtherDetail(e.target.value)} placeholder="Tuliskan jenis data atau hal yang ingin dilaporkan..." style={input}/></label>}<label style={label}>Episode / tanggal terkait<input value={episode} onChange={e=>setEpisode(e.target.value)} placeholder="Contoh: Premium #12 / 19 Desember" style={input}/></label><label style={label}>Jelaskan keberatanmu<textarea required minLength={10} maxLength={3000} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Tuliskan data yang menurutmu keliru dan data yang seharusnya..." style={{...input,minHeight:120,padding:12,resize:"vertical"}}/></label><div style={{display:"grid",gap:7}}><span style={{fontSize:11,fontWeight:800,color:"#cbd5e1"}}>Bukti pendukung (opsional)</span><label htmlFor="race-appeal-evidence" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",gap:8,width:"fit-content",padding:"11px 15px",border:"1px dashed #64748b",borderRadius:9,color:"#dbeafe",fontSize:12,fontWeight:800,cursor:"pointer",background:"#111d30"}}>↑ Unggah Bukti</label><input id="race-appeal-evidence" type="file" style={{display:"none"}} onChange={e=>setEvidenceFile(e.target.files?.[0]||null)}/><small style={{fontSize:10,color:"#94a3b8"}}>Semua format file didukung · Maksimal 50 MB.</small>{evidenceFile&&<div style={{display:"flex",alignItems:"center",gap:9,fontSize:11,color:"#dbeafe"}}><span>📎 {evidenceFile.name} · {(evidenceFile.size/1024/1024).toFixed(2)} MB</span><button type="button" onClick={()=>setEvidenceFile(null)} style={{border:0,background:"transparent",color:"#fda4af",cursor:"pointer"}}>Hapus</button></div>}</div><button disabled={sending} style={{background:"#2563eb",color:"#fff",border:0,borderRadius:10,padding:13,fontWeight:800,cursor:"pointer",width:"fit-content"}}>{sending?"Mengirim…":"Kirim Laporan Keberatan"}</button>{message&&<p style={{fontSize:12,color:message.startsWith("Gagal")?"#b91c1c":"#15803d"}}>{message}</p>}</form></section>}
   {menu==="history"&&<section className="appeal-history-panel"><div className="appeal-history-head"><div><h2>Riwayat Pengajuan Keberatan</h2><p>Daftar pengajuan keberatan yang telah kamu buat.</p></div><div className="appeal-history-art" aria-hidden="true"><span>▱</span><strong>☑</strong><i>⚑</i></div></div>{historyLoading?<p style={muted}>Memuat riwayat…</p>:<div className="appeal-table-wrap">{!disputes.length&&<div className="appeal-demo-label">CONTOH TAMPILAN · DATA ILUSTRASI</div>}<table className="appeal-table"><thead><tr><th>#</th><th>Tanggal Pengajuan</th><th>Jenis Data</th><th>Detail Keberatan</th><th>Status</th><th>Update Terakhir</th><th>Aksi</th></tr></thead><tbody>{(disputes.length?disputes:[{id:"demo-1",data_type:"TO_RESULT",created_at:"2026-12-24T10:24:00+07:00",updated_at:"2026-12-24T11:02:00+07:00",description:"Nilai PK siswa belum terinput pada TO Premium #11.",status:"IN_REVIEW",episode_label:"Premium #11"},{id:"demo-2",data_type:"SESSION_ADMIN",created_at:"2026-12-20T16:37:00+07:00",updated_at:"2026-12-21T09:15:00+07:00",description:"Sesi KBM tgl 19/12 tercatat belum lengkap.",status:"RESOLVED",episode_label:"19 Desember 2026"},{id:"demo-3",data_type:"DRILL",created_at:"2026-12-18T14:08:00+07:00",updated_at:"2026-12-19T10:27:00+07:00",description:"Persentase drill kelas 12 CHAMP R4.01 belum sesuai.",status:"REJECTED",episode_label:"12 CHAMP R4.01"}]).map((d,i)=>{const kind:Record<string,string>={TO_RESULT:"Hasil TO",DRILL:"Pengerjaan drill",SESSION_ADMIN:"Kelengkapan sesi",SCORING:"Perhitungan skor",OTHER:"Lainnya"};const status=String(d.status||"SUBMITTED").toUpperCase();const statusLabel:Record<string,string>={SUBMITTED:"Diajukan",IN_REVIEW:"Dalam Proses",PROCESSING:"Dalam Proses",RESOLVED:"Selesai",REJECTED:"Ditolak",APPROVED:"Disetujui"};const statusClass=["RESOLVED","APPROVED"].includes(status)?"done":["REJECTED"].includes(status)?"rejected":["IN_REVIEW","PROCESSING"].includes(status)?"progress":"submitted";return <tr key={d.id}><td>{i+1}</td><td>{new Date(d.created_at).toLocaleString("id-ID",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})}</td><td><span className="appeal-kind">{kind[d.data_type]||d.data_type}</span></td><td className="appeal-detail">{d.description}</td><td><span className={"appeal-status "+statusClass}>{statusLabel[status]||status}</span></td><td>{new Date(d.updated_at||d.reviewed_at||d.created_at).toLocaleString("id-ID",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})}</td><td><button type="button" className="appeal-view" title="Lihat detail" onClick={()=>setSelectedDispute(d)}>◉</button></td></tr>})}</tbody></table></div>}</section>}{selectedDispute&&<div className="appeal-modal-backdrop" role="presentation" onClick={()=>setSelectedDispute(null)}><section className="appeal-modal" role="dialog" aria-modal="true" aria-label="Detail keberatan" onClick={e=>e.stopPropagation()}><button className="appeal-modal-close" onClick={()=>setSelectedDispute(null)}>×</button><h2>Detail Pengajuan Keberatan</h2><p><b>Jenis data:</b> {selectedDispute.data_type}</p><p><b>Episode / tanggal:</b> {selectedDispute.episode_label||"—"}</p><p><b>Uraian:</b></p><div className="appeal-modal-description">{selectedDispute.description}</div><p><b>Status:</b> {selectedDispute.status}</p>{selectedDispute.admin_response&&<><p><b>Respons admin:</b></p><div className="appeal-modal-description">{selectedDispute.admin_response}</div></>}<button className="appeal-modal-done" onClick={()=>setSelectedDispute(null)}>Tutup</button></section></div>}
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





    .my-race-page .rider-dev-recommend{grid-template-columns:1.2fr repeat(3,1fr);background:#f1f5fc;color:#17243a}
    .my-race-page .rider-rec-intro{color:#17243a;opacity:1}.my-race-page .rider-rec-intro p{color:#43536b;font-weight:600}
    .my-race-page .rider-dev-grid{grid-template-columns:1fr}.my-race-page .rider-score-summary{max-width:100%;grid-template-columns:220px 1fr}
    .my-race-page .rider-student-improvements{display:grid;gap:12px}.my-race-page .rider-student-head{display:flex;align-items:center;justify-content:space-between;gap:12px}.my-race-page .rider-student-head span{font-size:9px;letter-spacing:.14em;color:#91b5e6;font-weight:900}.my-race-page .rider-student-head h3{font-size:18px;margin:4px 0}.my-race-page .rider-student-head p{font-size:11px;color:#a9bad0;margin:0}.my-race-page .rider-student-head>b{font-size:9px;color:#dbeafe;background:#263d5c;padding:7px 10px;border-radius:99px;white-space:nowrap}
    .my-race-page .rider-student-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.my-race-page .rider-student-card{background:#f4f7fc;color:#17243a;border:1px solid #cbd8e8;border-radius:13px;padding:14px;display:grid;align-content:start;gap:11px;min-width:0}.my-race-page .rider-student-top{display:flex;align-items:center;gap:9px;flex-wrap:wrap}.my-race-page .rider-student-avatar{width:34px;height:34px;border-radius:10px;background:#dbeafe;color:#1d4ed8;display:grid;place-items:center;font-weight:900}.my-race-page .rider-student-top>div:nth-child(2){display:grid;gap:2px}.my-race-page .rider-student-top small{font-size:9px;color:#64748b}.my-race-page .rider-student-subtest{font-size:9px;font-weight:800;color:#1e40af;background:#dbeafe;border-radius:99px;padding:5px 8px;margin-left:auto}.my-race-page .rider-student-issue,.my-race-page .rider-student-actions{border-top:1px solid #dbe4ef;padding-top:9px}.my-race-page .rider-student-issue>b,.my-race-page .rider-student-actions>b,.my-race-page .rider-student-target>b{font-size:10px;color:#334155}.my-race-page .rider-student-issue p{font-size:11px;line-height:1.5;margin:4px 0 0;color:#475569}.my-race-page .rider-student-actions ol{padding-left:17px;margin:6px 0 0;display:grid;gap:5px}.my-race-page .rider-student-actions li{font-size:10px;line-height:1.5;color:#334155}.my-race-page .rider-student-target{display:grid;gap:4px;background:#e8f1ff;border:1px solid #c7dcff;border-radius:9px;padding:9px}.my-race-page .rider-student-target span{font-size:10px;line-height:1.45;color:#1e40af;font-weight:700}
    @media(max-width:900px){.my-race-page .rider-student-list{grid-template-columns:1fr 1fr}.my-race-page .rider-dev-recommend{grid-template-columns:1fr 1fr}}
    @media(max-width:600px){.my-race-page .rider-student-list{grid-template-columns:1fr}.my-race-page .rider-dev-recommend{grid-template-columns:1fr}.my-race-page .rider-score-summary{grid-template-columns:1fr}.my-race-page .rider-student-head{align-items:flex-start;flex-direction:column}}


    .my-race-page .rider-suggestion-note{margin-top:10px;padding:10px 13px;border:1px solid #a83d55;border-left:4px solid #fb526d;border-radius:9px;background:linear-gradient(110deg,#321b2a,#1b2235);color:#f8dce3;font-size:11px;line-height:1.6;max-width:760px}
    .my-race-page .rider-suggestion-note b{color:#ff91a4}
    .my-race-page .rider-dev-title>div:first-child{min-width:0;flex:1}
    .my-race-page .rider-rec-card{opacity:1!important}
    .my-race-page .rider-rec-card b,.my-race-page .rider-rec-card p{opacity:1!important}
    .my-race-page .rider-student-card,.my-race-page .rider-student-card *{opacity:1}
    .my-race-page .rider-student-target{background:#eaf2ff!important}
    .my-race-page .rider-student-target>b,.my-race-page .rider-student-target span{color:#123d7a!important}
    /* Compact Rider Development layout: remove unused horizontal and vertical space */
    .my-race-page .rider-dev-grid{display:grid!important;grid-template-columns:minmax(0,1fr)!important;width:100%!important;margin:0!important;gap:10px!important}
    .my-race-page .rider-score-summary{width:100%!important;max-width:none!important;grid-column:1/-1!important;grid-template-columns:150px minmax(0,1fr)!important;margin:0!important;padding:14px 16px!important}
    .my-race-page .rider-student-improvements{margin-top:0!important;padding:14px!important;gap:10px!important}
    .my-race-page .rider-student-head{margin:0!important;gap:10px!important}
    .my-race-page .rider-suggestion-note{margin-top:7px!important;margin-bottom:0!important;max-width:none!important}
    .my-race-page .rider-student-list{margin:0!important;gap:10px!important}
    .my-race-page .rider-student-card{padding:12px!important;gap:9px!important}
    .my-race-page .rider-dev-recommend{margin-bottom:0!important}
    @media(max-width:700px){.my-race-page .rider-score-summary{grid-template-columns:100px minmax(0,1fr)!important;padding:12px!important}.my-race-page .rider-student-improvements{padding:12px!important}}
    /* Force readable contrast for Rider Development recommendation cards */
    .my-race-page .rider-dev-recommend .rider-rec-card{background:#101d32!important;color:#f8fafc!important;opacity:1!important;filter:none!important;mix-blend-mode:normal!important}
    .my-race-page .rider-dev-recommend .rider-rec-card *{opacity:1!important;filter:none!important;text-shadow:none!important}
    .my-race-page .rider-dev-recommend .rider-rec-card b{display:block!important;color:#ffffff!important;-webkit-text-fill-color:#ffffff!important;font-weight:800!important}
    .my-race-page .rider-dev-recommend .rider-rec-card p{display:block!important;color:#e2eaf4!important;-webkit-text-fill-color:#e2eaf4!important;font-weight:500!important}
    .my-race-page .rider-dev-recommend .rider-rec-card>span{color:#ffffff!important}
    /* Rider Development readability pass */
    .my-race-page .rider-dev-recommend{grid-template-columns:1.15fr repeat(3,minmax(0,1fr));gap:12px;padding:14px;background:#f1f5fc}
    .my-race-page .rider-rec-intro{color:#102039;opacity:1}
    .my-race-page .rider-rec-intro p{color:#334155;font-size:12px;line-height:1.55;font-weight:600}
    .my-race-page .rider-rec-card{padding:14px;background:#101d32;color:#f8fafc;border-color:#435a78;min-height:112px}
    .my-race-page .rider-rec-card b{color:#fff;font-size:13px;line-height:1.35}
    .my-race-page .rider-rec-card p{color:#d2deed;font-size:11px;line-height:1.55}
    .my-race-page .rider-dev-grid{grid-template-columns:minmax(0,1fr)}
    .my-race-page .rider-score-summary{width:100%;max-width:none;grid-template-columns:170px minmax(0,1fr);padding:18px}
    .my-race-page .rider-score-summary h3{font-size:16px;color:#fff}
    .my-race-page .rider-score-number{width:112px;height:112px}
    .my-race-page .rider-score-legend p{font-size:13px;color:#dce7f5;margin:9px 0}
    .my-race-page .rider-score-legend b{font-size:13px;color:#fff}
    .my-race-page .rider-student-list{grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
    .my-race-page .rider-student-card{background:#101d32;color:#f8fafc;border:1px solid #405777;padding:17px;gap:13px;box-shadow:0 8px 22px rgba(0,0,0,.16)}
    .my-race-page .rider-student-top b{font-size:15px;color:#fff}
    .my-race-page .rider-student-top small{font-size:11px;color:#c1d0e2}
    .my-race-page .rider-student-subtest{font-size:10px;color:#102b52;background:#dbeafe}
    .my-race-page .rider-student-issue,.my-race-page .rider-student-actions{border-top:1px solid #526781;padding-top:11px}
    .my-race-page .rider-student-issue>b,.my-race-page .rider-student-actions>b{font-size:12px;color:#fff}
    .my-race-page .rider-student-issue p{font-size:12px;line-height:1.6;color:#e2eaf4}
    .my-race-page .rider-student-actions ol{padding-left:20px;gap:7px}
    .my-race-page .rider-student-actions li{font-size:12px;line-height:1.55;color:#e2eaf4}
    .my-race-page .rider-student-target{background:#eaf2ff;border-color:#bfd5fa;padding:12px}
    .my-race-page .rider-student-target>b{font-size:11px;color:#17365f}
    .my-race-page .rider-student-target span{font-size:12px;line-height:1.5;color:#123d7a;font-weight:800}
    .my-race-page .rider-student-head h3{font-size:21px;color:#fff}
    .my-race-page .rider-student-head p{font-size:12px;color:#d0dced}
    @media(max-width:900px){.my-race-page .rider-student-list{grid-template-columns:1fr 1fr}.my-race-page .rider-dev-recommend{grid-template-columns:1fr 1fr}.my-race-page .rider-score-summary{grid-template-columns:140px 1fr}}
    @media(max-width:600px){.my-race-page .rider-student-list{grid-template-columns:1fr}.my-race-page .rider-dev-recommend{grid-template-columns:1fr}.my-race-page .rider-score-summary{grid-template-columns:1fr}.my-race-page .rider-score-legend p{font-size:12px}}



    .my-race-page .championship-period-bar{display:flex;align-items:center;justify-content:space-between;gap:14px;margin:18px 0 8px;padding:12px 14px;background:#182b45;border:1px solid #3b5575;border-radius:12px}.my-race-page .championship-period-bar>div{display:grid;gap:3px}.my-race-page .championship-period-bar b{font-size:12px;color:#f8fafc}.my-race-page .championship-period-bar small{font-size:10px;color:#b9cce3}.my-race-page .championship-period-bar select{min-width:220px;padding:10px 12px;border-radius:9px;border:1px solid #607895;background:#f8fafc;color:#142238;font-size:12px;font-weight:800}.my-race-page .championship-period-caption{font-size:9px;letter-spacing:.13em;color:#9fc4f5;font-weight:900;text-align:center;margin:12px 0 -10px}
    @media(max-width:600px){.my-race-page .championship-period-bar{align-items:stretch;flex-direction:column}.my-race-page .championship-period-bar select{width:100%;min-width:0}}

    .my-race-page .championship-demo{position:relative;overflow:hidden;padding:22px;border:1px solid #304966;border-radius:18px;background:radial-gradient(ellipse at 72% 100%,#3a2046 0,transparent 42%),linear-gradient(135deg,#101d32,#0a1425);color:#f8fafc}
    .my-race-page .championship-demo-head{display:flex;align-items:center;justify-content:space-between;gap:14px;position:relative;z-index:1}.my-race-page .championship-demo-head span{font-size:9px;letter-spacing:.15em;font-weight:900;color:#9dbce9}.my-race-page .championship-demo-head h2{font-size:24px;margin:5px 0}.my-race-page .championship-demo-head p{font-size:12px;color:#c4d2e4;margin:0;max-width:560px;line-height:1.5}.my-race-page .championship-flag{font-size:34px;white-space:nowrap}
    .my-race-page .championship-podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end;gap:14px;max-width:850px;margin:26px auto 10px}.my-race-page .champion-card{position:relative;min-width:0;display:flex;flex-direction:column;align-items:center;text-align:center;padding:16px 10px 18px;border:1px solid #536985;border-radius:15px 15px 8px 8px;background:linear-gradient(180deg,#263b59,#142238);box-shadow:0 12px 26px #0005}.my-race-page .champion-card.gold{order:2;min-height:245px;background:linear-gradient(180deg,#6c4c16,#24243c);border-color:#e8b84c;box-shadow:0 0 25px #e8b84c30}.my-race-page .champion-card.silver{order:1;min-height:205px}.my-race-page .champion-card.bronze{order:3;min-height:185px;background:linear-gradient(180deg,#623b2d,#20243b);border-color:#bd805a}
    .my-race-page .champion-rank{font-size:15px;color:#f8d77b}.my-race-page .champion-avatar{width:76px;height:76px;border-radius:50%;display:grid;place-items:center;font-size:42px;margin:10px 0;background:linear-gradient(145deg,#dbeafe,#8ba7c8);border:3px solid #fff8}.my-race-page .champion-card.gold .champion-avatar{width:88px;height:88px;background:linear-gradient(145deg,#ffe7a3,#c68a27)}.my-race-page .champion-name{font-size:14px;color:#fff;line-height:1.3}.my-race-page .champion-points{font-size:17px;color:#ffdc7a;margin:8px 0 5px}.my-race-page .champion-card small{font-size:8px;letter-spacing:.12em;color:#bdcde2;font-weight:900}.my-race-page .championship-demo-note{margin-top:16px;text-align:right;color:#9fb2cb;font-size:9px;letter-spacing:.06em;font-weight:800}

    /* Soft neutral palette for illustrative recommendation cards */
    .my-race-page .rider-dev-recommend{background:#f4f6f8!important;border:1px solid #e7ebef!important}
    .my-race-page .rider-rec-card{background:#f7f8fa!important;border:1px solid #e3e7ec!important;color:#344054!important;box-shadow:none!important}
    .my-race-page .rider-rec-card b{color:#344054!important}
    .my-race-page .rider-rec-card p{color:#667085!important}
    .my-race-page .rider-rec-card span{filter:saturate(.65)}
    .my-race-page .rider-student-card{background:#fbfcfd!important;color:#344054!important}
    .my-race-page .rider-student-card b{color:#344054!important}
    .my-race-page .rider-student-card p,.my-race-page .rider-student-card li{color:#667085!important}
    .my-race-page .rider-student-target{background:#f0f3f7!important}
    .my-race-page .rider-student-target span{color:#52677f!important}
    .my-race-page .race-drill-kpis article.achieved{background:#f1f6f2!important;border:1px solid #dce9df!important;color:#426653!important}
    .my-race-page .race-drill-kpis article.not-achieved{background:#f8f2f2!important;border:1px solid #eedfe1!important;color:#805b62!important}
    .my-race-page .race-drill-kpis article.target{background:#f4f2f8!important;border:1px solid #e6e1ef!important;color:#685d7e!important}
    .my-race-page .race-drill-kpis article.achieved small{color:#688171!important}
    .my-race-page .race-drill-kpis article.not-achieved small{color:#96747a!important}
    .my-race-page .race-drill-kpis article.target small{color:#81768f!important}
    .my-race-page .race-drill-kpis article.achieved strong{color:#56836a!important}
    .my-race-page .race-drill-kpis article.not-achieved strong{color:#a66d77!important}
    .my-race-page .race-drill-kpis article.target strong{color:#82729e!important}
    .my-race-page .race-drill-kpis article.achieved>span{background:#e2eee5!important;color:#56836a!important}
    .my-race-page .race-drill-kpis article.not-achieved>span{background:#f1e5e7!important;color:#a66d77!important}
    .my-race-page .race-drill-kpis article.target>span{background:#ebe7f2!important;color:#82729e!important}

    @media(max-width:650px){.my-race-page .championship-demo{padding:15px}.my-race-page .championship-demo-head h2{font-size:20px}.my-race-page .championship-flag{font-size:25px}.my-race-page .championship-podium{gap:7px;margin-top:20px}.my-race-page .champion-card{padding:12px 5px}.my-race-page .champion-card.gold{min-height:210px}.my-race-page .champion-card.silver{min-height:180px}.my-race-page .champion-card.bronze{min-height:165px}.my-race-page .champion-avatar{width:54px;height:54px;font-size:30px}.my-race-page .champion-card.gold .champion-avatar{width:62px;height:62px}.my-race-page .champion-name{font-size:11px}.my-race-page .champion-points{font-size:13px}.my-race-page .championship-demo-note{font-size:8px;line-height:1.5}}

    .my-race-page .rider-dev-demo{display:grid;gap:16px;background:linear-gradient(145deg,#0e1b30,#101d32);border:1px solid #304661;border-radius:20px;padding:20px}
    .my-race-page .rider-dev-title{display:flex;justify-content:space-between;align-items:center;gap:16px}.my-race-page .rider-dev-title span{font-size:9px;letter-spacing:.16em;color:#93b4df;font-weight:900}.my-race-page .rider-dev-title h2{font-size:25px;margin:5px 0}.my-race-page .rider-dev-title p,.my-race-page .rider-dev-card>p{font-size:11px;color:#a9bad0;margin:0}.my-race-page .rider-helmet{font-size:44px}
    .my-race-page .rider-dev-recommend{display:grid;grid-template-columns:1.35fr repeat(3,1fr);gap:10px;background:#f1f5fc;color:#17243a;padding:12px;border-radius:14px}.my-race-page .rider-rec-intro,.my-race-page .rider-rec-card{padding:10px;display:flex;flex-direction:column;justify-content:center;gap:6px}.my-race-page .rider-rec-intro{flex-direction:row;align-items:center;border-right:1px solid #cbd5e1}.my-race-page .rider-rec-intro>span{font-size:30px}.my-race-page .rider-rec-intro p,.my-race-page .rider-rec-card p{font-size:10px;line-height:1.5;color:#53647d;margin:0}.my-race-page .rider-rec-card{background:#fff;border:1px solid #dbe4f0;border-radius:11px;box-shadow:0 4px 12px #0f172a0c}.my-race-page .rider-rec-card>span{font-size:20px}.my-race-page .rider-rec-card b,.my-race-page .rider-rec-intro b{font-size:12px}
    .my-race-page .rider-dev-recommend{color:#17243a!important}.my-race-page .rider-rec-intro{background:#fff!important;color:#17243a!important}.my-race-page .rider-rec-intro b{color:#17243a!important;font-weight:850!important}.my-race-page .rider-rec-intro p{color:#475569!important;font-weight:500!important}.my-race-page .rider-rec-card{color:#17243a!important}.my-race-page .rider-rec-card b{color:#17243a!important}.my-race-page .rider-rec-card p{color:#475569!important}.my-race-page .rider-demo-note{color:#b8c8dc!important}
    .my-race-page .rider-dev-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.my-race-page .rider-dev-card{background:#101d32;border:1px solid #304966;border-radius:14px;padding:15px;min-width:0}.my-race-page .rider-dev-card h3{font-size:14px;margin:0 0 12px}.my-race-page .rider-score-summary{display:grid;grid-template-columns:1fr 1.4fr;align-items:center}.my-race-page .rider-score-summary h3{grid-column:1/-1}.my-race-page .rider-score-number{width:100px;height:100px;border:10px solid #ef476f;border-right-color:#40516b;border-bottom-color:#40516b;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center}.my-race-page .rider-score-number strong{font-size:28px}.my-race-page .rider-score-number span{font-size:10px;color:#9fb2cb}.my-race-page .rider-score-legend p{display:flex;justify-content:space-between;gap:8px;font-size:11px;color:#cbd5e1}.my-race-page .rider-score-legend b{color:#fff;white-space:nowrap}.my-race-page .rider-trend{height:150px;display:flex;align-items:end;justify-content:space-around;border-bottom:1px solid #50617a;background:repeating-linear-gradient(to bottom,transparent 0 28px,#293b54 29px 30px);padding:8px}.my-race-page .rider-trend>div{display:flex;flex-direction:column;align-items:center;gap:5px}.my-race-page .rider-trend b{font-size:10px;background:#344965;border-radius:5px;padding:2px 5px}.my-race-page .rider-trend i{display:block;width:20px;background:linear-gradient(#fb7185,#be3454);border-radius:5px 5px 0 0}.my-race-page .rider-trend small{font-size:10px;color:#b9c7d9}
    .my-race-page .rider-components{display:grid;gap:12px}.my-race-page .rider-component-row{display:grid;grid-template-columns:180px 1fr 130px;gap:12px;align-items:center;font-size:11px}.my-race-page .rider-component-row>div{height:10px;background:#34445d;border-radius:99px;overflow:hidden}.my-race-page .rider-component-row i{display:block;height:100%;border-radius:99px}.my-race-page .rider-component-row strong{text-align:right;white-space:nowrap}.my-race-page .rider-demo-note{color:#91a5bf;font-size:9px;letter-spacing:.1em;text-align:right;font-weight:900}
    @media(max-width:760px){.my-race-page .rider-dev-recommend{grid-template-columns:1fr 1fr}.my-race-page .rider-rec-intro{grid-column:1/-1;border-right:0;border-bottom:1px solid #cbd5e1}.my-race-page .rider-dev-grid{grid-template-columns:1fr}.my-race-page .rider-component-row{grid-template-columns:1fr;gap:5px}.my-race-page .rider-component-row strong{text-align:left}}

    .my-race-page .appeal-modal-backdrop{position:fixed;inset:0;z-index:1000;background:rgba(2,6,23,.78);display:grid;place-items:center;padding:18px}
    .my-race-page .appeal-modal{position:relative;width:min(620px,100%);max-height:85vh;overflow:auto;background:#111e33;border:1px solid #405779;border-radius:18px;padding:24px;color:#e5edf8;box-shadow:0 24px 80px rgba(0,0,0,.5)}
    .my-race-page .appeal-modal h2{font-size:19px;margin:0 0 18px}
    .my-race-page .appeal-modal p{font-size:12px;color:#b8c8dc;line-height:1.5}
    .my-race-page .appeal-modal-description{white-space:pre-wrap;background:#172943!important;color:#f8fafc!important;border:1px solid #496486;border-radius:10px;padding:14px;font-size:13px;line-height:1.7;font-weight:500;overflow-wrap:anywhere;text-shadow:none!important}
    .my-race-page .appeal-modal-close{position:absolute;right:14px;top:10px;background:transparent;border:0;color:#cbd5e1;font-size:25px;cursor:pointer}
    .my-race-page .appeal-modal-done{margin-top:16px;background:#263b5b;border:1px solid #405779;color:#fff;border-radius:9px;padding:9px 16px;font-weight:800;cursor:pointer}

    .my-race-page .appeal-history-panel{background:linear-gradient(145deg,#101c31,#0d182b);border:1px solid #2b405d;border-radius:22px;padding:22px;box-shadow:0 16px 36px rgba(0,0,0,.2);min-width:0}
    .my-race-page .appeal-history-head{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:18px;min-height:76px}
    .my-race-page .appeal-history-head h2{font-size:22px;letter-spacing:-.03em;color:#f8fafc;margin:0 0 8px}
    .my-race-page .appeal-history-head p{font-size:12px;color:#9aabc0;margin:0}
    .my-race-page .appeal-history-art{height:82px;min-width:230px;display:flex;align-items:center;justify-content:center;gap:12px;color:#a5b4fc;background:radial-gradient(ellipse at 70% 40%,rgba(190,24,93,.18),transparent 65%)}
    .my-race-page .appeal-history-art span{font-size:56px;line-height:1;transform:rotate(-8deg);color:#818cf8;text-shadow:0 8px 20px #000}
    .my-race-page .appeal-history-art strong{font-size:48px;color:#f8fafc;background:#263451;border:3px solid #a5b4fc;border-radius:8px;padding:5px 12px;transform:rotate(5deg)}
    .my-race-page .appeal-history-art i{font-style:normal;font-size:38px;color:#c4b5fd}
    .my-race-page .appeal-demo-label{padding:8px 14px;background:#192941;color:#93a9c7;font-size:9px;font-weight:900;letter-spacing:.14em;border-bottom:1px solid #30445f}\n    .my-race-page .appeal-table-wrap{overflow-x:auto;border:1px solid #30445f;border-radius:16px}
    .my-race-page .appeal-table{width:100%;border-collapse:separate;border-spacing:0;min-width:920px;font-size:12px;text-align:left}
    .my-race-page .appeal-table th{background:#17243a;color:#a9c5e8;padding:13px 14px;font-size:11px;white-space:nowrap;border-bottom:1px solid #344967}
    .my-race-page .appeal-table td{padding:12px 14px;color:#e5edf8;border-bottom:1px solid #263750;vertical-align:middle}
    .my-race-page .appeal-table tbody tr:last-child td{border-bottom:0}
    .my-race-page .appeal-table tbody tr:hover{background:rgba(59,130,246,.06)}
    .my-race-page .appeal-kind{display:inline-flex;align-items:center;white-space:nowrap;background:#273653;color:#dbeafe;border-radius:10px;padding:7px 10px;font-weight:800}
    .my-race-page .appeal-detail{min-width:220px;max-width:350px;line-height:1.5}
    .my-race-page .appeal-status{display:inline-flex;align-items:center;white-space:nowrap;border-radius:99px;padding:7px 10px;font-weight:850;font-size:11px}
    .my-race-page .appeal-status:before{content:"";width:7px;height:7px;border-radius:50%;margin-right:7px;background:currentColor}
    .my-race-page .appeal-status.submitted{color:#93c5fd;background:#1e3a5f}
    .my-race-page .appeal-status.progress{color:#fbbf24;background:#493718}
    .my-race-page .appeal-status.done{color:#6ee7b7;background:#064e3b}
    .my-race-page .appeal-status.rejected{color:#fda4af;background:#57202c}
    .my-race-page .appeal-view{border:1px solid #344967;background:#253653;color:#dbeafe;border-radius:9px;padding:7px 11px;cursor:pointer;font-size:16px}
    .my-race-page .appeal-empty{padding:32px 16px;text-align:center;color:#a9b8cb}
    .my-race-page .appeal-empty-icon{font-size:36px;color:#fb7185;margin-bottom:8px}
    .my-race-page .appeal-empty b{display:block;color:#e5edf8;font-size:14px}
    .my-race-page .appeal-empty p{font-size:12px}
    .my-race-page .appeal-empty button{border:1px solid #405779;background:#1b2d49;color:#dbeafe;border-radius:9px;padding:9px 13px;font-weight:800;cursor:pointer}
    @media(max-width:650px){.my-race-page .appeal-history-panel{padding:15px}.my-race-page .appeal-history-head{min-height:unset}.my-race-page .appeal-history-head h2{font-size:18px}.my-race-page .appeal-history-art{min-width:90px;transform:scale(.75);transform-origin:right center}.my-race-page .appeal-table{min-width:900px}}

    .my-race-page .race-drill-panel{display:grid;gap:16px}
    .my-race-page .race-drill-head{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
    .my-race-page .race-drill-head .race-panel-title{margin:0}
    .my-race-page .race-drill-filters{display:flex;gap:10px;flex-wrap:wrap}
    .my-race-page .race-drill-filters label{display:grid;gap:5px;font-size:10px;color:#a9bad0;font-weight:800}
    .my-race-page .race-drill-filters select{min-width:145px;padding:10px 12px;border:1px solid #354a66;border-radius:9px;background:#0a1423;color:#e5edf8;font:inherit;font-size:11px}
    .my-race-page .race-drill-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
    .my-race-page .race-drill-kpis article{display:flex;align-items:center;gap:13px;padding:14px!important;border:1px solid #2b405d!important;border-radius:13px!important;background:linear-gradient(140deg,#172a43,#102036)!important;min-width:0}
    .my-race-page .race-drill-kpis article:before{display:none}
    .my-race-page .race-drill-kpis article>span{display:grid;place-items:center;width:48px;height:48px;flex:0 0 48px;border-radius:13px;background:#27466c;color:#93c5fd;font-size:25px;font-weight:900}
    .my-race-page .race-drill-kpis article div{display:grid;gap:3px;min-width:0}
    .my-race-page .race-drill-kpis small{font-size:10px;color:#c4d1e1!important;font-weight:800}
    .my-race-page .race-drill-kpis small em{display:block;font-style:normal;font-size:9px;color:#8194ac!important;font-weight:500}
    .my-race-page .race-drill-kpis strong{font-size:28px!important;line-height:1.1;color:#f8fafc!important}
    .my-race-page .race-drill-kpis article.achieved{background:linear-gradient(140deg,#102f32,#10252e)!important;border-color:#245b53!important}
    .my-race-page .race-drill-kpis article.achieved>span{background:#145343;color:#6ee7a0}
    .my-race-page .race-drill-kpis article.achieved strong{color:#6ee7a0!important}
    .my-race-page .race-drill-kpis article.not-achieved{background:linear-gradient(140deg,#302033,#202033)!important;border-color:#56364d!important}
    .my-race-page .race-drill-kpis article.not-achieved>span{background:#592b40;color:#fb7185}
    .my-race-page .race-drill-kpis article.not-achieved strong{color:#fb7185!important}
    .my-race-page .race-drill-kpis article.target{background:linear-gradient(140deg,#292343,#1b203c)!important;border-color:#443b69!important}
    .my-race-page .race-drill-kpis article.target>span{background:#443267;color:#d8b4fe}
    .my-race-page .race-drill-table-wrap{overflow:auto;border:1px solid #263951;border-radius:11px}
    .my-race-page .race-drill-table{width:100%;border-collapse:collapse;min-width:720px;font-size:11px}
    .my-race-page .race-drill-table th{padding:12px 11px;text-align:left;background:#1b2b42;color:#dbeafe;font-size:10px;white-space:nowrap}
    .my-race-page .race-drill-table td{padding:10px 11px;border-top:1px solid #263951;color:#e5edf8;white-space:nowrap}
    .my-race-page .race-drill-table tbody tr:nth-child(even){background:#122238}
    .my-race-page .race-drill-table tbody tr:hover{background:#1a2c45}
    .my-race-page .race-drill-status{display:inline-flex;padding:5px 9px;border-radius:99px;font-size:10px;font-weight:850}
    .my-race-page .race-drill-status.done{background:#075b3d;color:#86efac;border:1px solid #16845a}
    .my-race-page .race-drill-status.miss{background:#64263a;color:#fecdd3;border:1px solid #a43b55}
    .my-race-page .race-drill-pagination{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;color:#a9bad0;font-size:10px}
    .my-race-page .race-drill-pagination>div{display:flex;align-items:center;gap:8px}
    .my-race-page .race-drill-pagination button{width:32px;height:32px;border:1px solid #354a66;border-radius:8px;background:#101e32;color:#e5edf8;font-size:20px;cursor:pointer}
    .my-race-page .race-drill-pagination button:disabled{opacity:.35;cursor:not-allowed}
    @media(max-width:850px){.my-race-page .race-drill-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:560px){.my-race-page .race-drill-kpis{grid-template-columns:1fr 1fr}.my-race-page .race-drill-kpis article{padding:10px!important;gap:8px}.my-race-page .race-drill-kpis article>span{width:36px;height:36px;flex-basis:36px;font-size:19px}.my-race-page .race-drill-kpis strong{font-size:22px!important}.my-race-page .race-drill-filters{width:100%}.my-race-page .race-drill-filters label,.my-race-page .race-drill-filters select{flex:1;min-width:0;width:100%}}
    .my-race-page .race-overview{display:grid;gap:14px}
    .my-race-page .race-overview-heading{display:flex;align-items:end;justify-content:space-between;gap:16px;padding:5px 2px 4px}
    .my-race-page .race-eyebrow{font-size:9px;font-weight:900;letter-spacing:.16em;color:#fb7185}
    .my-race-page .race-overview-heading h2{font-size:25px;margin:4px 0;color:#f8fafc;letter-spacing:-.03em}
    .my-race-page .race-overview-heading p{margin:0;color:#9aabc0;font-size:12px}
    .my-race-page .race-live-pill{display:flex;align-items:center;gap:7px;border:1px solid #285b4c;background:#0c2a25;color:#72e0b0;padding:7px 10px;border-radius:99px;font-size:9px;font-weight:900;letter-spacing:.06em}
    .my-race-page .race-live-pill i{width:7px;height:7px;border-radius:50%;background:#39d69b;box-shadow:0 0 10px #39d69b}
    .my-race-page .race-kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
    .my-race-page .race-kpi{display:flex;align-items:center;gap:12px;min-width:0;padding:14px!important;background:linear-gradient(130deg,#101e33,#0c1728)!important;border:1px solid #293d58!important;border-radius:13px!important}
    .my-race-page .race-kpi:before{display:none}
    .my-race-page .race-kpi-icon{display:grid;place-items:center;flex:0 0 42px;width:42px;height:42px;border-radius:50%;background:linear-gradient(145deg,#54202f,#1d2940);border:1px solid #843448;color:#ff6678;font-size:20px}
    .my-race-page .race-kpi div{display:flex;flex-direction:column;gap:3px;min-width:0}
    .my-race-page .race-kpi small{font-size:10px;color:#a7b6ca!important}
    .my-race-page .race-kpi strong{font-size:24px!important;line-height:1.1;color:#fff!important}
    .my-race-page .race-kpi em{font-size:9px;font-style:normal;color:#71849d}
    .my-race-page .race-overview-grid{display:grid;grid-template-columns:1fr 1fr 300px;gap:12px;align-items:stretch}
    .my-race-page .race-panel{padding:17px!important;background:linear-gradient(145deg,#101e32,#0b1728)!important;border:1px solid #263a55!important;border-radius:15px!important;min-width:0}
    .my-race-page .race-panel-title{display:flex;align-items:center;gap:10px;margin-bottom:14px;min-width:0}
    .my-race-page .race-panel-title>span{font-size:22px;color:#fb5267}
    .my-race-page .race-panel-title h3{font-size:14px;margin:0 0 3px;color:#f4f7fb!important}
    .my-race-page .race-panel-title small{font-size:9px;color:#8295ad!important}
    .my-race-page .race-progress-content{display:flex;align-items:center;gap:18px;min-height:150px}
    .my-race-page .race-donut{--progress:0%;width:126px;height:126px;flex:0 0 126px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#fa4059 var(--progress),#293b54 0);position:relative}
    .my-race-page .race-donut:before{content:"";position:absolute;inset:11px;background:#101c2e;border-radius:50%}
    .my-race-page .race-donut>div{position:relative;display:grid;text-align:center;gap:3px}
    .my-race-page .race-donut strong{font-size:26px;color:#fff}
    .my-race-page .race-donut small{font-size:9px;color:#91a4bc}
    .my-race-page .race-progress-list{flex:1;min-width:0;display:grid;gap:13px}
    .my-race-page .race-progress-list>div{display:grid;grid-template-columns:8px minmax(0,1fr) auto;gap:8px;align-items:center;font-size:10px;color:#c5d1df}
    .my-race-page .race-progress-list b{color:#f8fafc;font-size:11px}
    .my-race-page .race-status-dot{width:7px;height:7px;border-radius:50%}
    .my-race-page .race-status-dot.green{background:#34d399}.my-race-page .race-status-dot.blue{background:#60a5fa}.my-race-page .race-status-dot.amber{background:#fbbf24}.my-race-page .race-status-dot.red{background:#fb5267}
    .my-race-page .race-trend-chart{height:170px;position:relative}
    .my-race-page .race-trend-chart svg{width:100%;height:145px;overflow:visible}
    .my-race-page .race-trend-labels{display:flex;justify-content:space-between;gap:4px;overflow:hidden}
    .my-race-page .race-trend-labels span{font-size:8px;color:#8295ad;max-width:70px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .my-race-page .race-trend-foot{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:9px;border-top:1px solid #263951;font-size:9px;color:#8194ac}
    .my-race-page .race-trend-foot b{color:#ff7584;font-size:10px}
    .my-race-page .race-side-stack{display:grid;gap:12px;align-content:start}
    .my-race-page .race-next-card{display:grid;gap:8px;padding:15px;border:1px solid #9b3549;border-radius:12px;background:linear-gradient(115deg,#3a1725,#17233a);position:relative;overflow:hidden}
    .my-race-page .race-next-card:after{content:"";position:absolute;width:120px;height:120px;right:-45px;top:-50px;border:1px solid #a3485b;border-radius:50%;box-shadow:0 0 0 14px #ffffff08,0 0 0 28px #ffffff05}
    .my-race-page .race-next-card small{font-size:8px;letter-spacing:.12em;color:#ff8b98}
    .my-race-page .race-next-card strong{font-size:22px;color:#fff}
    .my-race-page .race-next-card span{font-size:10px;color:#f3c7ce}
    .my-race-page .race-text-action{border:0;background:transparent;color:#fb7185;font-size:10px;font-weight:800;cursor:pointer;padding:7px 0 0}
    .my-race-page .race-announcement-item{display:flex;gap:9px;padding:9px 0;border-top:1px solid #25364d;font-size:10px;line-height:1.5;color:#bac7d7}
    .my-race-page .race-announcement-item i{width:7px;height:7px;flex:0 0 7px;border-radius:50%;background:#fb5267;margin-top:4px}
    .my-race-page .race-activity{grid-column:span 2}
    .my-race-page .race-activity .race-panel-title{margin-bottom:8px}
    .my-race-page .race-activity .race-panel-title .race-text-action{margin-left:auto}
    .my-race-page .race-activity-row{display:grid;grid-template-columns:66px minmax(100px,.8fr) minmax(130px,1.5fr) 70px;align-items:center;gap:10px;padding:11px 0;border-top:1px solid #25364d;font-size:10px;color:#aebed2}
    .my-race-page .race-activity-row b{color:#edf3fa;font-size:10px}
    .my-race-page .race-activity-row time{text-align:right;color:#8194ac;font-size:9px}
    .my-race-page .race-activity-tag{padding:5px 7px;text-align:center;border-radius:6px;background:#48202d;color:#ff8998;font-size:8px;font-weight:900;letter-spacing:.06em}
    .my-race-page .race-subtest-bars{height:180px;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;align-items:end}
    .my-race-page .race-subtest-bar{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:end;gap:6px;min-width:0}
    .my-race-page .race-subtest-bar strong{font-size:11px;color:#f7f9fc}
    .my-race-page .race-bar-track{height:125px;width:min(100%,34px);display:flex;align-items:end;background:#18283d;border-radius:8px 8px 0 0;overflow:hidden}
    .my-race-page .race-bar-track i{display:block;width:100%;border-radius:7px 7px 0 0;background:linear-gradient(180deg,#fb5367,#a91f3c);box-shadow:0 0 16px #fb536733}
    .my-race-page .race-subtest-bar:nth-child(2) .race-bar-track i{background:linear-gradient(180deg,#ffae45,#c76b21)}
    .my-race-page .race-subtest-bar:nth-child(3) .race-bar-track i{background:linear-gradient(180deg,#f9d05b,#b58a26)}
    .my-race-page .race-subtest-bar:nth-child(4) .race-bar-track i{background:linear-gradient(180deg,#35c58a,#167b59)}
    .my-race-page .race-subtest-bar:nth-child(5) .race-bar-track i{background:linear-gradient(180deg,#50a6ff,#2563b8)}
    .my-race-page .race-subtest-bar:nth-child(6) .race-bar-track i{background:linear-gradient(180deg,#a779ff,#7143bd)}
    .my-race-page .race-subtest-bar>b{font-size:10px;color:#e5edf8}
    .my-race-page .race-subtest-bar>small{font-size:8px;color:#8194ac!important}
    .my-race-page .race-empty{font-size:11px;color:#8295ad!important;padding:16px 0}
    @media(max-width:1050px){.my-race-page .race-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}.my-race-page .race-overview-grid{grid-template-columns:1fr 1fr}.my-race-page .race-side-stack{grid-column:span 2;grid-template-columns:1fr 1fr}.my-race-page .race-activity{grid-column:span 1}}
    @media(max-width:680px){.my-race-page .race-overview-heading{align-items:start;flex-direction:column}.my-race-page .race-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.my-race-page .race-overview-grid{grid-template-columns:1fr}.my-race-page .race-side-stack,.my-race-page .race-activity{grid-column:span 1;grid-template-columns:1fr}.my-race-page .race-progress-content{gap:12px}.my-race-page .race-donut{width:100px;height:100px;flex-basis:100px}.my-race-page .race-activity-row{grid-template-columns:55px 1fr auto}.my-race-page .race-activity-row>span:nth-of-type(2){grid-column:2/4}.my-race-page .race-activity-row time{grid-column:3;grid-row:1;text-align:right}.my-race-page .race-subtest-bars{gap:5px}.my-race-page .race-panel{padding:14px!important}}

    .my-race-page .race-performance{display:grid;gap:14px}
    .my-race-page .race-performance-head{display:flex;align-items:end;justify-content:space-between;gap:14px}
    .my-race-page .race-performance-head h2{font-size:25px;margin:4px 0;color:#f8fafc}
    .my-race-page .race-performance-head p{font-size:12px;color:#9aabc0;margin:0}
    .my-race-page .race-data-count{display:grid;text-align:right;gap:2px}
    .my-race-page .race-data-count strong{font-size:27px;color:#fff}
    .my-race-page .race-data-count small{font-size:9px;color:#94a3b8}
    .my-race-page .race-performance-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
    .my-race-page .race-score-card{padding:13px;border-radius:12px;background:linear-gradient(140deg,#13243b,#0d192a);border:1px solid #2b405d;display:grid;gap:4px}
    .my-race-page .race-score-card small{font-size:10px;color:#a9bad0}
    .my-race-page .race-score-card strong{font-size:23px;color:#fff}
    .my-race-page .race-score-card span{font-size:8px;color:#72869f}
    .my-race-page .race-results-filters{display:flex;align-items:end;gap:12px;flex-wrap:wrap;margin:0 0 14px}
    .my-race-page .race-results-filters label{display:grid;gap:5px;font-size:9px;color:#a9bad0;font-weight:800}
    .my-race-page .race-results-filters input,.my-race-page .race-results-filters select{min-width:190px;padding:9px 11px;border-radius:8px;border:1px solid #354a66;background:#0a1423;color:#e5edf8;font:inherit;font-size:11px}
    .my-race-page .race-results-filters>span{margin-left:auto;font-size:10px;color:#8194ac;padding:9px 0}
    .my-race-page .race-results-table-wrap{overflow:auto;border:1px solid #263951;border-radius:10px}
    .my-race-page .race-results-table{border-collapse:collapse;width:100%;min-width:1050px;font-size:10px;text-align:right}
    .my-race-page .race-results-table th{position:sticky;top:0;background:#1b2b42;color:#aebed2;padding:11px 9px;font-size:9px;white-space:nowrap}
    .my-race-page .race-results-table td{padding:10px 9px;border-top:1px solid #25364d;color:#dbe5f0;white-space:nowrap}
    .my-race-page .race-results-table tbody tr:hover{background:#17273c}
    .my-race-page .race-results-table th:first-child,.my-race-page .race-results-table td:first-child{text-align:left;position:sticky;left:0;background:#101e32;z-index:1}
    .my-race-page .race-results-table td:first-child{min-width:190px}
    .my-race-page .race-results-table td:first-child b{display:block;color:#f7f9fc;font-size:10px}
    .my-race-page .race-results-table td:first-child small{display:block;color:#8194ac;font-size:8px;margin-top:4px}
    .my-race-page .race-episode-row{display:grid;grid-template-columns:minmax(150px,1fr) 65px minmax(100px,1.4fr);align-items:center;gap:14px;padding:11px 0;border-top:1px solid #25364d}
    .my-race-page .race-episode-row>div:first-child{display:grid;gap:3px}
    .my-race-page .race-episode-row b{font-size:11px;color:#f4f7fb}
    .my-race-page .race-episode-row small{font-size:9px;color:#8194ac}
    .my-race-page .race-episode-row>strong{font-size:13px;color:#fb7185;text-align:right}
    .my-race-page .race-episode-track{height:8px;border-radius:99px;background:#1d2e45;overflow:hidden}
    .my-race-page .race-episode-track i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#a51e3b,#fb5367)}
    @media(max-width:760px){.my-race-page .race-performance-summary{grid-template-columns:repeat(2,minmax(0,1fr))}.my-race-page .race-performance-head{align-items:start}.my-race-page .race-results-filters{align-items:stretch;flex-direction:column}.my-race-page .race-results-filters input,.my-race-page .race-results-filters select{width:100%}.my-race-page .race-results-filters>span{margin:0}.my-race-page .race-episode-row{grid-template-columns:1fr 55px}.my-race-page .race-episode-track{grid-column:1/3}}
    @media(max-width:900px){.my-race-page .race-tabs{grid-template-columns:repeat(3,minmax(0,1fr))!important}}
    @media(max-width:560px){.my-race-page .race-tabs{grid-template-columns:1fr!important}.my-race-page .race-menu-card{min-height:76px}}
    .my-race-page .race-menu-wrap{margin:8px 0 16px;padding:16px;border:1px solid #263a55;border-radius:17px;background:linear-gradient(145deg,#081321,#050b15);box-shadow:inset 0 1px rgba(255,255,255,.035),0 12px 30px rgba(0,0,0,.16)}
    .my-race-page .race-menu-heading{font-size:14px;font-weight:900;font-style:italic;letter-spacing:.06em;color:#f8fafc;margin:0 0 12px 2px}
    .my-race-page .race-menu-heading span{color:#ef4444;letter-spacing:-.12em;margin-left:4px}
    .my-race-page .race-tabs{display:grid!important;grid-template-columns:repeat(7,minmax(0,1fr));gap:10px!important;padding:0!important;margin:0!important;overflow:visible!important}
    .my-race-page .race-menu-card{display:flex;align-items:center;gap:13px;width:100%;min-width:0;min-height:88px;padding:13px 14px!important;text-align:left;border:1px solid #263b58!important;border-radius:13px!important;background:linear-gradient(110deg,#101d30,#0c1727)!important;color:#e5edf8!important;cursor:pointer;transition:border-color .18s ease,background .18s ease,box-shadow .18s ease,transform .18s ease}
    .my-race-page .race-menu-card:hover{border-color:#64748b!important;background:linear-gradient(110deg,#172941,#101d30)!important;transform:translateY(-1px)}
    .my-race-page .race-menu-icon{display:grid;place-items:center;flex:0 0 48px;width:48px;height:48px;border-radius:11px;background:linear-gradient(145deg,#1a263b,#211a2c);border:1px solid #343047;font-size:23px}
    .my-race-page .race-menu-copy{display:flex;flex:1;min-width:0;flex-direction:column;gap:5px}
    .my-race-page .race-menu-copy strong{font-size:14px;line-height:1.25;color:#fb7185!important;font-weight:850}
    .my-race-page .race-menu-copy small{font-size:11px;line-height:1.45;color:#aebed2!important;font-weight:500}
    .my-race-page .race-menu-arrow{display:grid;place-items:center;flex:0 0 28px;width:28px;height:28px;border-radius:8px;background:#1a2b43;color:#dbeafe;font-size:25px;line-height:1}
    /* Seven-card navigation: preserve one row and prevent text/arrow collisions */
    .my-race-page .race-tabs{grid-template-columns:repeat(7,minmax(0,1fr))!important;gap:8px!important;align-items:stretch!important}
    .my-race-page .race-menu-card{display:grid!important;grid-template-columns:34px minmax(0,1fr) 23px!important;align-items:center!important;column-gap:8px!important;min-width:0!important;min-height:92px!important;padding:10px!important}
    .my-race-page .race-menu-icon{width:34px!important;height:34px!important;flex-basis:34px!important;font-size:18px!important;border-radius:9px!important}
    .my-race-page .race-menu-copy{min-width:0!important;width:100%!important;gap:4px!important}
    .my-race-page .race-menu-copy strong{font-size:12px!important;line-height:1.2!important;overflow-wrap:normal!important;word-break:normal!important}
    .my-race-page .race-menu-copy small{font-size:10px!important;line-height:1.35!important;overflow-wrap:break-word!important}
    .my-race-page .race-menu-arrow{width:23px!important;height:23px!important;flex-basis:23px!important;font-size:20px!important;border-radius:7px!important}
    @media(max-width:900px){.my-race-page .race-tabs{grid-template-columns:repeat(7,minmax(145px,1fr))!important;overflow-x:auto!important;overscroll-behavior-x:contain!important;padding-bottom:5px!important}.my-race-page .race-menu-card{min-height:88px!important}}
    @media(max-width:620px){.my-race-page .race-menu-wrap{padding:12px}.my-race-page .race-tabs{grid-template-columns:repeat(7,minmax(145px,1fr))!important}.my-race-page .race-menu-card{min-height:84px!important}.my-race-page .race-menu-copy strong{font-size:12px!important}.my-race-page .race-menu-copy small{font-size:10px!important}}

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
    .my-race-page .race-rules-hero h2{color:#ffffff!important;text-shadow:0 1px 2px rgba(0,0,0,.28)!important}
    .my-race-page section [style*="border-top"]{border-color:#29394f!important}
    .my-race-page input,.my-race-page select,.my-race-page textarea{background:#0b1525!important;border-color:#34445b!important;color:#e5edf8!important}
    .my-race-page button:focus-visible,.my-race-page a:focus-visible{outline:2px solid #fb7185!important;outline-offset:3px}
    @media(max-width:700px){.my-race-page{padding:18px 12px 44px!important}.my-race-page .race-hero{padding:20px!important;border-radius:17px!important}.my-race-page .race-hero img:last-of-type{width:175px!important}.my-race-page .race-hero h1{font-size:28px!important}.my-race-page section{padding:16px!important}}
 
    /* MY RACE LIGHT THEME — warm white canvas, navy typography, racing-red accents */
    .my-race-page{background:#f7f6f2!important;color:#17243a!important;max-width:100%!important;padding:24px max(18px,calc((100% - 1500px)/2)) 56px!important}
    .my-race-page .race-hero{background:linear-gradient(112deg,#14243b 0%,#1d3556 65%,#542235 100%)!important;border-color:#34465e!important;box-shadow:0 12px 30px rgba(23,36,58,.12)!important}
    .my-race-page .race-menu-wrap{background:#fff!important;border:1px solid #e2e4e8!important;box-shadow:0 5px 18px rgba(23,36,58,.06)!important}
    .my-race-page .race-menu-heading{color:#17243a!important}
    .my-race-page .race-menu-card{background:#fff!important;border:1px solid #dfe3e9!important;color:#17243a!important;box-shadow:0 2px 8px rgba(23,36,58,.035)!important}
    .my-race-page .race-menu-card:hover{background:#f5f6f8!important;border-color:#e74760!important}
    .my-race-page .race-menu-icon{background:#f1f2f5!important;border:1px solid #e1e4e9!important}
    .my-race-page .race-menu-copy strong{color:#17243a!important}
    .my-race-page .race-menu-copy small{color:#64748b!important}
    .my-race-page .race-menu-arrow{background:#edf1f6!important;color:#24364f!important}
    .my-race-page .race-menu-card[aria-current="page"]{background:linear-gradient(135deg,#fff1f2,#fff)!important;border-color:#e74760!important;box-shadow:0 0 0 1px rgba(231,71,96,.12),0 5px 14px rgba(231,71,96,.08)!important}
    .my-race-page .race-menu-card[aria-current="page"] .race-menu-copy strong{color:#d92f4b!important}
    .my-race-page .race-menu-card[aria-current="page"] .race-menu-arrow{background:#e74760!important;color:#fff!important}
    .my-race-page .race-subtabs button{background:#fff!important;border-color:#dce2ea!important;color:#475569!important}
    .my-race-page .race-subtabs button[style*="#fb7185"]{background:#e74760!important;color:#fff!important}
    .my-race-page .race-overview-heading h2,.my-race-page .race-performance-head h2{color:#17243a!important}
    .my-race-page .race-overview-heading p,.my-race-page .race-performance-head p{color:#64748b!important}
    .my-race-page .race-eyebrow{color:#d93650!important}
    .my-race-page .race-kpi,.my-race-page .race-panel,.my-race-page article,.my-race-page section{background:#fff!important;border:1px solid #e1e4e9!important;color:#17243a!important;box-shadow:0 4px 14px rgba(23,36,58,.055)!important}
    .my-race-page article:before{background:linear-gradient(#e74760,#f2a33a)!important}
    .my-race-page .race-kpi small,.my-race-page .race-kpi em{color:#64748b!important}
    .my-race-page .race-kpi strong,.my-race-page article strong{color:#17243a!important}
    .my-race-page .race-kpi-icon{background:#fde8eb!important;color:#d93650!important;border-color:#f7cbd2!important}
    .my-race-page .race-panel-title h3,.my-race-page section h2,.my-race-page section h3,.my-race-page section b{color:#17243a!important}
    .my-race-page .race-panel-title small,.my-race-page .race-empty{color:#64748b!important}
    .my-race-page .race-panel-title>span{color:#e74760!important}
    .my-race-page .race-donut:before{background:#fff!important}
    .my-race-page .race-donut strong{color:#17243a!important}
    .my-race-page .race-donut small,.my-race-page .race-progress-list>div{color:#64748b!important}
    .my-race-page .race-progress-list b{color:#17243a!important}
    .my-race-page .race-trend-foot{border-color:#e4e7ec!important;color:#64748b!important}
    .my-race-page .race-trend-foot b{color:#d93650!important}
    .my-race-page .race-trend-labels span{color:#64748b!important}
    .my-race-page .race-trend-chart svg line{stroke:#e5e7eb!important}
    .my-race-page .race-next-card{background:linear-gradient(120deg,#17243a,#263b59)!important;border-color:#344b6b!important}
    .my-race-page .race-next-card strong{color:#fff!important}
    .my-race-page .race-next-card small{color:#ffb3bd!important}
    .my-race-page .race-next-card span{color:#e4eaf2!important}
    .my-race-page .race-text-action{color:#d93650!important}
    .my-race-page .race-announcement-item{border-color:#e5e7eb!important;color:#475569!important}
    .my-race-page .race-activity-row{border-color:#e5e7eb!important;color:#64748b!important}
    .my-race-page .race-activity-row b{color:#17243a!important}
    .my-race-page .race-activity-row time{color:#64748b!important}
    .my-race-page .race-activity-tag{background:#fde8eb!important;color:#c92f49!important}
    .my-race-page .race-bar-track{background:#e9edf2!important}
    .my-race-page .race-subtest-bar strong,.my-race-page .race-subtest-bar>b{color:#17243a!important}
    .my-race-page .race-subtest-bar>small{color:#64748b!important}
    .my-race-page .race-live-pill{background:#e7f8ef!important;color:#16834d!important;border-color:#b9e8cc!important}
    .my-race-page .race-score-card{background:#fff!important;border-color:#e1e4e9!important}
    .my-race-page .race-score-card small,.my-race-page .race-score-card span{color:#64748b!important}
    .my-race-page .race-score-card strong{color:#17243a!important}
    .my-race-page .race-results-filters label,.my-race-page .race-drill-filters label{color:#475569!important}
    .my-race-page input,.my-race-page select,.my-race-page textarea,.my-race-page .race-results-filters input,.my-race-page .race-results-filters select{background:#fff!important;border-color:#d6dce5!important;color:#17243a!important}
    .my-race-page .race-results-table-wrap,.my-race-page .race-drill-table-wrap{border-color:#dfe4eb!important}
    .my-race-page .race-results-table th,.my-race-page .race-drill-table th{background:#edf1f6!important;color:#334155!important}
    .my-race-page .race-results-table td,.my-race-page .race-drill-table td{border-color:#e5e7eb!important;color:#334155!important}
    .my-race-page .race-results-table tbody tr:hover,.my-race-page .race-drill-table tbody tr:hover{background:#f8fafc!important}
    .my-race-page .race-results-table th:first-child,.my-race-page .race-results-table td:first-child{background:#f8fafc!important}
    .my-race-page .race-results-table td:first-child b{color:#17243a!important}
    .my-race-page .race-results-table td:first-child small{color:#64748b!important}
    .my-race-page .race-episode-row{border-color:#e5e7eb!important}
    .my-race-page .race-episode-row b{color:#17243a!important}
    .my-race-page .race-episode-row small{color:#64748b!important}
    .my-race-page .race-performance-head h2,.my-race-page .race-data-count strong{color:#17243a!important}
    .my-race-page .race-data-count small,.my-race-page .race-results-filters>span{color:#64748b!important}
    .my-race-page .race-drill-pagination{color:#64748b!important}
    .my-race-page .race-drill-pagination button{background:#fff!important;border-color:#d6dce5!important;color:#334155!important}
    .my-race-page .race-drill-kpis article{background:#f8fafc!important;border-color:#e1e4e9!important}
    .my-race-page .race-drill-kpis small{color:#475569!important}
    .my-race-page .race-drill-kpis strong{color:#17243a!important}
    .my-race-page .race-drill-kpis article.achieved strong{color:#16834d!important}
    .my-race-page .race-drill-kpis article.not-achieved strong{color:#d93650!important}
    .my-race-page .race-drill-kpis article.target strong{color:#6941a5!important}
    .my-race-page .race-drill-table tbody tr:nth-child(even){background:#f8fafc!important}
    .my-race-page .race-drill-status.done{background:#e7f8ef!important;color:#16834d!important;border-color:#b9e8cc!important}
    .my-race-page .race-drill-status.miss{background:#fff0f1!important;color:#c92f49!important;border-color:#f4c6cd!important}
    .my-race-page .race-suggestion-note{color:#6b2735!important}
    .my-race-page .rider-suggestion-note{background:#fff3f4!important;color:#713442!important;border-color:#f1b9c2!important}
    .my-race-page .rider-suggestion-note b{color:#c92f49!important}
    .my-race-page .rider-rec-card{background:#17243a!important;color:#fff!important}
    .my-race-page .rider-rec-card b{color:#fff!important;-webkit-text-fill-color:#fff!important}
    .my-race-page .rider-rec-card p{color:#dce5f1!important;-webkit-text-fill-color:#dce5f1!important}
    .my-race-page .rider-student-card{background:#fff!important;border-color:#e1e4e9!important;color:#17243a!important}
    .my-race-page .rider-student-card p,.my-race-page .rider-student-card small{color:#64748b!important}
    .my-race-page .rider-student-target{background:#edf4ff!important}
    .my-race-page button:focus-visible,.my-race-page a:focus-visible{outline:2px solid #e74760!important;outline-offset:3px}
    @media(max-width:900px){.my-race-page{padding:16px 14px 40px!important}}

    /* Light-theme readability fixes: Appeal, Rider Development, Championship */
    .my-race-page .appeal-history-panel{background:#fff!important;color:#17243a!important;border:1px solid #dfe4eb!important}
    .my-race-page .appeal-history-head h2{color:#17243a!important}
    .my-race-page .appeal-history-head p{color:#64748b!important}
    .my-race-page .appeal-table th{background:#eaf0f7!important;color:#263b56!important;border-color:#d6dee8!important}
    .my-race-page .appeal-table td{background:#fff!important;color:#334155!important;border-color:#dce3eb!important}
    .my-race-page .appeal-table tbody tr:nth-child(even) td{background:#f7f9fc!important}
    .my-race-page .appeal-table .appeal-detail{color:#334155!important}
    .my-race-page .appeal-kind{background:#e8eef7!important;color:#243b5a!important}
    .my-race-page .appeal-status.submitted{background:#e7efff!important;color:#2454a6!important}
    .my-race-page .appeal-status.progress{background:#fff4d6!important;color:#855600!important}
    .my-race-page .appeal-status.done{background:#e4f7ed!important;color:#137447!important}
    .my-race-page .appeal-status.rejected{background:#fde9ec!important;color:#a52b42!important}
    .my-race-page .appeal-view{background:#eaf0f7!important;color:#243b5a!important;border-color:#cbd5e1!important}
    .my-race-page .rider-dev-demo,.my-race-page .rider-student-improvements{background:#fff!important;color:#17243a!important}
    .my-race-page .rider-student-head h3,.my-race-page .rider-student-top b,.my-race-page .rider-student-issue>b,.my-race-page .rider-student-actions>b,.my-race-page .rider-student-target>b{color:#17243a!important}
    .my-race-page .rider-student-head p,.my-race-page .rider-student-top small,.my-race-page .rider-student-issue p{color:#475569!important}
    .my-race-page .rider-student-actions li{color:#334155!important;opacity:1!important}
    .my-race-page .rider-student-card{background:#fff!important;color:#17243a!important;border-color:#d9e0e8!important}
    .my-race-page .rider-student-card *{opacity:1!important}
    .my-race-page .rider-student-target{background:#edf4ff!important;border-color:#c8d9f5!important}
    .my-race-page .rider-student-target span{color:#17447f!important}
    .my-race-page .rider-demo-note{color:#64748b!important;opacity:1!important}
    .my-race-page .championship-demo{background:#fff!important;color:#17243a!important;border-color:#dfe4eb!important}
    .my-race-page .championship-demo-head span{color:#64748b!important}
    .my-race-page .championship-demo-head h2{color:#17243a!important}
    .my-race-page .championship-demo-head p{color:#64748b!important}
    .my-race-page .championship-period-bar{background:#172b46!important;border-color:#314b6c!important}
    .my-race-page .championship-period-bar b{color:#fff!important}
    .my-race-page .championship-period-bar small{color:#d5e0ee!important}
    .my-race-page .championship-period-caption{color:#526783!important}
    .my-race-page .championship-demo-note{color:#64748b!important}

    /* Final contrast pass: Rider Development */
    .my-race-page .rider-student-head>b{display:inline-flex!important;align-items:center!important;justify-content:center!important;color:#ffffff!important;background:#203b60!important;border:1px solid #42658f!important;text-shadow:none!important;opacity:1!important;font-size:10px!important;font-weight:900!important;padding:7px 11px!important;border-radius:999px!important}
    .my-race-page .rider-student-head>div{min-width:0}
    .my-race-page .rider-student-head span{color:#54749b!important;opacity:1!important}
    .my-race-page .rider-student-head h3{color:#17243a!important;opacity:1!important}
    .my-race-page .rider-student-head p{color:#52647c!important;opacity:1!important}
    .my-race-page .rider-student-card{color:#17243a!important;background:#ffffff!important}
    .my-race-page .rider-student-card b,.my-race-page .rider-student-card strong{color:#17243a!important;opacity:1!important}
    .my-race-page .rider-student-card p,.my-race-page .rider-student-card li,.my-race-page .rider-student-card small{color:#475569!important;opacity:1!important}
    .my-race-page .rider-student-avatar{color:#1d4ed8!important;background:#dbeafe!important}
    .my-race-page .rider-student-subtest{color:#1e3a8a!important;background:#dbeafe!important;border:1px solid #bfdbfe!important;opacity:1!important}
    .my-race-page .rider-student-target{background:#edf4ff!important}
    .my-race-page .rider-student-target span{color:#17447f!important;opacity:1!important}
    .my-race-page .rider-rec-intro,.my-race-page .rider-rec-card{color:#17243a!important;opacity:1!important}
    .my-race-page .rider-rec-intro b,.my-race-page .rider-rec-card b{color:#17243a!important;opacity:1!important}
    .my-race-page .rider-rec-intro p,.my-race-page .rider-rec-card p{color:#475569!important;opacity:1!important}


    /* FINAL OVERRIDES: consistent soft broken-white palette */
    .my-race-page .race-drill-kpis article,
    .my-race-page .race-drill-kpis article.achieved,
    .my-race-page .race-drill-kpis article.not-achieved,
    .my-race-page .race-drill-kpis article.target{
      background:#f7f8fa!important;border:1px solid #e6e9ee!important;color:#475467!important;
      box-shadow:none!important
    }
    .my-race-page .race-drill-kpis article>span,
    .my-race-page .race-drill-kpis article.achieved>span,
    .my-race-page .race-drill-kpis article.not-achieved>span,
    .my-race-page .race-drill-kpis article.target>span{
      background:#edf0f4!important;color:#64748b!important
    }
    .my-race-page .race-drill-kpis article small,
    .my-race-page .race-drill-kpis article em{color:#7b8492!important}
    .my-race-page .race-drill-kpis article strong,
    .my-race-page .race-drill-kpis article.achieved strong,
    .my-race-page .race-drill-kpis article.not-achieved strong,
    .my-race-page .race-drill-kpis article.target strong{color:#475467!important}
    .my-race-page .rider-dev-recommend{background:#f6f7f9!important;border:1px solid #e8ebef!important}
    .my-race-page .rider-dev-recommend .rider-rec-card{
      background:#fff!important;border:1px solid #e5e8ed!important;color:#344054!important;
      box-shadow:none!important
    }
    .my-race-page .rider-dev-recommend .rider-rec-card b{color:#344054!important;-webkit-text-fill-color:#344054!important}
    .my-race-page .rider-dev-recommend .rider-rec-card p{color:#667085!important;-webkit-text-fill-color:#667085!important}
    .my-race-page .rider-dev-recommend .rider-rec-intro{background:#fff!important;color:#344054!important}
    .my-race-page .rider-dev-recommend .rider-rec-intro b{color:#344054!important}
    .my-race-page .rider-dev-recommend .rider-rec-intro p{color:#667085!important}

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
