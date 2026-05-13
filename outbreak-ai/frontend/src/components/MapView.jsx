import React, { useEffect, useRef, useCallback } from 'react';

// Heat gradient: score 0→100 maps green→yellow→orange→red
function scoreToColor(score) {
  if (score >= 70) return { fill: 'rgba(193,68,14,0.75)',  stroke: '#c1440e', dot: '#c1440e' };
  if (score >= 50) return { fill: 'rgba(181,98,30,0.65)',  stroke: '#b5621e', dot: '#b5621e' };
  if (score >= 35) return { fill: 'rgba(220,160,40,0.55)', stroke: '#d4920a', dot: '#d4920a' };
  if (score >= 15) return { fill: 'rgba(100,170,80,0.50)', stroke: '#5a9a3a', dot: '#5a9a3a' };
  return             { fill: 'rgba(45,106,79,0.40)',  stroke: '#2d6a4f', dot: '#2d6a4f' };
}

function scoreToRadius(score, confirmed) {
  // radius driven by both score and raw case count for visual realism
  const base = score >= 70 ? 120000 : score >= 50 ? 90000 : score >= 35 ? 65000 : 45000;
  const extra = Math.min(confirmed / 2000, 80000);
  return base + extra;
}

export default function MapView({ states, selectedState, onSelectState }) {
  const containerRef  = useRef(null);
  const mapRef        = useRef(null);
  const layerGroupRef = useRef(null);
  const initRef       = useRef(false);

  useEffect(() => {
    if (initRef.current) return;
    const L = window.L;
    if (!L || !containerRef.current) return;
    initRef.current = true;

    const map = L.map(containerRef.current, {
      center: [22.5, 82.5],   // centred on India
      zoom: 4,
      minZoom: 3,
      maxZoom: 8,
      zoomControl: true,
      attributionControl: false,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 200);

    return () => { map.remove(); mapRef.current = null; layerGroupRef.current = null; initRef.current = false; };
  }, []);

  const draw = useCallback(() => {
    const L  = window.L;
    const map = mapRef.current;
    const lg  = layerGroupRef.current;
    if (!L || !map || !lg || !states || states.length === 0) return;

    lg.clearLayers();

    states.forEach(s => {
      const c    = scoreToColor(s.risk_score);
      const r    = scoreToRadius(s.risk_score, s.confirmed);
      const isSel = selectedState?.state === s.state;

      // heat blob
      const circle = L.circle([s.lat, s.lon], {
        radius:      isSel ? r * 1.25 : r,
        fillColor:   c.fill,
        color:       c.stroke,
        weight:      isSel ? 2.5 : 1,
        opacity:     isSel ? 1 : 0.8,
        fillOpacity: 1,
      });

      // centre dot
      const dot = L.circleMarker([s.lat, s.lon], {
        radius:      isSel ? 8 : 5,
        fillColor:   c.dot,
        color:       '#fff',
        weight:      2,
        fillOpacity: 1,
        opacity:     1,
      });

      const popup = `
        <div style="font-family:'DM Sans',sans-serif;min-width:180px;padding:2px 0">
          <div style="font-weight:700;font-size:14px;color:#1a1814;margin-bottom:5px">${s.state}</div>
          <div style="font-family:'JetBrains Mono',monospace;font-size:11px;color:${c.dot};font-weight:600;margin-bottom:6px;letter-spacing:1px">
            ${s.risk_level} · ${s.risk_score}
          </div>
          <div style="font-size:12px;color:#5c5751;line-height:1.8">
            Confirmed: <b>${s.confirmed.toLocaleString()}</b><br/>
            Active: ${s.active.toLocaleString()}<br/>
            Deaths: ${s.deaths.toLocaleString()}<br/>
            7d Growth: <b style="color:${s.growth_7d > 15 ? '#c1440e':'#2d6a4f'}">${s.growth_7d>0?'+':''}${s.growth_7d}%</b>
          </div>
          ${s.predicted_30d ? `<div style="margin-top:6px;padding-top:6px;border-top:1px solid #f0ede6;font-size:11px;color:#b5621e;font-weight:500">30d forecast: ${s.predicted_30d.toLocaleString()}</div>` : ''}
        </div>`;

      dot.bindPopup(popup, { closeButton: false, offset: [0, -5] });
      const click = () => { onSelectState(s); dot.openPopup(); };
      circle.on('click', click);
      dot.on('click', click);
      lg.addLayer(circle);
      lg.addLayer(dot);
    });
  }, [states, selectedState, onSelectState]);

  useEffect(() => { const t = setTimeout(draw, 80); return () => clearTimeout(t); }, [draw]);

  return (
    <div style={{ position:'relative', width:'100%', height:'100%', borderRadius:12, overflow:'hidden', border:'1px solid #e8e4dc' }}>
      <div ref={containerRef} style={{ width:'100%', height:'100%' }} />

      {/* gradient legend */}
      <div style={{ position:'absolute', bottom:14, right:14, background:'rgba(255,255,255,0.97)', borderRadius:10, padding:'10px 14px', zIndex:1000, boxShadow:'0 2px 12px rgba(0,0,0,0.10)', border:'1px solid #e8e4dc', minWidth:120 }}>
        <div style={{ fontSize:10, color:'#9b9690', fontFamily:'JetBrains Mono', marginBottom:8, letterSpacing:0.5 }}>RISK SCORE</div>
        {[
          { color:'#c1440e', label:'HIGH (70–100)' },
          { color:'#b5621e', label:'50–69' },
          { color:'#d4920a', label:'MEDIUM (35–49)' },
          { color:'#5a9a3a', label:'15–34' },
          { color:'#2d6a4f', label:'LOW (0–14)' },
        ].map(l => (
          <div key={l.label} style={{ display:'flex', alignItems:'center', gap:7, marginBottom:5 }}>
            <div style={{ width:12, height:12, borderRadius:'50%', background:l.color, flexShrink:0 }} />
            <span style={{ fontSize:10, color:'#5c5751' }}>{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
