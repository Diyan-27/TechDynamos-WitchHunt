import React from 'react';

export function RiskBadge({ level, score, size = 'md' }) {
  const C = { HIGH: { bg:'#fceae4', border:'#e8a090', text:'#c1440e' }, MEDIUM: { bg:'#fef3e8', border:'#f0c896', text:'#b5621e' }, LOW: { bg:'#e8f4ef', border:'#a8d5c0', text:'#2d6a4f' } };
  const c = C[level] || C.LOW;
  const sz = { sm:{px:'5px 10px',fs:10}, md:{px:'7px 14px',fs:12}, lg:{px:'10px 20px',fs:15} }[size];
  return <span style={{ background:c.bg, border:`1px solid ${c.border}`, color:c.text, padding:sz.px, borderRadius:100, fontSize:sz.fs, fontWeight:600, fontFamily:'JetBrains Mono', letterSpacing:1 }}>{level}{score!==undefined?` · ${score}`:''}</span>;
}

export function Card({ children, style={} }) {
  return <div style={{ background:'#fff', border:'1px solid #e8e4dc', borderRadius:12, padding:20, boxShadow:'0 1px 4px rgba(26,24,20,0.06)', ...style }}>{children}</div>;
}

export function Loader() {
  return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', padding:40 }}><span className="mono" style={{ color:'#9b9690', fontSize:13 }}>Loading…</span></div>;
}

export function Select({ label, value, onChange, options, placeholder }) {
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
      {label && <span style={{ fontSize:11, color:'#9b9690', fontFamily:'JetBrains Mono', letterSpacing:0.5 }}>{label}</span>}
      <select value={value} onChange={e => onChange(e.target.value)} style={{
        padding:'9px 14px', borderRadius:8, border:'1px solid #e8e4dc', fontSize:13,
        color: value ? '#1a1814' : '#9b9690', background:'#fff', fontFamily:'DM Sans',
        outline:'none', cursor:'pointer', appearance:'auto',
      }}>
        <option value="">{placeholder}</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}
