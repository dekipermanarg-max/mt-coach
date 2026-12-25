"use client";

import { useState } from "react";

const nav = ["Overview", "Kalender TO", "Progress TO", "Pengerjaan Drill", "Kelengkapan Sesi", "Leaderboard", "What Can I Improve?", "Ajukan Keberatan", "Riwayat Keberatan"];
const metrics = [
  ["Sesi mengajar", "24", "Total sesi tercatat"],
  ["Administrasi lengkap", "91%", "Kelengkapan laporan sesi"],
  ["Drill ≥5 benar", "78%", "Siswa mencapai target drill"],
  ["Rata-rata progress TO", "612,4", "Rata-rata episode terbaru"],
];
const sessions = [
  ["12 CHAMP R4.01", "Padang - Tarandam", "PU", "24 Des 2026", "Lengkap"],
  ["12 KURMER R4.02", "Padang - Gajah Mada", "PPU", "23 Des 2026", "Perlu dilengkapi"],
  ["12 CHAMP R4.01", "Padang - Tarandam", "PBM", "22 Des 2026", "Lengkap"],
  ["SIAP SNBT R4.01", "Bukittinggi - Jambu Air", "LBI", "21 Des 2026", "Lengkap"],
];
const calendar = [
  ["DESEMBER 2026", "Premium #10 · 5 Des", "Premium #11 · 12 Des", "Premium #12 · 19 Des"],
  ["JANUARI 2027", "Reguler #5 · 9 Jan", "Premium #13 · 16 Jan", "Premium #14 · 23 Jan", "Premium #15 · 30 Jan"],
  ["FEBRUARI 2027", "Reguler #6 · 6 Feb", "Premium #16 · 13 Feb", "Premium #17 · 20 Feb", "Reguler #7 · 27 Feb"],
  ["MARET 2027", "Premium #18 · 20 Mar"],
];

export default function PreviewPage() {
  const [active, setActive] = useState("Overview");
  return <main style={{minHeight:"100vh",background:"#f4f7fc",color:"#172033",fontFamily:"Arial,sans-serif"}}>
    <div style={{background:"#102a56",color:"white",padding:"14px 5vw",display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}>
      <div><div style={{fontSize:10,letterSpacing:".18em",fontWeight:800,color:"#93c5fd"}}>BRAIN ACADEMY CENTER · REGIONAL SUMBAR</div><div style={{fontSize:22,fontWeight:900,marginTop:4}}>UTBK MASTER RACE</div></div>
      <span style={{fontSize:11,fontWeight:800,background:"#fef3c7",color:"#92400e",padding:"8px 12px",borderRadius:20}}>MODE PREVIEW · DATA DEMO</span>
    </div>
    <div style={{maxWidth:1180,margin:"auto",padding:"24px 18px 60px"}}>
      <section style={{background:"linear-gradient(120deg,#102a56,#1d4ed8)",color:"white",borderRadius:20,padding:"26px",marginBottom:18}}>
        <div style={{fontSize:10,fontWeight:800,letterSpacing:".16em",opacity:.75}}>MT DASHBOARD</div>
        <h1 style={{fontSize:30,margin:"8px 0"}}>MY RACE</h1>
        <p style={{margin:0,color:"#dbeafe",fontSize:13}}>Pantau kontribusi mengajar, progres kelas, dan performa UTBK dalam satu tempat.</p>
      </section>
      <nav style={{display:"flex",gap:8,overflowX:"auto",padding:"4px 0 16px"}}>{nav.map(n=><button key={n} onClick={()=>setActive(n)} style={{whiteSpace:"nowrap",border:"1px solid "+(active===n?"#1d4ed8":"#dbe3ef"),background:active===n?"#e8f0ff":"white",color:active===n?"#1d4ed8":"#475569",borderRadius:10,padding:"10px 13px",fontWeight:800,fontSize:11,cursor:"pointer"}}>{n}</button>)}</nav>
      {active==="Overview"&&<><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:12,marginBottom:16}}>{metrics.map(([a,b,c])=><article key={a} style={{background:"white",border:"1px solid #e2e8f0",borderRadius:15,padding:18}}><div style={{fontSize:11,color:"#64748b"}}>{a}</div><strong style={{fontSize:28,display:"block",margin:"8px 0"}}>{b}</strong><small style={{fontSize:10,color:"#94a3b8"}}>{c}</small></article>)}</div><section style={panel}><h2 style={heading}>Aktivitas mengajar terbaru</h2>{sessions.slice(0,3).map(s=><div key={s[0]+s[2]} style={row}><b>{s[0]}</b><span>{s[1]} · {s[2]}</span><small>{s[3]}</small></div>)}</section></>}
      {active==="Kalender TO"&&<section style={panel}><h2 style={heading}>Kalender TO 2026/2027</h2>{calendar.map(m=><div key={m[0]} style={{marginBottom:18}}><h3 style={{fontSize:13,color:"#1d4ed8"}}>{m[0]}</h3><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:8}}>{m.slice(1).map(x=><div key={x} style={{background:"#fff7df",border:"1px solid #f3df9b",borderRadius:10,padding:13,fontSize:12,fontWeight:700}}>{x}</div>)}</div></div>)}</section>}
      {active==="Progress TO"&&<section style={panel}><h2 style={heading}>Progress TO per Episode</h2><p style={muted}>Contoh visualisasi perkembangan rata-rata skor kelas.</p>{["Episode 1","Episode 2","Episode 3","Episode 4"].map((x,i)=><div key={x} style={{margin:"16px 0"}}><div style={{display:"flex",justifyContent:"space-between",fontSize:12}}><b>{x}</b><b>{[548,572,590,612][i]}</b></div><div style={{height:10,background:"#e8edf5",borderRadius:20,marginTop:7}}><div style={{height:10,width:[55,66,77,88][i]+"%",background:"#2563eb",borderRadius:20}}/></div></div>)}</section>}
      {active==="Pengerjaan Drill"&&<section style={panel}><h2 style={heading}>Pengerjaan Drill Siswa</h2>{[["Alya Putri","8/10 benar"],["Rafi Maulana","6/10 benar"],["Nadia Zahra","4/10 benar"]].map(x=><div key={x[0]} style={row}><b>{x[0]}</b><span>{x[1]}</span><small>{parseInt(x[1])>=5?"Target tercapai":"Perlu penguatan"}</small></div>)}</section>}
      {active==="Kelengkapan Sesi"&&<section style={panel}><h2 style={heading}>Kelengkapan Sesi</h2>{sessions.map(s=><div key={s[0]+s[2]} style={row}><b>{s[0]} · {s[2]}</b><span>{s[1]} · {s[3]}</span><small style={{color:s[4]==="Lengkap"?"#15803d":"#b45309",fontWeight:800}}>{s[4]}</small></div>)}</section>}
      {active==="Leaderboard"&&<section style={panel}><h2 style={heading}>Leaderboard UTBK Master Race</h2><p style={muted}>Peringkat MT dihitung dari Growth TO, Target Drill, dan Administrasi KBM.</p>{[["🥇","MT A","94,5"],["🥈","MT B","91,2"],["🥉","MT C","88,7"]].map(x=><div key={x[1]} style={row}><b>{x[0]} {x[1]}</b><strong>{x[2]} poin</strong></div>)}</section>}
      {active==="What Can I Improve?"&&<section style={panel}><h2 style={heading}>What Can I Improve?</h2>{["Lengkapi administrasi sesi yang masih tertunda.","Dorong lebih banyak siswa mencapai minimal 5 jawaban benar pada drill.","Tinjau hasil TO dan tentukan tindak lanjut untuk subtes dengan penurunan skor."].map(x=><div key={x} style={{background:"#eff6ff",padding:14,borderRadius:10,marginTop:10,fontSize:13}}>{x}</div>)}</section>}
      {(active==="Ajukan Keberatan"||active==="Riwayat Keberatan")&&<section style={panel}><h2 style={heading}>{active}</h2><p style={muted}>Bagian ini tersedia pada aplikasi asli setelah akun MT terhubung. Di preview, formulir dan riwayat ditampilkan sebagai contoh alur.</p><div style={{border:"1px dashed #cbd5e1",padding:24,borderRadius:12,textAlign:"center",color:"#64748b"}}>Contoh tampilan {active.toLowerCase()}</div></section>}
      <p style={{fontSize:10,color:"#94a3b8",textAlign:"center",marginTop:22}}>Preview menggunakan data ilustrasi, bukan data operasional atau data siswa sebenarnya.</p>
    </div>
  </main>;
}
const panel:React.CSSProperties={background:"white",border:"1px solid #e2e8f0",borderRadius:16,padding:20};
const heading:React.CSSProperties={fontSize:17,margin:"0 0 14px"};
const muted:React.CSSProperties={fontSize:12,color:"#64748b",lineHeight:1.6};
const row:React.CSSProperties={display:"flex",gap:12,justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",padding:"13px 0",borderBottom:"1px solid #edf1f6",fontSize:12};
