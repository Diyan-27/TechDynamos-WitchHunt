import React, { useState } from 'react';
import { ResponsiveContainer, ComposedChart, Area, Line, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine } from 'recharts';

function fmtD(s) { return new Date(s).toLocaleDateString('en-US',{month:'short',day:'numeric'}); }
function fmtN(n) { if(n>=1000000) return (n/1000000).toFixed(1)+'M'; if(n>=1000) return (n/1000).toFixed(0)+'K'; return n; }

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:'#fff', border:'1px solid #e8e4dc', borderRadius:8, padding:'9px 13px', boxShadow:'0 4px 16px rgba(0,0,0,0.08)', fontFamily:'DM Sans' }}>
      <div style={{ fontSize:10, color:'#9b9690', fontFamily:'JetBrains Mono', marginBottom:5 }}>{label}</div>
      {payload.map(p => p.value != null && (
        <div key={p.name} style={{ fontSize:12, color:p.color||'#1a1814', display:'flex', gap:7, alignItems:'center', marginBottom:2 }}>
          <span style={{ width:7, height:7, borderRadius:'50%', background:p.color, display:'inline-block', flexShrink:0 }} />
          {p.name}: <b>{fmtN(p.value)}</b>
        </div>
      ))}
    </div>
  );
};

export default function TrendChart({ data }) {
  const [view, setView] = useState('confirmed');
  if (!data) return null;

  const combined = [
    ...data.historical.map(d => ({ date:fmtD(d.date), confirmed:d.confirmed, deaths:d.deaths, active:d.active, growth:d.growth_7d, type:'hist' })),
    ...(data.forecast||[]).map(d => ({ date:fmtD(d.date), predicted:d.predicted, actual:d.actual, type:'fore' })),
  ];
  const fStart = data.forecast?.[0] ? fmtD(data.forecast[0].date) : null;

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
        <div>
          <div style={{ fontSize:10, color:'#9b9690', fontFamily:'JetBrains Mono', marginBottom:2 }}>TREND ANALYSIS · {data.state}</div>
          <div style={{ fontSize:14, fontWeight:600, color:'#1a1814' }}>{data.disease}</div>
        </div>
        <div style={{ display:'flex', gap:5 }}>
          {[{k:'confirmed',l:'Cases'},{k:'deaths',l:'Deaths'},{k:'growth',l:'Growth %'}].map(v => (
            <button key={v.k} onClick={()=>setView(v.k)} style={{
              padding:'5px 11px', borderRadius:100, fontSize:11, fontWeight:500,
              background: view===v.k ? '#1a1814' : 'transparent',
              color:      view===v.k ? '#fff' : '#9b9690',
              border:'1px solid #e8e4dc', cursor:'pointer', fontFamily:'DM Sans',
            }}>{v.l}</button>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={230}>
        <ComposedChart data={combined} margin={{top:4,right:4,bottom:0,left:0}}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0ede6" vertical={false} />
          <XAxis dataKey="date" tick={{fontSize:9,fontFamily:'JetBrains Mono',fill:'#b0aba4'}} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis tick={{fontSize:9,fontFamily:'JetBrains Mono',fill:'#b0aba4'}} tickLine={false} axisLine={false} tickFormatter={fmtN} width={38} />
          <Tooltip content={<Tip />} />
          {fStart && <ReferenceLine x={fStart} stroke="#c1440e" strokeDasharray="4 3" strokeWidth={1.5} label={{value:'forecast →',position:'insideTopRight',fontSize:9,fill:'#c1440e',fontFamily:'JetBrains Mono'}} />}
          {view==='confirmed' && <>
            <Area dataKey="confirmed" name="Confirmed" fill="rgba(45,106,79,0.08)" stroke="#2d6a4f" strokeWidth={2} dot={false} connectNulls />
            <Line dataKey="predicted" name="Predicted"  stroke="#c1440e" strokeWidth={2} strokeDasharray="5 3" dot={false} connectNulls />
          </>}
          {view==='deaths'    && <Area dataKey="deaths"  name="Deaths"   fill="rgba(193,68,14,0.08)"  stroke="#c1440e" strokeWidth={2} dot={false} />}
          {view==='growth'    && <Area dataKey="growth"  name="Growth %" fill="rgba(181,98,30,0.08)"  stroke="#b5621e" strokeWidth={2} dot={false} />}
        </ComposedChart>
      </ResponsiveContainer>

      <div style={{ display:'flex', gap:14, marginTop:10 }}>
        {[{color:'#2d6a4f',label:'Historical',dash:false},{color:'#c1440e',label:'30-day forecast',dash:true}].map(l=>(
          <div key={l.label} style={{ display:'flex', alignItems:'center', gap:5 }}>
            <div style={{ width:18, height:0, borderTop:`2px ${l.dash?'dashed':'solid'} ${l.color}` }} />
            <span style={{ fontSize:10, color:'#9b9690' }}>{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
