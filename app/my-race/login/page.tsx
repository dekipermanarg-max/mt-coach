"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { useAuth } from "../../components/AuthProvider";

export default function MyRaceLoginPage() {
  const router = useRouter();
  const { user, profile, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (loading || !user || !profile) return;
    if (profile.module_scope !== "MY_RACE") { router.replace("/"); return; }
    let active = true;
    supabase.from("mt_race_accounts").select("must_change_password").eq("auth_user_id", user.id).eq("active", true).maybeSingle().then(({data}) => {
      if (active) router.replace(data?.must_change_password ? "/my-race/change-password" : "/my-race");
    });
    return () => { active = false; };
  }, [loading, user, profile, router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError || !data.user) {
      setError("Email atau password salah.");
      setBusy(false);
      return;
    }
    const { data: account, error: accountError } = await supabase
      .from("mt_race_accounts")
      .select("mt_id,must_change_password")
      .eq("auth_user_id", data.user.id)
      .eq("active", true)
      .maybeSingle();

    if (accountError || !account) {
      await supabase.auth.signOut();
      setError("Akun ini belum terdaftar atau belum diaktifkan untuk MY RACE. Hubungi admin.");
      setBusy(false);
      return;
    }
    router.replace(account.must_change_password ? "/my-race/change-password" : "/my-race");
  }

  return (
    <main style={{minHeight:"100vh",background:"radial-gradient(circle at 15% 10%,#172b46 0,#0b1220 48%,#160d18 100%)",display:"grid",placeItems:"center",padding:22,fontFamily:"Inter,Arial,sans-serif"}}>
      <section style={{width:"100%",maxWidth:440,background:"#111c2d",border:"1px solid #344258",borderRadius:20,padding:30,boxShadow:"0 24px 70px rgba(0,0,0,.32)",color:"#f8fafc"}}>
        <div style={{textAlign:"center",marginBottom:24}}>
          <div style={{fontSize:10,fontWeight:900,letterSpacing:".16em",color:"#fb7185"}}>BRAIN ACADEMY CENTER · REGIONAL SUMBAR</div>
          <h1 style={{fontSize:34,fontStyle:"italic",fontWeight:950,margin:"9px 0"}}>MY RACE</h1>
          <p style={{fontSize:13,color:"#a8b4c7",margin:0}}>Masuk menggunakan akun yang diberikan admin.</p>
        </div>
        <form onSubmit={submit}>
          <label style={{display:"block",fontSize:11,fontWeight:800,color:"#cbd5e1",marginBottom:7}}>EMAIL</label>
          <input value={email} onChange={e=>setEmail(e.target.value)} type="email" autoComplete="username" required placeholder="nama@domain.com" style={{width:"100%",height:46,boxSizing:"border-box",border:"1px solid #40516b",borderRadius:10,padding:"0 13px",background:"#0b1423",color:"#f8fafc",fontSize:13}}/>
          <label style={{display:"block",fontSize:11,fontWeight:800,color:"#cbd5e1",margin:"16px 0 7px"}}>PASSWORD</label>
          <input value={password} onChange={e=>setPassword(e.target.value)} type="password" autoComplete="current-password" required style={{width:"100%",height:46,boxSizing:"border-box",border:"1px solid #40516b",borderRadius:10,padding:"0 13px",background:"#0b1423",color:"#f8fafc",fontSize:13}}/>
          {error&&<div role="alert" style={{marginTop:14,padding:11,borderRadius:9,background:"#3b1720",border:"1px solid #7f1d1d",color:"#fecaca",fontSize:12,lineHeight:1.5}}>{error}</div>}
          <button type="submit" disabled={busy} style={{width:"100%",height:47,marginTop:20,border:0,borderRadius:10,background:"linear-gradient(90deg,#b91c1c,#ef4444)",color:"#fff",fontWeight:900,cursor:busy?"wait":"pointer",opacity: busy ? 0.7 : 1}}>{busy?"Memeriksa akun…":"Masuk ke MY RACE"}</button>
        </form>
        <p style={{margin:"18px 0 0",textAlign:"center",fontSize:11,color:"#8290a5"}}>Belum punya akun atau lupa password? Hubungi admin MY RACE.</p>
      </section>
    </main>
  );
}
