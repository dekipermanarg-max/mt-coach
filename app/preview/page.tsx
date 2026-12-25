"use client";

import { useState } from "react";

const nav = ["Race Control","Race Calendar","Race Progress","Practice Session","Pit Check","Championship","Rider Development","Point Breakdown","Race Appeal","Appeal History"];
const sessions = [
 {id:"s1",date:"2026-12-24",label:"24 Des 2026",rombel:"12 CHAMP R4.01",branch:"Padang - Tarandam",subtest:"PU",kind:"Utama",status:"Lengkap",students:[["Alya Putri",8],["Rafi Maulana",6],["Nadia Zahra",4]]},
 {id:"s2",date:"2026-12-23",label:"23 Des 2026",rombel:"12 KURMER R4.02",branch:"Padang - Tarandam",subtest:"PPU",kind:"Replacement",status:"Perlu dilengkapi",students:[["Fahri Akbar",7],["Naila Putri",5]]},
 {id:"s3",date:"2026-12-22",label:"22 Des 2026",rombel:"12 CHAMP R4.01",branch:"Padang - Tarandam",subtest:"PBM",kind:"Utama",status:"Lengkap",students:[["Alya Putri",9],["Rafi Maulana",3],["Nadia Zahra",6]]}
];
const branchResults = [
 {episode:"Premium #10",date:"5 Des 2026",avg:548,PU:560,PPU:540,PBM:550},
 {episode:"Premium #11",date:"12 Des 2026",avg:572,PU:575,PPU:566,PBM:575},
 {episode:"Premium #12",date:"19 Des 2026",avg:612,PU:620,PPU:601,PBM:615}
];
const calendar = [
 ["DESEMBER 2026","Premium #10 · 5 Des","Premium #11 · 12 Des","Premium #12 · 19 Des"],
 ["JANUARI 2027","Reguler #5 · 9 Jan","Premium #13 · 16 Jan","Premium #14 · 23 Jan","Premium #15 · 30 Jan"],
 ["FEBRUARI 2027","Reguler #6 · 6 Feb","Premium #16 · 13 Feb","Premium #17 · 20 Feb","Reguler #7 · 27 Feb"],
 ["MARET 2027","Premium #18 · 20 Mar"]
];
const studentsImprove = [
 {name:"Nadia Zahra",className:"12 CHAMP R4.01",branch:"Padang - Tarandam",issue:"Pengerjaan drill belum konsisten",detail:"Pada dua sesi terakhir, capaian benar masih di bawah target 5 soal.",action:"Berikan drill bertahap dan cek kembali strategi pengerjaan."},
 {name:"Rafi Maulana",className:"12 CHAMP R4.01",branch:"Padang - Tarandam",issue:"Akurasi PBM perlu diperkuat",detail:"Jumlah jawaban benar pada sesi PBM terakhir menurun.",action:"Review kesalahan konsep dan latihan soal sejenis."},
 {name:"Fahri Akbar",className:"12 KURMER R4.02",branch:"Padang - Tarandam",issue:"Perlu menjaga konsistensi",detail:"Hasil drill sudah mencapai target, tetapi belum stabil antar sesi.",action:"Pertahankan frekuensi latihan dan lakukan evaluasi mingguan."}
];
const initialDisputes = [
 {id:"D-012",type:"Hasil TO",episode:"Premium #14",date:"18 Des 2026",status:"Sedang ditinjau",response:"Admin sedang memverifikasi data sumber."},
 {id:"D-009",type:"Pengerjaan drill",episode:"Sesi 12 Des 2026",date:"13 Des 2026",status:"Butuh informasi",response:"Mohon lampirkan tangkapan layar rekap drill."}
];
const fmtDate = (v:string)=>new Date(v+"T00:00:00").toLocaleDateString("id-ID",{day:"numeric",month:"short",year:"numeric"});
const panel:React.CSSProperties={background:"#121b2a",border:"1px solid #344258",borderRadius:12,padding:20};
const heading:React.CSSProperties={fontSize:17,margin:"0 0 14px",color:"#f8fafc",fontWeight:900};
const muted:React.CSSProperties={fontSize:12,color:"#a8b4c7",lineHeight:1.65};
const row:React.CSSProperties={display:"flex",gap:12,justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",padding:"13px 0",borderBottom:"1px solid #344258",fontSize:12};
const field:React.CSSProperties={display:"grid",gap:6,fontSize:11,fontWeight:800,color:"#cbd5e1"};
const input:React.CSSProperties={width:"100%",boxSizing:"border-box",background:"#0c1422",color:"#f8fafc",border:"1px solid #3a4a61",borderRadius:8,padding:"10px 11px",fontSize:12};

export default function PreviewPage(){
 const [active,setActive]=useState("Race Control");
 const [from,setFrom]=useState("2026-12-01");
 const [to,setTo]=useState("2026-12-31");
 const [subtest,setSubtest]=useState("Semua subtes");
 const [branch,setBranch]=useState("Padang - Tarandam");
 const [expanded,setExpanded]=useState("s1");
 const [disputes,setDisputes]=useState(initialDisputes);
 const [type,setType]=useState("Hasil TO siswa");
 const [episode,setEpisode]=useState("Premium #13");
 const [description,setDescription]=useState("");
 const [evidence,setEvidence]=useState("");
 const [showDisputePreview,setShowDisputePreview]=useState(false);
 const [notice,setNotice]=useState("");
 const filtered=sessions.filter(s=>s.date>=from&&s.date<=to&&(subtest==="Semua subtes"||s.subtest===subtest)&&s.branch===branch);
 return <main style={{minHeight:"100vh",background:"#080d18",color:"#e8edf5",fontFamily:"Arial,sans-serif"}}>
  <header style={{background:"linear-gradient(110deg,#080d18,#172235 58%,#360d15)",borderBottom:"1px solid #29364a",padding:"12px 5vw",display:"flex",alignItems:"center",justifyContent:"space-between",gap:16,flexWrap:"wrap"}}>
   <div style={{display:"flex",alignItems:"center",gap:16,flexWrap:"wrap"}}><img src="/brain-academy.png" alt="Brain Academy" style={{width:100,height:68,objectFit:"contain"}}/><div style={{height:48,width:1,background:"#435066"}}/><img src="/utbk-master-race.png" alt="UTBK Master Race" style={{width:230,maxWidth:"50vw",height:74,objectFit:"contain"}}/></div>
   <span style={{fontSize:10,fontWeight:900,letterSpacing:".12em",background:"#7f1d1d",border:"1px solid #ef4444",padding:"8px 12px",borderRadius:5}}>PREVIEW · DATA ILUSTRASI</span>
  </header>
  <div style={{maxWidth:1180,margin:"auto",padding:"22px 18px 56px"}}>
   <section style={{background:"linear-gradient(115deg,#141d2c,#202d42 58%,#641923)",border:"1px solid #46536a",boxShadow:"0 18px 45px #0008",borderRadius:12,padding:"23px 25px",marginBottom:16}}>
    <div style={{fontSize:10,fontWeight:900,letterSpacing:".2em",color:"#ff626b"}}>BRAIN ACADEMY CENTER · REGIONAL SUMBAR</div>
    <h1 style={{fontSize:36,fontWeight:950,fontStyle:"italic",letterSpacing:".04em",margin:"8px 0"}}>MY RACE</h1>
    <p style={{margin:0,color:"#cbd5e1",fontSize:13}}>Pantau performa mengajar, perkembangan siswa, dan kontribusi di cabang penugasanmu.</p>
   </section>
   <nav style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(175px,1fr))",gap:7,padding:"5px 0 15px"}}>{[{name:"Race Control",desc:"Overview"},{name:"Race Calendar",desc:"Kalender TO"},{name:"Race Progress",desc:"Progress TO"},{name:"Practice Session",desc:"Pengerjaan Drill"},{name:"Pit Check",desc:"Kelengkapan Sesi"},{name:"Championship",desc:"Leaderboard"},{name:"Rider Development",desc:"What Can I Improve?"},{name:"Point Breakdown",desc:"Rincian Poin"},{name:"Race Appeal",desc:"Ajukan Keberatan"},{name:"Appeal History",desc:"Riwayat Keberatan"}].map(item=><button key={item.name} onClick={()=>{setActive(item.name);setNotice("");}} style={{textAlign:"left",border:"1px solid "+(active===item.name?"#ef4444":"#354155"),background:active===item.name?"linear-gradient(135deg,#991b1b,#dc2626)":"#172235",color:active===item.name?"white":"#cbd5e1",borderRadius:8,padding:"9px 11px",fontWeight:800,fontSize:11,cursor:"pointer",minHeight:48}}><span style={{display:"block",color:active===item.name?"#fff":"#ff7b83",fontWeight:900,marginBottom:4}}>{item.name}</span><span style={{display:"block",fontWeight:500,color:active===item.name?"#ffe4e6":"#a8b4c7"}}>{item.desc}</span></button>)}</nav>
   {active==="Race Control"&&<div style={{display:"grid",gap:14}}>
    <section style={panel}><h2 style={heading}>Filter data</h2><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:12}}>
     <label style={field}>Dari tanggal<input type="date" value={from} onChange={e=>setFrom(e.target.value)} style={input}/></label>
     <label style={field}>Sampai tanggal<input type="date" value={to} onChange={e=>setTo(e.target.value)} style={input}/></label>
     <label style={field}>Subtes<select value={subtest} onChange={e=>setSubtest(e.target.value)} style={input}>{["Semua subtes","PU","PPU","PBM","PK","LBI","LBE"].map(x=><option key={x}>{x}</option>)}</select></label>
     <label style={field}>Cabang<select value={branch} onChange={e=>setBranch(e.target.value)} style={input}><option>Padang - Tarandam</option><option>Padang - Gajah Mada</option></select></label>
    </div></section>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(165px,1fr))",gap:12}}>{[["Sesi mengajar",filtered.length,"Sesi pada filter aktif"],["Administrasi lengkap",filtered.length?Math.round(filtered.filter(s=>s.status==="Lengkap").length/filtered.length*100)+"%":"—","Kelengkapan sesi"],["Siswa mencapai ≥5 benar",filtered.reduce((a,s)=>a+s.students.filter(x=>Number(x[1])>=5).length,0),"Akumulasi siswa per sesi"],["Cabang penugasan",branch,"Cakupan data MT"]].map(([a,b,c])=><article key={String(a)} style={{background:"linear-gradient(145deg,#172235,#101827)",border:"1px solid #344258",borderRadius:10,padding:17}}><div style={{fontSize:11,color:"#a8b4c7"}}>{a}</div><strong style={{fontSize:23,display:"block",margin:"8px 0",color:"#fff"}}>{b}</strong><small style={{fontSize:10,color:"#8190a6"}}>{c}</small></article>)}</div>
    <section style={panel}><h2 style={heading}>Aktivitas pada periode terpilih</h2>{filtered.map(s=><div key={s.id} style={row}><b>{s.rombel}</b><span>{s.subtest} · {s.kind}</span><small>{s.label}</small></div>)}{!filtered.length&&<p style={muted}>Tidak ada sesi pada filter ini.</p>}</section>
   </div>}
   {active==="Race Calendar"&&<section style={panel}><h2 style={heading}>Race Calendar · TO 2026/2027</h2>{calendar.map(m=><div key={m[0]} style={{marginBottom:18}}><h3 style={{fontSize:13,color:"#ff5b65"}}>{m[0]}</h3><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:8}}>{m.slice(1).map(x=><div key={x} style={{background:"#26151c",border:"1px solid #7f2934",borderRadius:9,padding:13,fontSize:12,fontWeight:700}}>{x}</div>)}</div></div>)}</section>}
   {active==="Race Progress"&&<section style={panel}><div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div><h2 style={heading}>Race Progress · Cabang Penugasan</h2><p style={muted}>Hanya menampilkan cabang yang menjadi penugasan MT.</p></div><span style={{fontSize:11,background:"#3a1720",color:"#ff9aa1",padding:"8px 11px",borderRadius:7,height:"fit-content"}}>{branch}</span></div>{branchResults.map((r,i)=><div key={r.episode} style={{padding:"14px 0",borderTop:"1px solid #344258"}}><div style={{display:"flex",justifyContent:"space-between",fontSize:12}}><b>{r.episode} · {r.date}</b><strong>{r.avg}</strong></div><div style={{height:9,background:"#334155",borderRadius:20,marginTop:8}}><div style={{height:9,width:(r.avg/700*100)+"%",background:"linear-gradient(90deg,#991b1b,#ef4444)",borderRadius:20}}/></div><div style={{display:"flex",gap:14,flexWrap:"wrap",fontSize:10,color:"#a8b4c7",marginTop:8}}><span>PU {r.PU}</span><span>PPU {r.PPU}</span><span>PBM {r.PBM}</span></div></div>)}</section>}
   {active==="Practice Session"&&<section style={panel}><h2 style={heading}>Practice Session · Drill per Sesi</h2><p style={muted}>Pilih sesi untuk melihat nama siswa dan jumlah pengerjaan drill.</p>{sessions.filter(s=>s.branch===branch&&s.date>=from&&s.date<=to).map(s=><div key={s.id} style={{border:"1px solid #344258",borderRadius:9,marginTop:10,overflow:"hidden"}}><button onClick={()=>setExpanded(expanded===s.id?"":s.id)} style={{width:"100%",display:"flex",justifyContent:"space-between",gap:12,textAlign:"left",padding:14,background:"#1a2638",color:"#f8fafc",border:0,cursor:"pointer"}}><span><b>{s.rombel} · {s.subtest}</b><small style={{display:"block",color:"#a8b4c7",marginTop:5}}>{s.label} · {s.kind}</small></span><span>{s.students.length} siswa　{expanded===s.id?"−":"＋"}</span></button>{expanded===s.id&&<div style={{padding:"4px 14px 12px"}}>{s.students.map(([name,count])=><div key={String(name)} style={row}><b>{name}</b><span>{count} soal benar</span><small style={{color:Number(count)>=5?"#4ade80":"#fbbf24"}}>{Number(count)>=5?"Target tercapai":"Di bawah target"}</small></div>)}</div>}</div>)}</section>}
   {active==="Pit Check"&&<section style={panel}><h2 style={heading}>Pit Check · Kelengkapan Sesi</h2>{sessions.filter(s=>s.branch===branch).map(s=><div key={s.id} style={row}><b>{s.rombel} · {s.subtest}</b><span>{s.label}</span><small style={{color:s.status==="Lengkap"?"#4ade80":"#fbbf24"}}>{s.status}</small></div>)}</section>}
   {active==="Championship"&&<section style={panel}><div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div><h2 style={heading}>Championship · {branch}</h2><p style={muted}>Peringkat hanya dibandingkan dengan MT pada cabang penugasan ini.</p></div><span style={{fontSize:10,color:"#ff9aa1",background:"#3a1720",padding:"8px 10px",borderRadius:6,height:"fit-content"}}>CABANG AKTIF</span></div>{[["🥇","Deki Permana","94,5"],["🥈","Farah Syauqi","91,2"],["🥉","Ulfa Hidayatul","88,7"]].map(x=><div key={x[1]} style={row}><b>{x[0]} {x[1]}</b><strong>{x[2]} poin</strong></div>)}</section>}
   {active==="Rider Development"&&<section style={panel}><h2 style={heading}>Rider Development</h2><p style={muted}>Catatan tindak lanjut individual berdasarkan performa siswa di kelas penugasanmu.</p>{studentsImprove.filter(s=>s.branch===branch).map(s=><article key={s.name} style={{background:"#18263a",border:"1px solid #344258",borderLeft:"3px solid #ef4444",padding:15,borderRadius:9,marginTop:11}}><div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><b>{s.name}</b><small style={{color:"#a8b4c7"}}>{s.className}</small></div><p style={{color:"#ff9aa1",fontSize:12,fontWeight:800,margin:"10px 0 5px"}}>{s.issue}</p><p style={muted}>{s.detail}</p><div style={{fontSize:12,color:"#f8fafc",marginTop:8}}><b>Tindak lanjut:</b> {s.action}</div></article>)}</section>}
   {active==="Point Breakdown"&&<section style={panel}><h2 style={heading}>Point Breakdown</h2><p style={muted}>Rincian kontribusi poin pada periode terpilih. Seluruh angka berikut merupakan ilustrasi preview.</p><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:12,marginTop:16}}>{[{name:"Growth TO Siswa",score:"42 / 60",desc:"Perubahan rata-rata skor siswa antar-episode TO."},{name:"Target Drill",score:"20 / 25",desc:"Persentase siswa yang mencapai minimal 5 jawaban benar."},{name:"Administrasi KBM",score:"12 / 15",desc:"Persentase sesi dengan administrasi lengkap."}].map(x=><article key={x.name} style={{background:"#18263a",border:"1px solid #344258",borderRadius:10,padding:15}}><small style={{color:"#ff9aa1",fontWeight:900}}>{x.name}</small><strong style={{fontSize:25,display:"block",margin:"9px 0"}}>{x.score}</strong><p style={muted}>{x.desc}</p></article>)}</div><div style={{...panel,marginTop:14,background:"#1a2638"}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><b>Total poin ilustrasi</b><strong style={{fontSize:24}}>74 / 100</strong></div></div></section>}
   {active==="Race Appeal"&&<section style={{...panel,width:"100%",boxSizing:"border-box"}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10}}><h2 style={{...heading,fontSize:14,margin:0}}>Race Appeal · Pusat Pelaporan Data</h2><span style={{fontSize:10,color:"#60a5fa",background:"#07111f",padding:"5px 9px",borderRadius:20}}>Contoh tampilan</span></div>
    <p style={{...muted,color:"#d4d4d4",marginTop:12}}>Menemukan data yang tidak sesuai? MT bisa mengajukan koreksi agar tim pengelola dapat memeriksanya.</p>
    <h3 style={{fontSize:13,margin:"20px 0 6px"}}>Form pengajuan</h3><p style={{...muted,color:"#c4c4c4"}}>Pilih jenis data yang ingin dipermasalahkan.</p>
    <form onSubmit={e=>{e.preventDefault();setShowDisputePreview(true);setNotice("");}} style={{display:"grid",gap:12,marginTop:14}}>
     <label style={field}>Jenis data<select value={type} onChange={e=>setType(e.target.value)} style={{...input,borderRadius:24,background:"#0c1422",borderColor:"#3a4a61"}}>{["Hasil TO siswa","Pengerjaan drill","Kelengkapan sesi","Perhitungan skor","Data kehadiran","Lainnya"].map(x=><option key={x}>{x}</option>)}</select></label>
     <label style={field}>Episode TO terkait<select value={episode} onChange={e=>setEpisode(e.target.value)} style={{...input,borderRadius:24,background:"#0c1422",borderColor:"#3a4a61"}}>{["Premium #13","Premium #14","Premium #15","Premium #16","Premium #17","Premium #18","Reguler #5","Reguler #6","Reguler #7","Sesi KBM lainnya"].map(x=><option key={x}>{x}</option>)}</select></label>
     <label style={field}>Jelaskan ketidaksesuaian<textarea required minLength={10} maxLength={3000} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Contoh: jumlah soal benar siswa tercatat 3, seharusnya 5..." style={{...input,minHeight:64,resize:"vertical",background:"#0c1422",borderColor:"#3a4a61"}}/></label>
     <label style={field}>Bukti pendukung (opsional)<input value={evidence} onChange={e=>setEvidence(e.target.value)} placeholder="Keterangan atau tautan bukti" style={{...input,borderRadius:24,background:"#050505",borderColor:"#383838"}}/></label>
     <button style={{background:"linear-gradient(90deg,#991b1b,#ef4444)",color:"#fff",border:"1px solid #ef4444",borderRadius:24,padding:12,fontWeight:800,cursor:"pointer"}}>Pratinjau pengajuan</button>
    </form>
    {showDisputePreview&&<div style={{marginTop:14,border:"1px solid #344258",borderRadius:9,padding:14}}><b style={{fontSize:12}}>Pratinjau pengajuan</b><p style={muted}>Jenis data: {type}<br/>Episode: {episode}<br/>Uraian: {description}<br/>Bukti: {evidence||"—"}</p><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button onClick={()=>setShowDisputePreview(false)} style={{...input,width:"auto",cursor:"pointer"}}>Ubah</button><button onClick={()=>{setDisputes(v=>[{id:"D-"+String(v.length+13).padStart(3,"0"),type,episode,date:"25 Des 2026",status:"Menunggu",response:"Pengajuan diterima dan menunggu pemeriksaan tim pengelola."},...v]);setShowDisputePreview(false);setDescription("");setEvidence("");setNotice("Pengajuan berhasil dicatat pada contoh tampilan.");}} style={{background:"#991b1b",color:"white",border:0,borderRadius:20,padding:"10px 16px",fontWeight:800,cursor:"pointer"}}>Kirim pengajuan</button></div></div>}
    {notice&&<p style={{fontSize:12,color:"#4ade80"}}>{notice}</p>}
    <p style={{fontSize:10,color:"#8190a6",marginBottom:0}}>Ini contoh rancangan form, belum terhubung ke database.</p>
   </section>}
   {active==="Appeal History"&&<section style={panel}>
    <h2 style={{...heading,fontSize:14}}>Appeal History · Pusat Keberatan Data</h2>
    <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,margin:"20px 0 24px",textAlign:"center"}}>{[["Menunggu",disputes.filter(d=>d.status==="Menunggu").length],["Diproses",disputes.filter(d=>d.status==="Diproses"||d.status==="Sedang ditinjau").length],["Selesai",disputes.filter(d=>d.status==="Selesai"||d.status==="Disetujui"||d.status==="Ditolak").length]].map(([label,count])=><div key={String(label)}><div style={{fontSize:23,fontWeight:800}}>{count}</div><div style={{fontSize:11,color:"#d4d4d4",marginTop:8}}>{label}</div></div>)}</div>
    <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:11,textAlign:"left"}}><thead><tr>{["MT","Episode","Jenis","Status"].map(x=><th key={x} style={{padding:"9px 7px",borderBottom:"1px solid #344258",color:"#a8b4c7",background:"#1a2638"}}>{x}</th>)}</tr></thead><tbody>{disputes.map(d=><tr key={d.id}>{[ "Nama MT",d.episode,d.type==="Pengerjaan drill"?"Drill":d.type==="Hasil TO siswa"||d.type==="Hasil TO"?"Hasil TO":d.type,d.status==="Sedang ditinjau"?"Diproses":d.status].map((x,i)=><td key={i} style={{padding:"10px 7px",borderBottom:"1px solid #344258",color:"#e8edf5"}}>{x}</td>)}</tr>)}</tbody></table></div>
    <p style={{fontSize:10,color:"#aaa",marginBottom:0}}>Ilustrasi rancangan, bukan data pengajuan aktual.</p>
   </section>}
   <p style={{fontSize:10,color:"#718096",textAlign:"center",marginTop:22}}>Mode preview · Seluruh data dan nama pada halaman ini merupakan ilustrasi.</p>
  </div>
 </main>;
}
