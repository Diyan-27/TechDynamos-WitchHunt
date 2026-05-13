import React from 'react';
import { RiskBadge } from './UI';

function N(n) {
  if (!n && n !== 0) return '—';
  if (n >= 1000000) return (n/1000000).toFixed(2)+'M';
  if (n >= 1000)    return (n/1000).toFixed(1)+'K';
  return n.toLocaleString();
}

const PRECAUTIONS = {
  HIGH: [
    'Activate emergency hospital capacity protocols immediately',
    'Deploy rapid testing centres across hotspot districts',
    'Implement strict containment zones in affected areas',
    'Issue public health emergency alert to residents',
    'Coordinate PPE and oxygen supply with state reserves',
  ],
  MEDIUM: [
    'Increase surveillance frequency and case reporting',
    'Pre-position medical supplies in at-risk districts',
    'Enhance contact tracing and isolation protocols',
    'Advise high-risk populations to limit movement',
    'Monitor healthcare worker infection rates daily',
  ],
  LOW: [
    'Maintain standard disease surveillance protocols',
    'Continue vaccination and awareness campaigns',
    'Keep public health communication channels active',
    'Review outbreak response plans this quarter',
  ],
};

export default function RegionPanel({ region }) {
  if (!region) return (
    <div style={{ padding:'40px 16px', textAlign:'center' }}>
      <div style={{ fontSize:30, marginBottom:10 }}>🗺</div>
      <div style={{ fontSize:13, color:'#9b9690', lineHeight:1.6 }}>Click a state on the map<br/>or select from the bar below</div>
    </div>
  );

  const level = region.risk_level;
  const C     = { HIGH:'#c1440e', MEDIUM:'#b5621e', LOW:'#2d6a4f' };
  const col   = C[level] || '#2d6a4f';
  const mort  = region.confirmed > 0 ? ((region.deaths   / region.confirmed)*100).toFixed(2) : '0.00';
  const rec   = region.confirmed > 0 ? ((region.recovered/ region.confirmed)*100).toFixed(1) : '0.0';

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16 }}>

      {/* header */}
      <div style={{ paddingBottom:14, borderBottom:'1px solid #f0ede6' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 }}>
          <div>
            <div style={{ fontSize:10, color:'#9b9690', fontFamily:'JetBrains Mono', marginBottom:3 }}>SELECTED STATE</div>
            <div style={{ fontSize:18, fontWeight:700, color:'#1a1814' }}>{region.state}</div>
          </div>
          <RiskBadge level={level} score={region.risk_score} />
        </div>
        {region.risk_level !== 'LOW' && (
          <div style={{ background: level==='HIGH' ? '#fceae4' : '#fef3e8', border:`1px solid ${level==='HIGH'?'#e8a090':'#f0c896'}`, borderLeft:`4px solid ${col}`, borderRadius:7, padding:'10px 12px' }}>
            <div style={{ fontWeight:600, fontSize:13, color:col, marginBottom:3 }}>{level==='HIGH'?'🔴 High Outbreak Risk':'🟡 Elevated Risk'}</div>
            <div style={{ fontSize:12, color:'#5c5751' }}>{region.reasons?.join(' · ')}</div>
          </div>
        )}
      </div>

      {/* stats grid */}
      <div>
        <div style={{ fontSize:10, color:'#9b9690', fontFamily:'JetBrains Mono', marginBottom:8 }}>CURRENT STATUS</div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
          {[
            { label:'Confirmed', val:N(region.confirmed), color:'#1a1814' },
            { label:'Active',    val:N(region.active),    color:col },
            { label:'Deaths',    val:N(region.deaths),    color:'#c1440e' },
            { label:'Recovered', val:N(region.recovered), color:'#2d6a4f' },
          ].map(s => (
            <div key={s.label} style={{ background:'#f7f6f3', borderRadius:8, padding:'10px 12px' }}>
              <div className="mono" style={{ fontSize:17, fontWeight:500, color:s.color }}>{s.val}</div>
              <div style={{ fontSize:11, color:'#9b9690', marginTop:1 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* rates */}
      <div style={{ display:'flex', gap:10 }}>
        <div style={{ flex:1, background:'#fceae4', borderRadius:8, padding:'9px 12px' }}>
          <div className="mono" style={{ fontSize:15, color:'#c1440e' }}>{mort}%</div>
          <div style={{ fontSize:11, color:'#9b9690' }}>Mortality</div>
        </div>
        <div style={{ flex:1, background:'#e8f4ef', borderRadius:8, padding:'9px 12px' }}>
          <div className="mono" style={{ fontSize:15, color:'#2d6a4f' }}>{rec}%</div>
          <div style={{ fontSize:11, color:'#9b9690' }}>Recovery</div>
        </div>
      </div>

      {/* growth */}
      <div style={{ background:'#f7f6f3', borderRadius:8, padding:'10px 12px' }}>
        <div style={{ fontSize:10, color:'#9b9690', fontFamily:'JetBrains Mono', marginBottom:6 }}>GROWTH RATE</div>
        <div style={{ display:'flex', gap:20 }}>
          {[{ label:'7-day', val:region.growth_7d },{ label:'14-day', val:region.growth_14d }].map(g => g.val !== undefined && (
            <div key={g.label}>
              <div className="mono" style={{ fontSize:16, color: g.val > 20 ? '#c1440e' : g.val > 5 ? '#b5621e' : '#2d6a4f' }}>
                {g.val > 0 ? '+' : ''}{g.val}%
              </div>
              <div style={{ fontSize:11, color:'#9b9690' }}>{g.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* forecast */}
      {region.predicted_30d != null && (
        <div style={{ background:'#fef3e8', border:'1px solid #f0c896', borderRadius:8, padding:'10px 12px' }}>
          <div style={{ fontSize:10, color:'#b5621e', fontFamily:'JetBrains Mono', marginBottom:3 }}>30-DAY FORECAST</div>
          <div className="mono" style={{ fontSize:20, fontWeight:500, color:'#b5621e' }}>{N(region.predicted_30d)}</div>
          {region.predicted_30d > region.confirmed && region.confirmed > 0 && (
            <div style={{ fontSize:11, color:'#c1440e', marginTop:3 }}>↑ {(((region.predicted_30d-region.confirmed)/region.confirmed)*100).toFixed(0)}% increase projected</div>
          )}
        </div>
      )}

      {/* precautions */}
      <div style={{ borderTop:'1px solid #f0ede6', paddingTop:14 }}>
        <div style={{ fontSize:10, color:'#9b9690', fontFamily:'JetBrains Mono', marginBottom:10 }}>RECOMMENDED ACTIONS</div>
        {(PRECAUTIONS[level] || PRECAUTIONS.LOW).map((item, i) => (
          <div key={i} style={{ display:'flex', gap:8, marginBottom:8, alignItems:'flex-start' }}>
            <div style={{ width:17, height:17, borderRadius:'50%', background:`${col}18`, border:`1px solid ${col}40`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, marginTop:1 }}>
              <span style={{ fontSize:9, fontFamily:'JetBrains Mono', color:col, fontWeight:700 }}>{i+1}</span>
            </div>
            <span style={{ fontSize:12, color:'#5c5751', lineHeight:1.5 }}>{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
