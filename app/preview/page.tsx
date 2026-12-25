"use client";

import { useState } from "react";

const nav = ["Overview","Kalender TO","Progress TO","Pengerjaan Drill","Kelengkapan Sesi","Leaderboard","What Can I Improve?","Ajukan Keberatan","Riwayat Keberatan"];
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
 {id:"D-012",type:"Hasil TO",episode:"Premium #11",date:"18 Des 2026",status:"Sedang ditinjau",response:"Admin sedang memverifikasi data sumber."},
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
 const [active,setActive]=useState("Overview");
 const [from,setFrom]=useState("2026-12-01");
 const [to,setTo]=useState("2026-12-31");
 const [subtest,setSubtest]=useState("Semua subtes");
 const [branch,setBranch]=useState("Padang - Tarandam");
 const [expanded,setExpanded]=useState("s1");
 const [disputes,setDisputes]=useState(initialDisputes);
 const [type,setType]=useState("Hasil TO");
 const [episode,setEpisode]=useState("");
 const [description,setDescription]=useState("");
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
   <nav style={{display:"flex",gap:7,overflowX:"auto",padding:"5px 0 15px"}}>{nav.map(n=><button key={n} onClick={()=>{setActive(n);setNotice("");}} style={{whiteSpace:"nowrap",border:"1px solid "+(active===n?"#ef4444":"#354155"),background:active===n?"linear-gradient(135deg,#991b1b,#dc2626)":"#141d2c",color:active===n?"white":"#cbd5e1",borderRadius:7,padding:"10px 12px",fontWeight:800,fontSize:11,cursor:"pointer"}}>{n}</button>)}</nav>
   {active==="Overview"&&<div style={{display:"grid",gap:14}}>
    <section style={panel}><h2 style={heading}>Filter data</h2><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:12}}>
     <label style={field}>Dari tanggal<input type="date" value={from} onChange={e=>setFrom(e.target.value)} style={input}/></label>
     <label style={field}>Sampai tanggal<input type="date" value={to} onChange={e=>setTo(e.target.value)} style={input}/></label>
     <label style={field}>Subtes<select value={subtest} onChange={e=>setSubtest(e.target.value)} style={input}>{["Semua subtes","PU","PPU","PBM","PK","LBI","LBE"].map(x=><option key={x}>{x}</option>)}</select></label>
     <label style={field}>Cabang<select value={branch} onChange={e=>setBranch(e.target.value)} style={input}><option>Padang - Tarandam</option><option>Padang - Gajah Mada</option></select></label>
    </div></section>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(165px,1fr))",gap:12}}>{[["Sesi mengajar",filtered.length,"Sesi pada filter aktif"],["Administrasi lengkap",filtered.length?Math.round(filtered.filter(s=>s.status==="Lengkap").length/filtered.length*100)+"%":"—","Kelengkapan sesi"],["Siswa mencapai ≥5 benar",filtered.reduce((a,s)=>a+s.students.filter(x=>x[1]>=5).length,0),"Akumulasi siswa per sesi"],["Cabang penugasan",branch,"Cakupan data MT"]].map(([a,b,c])=><article key={String(a)} style={{background:"linear-gradient(145deg,#172235,#101827)",border:"1px solid #344258",borderRadius:10,padding:17}}><div style={{fontSize:11,color:"#a8b4c7"}}>{a}</div><strong style={{fontSize:23,display:"block",margin:"8px 0",color:"#fff"}}>{b}</strong><small style={{fontSize:10,color:"#8190a6"}}>{c}</small></article>)}</div>
    <section style={panel}><h2 style={heading}>Aktivitas pada periode terpilih</h2>{filtered.map(s=><div key={s.id} style={row}><b>{s.rombel}</b><span>{s.subtest} · {s.kind}</span><small>{s.label}</small></div>)}{!filtered.length&&<p style={muted}>Tidak ada sesi pada filter ini.</p>}</section>
   </div>}
   {active==="Kalender TO"&&<section style={panel}><h2 style={heading}>Kalender TO 2026/2027</h2>{calendar.map(m=><div key={m[0]} style={{marginBottom:18}}><h3 style={{fontSize:13,color:"#ff5b65"}}>{m[0]}</h3><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:8}}>{m.slice(1).map(x=><div key={x} style={{background:"#26151c",border:"1px solid #7f2934",borderRadius:9,padding:13,fontSize:12,fontWeight:700}}>{x}</div>)}</div></div>)}</section>}
   {active==="Progress TO"&&<section style={panel}><div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div><h2 style={heading}>Progress TO · Cabang Penugasan</h2><p style={muted}>Hanya menampilkan cabang yang menjadi penugasan MT.</p></div><span style={{fontSize:11,background:"#3a1720",color:"#ff9aa1",padding:"8px 11px",borderRadius:7,height:"fit-content"}}>{branch}</span></div>{branchResults.map((r,i)=><div key={r.episode} style={{padding:"14px 0",borderTop:"1px solid #344258"}}><div style={{display:"flex",justifyContent:"space-between",fontSize:12}}><b>{r.episode} · {r.date}</b><strong>{r.avg}</strong></div><div style={{height:9,background:"#334155",borderRadius:20,marginTop:8}}><div style={{height:9,width:(r.avg/700*100)+"%",background:"linear-gradient(90deg,#991b1b,#ef4444)",borderRadius:20}}/></div><div style={{display:"flex",gap:14,flexWrap:"wrap",fontSize:10,color:"#a8b4c7",marginTop:8}}><span>PU {r.PU}</span><span>PPU {r.PPU}</span><span>PBM {r.PBM}</span></div></div>)}</section>}
   {active==="Pengerjaan Drill"&&<section style={panel}><h2 style={heading}>Pengerjaan Drill per Sesi</h2><p style={muted}>Pilih sesi untuk melihat nama siswa dan jumlah pengerjaan drill.</p>{sessions.filter(s=>s.branch===branch&&s.date>=from&&s.date<=to).map(s=><div key={s.id} style={{border:"1px solid #344258",borderRadius:9,marginTop:10,overflow:"hidden"}}><button onClick={()=>setExpanded(expanded===s.id?"":s.id)} style={{width:"100%",display:"flex",justifyContent:"space-between",gap:12,textAlign:"left",padding:14,background:"#1a2638",color:"#f8fafc",border:0,cursor:"pointer"}}><span><b>{s.rombel} · {s.subtest}</b><small style={{display:"block",color:"#a8b4c7",marginTop:5}}>{s.label} · {s.kind}</small></span><span>{s.students.length} siswa　{expanded===s.id?"−":"＋"}</span></button>{expanded===s.id&&<div style={{padding:"4px 14px 12px"}}>{s.students.map(([name,count])=><div key={String(name)} style={row}><b>{name}</b><span>{count} soal benar</span><small style={{color:Number(count)>=5?"#4ade80":"#fbbf24"}}>{Number(count)>=5?"Target tercapai":"Di bawah target"}</small></div>)}</div>}</div>)}</section>}
   {active==="Kelengkapan Sesi"&&<section style={panel}><h2 style={heading}>Kelengkapan Sesi</h2>{sessions.filter(s=>s.branch===branch).map(s=><div key={s.id} style={row}><b>{s.rombel} · {s.subtest}</b><span>{s.label}</span><small style={{color:s.status==="Lengkap"?"#4ade80":"#fbbf24"}}>{s.status}</small></div>)}</section>}
   {active==="Leaderboard"&&<section style={panel}><div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><div><h2 style={heading}>Leaderboard · {branch}</h2><p style={muted}>Peringkat hanya dibandingkan dengan MT pada cabang penugasan ini.</p></div><span style={{fontSize:10,color:"#ff9aa1",background:"#3a1720",padding:"8px 10px",borderRadius:6,height:"fit-content"}}>CABANG AKTIF</span></div>{[["🥇","Deki Permana","94,5"],["🥈","Farah Syauqi","91,2"],["🥉","Ulfa Hidayatul","88,7"]].map(x=><div key={x[1]} style={row}><b>{x[0]} {x[1]}</b><strong>{x[2]} poin</strong></div>)}</section>}
   {active==="What Can I Improve?"&&<section style={panel}><h2 style={heading}>What Can I Improve?</h2><p style={muted}>Catatan tindak lanjut individual berdasarkan performa siswa di kelas penugasanmu.</p>{studentsImprove.filter(s=>s.branch===branch).map(s=><article key={s.name} style={{background:"#18263a",border:"1px solid #344258",borderLeft:"3px solid #ef4444",padding:15,borderRadius:9,marginTop:11}}><div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><b>{s.name}</b><small style={{color:"#a8b4c7"}}>{s.className}</small></div><p style={{color:"#ff9aa1",fontSize:12,fontWeight:800,margin:"10px 0 5px"}}>{s.issue}</p><p style={muted}>{s.detail}</p><div style={{fontSize:12,color:"#f8fafc",marginTop:8}}><b>Tindak lanjut:</b> {s.action}</div></article>)}</section>}
   {active==="Ajukan Keberatan"&&<section style={panel}><h2 style={heading}>Ajukan Keberatan Data</h2><p style={muted}>Laporkan jika data TO, drill, atau administrasi sesi yang memengaruhi penilaianmu tidak sesuai. Sertakan detail agar mudah diverifikasi.</p><form onSubmit={e=>{e.preventDefault();setDisputes(v=>[{id:"D-"+String(v.length+13).padStart(3,"0"),type,episode:episode||"Tanpa episode",date:"25 Des 2026",status:"Menunggu",response:"Laporan berhasil diterima dan menunggu verifikasi."},...v]);setEpisode("");setDescription("");setNotice("Laporan keberatan berhasil dikirim. Pantau perkembangannya di Riwayat Keberatan.");}} style={{display:"grid",gap:12,maxWidth:720,marginTop:16}}><label style={field}>Jenis data<select value={type} onChange={e=>setType(e.target.value)} style={input}>{["Hasil TO","Pengerjaan drill","Kelengkapan sesi","Perhitungan skor","Lainnya"].map(x=><option key={x}>{x}</option>)}</select></label><label style={field}>Episode / tanggal terkait<input value={episode} onChange={e=>setEpisode(e.target.value)} placeholder="Contoh: Premium #12 / 19 Desember" style={input}/></label><label style={field}>Jelaskan keberatanmu<textarea required minLength={10} maxLength={3000} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Tuliskan data yang menurutmu keliru dan data yang seharusnya..." style={{...input,minHeight:120,resize:"vertical"}}/></label><button style={{background:"linear-gradient(90deg,#991b1b,#ef4444)",color:"#fff",border:0,borderRadius:8,padding:13,fontWeight:900,width:"fit-content",cursor:"pointer"}}>Kirim Laporan Keberatan</button>{notice&&<p style={{fontSize:12,color:"#4ade80"}}>{notice}</p>}</form></section>}
   {active==="Riwayat Keberatan"&&<section style={panel}><h2 style={heading}>Riwayat & Progress Keberatan</h2><p style={muted}>Lihat status dan tanggapan admin untuk setiap pengajuan.</p>{disputes.map(d=><article key={d.id} style={{border:"1px solid #344258",borderRadius:9,padding:15,marginTop:11}}><div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><b>{d.id} · {d.type}</b><span style={{fontSize:10,background:"#3a1720",color:"#ffb4ba",padding:"6px 9px",borderRadius:5}}>{d.status}</span></div><p style={muted}>{d.episode} · Diajukan {d.date}</p><div style={{fontSize:12,color:"#dbe4f0",marginTop:8}}>{d.response}</div><div style={{display:"flex",gap:5,marginTop:12,alignItems:"center",fontSize:9,color:"#a8b4c7"}}><span style={{background:"#16a34a",width:8,height:8,borderRadius:9}}/> Diajukan <span style={{height:1,background:"#536176",flex:1}}/><span style={{background:d.status==="Menunggu"?"#64748b":"#f59e0b",width:8,height:8,borderRadius:9}}/> Verifikasi <span style={{height:1,background:"#536176",flex:1}}/><span style={{background:["Disetujui","Ditolak","Selesai"].includes(d.status)?"#16a34a":"#64748b",width:8,height:8,borderRadius:9}}/> Keputusan</div></article>)}</section>}
   <p style={{fontSize:10,color:"#718096",textAlign:"center",marginTop:22}}>Mode preview · Seluruh data dan nama pada halaman ini merupakan ilustrasi.</p>
  </div>
 </main>;
}
