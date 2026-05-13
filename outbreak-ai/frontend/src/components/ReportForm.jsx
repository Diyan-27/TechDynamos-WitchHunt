import React, { useState } from 'react';
import { api } from '../api';

const SYMPTOMS = ['Fever','Cough','Fatigue','Breathlessness','Loss of taste/smell','Headache','Body ache','Sore throat','Diarrhea','Chills'];

export default function ReportForm({ onClose, states=[], diseases=[] }) {
  const [form, setForm]       = useState({ state:'', disease:'', symptoms:[], severity:'', reporter_type:'citizen' });
  const [submitted, setDone]  = useState(false);
  const [loading, setLoading] = useState(false);

  const toggle = (s) => setForm(f => ({ ...f, symptoms: f.symptoms.includes(s) ? f.symptoms.filter(x=>x!==s) : [...f.symptoms, s] }));
  const valid  = form.state && form.disease && form.severity && form.symptoms.length > 0;

  const submit = async () => {
    if (!valid) return;
    setLoading(true);
    try { await api.submitReport(form); setDone(true); } catch(e){ console.error(e); }
    setLoading(false);
  };

  if (submitted) return (
    <div style={M.modal}>
      <div style={M.box}>
        <div style={{ textAlign:'center', padding:'40px 24px' }}>
          <div style={{ fontSize:40, marginBottom:12 }}>✓</div>
          <div style={{ fontSize:17, fontWeight:600, color:'#1a1814', marginBottom:6 }}>Report Submitted</div>
          <div style={{ fontSize:13, color:'#9b9690', marginBottom:20 }}>Thank you. Your report helps improve outbreak detection.</div>
          <button onClick={onClose} style={M.btn}>Close</button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={M.modal} onClick={onClose}>
      <div style={M.box} onClick={e=>e.stopPropagation()}>
        <div style={M.hdr}>
          <div>
            <div style={{ fontSize:10, color:'#9b9690', fontFamily:'JetBrains Mono', marginBottom:3 }}>CITIZEN REPORT</div>
            <h3 style={{ fontSize:19, fontWeight:600, color:'#1a1814' }}>Report Symptoms</h3>
          </div>
          <button onClick={onClose} style={{ background:'none', border:'none', fontSize:18, cursor:'pointer', color:'#9b9690' }}>✕</button>
        </div>

        <div style={M.body}>
          {/* state */}
          <div style={M.field}>
            <label style={M.label}>State</label>
            <select value={form.state} onChange={e=>setForm(f=>({...f,state:e.target.value}))} style={M.sel}>
              <option value="">Select state</option>
              {states.map(s=><option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {/* disease */}
          <div style={M.field}>
            <label style={M.label}>Disease</label>
            <select value={form.disease} onChange={e=>setForm(f=>({...f,disease:e.target.value}))} style={M.sel}>
              <option value="">Select disease</option>
              {diseases.map(d=><option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          {/* symptoms */}
          <div style={M.field}>
            <label style={M.label}>Symptoms Observed</label>
            <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
              {SYMPTOMS.map(s => (
                <button key={s} onClick={()=>toggle(s)} style={{
                  padding:'5px 11px', borderRadius:100, fontSize:12, cursor:'pointer', fontFamily:'DM Sans',
                  background: form.symptoms.includes(s) ? '#1a1814' : '#f7f6f3',
                  color:      form.symptoms.includes(s) ? '#fff'    : '#5c5751',
                  border:`1px solid ${form.symptoms.includes(s)?'#1a1814':'#e8e4dc'}`,
                }}>{s}</button>
              ))}
            </div>
          </div>

          {/* severity */}
          <div style={M.field}>
            <label style={M.label}>Severity</label>
            <div style={{ display:'flex', gap:7 }}>
              {[{k:'mild',l:'😐 Mild',c:'#2d6a4f',b:'#e8f4ef'},{k:'moderate',l:'😷 Moderate',c:'#b5621e',b:'#fef3e8'},{k:'severe',l:'🚨 Severe',c:'#c1440e',b:'#fceae4'}].map(s=>(
                <button key={s.k} onClick={()=>setForm(f=>({...f,severity:s.k}))} style={{
                  flex:1, padding:'9px 6px', borderRadius:8, fontSize:12, cursor:'pointer', fontFamily:'DM Sans',
                  border:`1px solid ${form.severity===s.k?s.c:'#e8e4dc'}`,
                  background: form.severity===s.k ? s.b : '#fff',
                  color: form.severity===s.k ? s.c : '#9b9690',
                  fontWeight: form.severity===s.k ? 600 : 400,
                }}>{s.l}</button>
              ))}
            </div>
          </div>

          {/* reporter type */}
          <div style={M.field}>
            <label style={M.label}>Reporting as</label>
            <div style={{ display:'flex', gap:7 }}>
              {['citizen','authority','hospital'].map(t=>(
                <button key={t} onClick={()=>setForm(f=>({...f,reporter_type:t}))} style={{
                  flex:1, padding:'7px', borderRadius:8, fontSize:12, cursor:'pointer', fontFamily:'DM Sans',
                  background: form.reporter_type===t ? '#1a1814' : '#fff',
                  color:      form.reporter_type===t ? '#fff'    : '#9b9690',
                  border:`1px solid ${form.reporter_type===t?'#1a1814':'#e8e4dc'}`,
                  textTransform:'capitalize',
                }}>{t}</button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ padding:'0 22px 22px' }}>
          <button onClick={submit} disabled={loading||!valid} style={{ ...M.btn, opacity:valid?1:0.5 }}>
            {loading?'Submitting…':'Submit Report'}
          </button>
        </div>
      </div>
    </div>
  );
}

const M = {
  modal: { position:'fixed', inset:0, background:'rgba(26,24,20,0.4)', backdropFilter:'blur(4px)', zIndex:9999, display:'flex', alignItems:'center', justifyContent:'center', padding:24 },
  box:   { background:'#fff', borderRadius:16, width:'100%', maxWidth:460, maxHeight:'90vh', overflow:'auto', boxShadow:'0 24px 60px rgba(0,0,0,0.15)' },
  hdr:   { display:'flex', justifyContent:'space-between', alignItems:'flex-start', padding:'22px 22px 0' },
  body:  { padding:'18px 22px' },
  field: { marginBottom:18 },
  label: { display:'block', fontSize:10, color:'#9b9690', fontFamily:'JetBrains Mono', marginBottom:7, letterSpacing:0.5 },
  sel:   { width:'100%', padding:'9px 12px', borderRadius:8, border:'1px solid #e8e4dc', fontSize:13, color:'#1a1814', background:'#f7f6f3', fontFamily:'DM Sans', outline:'none' },
  btn:   { width:'100%', background:'#1a1814', color:'#fff', border:'none', borderRadius:8, padding:'12px', fontSize:14, fontWeight:600, cursor:'pointer', fontFamily:'DM Sans' },
};
