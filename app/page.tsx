"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Bot, Sparkles, Video } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";

type Package = { id: string; name: string; slug: string; description: string | null; price_tzs: number; features: string[]; is_featured: boolean };

export default function Home() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [selected, setSelected] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [provider, setProvider] = useState("Mpesa");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [paymentId, setPaymentId] = useState("");
  const [polling, setPolling] = useState(false);

  useEffect(() => {
    createClient().from("packages").select("*").eq("is_active", true).order("sort_order")
      .then(({ data }) => { if (data) { setPackages(data as Package[]); if (data[0]) setSelected(data[0].id); } });
  }, []);

  async function pay(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { data: { full_name: name, phone } }
        });
        if (error) throw error;
        if (!data.session) throw new Error("Akaunti imetengenezwa. Hakiki email yako kupitia link tuliyotuma, kisha ingia ili kuendelea na malipo.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      const { data: current } = await supabase.auth.getSession();
      const token = current.session?.access_token;
      if (!token) throw new Error("Hujathibitisha akaunti yako. Ingia tena kisha ujaribu.");
      const res = await fetch("/api/payments/create", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ packageId: selected, phone, provider, customerName: name || email }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Imeshindikana kuanzisha malipo.");
      setPaymentId(json.paymentId);
      setMessage("Ombi la malipo limetumwa kwenye simu yako. Ingiza PIN kuthibitisha. Mfumo unaangalia hali ya malipo moja kwa moja bila webhook.");
      setBusy(false);
      void pollPayment(json.paymentId);
    } catch (err) { setMessage(err instanceof Error ? err.message : "Hitilafu imetokea."); }
    finally { setBusy(false); }
  }

  async function pollPayment(id: string) {
    setPolling(true);
    try {
      const { data } = await createClient().auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Tafadhali ingia tena ili kufuatilia malipo.");
      // Poll every 5 seconds for up to 3 minutes. No webhook is used.
      for (let attempt = 1; attempt <= 36; attempt++) {
        const res = await fetch(`/api/payments/${id}/status`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Imeshindikana kuangalia malipo.");
        if (json.status === "success") {
          setMessage("Malipo yamefanikiwa! Tunakuelekeza kwenye dashboard kupata link ya WhatsApp group...");
          window.location.href = "/dashboard";
          return;
        }
        if (json.status === "failed") {
          setMessage("Malipo hayakufanikiwa. Tafadhali jaribu tena.");
          return;
        }
        setMessage(`Tunasubiri uthibitisho wa malipo... (${attempt}/36). Tafadhali hakikisha umethibitisha ombi kwenye simu yako.`);
        if (attempt < 36) await new Promise(resolve => setTimeout(resolve, 5000));
      }
      setMessage("Bado hatujapata uthibitisho. Unaweza kubonyeza 'Angalia malipo' tena baada ya muda mfupi.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Hitilafu imetokea wakati wa kufuatilia malipo.");
    } finally { setPolling(false); }
  }

  async function checkPayment() {
    if (!paymentId || polling) return;
    await pollPayment(paymentId);
  }

  const money = (n: number) => new Intl.NumberFormat("sw-TZ").format(n);
  return <main>
    <div className="wrap">
      <nav className="nav"><a className="brand" href="#">AI VIDEO<span> TRAINING</span></a><div className="navlinks"><a href="#faida">Mafunzo</a><a href="#packages">Packages</a><a href="#jiunge">Jiunge</a></div><a className="btn secondary" href="#jiunge">Anza sasa <ArrowRight size={16}/></a></nav>
      <section className="hero">
        <div><span className="eyebrow"><Sparkles size={14}/> JIFUNZE UJUZI WA KESHO</span><h1>Tengeneza video za <em>AI</em> bila kuwa mtaalamu.</h1><p className="lead">Jifunze hatua kwa hatua kutumia Artificial Intelligence kutengeneza video za matangazo, simulizi, biashara na mitandao ya kijamii. Unahitaji simu au kompyuta na hamu ya kujifunza.</p><div className="actions"><a className="btn" href="#packages">Angalia vifurushi <ArrowRight size={17}/></a><a className="btn secondary" href="#faida">Jifunze zaidi</a></div></div>
        <div className="visual"><div className="visualcard"><div style={{display:"flex",gap:10,alignItems:"center",color:"#55e6a5"}}><Video size={22}/><span className="tag">AI VIDEO CREATION</span></div><strong>Wazo lako. Ubunifu wa AI. Video yako.</strong><p>Jifunze kutengeneza video zenye muonekano wa kitaalamu kwa kutumia zana za AI.</p><div style={{display:"flex",gap:9,flexWrap:"wrap"}}><span className="eyebrow">Text to Video</span><span className="eyebrow">AI Characters</span><span className="eyebrow">Storytelling</span></div></div></div>
      </section>
      <section className="section" id="faida"><h2>Utajifunza nini?</h2><p className="sub">Mafunzo yameandaliwa kwa wanaoanza na wale wanaotaka kuongeza ujuzi wao.</p><div className="cards">
        {[["Kutengeneza picha za AI","Jifunze kuandika prompts na kutengeneza picha zenye ubora.","image"],["Kutengeneza video","Badilisha mawazo na picha kuwa video kwa kutumia AI.","video"],["AI storytelling","Tengeneza simulizi, matangazo na video zenye mwendelezo.","story"]].map(([t,d],i)=><div className="card" key={t}><div style={{color:"#55e6a5",marginBottom:18}}>{i===0?<Sparkles/>:i===1?<Video/>:<Bot/>}</div><h3>{t}</h3><p className="sub">{d}</p></div>)}
      </div></section>
      <section className="section" id="packages"><h2>Chagua kifurushi chako</h2><p className="sub">Chagua kiwango cha mafunzo kinachoendana na malengo yako.</p>
        <div className="cards">{packages.length ? packages.map(p=><div className={`card ${p.is_featured?"featured":""}`} key={p.id}><span className="tag">{p.is_featured?"KINACHOPENDEKEZWA":"AI VIDEO COURSE"}</span><h3>{p.name}</h3><div className="price">TSh {money(p.price_tzs)} <small>/ mara moja</small></div><p className="sub">{p.description}</p><ul>{(p.features||[]).map(f=><li key={f}>{f}</li>)}</ul><a className="btn" href="#jiunge" onClick={()=>setSelected(p.id)}>Chagua kifurushi</a></div>) : <div className="notice">Packages zitaonekana baada ya kuendesha SQL ya project kwenye Supabase.</div>}</div>
      </section>
      <section className="section" id="jiunge"><h2>Jiunge na mafunzo</h2><p className="sub">Jaza taarifa zako, chagua kifurushi na lipia kupitia simu yako.</p><form className="formbox" onSubmit={pay}><div style={{display:"flex",gap:10,marginBottom:20}}><button type="button" className={`btn ${mode === "signup" ? "" : "secondary"}`} onClick={()=>setMode("signup")}>Fungua akaunti</button><button type="button" className={`btn ${mode === "login" ? "" : "secondary"}`} onClick={()=>setMode("login")}>Ingia</button></div><div className="fields">
        <div className="field full"><label>Jina kamili {mode === "signup" ? "" : "(si lazima)"}</label><input required={mode === "signup"} value={name} onChange={e=>setName(e.target.value)} placeholder="Mfano: Asha Juma"/></div>
        <div className="field"><label>Email</label><input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="jina@email.com"/></div>
        <div className="field"><label>Nenosiri</label><input required minLength={8} type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Angalau herufi 8"/></div>        <div className="field"><label>Namba ya simu ya malipo</label><input required value={phone} onChange={e=>setPhone(e.target.value)} placeholder="07XXXXXXXX"/></div>
        <div className="field"><label>Kifurushi</label><select required value={selected} onChange={e=>setSelected(e.target.value)}>{packages.map(p=><option key={p.id} value={p.id}>{p.name} — TSh {money(p.price_tzs)}</option>)}</select></div>
        <div className="field"><label>Mtandao wa simu</label><select value={provider} onChange={e=>setProvider(e.target.value)}><option value="Mpesa">M-Pesa</option><option value="Airtel">Airtel Money</option><option value="Tigo">Mixx by Yas</option><option value="Halopesa">HaloPesa</option><option value="Azampesa">AzamPesa</option></select></div>
        <div className="field full"><button className="btn" disabled={busy || !packages.length}>{busy?"Tafadhali subiri...":"LIPA SASA"}</button><p className="hint">Baada ya kubonyeza, ombi la malipo litatumwa kwenye simu yako. Thibitisha kwa PIN yako. Hatuhifadhi PIN ya malipo.</p></div>
      </div>{message&&<div className="status" role="status">{message}{paymentId&&<div style={{marginTop:12}}><button type="button" className="btn secondary" disabled={busy || polling} onClick={checkPayment}>{polling?"Inafuatilia malipo...":"Angalia malipo tena"}</button></div>}</div>}</form></section>
      <footer className="footer">© {new Date().getFullYear()} AI Video Training. Haki zote zimehifadhiwa.</footer>
    </div>
  </main>;
}