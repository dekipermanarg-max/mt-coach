"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";

export default function MyRaceChangePasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!active) return;
      if (!data.session) {
        router.replace("/my-race/login");
        return;
      }
      setEmail(data.session.user.email || "");
      setChecking(false);
    })();
    return () => { active = false; };
  }, [router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 10) { setError("Gunakan password minimal 10 karakter."); return; }
    if (password === ""); 
    if (password !== confirm) { setError("Konfirmasi password belum sama."); return; }
    setBusy(true);

    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setError(updateError.message);
      setBusy(false);
      return;
    }
    const { error: completeError } = await supabase.functions.invoke("complete-mt-race-password", { body: {} });
    if (completeError) {
      setError("Password sudah diperbarui, tetapi penanda aktivasi belum tersimpan. Klik Simpan lagi untuk menyelesaikan aktivasi. " + completeError.message);
      setBusy(false);
      return;
    }
    router.replace("/my-race");
  }

  return (
    <main style={{minHeight:"100vh",background:"radial-gradient(circle at 15% 10%,#172b46 0,#0b1220 48%,#160d18 100%)",display:"grid",placeItems:"center",padding:22,fontFamily:"Inter,Arial,sans-serif"}}>
      <section style={{width:"100%",maxWidth:440,background:"#111c2d",border:"1px solid #344258",borderRadius:20,padding:30,color:"#f8fafc",boxShadow:"0 24px 70px rgba(0,0,0,.32)"}}>
        <div style={{textAlign:"center",marginBottom:24}}>
          <div style={{fontSize:10,fontWeight:900,letterSpacing:".16em",color:"#fb7185"}}>MY RACE · ACCOUNT SECURITY</div>
          <h1 style={{fontSize:28,fontWeight:950,margin:"9px 0"}}>Buat Password Baru</h1>
          <p style={{fontSize:12,color:"#a8b4c7",margin:0}}>{email ? "Akun: "+email : "Ganti password sementara sebelum melanjutkan."}</p>
        </div>
        {checking ? <p style={{textAlign:"center",color:"#a8b4c7"}}>Memeriksa sesi…</p> : (
          <form onSubmit={submit}>
            <label style={{display:"block",fontSize:11,fontWeight:800,color:"#cbd5e1",marginBottom:7}}>PASSWORD BARU</label>
            <input value={password} onChange={e=>setPassword(e.target.value)} type="password" minLength={10} autoComplete="new-password" required style={{width:"100%",height:46,boxSizing:"border-box",border:"1px solid #40516b",borderRadius:10,padding:"0 13px",background:"#0b1423",color:"#f8fafc"}}/>
            <label style={{display:"block",fontSize:11,fontWeight:800,color:"#cbd5e1",margin:"16px 0 7px"}}>ULANGI PASSWORD</label>
            <input value={confirm} onChange={e=>setConfirm(e.target.value)} type="password" minLength={10} autoComplete="new-password" required style={{width:"100%",height:46,boxSizing:"border-box",border:"1px solid #40516b",borderRadius:10,padding:"0 13px",background:"#0b1423",color:"#f8fafc"}}/>
            {error&&<div role="alert" style={{marginTop:14,padding:11,borderRadius:9,background:"#3b1720",border:"1px solid #7f1d1d",color:"#fecaca",fontSize:12,lineHeight:1.5}}>{error}</div>}
            <button type="submit" disabled={busy} style={{width:"100%",height:47,marginTop:20,border:0,borderRadius:10,background:"linear-gradient(90deg,#b91c1c,#ef4444)",color:"#fff",fontWeight:900,cursor:busy?"wait":"pointer"}}>{busy?"Menyimpan…":"Simpan Password"}</button>
          </form>
        )}
      </section>
    </main>
  );
}
