import { useState, useEffect, useRef } from "react";

// ─────────────────────────────────────────
//  BRAND & HELPERS
// ─────────────────────────────────────────
const G = "#22c55e", R = "#e53535", A = "#f59e0b";
const BG = "#080808", C1 = "#111", C2 = "#1a1a1a", C3 = "#242424";
const BR = "#2a2a2a", TX = "#ebebeb", MT = "#555", MT2 = "#888";

const fmt  = n => `€ ${(+n||0).toFixed(2).replace(".",",")}`;
const fmtK = n => n>=1000 ? `€ ${(n/1000).toFixed(1).replace(".",",")}k` : `€ ${(+n||0).toFixed(0)}`;
const fmtDate = iso => new Date(iso).toLocaleDateString("it-IT",{day:"2-digit",month:"2-digit",year:"numeric"});
const mKey  = iso => { const d=new Date(iso); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; };
const mLabel= k => { const[y,m]=k.split("-"); return ["Gen","Feb","Mar","Apr","Mag","Giu","Lug","Ago","Set","Ott","Nov","Dic"][+m-1]+" "+y; };
const tot   = (voci=[]) => voci.reduce((s,v)=>(s+(+(v.prezzo)||0)*(+(v.qta)||1)),0);
const nId   = () => Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const prevN = n => `DS84-${new Date().getFullYear()}-${String(n).padStart(3,"0")}`;

// ─────────────────────────────────────────
//  STORAGE
// ─────────────────────────────────────────
const DB = "ds84_v2";
const loadDB = async () => {
  try {
    const raw = localStorage.getItem("ds84_v2");
    return raw ? JSON.parse(raw) : { preventivi: [], clienti: [], nextNum: 1 };
  } catch { return { preventivi: [], clienti: [], nextNum: 1 }; }
};
const saveDB = async (d) => {
  try { localStorage.setItem("ds84_v2", JSON.stringify(d)); } catch {}
};

// ─────────────────────────────────────────
//  AI CALL
// ─────────────────────────────────────────
async function aiGenera(input) {
  const r = await fetch("http://localhost:3001/api/genera", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ input })
  });
  return await r.json();
}

// ─────────────────────────────────────────
//  PDF HTML GENERATOR
// ─────────────────────────────────────────
const pdfHTML = (p) => `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Preventivo ${p.numero} - DS84 OFFICINE</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Helvetica Neue',Arial,sans-serif;background:#f5f5f5;padding:20px;color:#222}
  .page{background:#fff;max-width:780px;margin:0 auto;padding:40px;box-shadow:0 2px 20px rgba(0,0,0,.1)}
  .header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:32px;padding-bottom:24px;border-bottom:3px solid #111}
  .logo-wrap{display:flex;align-items:center;gap:12px}
  .logo-circle{width:64px;height:64px;background:#111;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0}
  .logo-text{line-height:1}
  .logo-ds{font-size:22px;font-weight:900;letter-spacing:-1px}
  .logo-d{color:#22c55e}.logo-s{color:#fff}.logo-84{color:#e53535;font-style:italic}
  .logo-sub{color:#bbb;font-size:9px;letter-spacing:4px;margin-top:2px}
  .officina-info{text-align:right;font-size:12px;color:#555;line-height:1.6}
  .officina-name{font-size:16px;font-weight:800;color:#111;letter-spacing:1px}
  .doc-type{background:#111;color:#fff;display:inline-block;padding:4px 14px;font-size:11px;font-weight:700;letter-spacing:3px;text-transform:uppercase;margin-bottom:20px}
  .meta{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:28px}
  .meta-box{background:#f9f9f9;border:1px solid #e5e5e5;border-radius:6px;padding:12px}
  .meta-label{font-size:9px;font-weight:700;letter-spacing:2px;color:#888;text-transform:uppercase;margin-bottom:4px}
  .meta-value{font-size:14px;font-weight:600;color:#111}
  .meta-sub{font-size:12px;color:#555;margin-top:2px}
  .lavoro-title{font-size:18px;font-weight:800;color:#111;margin-bottom:16px;padding:12px 14px;background:#f0f0f0;border-left:4px solid #111;border-radius:0 6px 6px 0}
  table{width:100%;border-collapse:collapse;margin-bottom:24px}
  thead tr{background:#111;color:#fff}
  th{padding:10px 12px;font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;text-align:left}
  th.r{text-align:right}
  tbody tr{border-bottom:1px solid #efefef}
  tbody tr:nth-child(even){background:#fafafa}
  td{padding:10px 12px;font-size:13px;color:#333;vertical-align:middle}
  td.r{text-align:right;font-weight:600}
  .tipo-badge{display:inline-block;font-size:9px;font-weight:700;padding:2px 7px;border-radius:10px;letter-spacing:.5px;text-transform:uppercase}
  .tipo-r{background:#dbeafe;color:#1d4ed8}
  .tipo-m{background:#fef9c3;color:#854d0e}
  .tipo-a{background:#f3f4f6;color:#374151}
  .totale-row{background:#111!important;color:#fff}
  .totale-row td{color:#fff!important;font-size:16px;font-weight:800;padding:14px 12px}
  .totale-row .eur{color:#22c55e;font-size:20px}
  .note{background:#fffbeb;border:1px solid #fde68a;border-radius:6px;padding:12px 14px;margin-bottom:24px;font-size:12px;color:#78350f;line-height:1.5}
  .note strong{display:block;margin-bottom:2px;font-size:10px;letter-spacing:1px;text-transform:uppercase}
  .footer{border-top:1px solid #e5e5e5;margin-top:32px;padding-top:16px;display:flex;justify-content:space-between;align-items:flex-end}
  .footer-left{font-size:11px;color:#888;line-height:1.6}
  .firma{text-align:right}
  .firma-line{width:160px;height:1px;background:#ccc;margin-bottom:4px;display:inline-block}
  .firma-label{font-size:10px;color:#888}
  .validity{font-size:11px;color:#ef4444;margin-top:8px}
  @media print{body{background:#fff;padding:0}.page{box-shadow:none;padding:24px}}
</style>
</head>
<body>
<div class="page">
  <div class="header">
    <div class="logo-wrap">
      <div class="logo-circle">
        <div class="logo-text">
          <div class="logo-ds"><span class="logo-d">D</span><span class="logo-s">S</span><span class="logo-84">84</span></div>
          <div class="logo-sub">OFFICINE</div>
        </div>
      </div>
      <div>
        <div style="font-size:20px;font-weight:900;letter-spacing:1px">DS84 OFFICINE</div>
        <div style="font-size:12px;color:#666">Officina meccanica professionale</div>
      </div>
    </div>
    <div class="officina-info">
      <div class="officina-name">DS84 OFFICINE</div>
      <div>Tel: _______________</div>
      <div>Email: _______________</div>
      <div>P.IVA: _______________</div>
    </div>
  </div>

  <div class="doc-type">Preventivo</div>

  <div class="meta">
    <div class="meta-box">
      <div class="meta-label">Numero preventivo</div>
      <div class="meta-value">${p.numero}</div>
      <div class="meta-sub">Data: ${fmtDate(p.data)}</div>
    </div>
    <div class="meta-box">
      <div class="meta-label">Cliente</div>
      <div class="meta-value">${p.cliente||"_______________"}</div>
      ${p.telefono ? `<div class="meta-sub">📞 ${p.telefono}</div>` : ""}
    </div>
    <div class="meta-box" style="grid-column:span 2">
      <div class="meta-label">Veicolo</div>
      <div class="meta-value">${p.veicolo}</div>
      ${p.targa ? `<div class="meta-sub">Targa: <strong>${p.targa.toUpperCase()}</strong></div>` : ""}
    </div>
  </div>

  <div class="lavoro-title">${p.descrizione_lavoro}</div>

  <table>
    <thead>
      <tr><th>Descrizione</th><th>Tipo</th><th class="r">Qtà</th><th class="r">Prezzo cad.</th><th class="r">Totale</th></tr>
    </thead>
    <tbody>
      ${p.voci.map(v=>`
      <tr>
        <td>${v.descrizione}</td>
        <td><span class="tipo-badge ${v.tipo==="ricambio"?"tipo-r":v.tipo==="manodopera"?"tipo-m":"tipo-a"}">${v.tipo==="ricambio"?"Ricambio":v.tipo==="manodopera"?"Manodopera":"Altro"}</span></td>
        <td class="r">${v.qta}${v.unita&&v.unita!=="pz"?" "+v.unita:""}</td>
        <td class="r">${fmt(v.prezzo)}</td>
        <td class="r">${fmt((+(v.prezzo)||0)*(+(v.qta)||1))}</td>
      </tr>`).join("")}
      <tr class="totale-row">
        <td colspan="4" style="letter-spacing:2px">TOTALE PREVENTIVO (IVA esclusa)</td>
        <td class="r eur">${fmt(tot(p.voci))}</td>
      </tr>
    </tbody>
  </table>

  ${p.note_tecniche ? `<div class="note"><strong>📋 Note tecniche</strong>${p.note_tecniche}</div>` : ""}

  <div class="footer">
    <div class="footer-left">
      <div>Il presente preventivo è valido per 30 giorni dalla data di emissione.</div>
      <div class="validity">I prezzi indicati sono al netto di IVA.</div>
    </div>
    <div class="firma">
      <div class="firma-line"></div>
      <div class="firma-label">Firma per accettazione</div>
    </div>
  </div>
</div>
<script>window.onload=()=>window.print();</script>
</body></html>`;

const scaricaPDF = p => {
  const blob = new Blob([pdfHTML(p)],{type:"text/html;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href=url; a.download=`Preventivo_${p.numero}.html`;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url),2000);
};

const whatsappTxt = p => {
  let t = `🔧 *PREVENTIVO DS84 OFFICINE*\n`;
  t += `📋 N° ${p.numero} — ${fmtDate(p.data)}\n`;
  t += `🚗 *${p.veicolo}*${p.targa?` (${p.targa.toUpperCase()})`:""}`;
  if(p.cliente) t+=`\n👤 ${p.cliente}`;
  t+=`\n\n*${p.descrizione_lavoro}*\n`;
  t+=`${"─".repeat(28)}\n`;
  p.voci.forEach(v=>{
    const tot2=((+(v.prezzo)||0)*(+(v.qta)||1)).toFixed(2).replace(".",",");
    t+=`• ${v.descrizione}`;
    if(v.qta>1) t+=` ×${v.qta}`;
    t+=` → *€ ${tot2}*\n`;
  });
  t+=`${"─".repeat(28)}\n`;
  t+=`💰 *TOTALE: ${fmt(tot(p.voci))}*\n`;
  if(p.note_tecniche) t+=`\nℹ️ ${p.note_tecniche}`;
  t+=`\n\n_DS84 OFFICINE — Preventivo valido 30 giorni_`;
  return t;
};

const csvMese = (lista) => {
  const h = "Numero;Data;Cliente;Veicolo;Targa;Lavoro;Totale\n";
  const rows = lista.map(p=>
    `${p.numero};${fmtDate(p.data)};${p.cliente||""};${p.veicolo};${p.targa||""};${p.descrizione_lavoro};${tot(p.voci).toFixed(2).replace(".",",")}`
  ).join("\n");
  const blob = new Blob(["\uFEFF"+h+rows],{type:"text/csv;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href=url; a.download=`DS84_${new Date().toLocaleDateString("it-IT")}.csv`;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url),2000);
};

// ─────────────────────────────────────────
//  DS84 LOGO SVG
// ─────────────────────────────────────────
const Logo = ({h=32}) => (
  <div style={{display:"flex",alignItems:"center",gap:8}}>
    <svg width={h*1.3} height={h} viewBox="0 0 52 40" fill="none">
      <ellipse cx="26" cy="34" rx="24" ry="5" fill="#000" opacity=".3"/>
      <path d="M4,27 L7,19 Q13,12 26,11 Q38,11 44,16 L49,20 L49,27 Q35,29 16,29 Z" fill={C2} stroke="white" strokeWidth="1.1"/>
      <path d="M13,19 Q19,11 30,11 Q40,11 44,16" stroke="white" strokeWidth="1.1" fill="none" strokeLinecap="round"/>
      <path d="M14,19 L45,19" stroke={BR} strokeWidth="0.5"/>
      <circle cx="14" cy="28" r="5.5" fill={BG} stroke="white" strokeWidth="1"/>
      <circle cx="40" cy="28" r="5.5" fill={BG} stroke="white" strokeWidth="1"/>
      <circle cx="14" cy="28" r="2" fill={C3}/><circle cx="40" cy="28" r="2" fill={C3}/>
    </svg>
    <div style={{lineHeight:1}}>
      <div style={{fontSize:h*0.55,fontWeight:900,fontFamily:"'Barlow Condensed',sans-serif",letterSpacing:-0.5}}>
        <span style={{color:G}}>D</span>
        <span style={{color:"#fff"}}>S</span>
        <span style={{color:R,fontStyle:"italic"}}>84</span>
      </div>
      <div style={{color:MT2,fontSize:h*0.22,letterSpacing:3,marginTop:1,fontFamily:"'Barlow Condensed',sans-serif"}}>OFFICINE</div>
    </div>
  </div>
);

// ─────────────────────────────────────────
//  COMPONENTS
// ─────────────────────────────────────────

const Btn = ({children,onClick,style={},disabled=false,color=G}) => (
  <button onClick={onClick} disabled={disabled} style={{
    background:disabled?"#1a1a1a":color, color:disabled?MT:"#000",
    border:"none", borderRadius:10, padding:"13px 16px", fontSize:14,
    fontWeight:700, cursor:disabled?"not-allowed":"pointer",
    fontFamily:"'Barlow Condensed',sans-serif", letterSpacing:0.5,
    opacity:disabled?0.5:1, transition:"opacity .15s", ...style
  }}>{children}</button>
);

const BtnSoft = ({children,onClick,style={}}) => (
  <button onClick={onClick} style={{
    background:C2, color:MT2, border:`1px solid ${BR}`, borderRadius:10,
    padding:"12px 16px", fontSize:13, fontWeight:600, cursor:"pointer",
    fontFamily:"'Barlow',sans-serif", ...style
  }}>{children}</button>
);

const Card = ({children,style={}}) => (
  <div style={{background:C1,border:`1px solid ${BR}`,borderRadius:12,padding:16,...style}}>
    {children}
  </div>
);

const Tag = ({tipo}) => {
  const cfg = {
    ricambio:{bg:"#1e3a5f",c:"#93c5fd",l:"Ricambio"},
    manodopera:{bg:"#78350f",c:"#fde68a",l:"Manodopera"},
    altro:{bg:C3,c:MT2,l:"Altro"}
  }[tipo]||{bg:C3,c:MT2,l:tipo};
  return <span style={{fontSize:9,fontWeight:700,background:cfg.bg,color:cfg.c,borderRadius:4,padding:"2px 6px",letterSpacing:0.5,textTransform:"uppercase"}}>{cfg.l}</span>;
};

// ─────────────────────────────────────────
//  SCREEN: DASHBOARD
// ─────────────────────────────────────────
function Dashboard({db,onNuovo,onArchivio}) {
  const now = new Date().toISOString();
  const mk = mKey(now);
  const mese = db.preventivi.filter(p=>mKey(p.data)===mk);
  const totMese = mese.reduce((s,p)=>s+tot(p.voci),0);
  const totAnno = db.preventivi.filter(p=>p.data.startsWith(new Date().getFullYear()+"")).reduce((s,p)=>s+tot(p.voci),0);
  const recenti = [...db.preventivi].sort((a,b)=>b.data.localeCompare(a.data)).slice(0,5);
  const oggi = new Date().toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"});

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      {/* Hero stats */}
      <div style={{background:`linear-gradient(135deg,#0d1f12 0%,${C1} 60%)`,border:`1px solid #1a3a1a`,borderRadius:16,padding:20}}>
        <div style={{fontSize:11,color:MT,letterSpacing:2,textTransform:"uppercase",marginBottom:4,fontFamily:"'Barlow Condensed',sans-serif"}}>Questo mese · {mLabel(mk)}</div>
        <div style={{fontSize:42,fontWeight:900,color:G,fontFamily:"'Barlow Condensed',sans-serif",lineHeight:1}}>{fmtK(totMese)}</div>
        <div style={{fontSize:13,color:MT2,marginTop:6}}>{mese.length} preventiv{mese.length===1?"o":"i"} · Anno {fmtK(totAnno)}</div>
        <button onClick={onNuovo} style={{
          marginTop:16,width:"100%",background:G,color:"#000",border:"none",
          borderRadius:12,padding:"16px",fontSize:16,fontWeight:900,
          cursor:"pointer",fontFamily:"'Barlow Condensed',sans-serif",letterSpacing:1,
          display:"flex",alignItems:"center",justifyContent:"center",gap:8
        }}>
          <span style={{fontSize:20}}>⚡</span> NUOVO PREVENTIVO
        </button>
      </div>

      {/* Quick stats row */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
        <Card style={{padding:14}}>
          <div style={{fontSize:10,color:MT,letterSpacing:1.5,textTransform:"uppercase",fontFamily:"'Barlow Condensed',sans-serif"}}>Preventivi oggi</div>
          <div style={{fontSize:28,fontWeight:900,color:TX,fontFamily:"'Barlow Condensed',sans-serif",marginTop:2}}>
            {db.preventivi.filter(p=>p.data.startsWith(new Date().toISOString().slice(0,10))).length}
          </div>
        </Card>
        <Card style={{padding:14,cursor:"pointer"}} onClick={onArchivio}>
          <div style={{fontSize:10,color:MT,letterSpacing:1.5,textTransform:"uppercase",fontFamily:"'Barlow Condensed',sans-serif"}}>Totale archivio</div>
          <div style={{fontSize:28,fontWeight:900,color:TX,fontFamily:"'Barlow Condensed',sans-serif",marginTop:2}}>{db.preventivi.length}</div>
        </Card>
      </div>

      {/* Ultimi preventivi */}
      {recenti.length > 0 && (
        <div>
          <div style={{fontSize:11,color:MT,letterSpacing:2,textTransform:"uppercase",fontFamily:"'Barlow Condensed',sans-serif",marginBottom:10}}>Ultimi preventivi</div>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {recenti.map(p=>(
              <div key={p.id} style={{background:C2,border:`1px solid ${BR}`,borderRadius:10,padding:"12px 14px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontFamily:"'Barlow Condensed',sans-serif",fontSize:16,fontWeight:700,color:TX}}>{p.veicolo}</div>
                  <div style={{fontSize:12,color:MT2,marginTop:2}}>{p.descrizione_lavoro}</div>
                  <div style={{fontSize:11,color:MT,marginTop:2}}>{p.numero} · {fmtDate(p.data)}</div>
                </div>
                <div style={{fontFamily:"'Barlow Condensed',sans-serif",fontSize:20,fontWeight:900,color:A,flexShrink:0,marginLeft:8}}>{fmt(tot(p.voci))}</div>
              </div>
            ))}
          </div>
          <button onClick={onArchivio} style={{width:"100%",marginTop:10,background:"none",border:`1px solid ${BR}`,color:MT2,borderRadius:8,padding:"10px",fontSize:13,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>
            Vedi tutto l'archivio →
          </button>
        </div>
      )}

      {recenti.length===0 && (
        <div style={{textAlign:"center",padding:"32px 0",color:MT}}>
          <div style={{fontSize:40,marginBottom:12}}>🔧</div>
          <div style={{fontFamily:"'Barlow Condensed',sans-serif",fontSize:18,color:MT2}}>Nessun preventivo ancora</div>
          <div style={{fontSize:13,marginTop:4}}>Tocca il pulsante verde per iniziare</div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────
//  SCREEN: NUOVO PREVENTIVO
// ─────────────────────────────────────────
function Nuovo({onGenerated,onBack}) {
  const [input,setInput]=useState("");
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const ref=useRef();
  useEffect(()=>{ setTimeout(()=>ref.current?.focus(),200); },[]);

  const genera = async () => {
    if(!input.trim()) return;
    setLoading(true); setError("");
    try { const r=await aiGenera(input); onGenerated(r,input); }
    catch(e){ setError("Errore di rete. Riprova."); }
    setLoading(false);
  };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:4}}>
        <button onClick={onBack} style={{background:"none",border:"none",color:MT2,cursor:"pointer",fontSize:18,padding:"4px 0"}}>←</button>
        <div style={{fontFamily:"'Barlow Condensed',sans-serif",fontSize:22,fontWeight:800,color:TX}}>Nuovo Preventivo</div>
      </div>

      <Card>
        <div style={{fontSize:11,color:MT,letterSpacing:2,textTransform:"uppercase",fontFamily:"'Barlow Condensed',sans-serif",marginBottom:10}}>Descrivi il lavoro</div>
        <textarea ref={ref} value={input} onChange={e=>setInput(e.target.value)}
          onKeyDown={e=>{ if(e.key==="Enter"&&e.metaKey) genera(); }}
          rows={4} placeholder={"Golf 2015 freni\nFiat 500 tagliando 60.000 km\nBMW 320d olio filtri\nOpel Astra cinghia distribuzione"}
          style={{width:"100%",background:BG,border:`1px solid ${BR}`,borderRadius:8,color:TX,
          fontSize:15,padding:"12px 14px",resize:"none",lineHeight:1.6,fontFamily:"'Barlow',sans-serif",marginBottom:12}}
        />
        {error && <div style={{color:"#f87171",fontSize:12,marginBottom:10}}>{error}</div>}
        <Btn onClick={genera} disabled={loading||!input.trim()} style={{width:"100%",padding:"15px",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          {loading ? (
            <><LoadingDots/> Analisi in corso...</>
          ) : (
            <><span style={{fontSize:20}}>⚡</span> GENERA PREVENTIVO</>
          )}
        </Btn>
      </Card>

      {loading && (
        <Card style={{textAlign:"center",padding:"28px 16px",background:"#0d1f12",border:`1px solid #1a3a1a`}}>
          <LoadingDots big/>
          <div style={{color:G,fontFamily:"'Barlow Condensed',sans-serif",fontSize:16,marginTop:12,letterSpacing:1}}>L'AI sta costruendo il preventivo...</div>
          <div style={{color:MT,fontSize:12,marginTop:4}}>Identifico le voci tecniche per il tuo veicolo</div>
        </Card>
      )}

      <Card style={{background:C2,border:"none",padding:14}}>
        <div style={{fontSize:11,color:MT,letterSpacing:1.5,fontFamily:"'Barlow Condensed',sans-serif",marginBottom:8,textTransform:"uppercase"}}>Esempi rapidi</div>
        {["Golf VII 2015 pastiglie e dischi ant","Fiat 500 tagliando 60.000 km","BMW 320d filtro olio + olio 5W30","Fiat Punto cinghia distribuzione"].map(ex=>(
          <button key={ex} onClick={()=>setInput(ex)} style={{display:"block",width:"100%",textAlign:"left",background:"none",border:`1px solid ${BR}`,borderRadius:6,color:MT2,fontSize:13,padding:"8px 10px",cursor:"pointer",marginBottom:6,fontFamily:"'Barlow',sans-serif"}}>
            ↗ {ex}
          </button>
        ))}
      </Card>
    </div>
  );
}

// ─────────────────────────────────────────
//  SCREEN: EDIT PREVENTIVO
// ─────────────────────────────────────────
function EditPreventivo({prev,onChange,onPreview,onBack}) {
  const updateVoce=(id,k,v)=>onChange({...prev,voci:prev.voci.map(x=>x.id===id?{...x,[k]:v}:x)});
  const removeVoce=id=>onChange({...prev,voci:prev.voci.filter(x=>x.id!==id)});
  const addVoce=()=>onChange({...prev,voci:[...prev.voci,{id:nId(),descrizione:"",tipo:"manodopera",qta:1,prezzo:0,unita:"ore"}]});
  const totale2=tot(prev.voci);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{display:"flex",alignItems:"center",gap:12}}>
        <button onClick={onBack} style={{background:"none",border:"none",color:MT2,cursor:"pointer",fontSize:18}}>←</button>
        <div>
          <div style={{fontFamily:"'Barlow Condensed',sans-serif",fontSize:20,fontWeight:800,color:A}}>{prev.veicolo}</div>
          <div style={{fontSize:12,color:MT2}}>{prev.descrizione_lavoro}</div>
        </div>
      </div>

      {/* Cliente & Targa */}
      <Card>
        <div style={{fontSize:11,color:MT,letterSpacing:1.5,textTransform:"uppercase",fontFamily:"'Barlow Condensed',sans-serif",marginBottom:10}}>Dati cliente</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          {[{k:"cliente",ph:"Nome cliente",label:"Cliente"},{k:"telefono",ph:"Telefono",label:"Telefono"},{k:"veicolo",ph:"Veicolo",label:"Veicolo"},{k:"targa",ph:"Targa",label:"Targa"}].map(f=>(
            <div key={f.k}>
              <div style={{fontSize:10,color:MT,marginBottom:3,letterSpacing:1}}>{f.label.toUpperCase()}</div>
              <input value={prev[f.k]||""} onChange={e=>onChange({...prev,[f.k]:e.target.value})}
                placeholder={f.ph} style={{width:"100%",background:BG,border:`1px solid ${BR}`,borderRadius:6,color:TX,fontSize:13,padding:"8px 10px",fontFamily:"'Barlow',sans-serif"}}/>
            </div>
          ))}
        </div>
      </Card>

      {/* Voci */}
      <div>
        <div style={{fontSize:11,color:MT,letterSpacing:1.5,textTransform:"uppercase",fontFamily:"'Barlow Condensed',sans-serif",marginBottom:10,display:"flex",justifyContent:"space-between"}}>
          <span>Voci preventivo</span>
          <span style={{color:MT2}}>{prev.voci.length} voci</span>
        </div>

        {prev.voci.map((v,i)=>(
          <div key={v.id} style={{background:C1,border:`1px solid ${BR}`,borderRadius:10,marginBottom:8,overflow:"hidden",
            borderLeft:`3px solid ${v.tipo==="ricambio"?"#3b82f6":v.tipo==="manodopera"?A:MT}`}}>
            <div style={{padding:"10px 12px 6px"}}>
              <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:6}}>
                <Tag tipo={v.tipo}/>
                <select value={v.tipo} onChange={e=>updateVoce(v.id,"tipo",e.target.value)}
                  style={{background:"none",border:"none",color:MT,fontSize:11,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>
                  <option value="ricambio">Ricambio</option>
                  <option value="manodopera">Manodopera</option>
                  <option value="altro">Altro</option>
                </select>
                <button onClick={()=>removeVoce(v.id)} style={{marginLeft:"auto",background:"none",border:"none",color:MT,cursor:"pointer",fontSize:16,padding:"0 4px"}}>×</button>
              </div>
              <input value={v.descrizione} onChange={e=>updateVoce(v.id,"descrizione",e.target.value)}
                placeholder="Descrizione voce..." style={{width:"100%",background:"transparent",border:"none",borderBottom:`1px solid ${BR}`,color:TX,fontSize:14,padding:"4px 0",fontFamily:"'Barlow',sans-serif",marginBottom:8}}/>
              <div style={{display:"flex",gap:8,alignItems:"center"}}>
                <div style={{flex:1}}>
                  <div style={{fontSize:9,color:MT,letterSpacing:1,marginBottom:3}}>QUANTITÀ</div>
                  <div style={{display:"flex",alignItems:"center",background:BG,border:`1px solid ${BR}`,borderRadius:6,overflow:"hidden"}}>
                    <button onClick={()=>updateVoce(v.id,"qta",Math.max(1,(+v.qta||1)-1))} style={{background:"none",border:"none",color:MT2,padding:"6px 10px",cursor:"pointer",fontSize:16}}>−</button>
                    <span style={{flex:1,textAlign:"center",fontSize:14,fontWeight:700,color:TX}}>{v.qta}</span>
                    <button onClick={()=>updateVoce(v.id,"qta",(+v.qta||1)+1)} style={{background:"none",border:"none",color:MT2,padding:"6px 10px",cursor:"pointer",fontSize:16}}>+</button>
                  </div>
                </div>
                <div style={{flex:2}}>
                  <div style={{fontSize:9,color:MT,letterSpacing:1,marginBottom:3}}>PREZZO UNITARIO</div>
                  <div style={{display:"flex",alignItems:"center",background:BG,border:`1px solid ${BR}`,borderRadius:6,overflow:"hidden"}}>
                    <span style={{padding:"0 8px",color:MT,fontSize:14}}>€</span>
                    <input type="number" min="0" step="0.01" value={v.prezzo||""} onChange={e=>updateVoce(v.id,"prezzo",e.target.value)}
                      placeholder="0,00" style={{flex:1,background:"transparent",border:"none",color:TX,fontSize:14,padding:"8px 4px",fontFamily:"'Barlow',sans-serif"}}/>
                  </div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontSize:9,color:MT,letterSpacing:1,marginBottom:3}}>TOTALE</div>
                  <div style={{fontSize:15,fontWeight:800,color:TX,fontFamily:"'Barlow Condensed',sans-serif"}}>{fmt((+(v.prezzo)||0)*(+(v.qta)||1))}</div>
                </div>
              </div>
            </div>
          </div>
        ))}

        <button onClick={addVoce} style={{width:"100%",background:"none",border:`1.5px dashed ${BR}`,borderRadius:10,color:MT,fontSize:13,padding:"12px",cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>
          + Aggiungi voce
        </button>
      </div>

      {/* Note */}
      <Card>
        <div style={{fontSize:10,color:MT,letterSpacing:1,textTransform:"uppercase",marginBottom:6}}>Note tecniche (opzionale)</div>
        <textarea value={prev.note_tecniche||""} onChange={e=>onChange({...prev,note_tecniche:e.target.value})}
          rows={2} placeholder="Es: Verificare stato pinze freno..."
          style={{width:"100%",background:BG,border:`1px solid ${BR}`,borderRadius:6,color:TX,fontSize:13,padding:"8px",resize:"none",fontFamily:"'Barlow',sans-serif"}}/>
      </Card>

      {/* Totale bar */}
      <div style={{background:`linear-gradient(90deg,#0d1f12,${C1})`,border:`1px solid #1a3a1a`,borderRadius:12,padding:"16px 20px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div>
          <div style={{fontSize:10,color:MT,letterSpacing:2,textTransform:"uppercase",fontFamily:"'Barlow Condensed',sans-serif"}}>Totale preventivo</div>
          <div style={{fontSize:11,color:MT,marginTop:2}}>IVA esclusa</div>
        </div>
        <div style={{fontFamily:"'Barlow Condensed',sans-serif",fontSize:32,fontWeight:900,color:G}}>{fmt(totale2)}</div>
      </div>

      <Btn onClick={onPreview} style={{width:"100%",padding:"15px",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
        <span>📄</span> ANTEPRIMA & SALVA
      </Btn>
    </div>
  );
}

// ─────────────────────────────────────────
//  SCREEN: PREVIEW & AZIONI
// ─────────────────────────────────────────
function Preview({prev,onSalva,onEdit,onBack,saved}) {
  const [copied,setCopied]=useState(false);
  const [pdfDone,setPdfDone]=useState(false);
  const totale2=tot(prev.voci);

  const copyWA=()=>{
    navigator.clipboard.writeText(whatsappTxt(prev));
    setCopied(true); setTimeout(()=>setCopied(false),2500);
  };
  const handlePDF=()=>{ scaricaPDF(prev); setPdfDone(true); setTimeout(()=>setPdfDone(false),3000); };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{display:"flex",alignItems:"center",gap:12}}>
        <button onClick={onBack} style={{background:"none",border:"none",color:MT2,cursor:"pointer",fontSize:18}}>←</button>
        <div style={{fontFamily:"'Barlow Condensed',sans-serif",fontSize:20,fontWeight:800,color:TX}}>Anteprima preventivo</div>
      </div>

      {/* Document preview */}
      <div style={{background:"#fff",borderRadius:14,padding:20,color:"#111",boxShadow:"0 4px 24px rgba(0,0,0,.5)"}}>
        {/* Header */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,paddingBottom:14,borderBottom:"2px solid #111"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:44,height:44,background:"#111",borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center"}}>
              <div style={{fontFamily:"'Barlow Condensed',sans-serif",fontWeight:900,fontSize:14,lineHeight:1,textAlign:"center"}}>
                <span style={{color:G}}>D</span><span style={{color:"#fff"}}>S</span><span style={{color:R,fontStyle:"italic"}}>84</span>
                <div style={{color:"#888",fontSize:7,letterSpacing:2}}>OFFICINE</div>
              </div>
            </div>
            <div><div style={{fontWeight:800,fontSize:14}}>DS84 OFFICINE</div><div style={{fontSize:11,color:"#666"}}>Officina meccanica</div></div>
          </div>
          <div style={{textAlign:"right"}}>
            <div style={{fontSize:11,color:"#888",fontWeight:600,letterSpacing:1}}>PREVENTIVO</div>
            <div style={{fontWeight:800,fontSize:13}}>{prev.numero}</div>
            <div style={{fontSize:11,color:"#888"}}>{fmtDate(prev.data)}</div>
          </div>
        </div>

        {/* Info */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
          <div style={{background:"#f5f5f5",borderRadius:6,padding:"8px 10px"}}>
            <div style={{fontSize:9,color:"#888",fontWeight:700,letterSpacing:1,textTransform:"uppercase"}}>Cliente</div>
            <div style={{fontSize:13,fontWeight:600}}>{prev.cliente||"—"}</div>
            {prev.telefono&&<div style={{fontSize:11,color:"#666"}}>{prev.telefono}</div>}
          </div>
          <div style={{background:"#f5f5f5",borderRadius:6,padding:"8px 10px"}}>
            <div style={{fontSize:9,color:"#888",fontWeight:700,letterSpacing:1,textTransform:"uppercase"}}>Veicolo</div>
            <div style={{fontSize:13,fontWeight:600}}>{prev.veicolo}</div>
            {prev.targa&&<div style={{fontSize:11,color:"#666"}}>Targa: {prev.targa.toUpperCase()}</div>}
          </div>
        </div>

        <div style={{background:"#111",color:"#fff",padding:"8px 12px",borderRadius:"6px 6px 0 0",fontSize:13,fontWeight:700}}>{prev.descrizione_lavoro}</div>

        {/* Voci table */}
        <div style={{border:"1px solid #e5e5e5",borderTop:"none",borderRadius:"0 0 6px 6px",overflow:"hidden",marginBottom:14}}>
          {prev.voci.map((v,i)=>(
            <div key={v.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 12px",borderBottom:i<prev.voci.length-1?"1px solid #f0f0f0":"none",background:i%2===0?"#fff":"#fafafa"}}>
              <div style={{flex:1}}>
                <div style={{fontSize:12,fontWeight:600,color:"#222"}}>{v.descrizione}</div>
                <div style={{fontSize:10,color:"#888"}}>{v.tipo==="ricambio"?"Ricambio":"Manodopera"}{v.qta>1?` × ${v.qta}`:""}</div>
              </div>
              <div style={{fontWeight:700,fontSize:13,color:"#111",flexShrink:0,marginLeft:8}}>{fmt((+(v.prezzo)||0)*(+(v.qta)||1))}</div>
            </div>
          ))}
          <div style={{display:"flex",justifyContent:"space-between",padding:"12px",background:"#111",color:"#fff"}}>
            <span style={{fontWeight:700,fontSize:13,letterSpacing:1}}>TOTALE (IVA esclusa)</span>
            <span style={{fontWeight:900,fontSize:18,color:G}}>{fmt(totale2)}</span>
          </div>
        </div>

        {prev.note_tecniche&&(
          <div style={{background:"#fffbeb",border:"1px solid #fde68a",borderRadius:6,padding:"8px 10px",fontSize:11,color:"#854d0e"}}>
            📋 {prev.note_tecniche}
          </div>
        )}
      </div>

      {/* Azioni */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
        <button onClick={handlePDF} style={{background:pdfDone?"#14532d":"#1e293b",border:`1px solid ${pdfDone?"#166534":"#334155"}`,color:pdfDone?"#86efac":"#94a3b8",borderRadius:10,padding:"14px 10px",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"'Barlow Condensed',sans-serif",letterSpacing:0.5,display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
          {pdfDone ? "✓ PDF Scaricato" : "📄 Scarica PDF"}
        </button>
        <button onClick={copyWA} style={{background:copied?"#14532d":"#0d2b1a",border:`1px solid ${copied?"#166534":"#1a4a2a"}`,color:copied?"#86efac":"#4ade80",borderRadius:10,padding:"14px 10px",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"'Barlow Condensed',sans-serif",letterSpacing:0.5,display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
          {copied ? "✓ Copiato!" : "📋 Copia x WA"}
        </button>
      </div>

      <div style={{display:"flex",gap:10}}>
        <BtnSoft onClick={onEdit} style={{flex:1,textAlign:"center"}}>✏️ Modifica</BtnSoft>
        {!saved && <Btn onClick={onSalva} style={{flex:2,display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
          <span>💾</span> SALVA IN ARCHIVIO
        </Btn>}
        {saved && <div style={{flex:2,background:"#14532d",border:"1px solid #166534",color:"#86efac",borderRadius:10,padding:"13px",fontSize:14,fontWeight:700,textAlign:"center",fontFamily:"'Barlow Condensed',sans-serif"}}>✓ Salvato</div>}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────
//  SCREEN: ARCHIVIO
// ─────────────────────────────────────────
function Archivio({db,onBack,onOpen}) {
  const [filter,setFilter]=useState("");
  const lista = [...db.preventivi].sort((a,b)=>b.data.localeCompare(a.data));
  const filtered = filter ? lista.filter(p=>
    p.veicolo?.toLowerCase().includes(filter.toLowerCase())||
    p.cliente?.toLowerCase().includes(filter.toLowerCase())||
    p.numero?.toLowerCase().includes(filter.toLowerCase())
  ) : lista;

  const byMonth = filtered.reduce((acc,p)=>{
    const k=mKey(p.data); if(!acc[k])acc[k]=[]; acc[k].push(p); return acc;
  },{});
  const months = Object.keys(byMonth).sort().reverse();
  const totAll = lista.reduce((s,p)=>s+tot(p.voci),0);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{display:"flex",alignItems:"center",gap:12}}>
        <button onClick={onBack} style={{background:"none",border:"none",color:MT2,cursor:"pointer",fontSize:18}}>←</button>
        <div style={{fontFamily:"'Barlow Condensed',sans-serif",fontSize:22,fontWeight:800,color:TX}}>Archivio</div>
        <div style={{marginLeft:"auto",fontFamily:"'Barlow Condensed',sans-serif",fontSize:16,color:A}}>{fmt(totAll)}</div>
      </div>

      <div style={{display:"flex",alignItems:"center",background:C1,border:`1px solid ${BR}`,borderRadius:10,overflow:"hidden"}}>
        <span style={{padding:"0 12px",color:MT}}>🔍</span>
        <input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Cerca per cliente, veicolo, numero..."
          style={{flex:1,background:"none",border:"none",color:TX,fontSize:14,padding:"12px 0",fontFamily:"'Barlow',sans-serif"}}/>
      </div>

      {months.length===0 && (
        <div style={{textAlign:"center",padding:"40px 0",color:MT}}>
          <div style={{fontSize:36,marginBottom:8}}>📂</div>
          <div>{filter?"Nessun risultato":"Archivio vuoto"}</div>
        </div>
      )}

      {months.map(mk=>{
        const mese=byMonth[mk];
        const totM=mese.reduce((s,p)=>s+tot(p.voci),0);
        return (
          <div key={mk}>
            <div style={{display:"flex",justifyContent:"space-between",padding:"6px 4px",marginBottom:6}}>
              <div style={{fontFamily:"'Barlow Condensed',sans-serif",fontSize:14,fontWeight:700,color:MT2,letterSpacing:1}}>{mLabel(mk).toUpperCase()}</div>
              <div style={{display:"flex",gap:12,fontSize:12,color:MT}}>
                <span>{mese.length} preventivi</span>
                <span style={{color:A,fontWeight:700}}>{fmt(totM)}</span>
                <button onClick={()=>csvMese(mese)} style={{background:"none",border:"none",color:G,cursor:"pointer",fontSize:11,fontWeight:700,fontFamily:"'Barlow',sans-serif"}}>CSV ↓</button>
              </div>
            </div>
            {mese.map(p=>(
              <div key={p.id} onClick={()=>onOpen(p)} style={{background:C1,border:`1px solid ${BR}`,borderRadius:10,padding:"12px 14px",marginBottom:8,cursor:"pointer"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
                  <div style={{fontFamily:"'Barlow Condensed',sans-serif",fontSize:17,fontWeight:700,color:TX}}>{p.veicolo}</div>
                  <div style={{fontFamily:"'Barlow Condensed',sans-serif",fontSize:18,fontWeight:900,color:A}}>{fmt(tot(p.voci))}</div>
                </div>
                <div style={{display:"flex",justifyContent:"space-between",marginTop:4}}>
                  <div style={{fontSize:12,color:MT2}}>{p.descrizione_lavoro}</div>
                  <div style={{fontSize:11,color:MT}}>{p.numero}</div>
                </div>
                {p.cliente&&<div style={{fontSize:11,color:MT,marginTop:2}}>👤 {p.cliente}</div>}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────
//  LOADING DOTS
// ─────────────────────────────────────────
const LoadingDots = ({big=false}) => (
  <span style={{display:"inline-flex",gap:big?6:4,alignItems:"center"}}>
    <span style={{width:big?10:6,height:big?10:6,background:"#22c55e",borderRadius:"50%",display:"inline-block",opacity:0.3}}/>
    <span style={{width:big?10:6,height:big?10:6,background:"#22c55e",borderRadius:"50%",display:"inline-block",opacity:0.6}}/>
    <span style={{width:big?10:6,height:big?10:6,background:"#22c55e",borderRadius:"50%",display:"inline-block",opacity:1}}/>
  </span>
);

// ─────────────────────────────────────────
//  BOTTOM NAV
// ─────────────────────────────────────────
const NAV=[{id:"home",icon:"🏠",label:"Home"},{id:"nuovo",icon:"⚡",label:"Nuovo"},{id:"archivio",icon:"📂",label:"Archivio"}];
const BottomNav = ({active,onChange,hasPrev}) => (
  <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:480,
    background:C1,borderTop:`1px solid ${BR}`,display:"flex",zIndex:100,paddingBottom:"env(safe-area-inset-bottom,0px)"}}>
    {NAV.map(n=>(
      <button key={n.id} onClick={()=>onChange(n.id)} style={{flex:1,background:n.id==="nuovo"&&active!=="nuovo"?`linear-gradient(180deg,${G}22,transparent)`:"none",
        border:"none",color:active===n.id?(n.id==="nuovo"?G:G):MT,padding:"12px 8px 10px",cursor:"pointer",
        display:"flex",flexDirection:"column",alignItems:"center",gap:3,transition:"color .15s"}}>
        <span style={{fontSize:n.id==="nuovo"?22:18}}>{n.icon}</span>
        <span style={{fontSize:10,fontWeight:700,fontFamily:"'Barlow Condensed',sans-serif",letterSpacing:0.5}}>{n.label}</span>
      </button>
    ))}
  </div>
);

// ─────────────────────────────────────────
//  APP
// ─────────────────────────────────────────
export default function App() {
  const [db,setDb]=useState({preventivi:[],clienti:[],nextNum:1});
  const [dbLoaded,setDbLoaded]=useState(false);
  const [screen,setScreen]=useState("home");
  const [draft,setDraft]=useState(null);
  const [savedId,setSavedId]=useState(null);
  const [viewPrev,setViewPrev]=useState(null);

  useEffect(()=>{ loadDB().then(d=>{ setDb(d); setDbLoaded(true); }); },[]);

  const persist = d => { setDb(d); saveDB(d); };

  const onGenerated = (aiResult, inputOrig) => {
    const num = prevN(db.nextNum);
    const p = {
      id: nId(), numero: num, data: new Date().toISOString(),
      inputOriginale: inputOrig, stato: "bozza",
      cliente: "", telefono: "", targa: aiResult.targa||"",
      veicolo: aiResult.veicolo, descrizione_lavoro: aiResult.descrizione_lavoro,
      voci: aiResult.voci.map(v=>({...v,id:nId()})),
      note_tecniche: aiResult.note_tecniche||""
    };
    setDraft(p); setSavedId(null); setScreen("edit");
  };

  const onSalva = () => {
    const newDb = {...db, preventivi:[draft,...db.preventivi.filter(p=>p.id!==draft.id)], nextNum:db.nextNum+1};
    persist(newDb); setSavedId(draft.id);
  };

  const onOpenFromArchivio = p => { setViewPrev(p); setScreen("view"); };
  const onDeleteFromArchivio = p => { persist({...db,preventivi:db.preventivi.filter(x=>x.id!==p.id)}); setScreen("archivio"); setViewPrev(null); };

  if(!dbLoaded) return (
    <div style={{background:BG,minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center"}}>
      <div style={{textAlign:"center"}}><Logo h={40}/><div style={{color:MT,marginTop:20,fontSize:13}}>Caricamento...</div></div>
    </div>
  );

  return (
    <div style={{background:BG,minHeight:"100vh",fontFamily:"'Barlow',sans-serif",color:TX,maxWidth:480,margin:"0 auto",position:"relative",paddingBottom:80}}>
      {/* Header */}
      <div style={{background:C1,borderBottom:`1px solid ${BR}`,padding:"14px 16px",position:"sticky",top:0,zIndex:50,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <Logo h={32}/>
        <div style={{fontSize:11,color:MT,textAlign:"right",fontFamily:"'Barlow Condensed',sans-serif"}}>
          <div>{new Date().toLocaleDateString("it-IT",{weekday:"short",day:"numeric",month:"short"})}</div>
          <div style={{color:G,fontWeight:700}}>{db.preventivi.filter(p=>mKey(p.data)===mKey(new Date().toISOString())).length} prev. questo mese</div>
        </div>
      </div>

      {/* Body */}
      <div style={{padding:16,animation:"fadeIn .2s ease"}}>
        {screen==="home" && (
          <Dashboard db={db} onNuovo={()=>setScreen("nuovo")} onArchivio={()=>setScreen("archivio")}/>
        )}
        {screen==="nuovo" && (
          <Nuovo onGenerated={onGenerated} onBack={()=>setScreen("home")}/>
        )}
        {screen==="edit" && draft && (
          <EditPreventivo prev={draft} onChange={setDraft} onPreview={()=>{
  if(!draft.veicolo || draft.veicolo==="Da specificare"){
    alert("⚠️ Inserisci il veicolo"); return;
  }
  if(draft.voci.length===0){
    alert("⚠️ Aggiungi almeno una voce"); return;
  }
  const senzaPrezzo=draft.voci.find(v=>!v.prezzo||v.prezzo==0);
  if(senzaPrezzo){
    alert(`⚠️ Prezzo mancante: "${senzaPrezzo.descrizione}"`); return;
  }
  setScreen("preview");
}} onBack={()=>setScreen("nuovo")}/>
        )}
        {screen==="preview" && draft && (
          <Preview prev={draft} onSalva={onSalva} onEdit={()=>setScreen("edit")} onBack={()=>setScreen("edit")} saved={savedId===draft.id}/>
        )}
        {screen==="archivio" && (
          <Archivio db={db} onBack={()=>setScreen("home")} onOpen={onOpenFromArchivio}/>
        )}
        {screen==="view" && viewPrev && (
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            <Preview prev={viewPrev} onEdit={()=>{}} onBack={()=>setScreen("archivio")} saved={true}/>
            <button onClick={()=>onDeleteFromArchivio(viewPrev)} style={{background:"none",border:`1px solid #3f1212`,color:"#ef4444",borderRadius:8,padding:"10px",fontSize:12,cursor:"pointer",fontFamily:"'Barlow',sans-serif"}}>
              🗑 Elimina preventivo
            </button>
          </div>
        )}
      </div>

      {/* Bottom nav */}
      <BottomNav active={screen==="home"?"home":screen==="archivio"||screen==="view"?"archivio":"nuovo"}
        onChange={id=>{ if(id==="home")setScreen("home"); else if(id==="nuovo"){setDraft(null);setSavedId(null);setScreen("nuovo");} else setScreen("archivio"); }}/>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;600;700;800;900&family=Barlow:wght@400;500;600;700&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        input,textarea,select{outline:none}
        input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none}
        @keyframes blink{0%,80%,100%{opacity:.2;transform:scale(.7)}40%{opacity:1;transform:scale(1)}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
        ::-webkit-scrollbar{width:4px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:#333;border-radius:2px}
      `}</style>
    </div>
  );
}
