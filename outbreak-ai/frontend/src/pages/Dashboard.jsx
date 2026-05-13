import React, { useState, useEffect, useCallback } from 'react';
import MapView from '../components/MapView';
import TrendChart from '../components/TrendChart';
import RegionPanel from '../components/RegionPanel';
import ReportForm from '../components/ReportForm';
import { Card, Loader, Select } from '../components/UI';
import { api } from '../api';

function fmtNum(n) {
  if (!n && n !== 0) return '0';
  if (n >= 1000000) return (n/1000000).toFixed(2)+'M';
  if (n >= 1000)    return (n/1000).toFixed(1)+'K';
  return n.toLocaleString();
}

const RISK_COLOR = { HIGH:'#c1440e', MEDIUM:'#b5621e', LOW:'#2d6a4f' };
const RISK_BG    = { HIGH:'#fceae4', MEDIUM:'#fef3e8', LOW:'#e8f4ef' };

// ── tiny calendar date picker ────────────────────────────────────────────────
function DatePicker({ value, onChange, min, max }) {
  const [open, setOpen] = useState(false);

  const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });

  return (
    <div style={{ position:'relative', display:'flex', flexDirection:'column', gap:5 }}>
      <span style={{ fontSize:11, color:'#9b9690', fontFamily:'JetBrains Mono', letterSpacing:0.5 }}>SELECT DATE</span>
      <button onClick={() => setOpen(v => !v)} style={{
        padding:'9px 14px', borderRadius:8, border:'1px solid #e8e4dc', fontSize:13,
        color:'#1a1814', background:'#fff', fontFamily:'DM Sans', cursor:'pointer',
        display:'flex', alignItems:'center', gap:8, whiteSpace:'nowrap',
        boxShadow: open ? '0 0 0 2px #c1440e30' : 'none',
      }}>
        📅 {fmt(value)}
      </button>
      {open && (
        <div style={{ position:'absolute', top:68, left:0, zIndex:500, background:'#fff', border:'1px solid #e8e4dc', borderRadius:10, padding:14, boxShadow:'0 8px 32px rgba(0,0,0,0.12)', minWidth:220 }}>
          <div style={{ fontSize:11, color:'#9b9690', fontFamily:'JetBrains Mono', marginBottom:8 }}>PICK A DATE</div>
          <input type="date" value={value} min={min} max={max}
            onChange={e => { onChange(e.target.value); setOpen(false); }}
            style={{ width:'100%', padding:'8px 10px', borderRadius:7, border:'1px solid #e8e4dc', fontSize:13, fontFamily:'DM Sans', color:'#1a1814', outline:'none', cursor:'pointer' }}
          />
          <div style={{ marginTop:10 }}>
            <div style={{ fontSize:10, color:'#9b9690', marginBottom:6 }}>QUICK SELECT</div>
            <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
              {[
                { label:'Jan 2020', date:'2020-01-22' },
                { label:'Mar 2020', date:'2020-03-15' },
                { label:'May 2020', date:'2020-05-01' },
                { label:'Jul 2020', date:'2020-07-01' },
                { label:'Aug 2020', date:'2020-08-31' },
              ].map(q => (
                <button key={q.date} onClick={() => { onChange(q.date); setOpen(false); }} style={{
                  padding:'4px 10px', borderRadius:100, fontSize:11, cursor:'pointer',
                  background: value===q.date ? '#1a1814' : '#f7f6f3',
                  color:      value===q.date ? '#fff'    : '#5c5751',
                  border:'1px solid #e8e4dc', fontFamily:'DM Sans',
                }}>{q.label}</button>
              ))}
            </div>
          </div>
        </div>
      )}
      {open && <div style={{ position:'fixed', inset:0, zIndex:499 }} onClick={() => setOpen(false)} />}
    </div>
  );
}

// ── main dashboard ───────────────────────────────────────────────────────────
export default function Dashboard({ onBack }) {
  const [meta, setMeta]               = useState({ states:[], diseases:[], date_min:'2020-01-22', date_max:'2020-08-31' });
  const [date, setDate]               = useState('2020-01-22');
  const [disease, setDisease]         = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [mapData, setMapData]         = useState([]);
  const [natStats, setNatStats]       = useState(null);
  const [trendData, setTrendData]     = useState(null);
  const [selectedState, setSelState]  = useState(null);
  const [loading, setLoading]         = useState(false);
  const [loadingTrend, setLoadingT]   = useState(false);
  const [showReport, setShowReport]   = useState(false);
  const [notifs, setNotifs]           = useState([]);
  const [showNotifs, setShowNotifs]   = useState(false);
  const [activeTab, setActiveTab]     = useState('map');

  // load meta on mount
  useEffect(() => {
    api.getMeta().then(setMeta).catch(console.error);
  }, []);

  // load heatmap when disease or date changes
  const loadHeatmap = useCallback(async () => {
    if (!disease) return;
    setLoading(true);
    try {
      const [hm, ns] = await Promise.all([
        api.getHeatmap(disease, date),
        api.getNationalStats(disease, date),
      ]);
      setMapData(hm.states || []);
      setNatStats(ns);

      const highs = (hm.states||[]).filter(s => s.risk_level==='HIGH');
      if (highs.length > 0) {
        setNotifs(prev => [{
          id: Date.now(),
          msg: `⚠️ ${highs.length} state${highs.length>1?'s':''} at HIGH risk — ${highs.slice(0,2).map(s=>s.state).join(', ')}`,
          time: new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}),
        }, ...prev.slice(0,9)]);
      }
    } catch(e) { console.error(e); }
    setLoading(false);
  }, [disease, date]);

  useEffect(() => { loadHeatmap(); }, [loadHeatmap]);

  // load trend when state + disease selected
  const loadTrend = useCallback(async (st, dis, d) => {
    if (!st || !dis) return;
    setLoadingT(true);
    try {
      const t = await api.getTrend(st, dis, d);
      setTrendData(t);
    } catch(e) { console.error(e); }
    setLoadingT(false);
  }, []);

  const handleSelectState = (s) => {
    setSelState(s);
    if (disease) { loadTrend(s.state, disease, date); setActiveTab('trend'); }
  };

  const handleStateFilter = (s) => {
    setStateFilter(s);
    if (s && disease) {
      const found = mapData.find(m => m.state===s);
      if (found) handleSelectState(found);
    }
  };

  const handleDiseaseChange = (d) => {
    setDisease(d);
    setTrendData(null);
    if (selectedState && d) loadTrend(selectedState.state, d, date);
  };

  const handleDateChange = (d) => {
    setDate(d);
    if (selectedState && disease) loadTrend(selectedState.state, disease, d);
  };

  const high = mapData.filter(s=>s.risk_level==='HIGH').length;
  const med  = mapData.filter(s=>s.risk_level==='MEDIUM').length;

  return (
    <div style={S.page}>

      {/* ── Navbar ─────────────────────────────────────────────────────── */}
      <nav style={S.nav}>
        <div style={S.navL}>
          <button onClick={onBack} style={S.backBtn}>←</button>
          <div className="serif" style={{ fontSize:20, color:'#1a1814' }}>
            Outbreak <span style={{ color:'#c1440e', fontStyle:'italic' }}>AI</span>
          </div>
          <div style={S.divider} />
          <span className="mono" style={{ fontSize:11, color:'#9b9690' }}>India · 2020</span>
        </div>
        <div style={S.navR}>
          <button onClick={() => setShowReport(true)} style={S.reportBtn}>+ Report Symptoms</button>
          <div style={{ position:'relative' }}>
            <button onClick={() => setShowNotifs(v=>!v)} style={S.notifBtn}>
              🔔
              {notifs.length > 0 && <span style={S.badge}>{notifs.length}</span>}
            </button>
            {showNotifs && (
              <div style={S.notifPanel}>
                <div style={{ fontSize:12, fontWeight:600, color:'#1a1814', marginBottom:10 }}>Alerts</div>
                {notifs.length===0
                  ? <div style={{ fontSize:12, color:'#9b9690', textAlign:'center', padding:12 }}>No alerts</div>
                  : notifs.map(n => (
                    <div key={n.id} style={{ padding:'7px 0', borderBottom:'1px solid #f0ede6', fontSize:12, color:'#5c5751' }}>
                      <div>{n.msg}</div>
                      <div className="mono" style={{ fontSize:10, color:'#b0aba4', marginTop:2 }}>{n.time}</div>
                    </div>
                  ))
                }
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* ── Body ───────────────────────────────────────────────────────── */}
      <div style={S.body}>

        {/* LEFT sidebar */}
        <aside style={S.sidebar}>

          {/* national stats */}
          {natStats && disease && (
            <Card style={{ marginBottom:12, padding:'14px 16px' }}>
              <div className="mono" style={{ fontSize:10, color:'#9b9690', letterSpacing:1, marginBottom:10 }}>INDIA · {disease.toUpperCase()}</div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:9 }}>
                {[
                  { label:'Confirmed', val:fmtNum(natStats.total_confirmed), color:'#1a1814' },
                  { label:'Active',    val:fmtNum(natStats.active),           color:'#b5621e' },
                  { label:'Deaths',    val:fmtNum(natStats.total_deaths),     color:'#c1440e' },
                  { label:'Recovered', val:fmtNum(natStats.total_recovered),  color:'#2d6a4f' },
                ].map(s => (
                  <div key={s.label}>
                    <div className="mono" style={{ fontSize:16, fontWeight:500, color:s.color }}>{s.val}</div>
                    <div style={{ fontSize:11, color:'#9b9690' }}>{s.label}</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop:10, paddingTop:10, borderTop:'1px solid #f0ede6', display:'flex', gap:14 }}>
                <div><span className="mono" style={{ color:'#c1440e', fontSize:14 }}>{high}</span> <span style={{ fontSize:11, color:'#9b9690' }}>High Risk</span></div>
                <div><span className="mono" style={{ color:'#b5621e', fontSize:14 }}>{med}</span>  <span style={{ fontSize:11, color:'#9b9690' }}>Medium</span></div>
              </div>
            </Card>
          )}

          {/* region detail */}
          <Card style={{ flex:1, overflowY:'auto', padding:'14px 16px' }}>
            <RegionPanel region={selectedState} />
          </Card>
        </aside>

        {/* MAIN */}
        <main style={S.main}>

          {/* ── Control bar: date + disease + state in one line ── */}
          <Card style={{ padding:'14px 18px', marginBottom:12 }}>
            <div style={{ display:'flex', gap:14, alignItems:'flex-end', flexWrap:'wrap' }}>
              <DatePicker value={date} onChange={handleDateChange} min={meta.date_min} max={meta.date_max} />
              <Select label="SELECT DISEASE" value={disease} onChange={handleDiseaseChange}
                options={meta.diseases} placeholder="Choose disease…" />
              <Select label="SELECT STATE" value={stateFilter} onChange={handleStateFilter}
                options={meta.states} placeholder="Choose state…" />
              {(disease || stateFilter) && (
                <button onClick={() => { setDisease(''); setStateFilter(''); setSelState(null); setTrendData(null); setMapData([]); setNatStats(null); }}
                  style={{ padding:'9px 14px', borderRadius:8, border:'1px solid #e8e4dc', background:'#f7f6f3', fontSize:12, color:'#9b9690', cursor:'pointer', fontFamily:'DM Sans', alignSelf:'flex-end' }}>
                  Clear
                </button>
              )}
            </div>
            {!disease && (
              <div style={{ marginTop:10, fontSize:12, color:'#b5621e' }}>
                👆 Select a disease to load the heatmap. Then select a state for trend analysis.
              </div>
            )}
          </Card>

          {/* ── State quick-select bar (appears after disease chosen) ── */}
          {mapData.length > 0 && (
            <Card style={{ padding:'10px 14px', marginBottom:12 }}>
              <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
                <span className="mono" style={{ fontSize:10, color:'#9b9690', flexShrink:0 }}>STATES</span>
                {mapData.slice().sort((a,b)=>b.risk_score-a.risk_score).map(s => {
                  const isSel = selectedState?.state === s.state;
                  return (
                    <button key={s.state} onClick={() => handleSelectState(s)} style={{
                      padding:'4px 10px', borderRadius:100, fontSize:11, cursor:'pointer',
                      fontFamily:'DM Sans', fontWeight: isSel?600:400,
                      background: isSel ? RISK_COLOR[s.risk_level] : RISK_BG[s.risk_level],
                      color:      isSel ? '#fff' : RISK_COLOR[s.risk_level],
                      border:`1px solid ${RISK_COLOR[s.risk_level]}${isSel?'':'50'}`,
                      transition:'all 0.12s',
                    }}>{s.state}</button>
                  );
                })}
              </div>
            </Card>
          )}

          {/* ── Tab switcher ── */}
          <div style={{ display:'flex', gap:8, marginBottom:10 }}>
            {[
              { key:'map',   label:'🗺  Heatmap' },
              { key:'trend', label:`📈  Trend & Forecast${selectedState?' · '+selectedState.state:''}` },
            ].map(t => (
              <button key={t.key} onClick={() => setActiveTab(t.key)} style={{
                padding:'8px 16px', borderRadius:8, fontSize:13, cursor:'pointer',
                fontFamily:'DM Sans', transition:'all 0.15s',
                background: activeTab===t.key ? '#1a1814' : '#fff',
                color:      activeTab===t.key ? '#fff'    : '#9b9690',
                border:`1px solid ${activeTab===t.key ? '#1a1814' : '#e8e4dc'}`,
              }}>{t.label}</button>
            ))}
          </div>

          {/* ── Map ── */}
          {activeTab==='map' && (
            <Card style={{ padding:0, overflow:'hidden', height:460 }}>
              {!disease ? (
                <div style={{ height:'100%', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', color:'#9b9690' }}>
                  <div style={{ fontSize:32, marginBottom:10 }}>🇮🇳</div>
                  <div style={{ fontSize:14 }}>Select a disease above to load the heatmap</div>
                </div>
              ) : loading ? <Loader /> : (
                <MapView states={mapData} selectedState={selectedState} onSelectState={handleSelectState} />
              )}
            </Card>
          )}

          {/* ── Trend ── */}
          {activeTab==='trend' && (
            <Card>
              {!selectedState || !disease ? (
                <div style={{ padding:48, textAlign:'center', color:'#9b9690', fontSize:14 }}>
                  Select a disease and a state to view trend analysis
                </div>
              ) : loadingTrend ? <Loader /> : trendData ? <TrendChart data={trendData} /> : null}
            </Card>
          )}

        </main>
      </div>

      {showReport && <ReportForm onClose={() => setShowReport(false)} states={meta.states} diseases={meta.diseases} />}
    </div>
  );
}

const S = {
  page:      { minHeight:'100vh', background:'#f7f6f3', display:'flex', flexDirection:'column' },
  nav:       { height:54, background:'#fff', borderBottom:'1px solid #e8e4dc', display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 20px', position:'sticky', top:0, zIndex:300, flexShrink:0 },
  navL:      { display:'flex', alignItems:'center', gap:10 },
  navR:      { display:'flex', alignItems:'center', gap:10 },
  divider:   { width:1, height:18, background:'#e8e4dc' },
  backBtn:   { background:'none', border:'1px solid #e8e4dc', borderRadius:6, padding:'4px 10px', cursor:'pointer', color:'#9b9690', fontSize:13, fontFamily:'DM Sans' },
  reportBtn: { background:'#c1440e', color:'#fff', border:'none', borderRadius:6, padding:'7px 14px', fontSize:12, fontWeight:600, cursor:'pointer', fontFamily:'DM Sans' },
  notifBtn:  { position:'relative', background:'#f7f6f3', border:'1px solid #e8e4dc', borderRadius:6, padding:'6px 10px', cursor:'pointer', fontSize:14 },
  badge:     { position:'absolute', top:-4, right:-4, background:'#c1440e', color:'#fff', borderRadius:'50%', width:16, height:16, fontSize:9, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700 },
  notifPanel:{ position:'absolute', right:0, top:44, width:285, background:'#fff', border:'1px solid #e8e4dc', borderRadius:12, padding:14, boxShadow:'0 8px 32px rgba(0,0,0,0.10)', zIndex:1000, maxHeight:300, overflowY:'auto' },
  body:      { display:'flex', gap:14, padding:14, flex:1, overflow:'hidden' },
  sidebar:   { width:270, flexShrink:0, display:'flex', flexDirection:'column', overflowY:'auto' },
  main:      { flex:1, display:'flex', flexDirection:'column', overflowY:'auto', minWidth:0 },
};
