"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { useAuth } from "../../components/AuthProvider";

type MT = { id: string; name: string };
type Account = { id: string; mt_id: string; active: boolean; must_change_password: boolean; master_mt?: { name: string }[] | null };

export default function MyRaceAccountsPage() {
  const router = useRouter();
  const { profile, loading } = useAuth();
  const [mts, setMts] = useState<MT[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [mtId, setMtId] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tempPassword, setTempPassword] = useState("");
  const [createdInfo, setCreatedInfo] = useState("");

  async function load() {
    const [{ data: mtData }, { data: accountData }] = await Promise.all([
      supabase.from("master_mt").select("id,name").eq("active", true).order("name"),
      supabase.from("mt_race_accounts").select("id,mt_id,active,must_change_password,master_mt(name)").order("created_at", { ascending: false }),
    ]);
    setMts((mtData || []) as MT[]);
    setAccounts((accountData || []) as Account[]);
  }

  useEffect(() => {
    if (loading) return;
    if (!profile || profile.role !== "SUPERADMIN" || profile.module_scope !== "ALL") {
      router.replace("/my-race");
      return;
    }
    void load();
  }, [loading, profile, router]);

  async function createAccount(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setTempPassword("");
    setCreatedInfo("");
    const { data, error: invokeError } = await supabase.functions.invoke("create-mt-race-account", {
      body: { mt_id: mtId, email: email.trim() },
    });
    if (invokeError || data?.error) {
      let detail = data?.error || "";
      const context = (invokeError as any)?.context;
      if (!detail && context && typeof context.clone === "function") {
        try {
          const payload = await context.clone().json();
          detail = payload?.error || payload?.message || "";
        } catch {}
      }
      setError(detail || invokeError?.message || "Gagal membuat akun. Periksa kembali email dan data MT.");
      setBusy(false);
      return;
    }
    setTempPassword(data.temporary_password);
    setCreatedInfo(`Akun ${data.mt_name} berhasil dibuat untuk ${data.email}.`);
    setMtId("");
    setEmail("");
    await load();
    setBusy(false);
  }

  async function copyPassword() {
    if (tempPassword) await navigator.clipboard.writeText(tempPassword);
  }

  if (loading || !profile || profile.role !== "SUPERADMIN" || profile.module_scope !== "ALL") {
    return <main style={{padding:32,color:"#e2e8f0",background:"#0b1220",minHeight:"100vh"}}>Memeriksa akses admin…</main>;
  }

  return (
    <main style={{minHeight:"100vh",background:"#0b1220",color:"#f8fafc",padding:"28px 18px",fontFamily:"Inter,Arial,sans-serif"}}>
      <div style={{maxWidth:1100,margin:"0 auto"}}>
        <a href="/my-race" style={{color:"#fda4af",fontSize:12,fontWeight:800,textDecoration:"none"}}>← Kembali ke MY RACE</a>
        <header style={{margin:"18px 0 24px",padding:24,borderRadius:16,border:"1px solid #344258",background:"linear-gradient(110deg,#172b46,#391722)"}}>
          <div style={{fontSize:10,fontWeight:900,letterSpacing:".16em",color:"#fb7185"}}>ADMINISTRATION · MY RACE</div>
          <h1 style={{fontSize:28,fontWeight:950,fontStyle:"italic",margin:"8px 0"}}>Manajemen Akun MT</h1>
          <p style={{fontSize:13,color:"#cbd5e1",margin:0}}>Buat akun MT dan berikan password sementara secara langsung.</p>
        </header>

        <section style={{background:"#111c2d",border:"1px solid #344258",borderRadius:15,padding:22,marginBottom:20}}>
          <h2 style={{fontSize:17,margin:"0 0 6px"}}>Buat akun baru</h2>
          <p style={{fontSize:12,color:"#a8b4c7",margin:"0 0 18px"}}>Password sementara hanya ditampilkan sekali setelah akun berhasil dibuat.</p>
          <form onSubmit={createAccount} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12,alignItems:"end"}}>
            <label style={{fontSize:11,fontWeight:800,color:"#cbd5e1"}}>NAMA MT
              <select value={mtId} onChange={e=>setMtId(e.target.value)} required style={{display:"block",width:"100%",height:44,marginTop:7,padding:"0 10px",borderRadius:9,border:"1px solid #40516b",background:"#0b1423",color:"#f8fafc"}}>
                <option value="">Pilih MT…</option>
                {mts.map(mt=><option key={mt.id} value={mt.id}>{mt.name}</option>)}
              </select>
            </label>
            <label style={{fontSize:11,fontWeight:800,color:"#cbd5e1"}}>EMAIL LOGIN
              <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="nama@email.com" style={{display:"block",width:"100%",height:44,boxSizing:"border-box",marginTop:7,padding:"0 10px",borderRadius:9,border:"1px solid #40516b",background:"#0b1423",color:"#f8fafc"}}/>
            </label>
            <button type="submit" disabled={busy || !mtId || !email.trim()} style={{height:44,border:0,borderRadius:9,background:"linear-gradient(90deg,#b91c1c,#ef4444)",color:"#fff",fontWeight:900,cursor:busy?"wait":"pointer"}}>{busy?"Membuat akun…":"Buat Akun MT"}</button>
          </form>
          {error&&<div role="alert" style={{marginTop:14,padding:12,borderRadius:9,background:"#3b1720",border:"1px solid #7f1d1d",color:"#fecaca",fontSize:12}}>{error}</div>}
          {createdInfo&&<div style={{marginTop:14,padding:14,borderRadius:10,background:"#123326",border:"1px solid #166534",color:"#bbf7d0",fontSize:12}}>
            <strong>{createdInfo}</strong>
            <p style={{margin:"10px 0 6px"}}>Password sementara (salin dan berikan langsung kepada MT):</p>
            <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
              <code style={{padding:"9px 12px",borderRadius:7,background:"#071b14",fontSize:14,color:"#fff"}}>{tempPassword}</code>
              <button type="button" onClick={copyPassword} style={{padding:"9px 12px",border:0,borderRadius:7,background:"#166534",color:"#fff",fontWeight:800,cursor:"pointer"}}>Salin password</button>
            </div>
            <p style={{margin:"10px 0 0",color:"#a7f3d0"}}>MT wajib mengganti password ini saat login pertama. Simpan password sekarang; halaman ini tidak akan menampilkannya lagi setelah ditutup.</p>
          </div>}
        </section>

        <section style={{background:"#111c2d",border:"1px solid #344258",borderRadius:15,padding:22}}>
          <h2 style={{fontSize:17,margin:"0 0 14px"}}>Akun MY RACE terdaftar</h2>
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
              <thead><tr style={{color:"#a8b4c7",textAlign:"left"}}>{["Nama MT","Status akun","Password awal"].map(x=><th key={x} style={{padding:"11px 8px",borderBottom:"1px solid #344258"}}>{x}</th>)}</tr></thead>
              <tbody>
                {accounts.map(a=><tr key={a.id}>
                  <td style={{padding:"12px 8px",borderBottom:"1px solid #29384d"}}>{a.master_mt?.[0]?.name || "MT"}</td>
                  <td style={{padding:"12px 8px",borderBottom:"1px solid #29384d"}}>{a.active?"Aktif":"Nonaktif"}</td>
                  <td style={{padding:"12px 8px",borderBottom:"1px solid #29384d"}}>{a.must_change_password?"Menunggu diganti":"Sudah diganti"}</td>
                </tr>)}
                {!accounts.length&&<tr><td colSpan={3} style={{padding:16,color:"#94a3b8"}}>Belum ada akun MY RACE.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
