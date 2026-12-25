"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { useAuth } from "../../components/AuthProvider";

const BAC_LOGO = "https://images.glints.com/unsafe/glints-dashboard.oss-ap-southeast-1.aliyuncs.com/company-logo/110cf8ca0a782e8ef809a55ed13ae80b.jpg";

export default function MyRaceLoginPage() {
  const router = useRouter();
  const search = useSearchParams();
  const { user, profile, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (loading) return;
    if (user && profile) {
      router.replace(profile.module_scope === "MY_RACE" ? "/my-race" : "/");
      return;
    }
    if (user && !profile) {
      setError("Akun Google berhasil dikenali, tetapi belum terhubung ke akun MT MY RACE yang aktif. Hubungi pengelola untuk menghubungkan akun.");
      void supabase.auth.signOut();
    }
  }, [loading, user, profile, router]);

  async function signInGoogle() {
    setGoogleBusy(true);
    setError("");
    setMessage("");
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/my-race/login?oauth=google` },
    });
    if (oauthError) {
      setError("Google Login belum dapat dimulai. Pastikan provider Google sudah diaktifkan di Supabase. " + oauthError.message);
      setGoogleBusy(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError || !data.user) {
      setError("Email atau password salah.");
      setBusy(false);
      return;
    }
    const { data: account } = await supabase.from("mt_race_accounts").select("mt_id").eq("auth_user_id", data.user.id).eq("active", true).maybeSingle();
    if (!account) {
      await supabase.auth.signOut();
      setError("Akun ini belum terdaftar sebagai MT MY RACE. Hubungi pengelola.");
      setBusy(false);
      return;
    }
    router.replace("/my-race");
  }

  async function resetPassword(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) { setError("Masukkan email terlebih dahulu."); return; }
    setBusy(true);
    setError("");
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/set-password` });
    if (resetError) setError(resetError.message);
    else setMessage("Jika email terdaftar, tautan pemulihan akan dikirim. Periksa Inbox dan Spam.");
    setBusy(false);
  }

  return (
    <main style={{minHeight:"100vh",background:"radial-gradient(circle at 15% 10%,#172b46 0,#0b1220 45%,#160d18 100%)",display:"grid",placeItems:"center",padding:22,fontFamily:"Inter,Arial,sans-serif"}}>
      <section style={{width:"100%",maxWidth:440,background:"#111c2d",border:"1px solid #344258",borderRadius:20,padding:28,boxShadow:"0 24px 70px rgba(0,0,0,.32)",color:"#f8fafc"}}>
        <div style={{display:"flex",justifyContent:"center",marginBottom:18}}><img src={BAC_LOGO} alt="Brain Academy" style={{width:128,height:54,objectFit:"contain",background:"#fff",borderRadius:10,padding:4}}/></div>
        <div style={{textAlign:"center"}}>
          <div style={{fontSize:10,fontWeight:900,letterSpacing:".16em",color:"#fb7185"}}>UTBK MASTER RACE · REGIONAL SUMBAR</div>
          <h1 style={{fontSize:30,fontStyle:"italic",fontWeight:950,margin:"8px 0"}}>MY RACE</h1>
          <p style={{fontSize:12,color:"#a8b4c7",margin:"0 0 22px"}}>Masuk untuk melihat performa dan kontribusimu.</p>
        </div>
        <button type="button" onClick={signInGoogle} disabled={googleBusy||busy} style={{width:"100%",height:48,border:0,borderRadius:10,background:"#fff",color:"#172033",fontSize:13,fontWeight:850,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:10,opacity:googleBusy ? 0.7 : 1}}>
          <span style={{fontSize:17,fontWeight:900,color:"#4285F4"}}>G</span>{googleBusy?"Menghubungkan ke Google…":"Lanjutkan dengan Google"}
        </button>
        <div style={{display:"flex",alignItems:"center",gap:12,margin:"18px 0",color:"#8290a5",fontSize:10}}><span style={{height:1,background:"#344258",flex:1}}/><span>ATAU GUNAKAN EMAIL</span><span style={{height:1,background:"#344258",flex:1}}/></div>
        <form onSubmit={submit}>
          <label style={{display:"block",fontSize:11,fontWeight:800,color:"#cbd5e1",marginBottom:7}}>EMAIL</label>
          <input value={email} onChange={e=>setEmail(e.target.value)} type="email" autoComplete="username" required placeholder="nama@domain.com" style={{width:"100%",height:45,boxSizing:"border-box",border:"1px solid #40516b",borderRadius:9,padding:"0 12px",background:"#0b1423",color:"#f8fafc",fontSize:13}}/>
          <label style={{display:"block",fontSize:11,fontWeight:800,color:"#cbd5e1",margin:"14px 0 7px"}}>PASSWORD</label>
          <input value={password} onChange={e=>setPassword(e.target.value)} type="password" autoComplete="current-password" required style={{width:"100%",height:45,boxSizing:"border-box",border:"1px solid #40516b",borderRadius:9,padding:"0 12px",background:"#0b1423",color:"#f8fafc",fontSize:13}}/>
          <button type="submit" disabled={busy||googleBusy} style={{width:"100%",height:45,marginTop:16,border:0,borderRadius:9,background:"linear-gradient(90deg,#b91c1c,#ef4444)",color:"#fff",fontWeight:900,cursor:"pointer"}}>{busy?"Memproses…":"Masuk dengan Email"}</button>
        </form>
        <form onSubmit={resetPassword} style={{marginTop:12,textAlign:"center"}}><button type="submit" disabled={busy} style={{background:"transparent",border:0,color:"#fda4af",fontWeight:700,fontSize:11,cursor:"pointer"}}>Lupa password?</button></form>
        {error&&<div role="alert" style={{marginTop:14,padding:11,borderRadius:9,background:"#3b1720",border:"1px solid #7f1d1d",color:"#fecaca",fontSize:11,lineHeight:1.5}}>{error}</div>}
        {message&&<div style={{marginTop:14,padding:11,borderRadius:9,background:"#123326",border:"1px solid #166534",color:"#bbf7d0",fontSize:11}}>{message}</div>}
        <p style={{margin:"18px 0 0",textAlign:"center",fontSize:10,color:"#8290a5"}}>Akses hanya untuk MT yang sudah terdaftar dan diaktifkan.</p>
      </section>
    </main>
  );
}
