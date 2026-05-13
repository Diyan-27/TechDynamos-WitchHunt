import React, { useEffect, useRef } from 'react';

export default function Landing({ onEnter }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = Array.from({ length: 60 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2 + 0.5,
      dx: (Math.random() - 0.5) * 0.3,
      dy: (Math.random() - 0.5) * 0.3,
      opacity: Math.random() * 0.4 + 0.1,
    }));

    let animId;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(193, 68, 14, ${p.opacity})`;
        ctx.fill();
        p.x += p.dx; p.y += p.dy;
        if (p.x < 0 || p.x > canvas.width) p.dx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.dy *= -1;
      });

      // Draw soft connections
      particles.forEach((p, i) => {
        particles.slice(i + 1).forEach(q => {
          const dist = Math.hypot(p.x - q.x, p.y - q.y);
          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(193, 68, 14, ${0.08 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        });
      });

      animId = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div style={styles.page}>
      <canvas ref={canvasRef} style={styles.canvas} />

      <div style={styles.content}>
        <div style={styles.badge}>
          <span style={styles.dot} />
          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: '#c1440e', letterSpacing: 2 }}>
            COVID-19 · 2020 RETROSPECTIVE
          </span>
        </div>

        <h1 style={styles.title}>
          <span className="serif" style={{ display: 'block', fontSize: 'clamp(52px, 8vw, 96px)', lineHeight: 0.95, color: '#1a1814' }}>
            Outbreak
          </span>
          <span className="serif" style={{ display: 'block', fontSize: 'clamp(52px, 8vw, 96px)', lineHeight: 0.95, color: '#c1440e', fontStyle: 'italic' }}>
            AI
          </span>
        </h1>

        <p style={styles.tagline}>
          Early warning intelligence — predicting disease spread<br />
          before it becomes a crisis.
        </p>

        <div style={styles.statsRow}>
          {[
            { n: '15', label: 'Regions Tracked' },
            { n: '222', label: 'Days of Data' },
            { n: '30d', label: 'Forecast Window' },
          ].map(s => (
            <div key={s.label} style={styles.stat}>
              <span className="mono" style={{ fontSize: 28, fontWeight: 500, color: '#1a1814' }}>{s.n}</span>
              <span style={{ fontSize: 12, color: '#9b9690', marginTop: 2 }}>{s.label}</span>
            </div>
          ))}
        </div>

        <button style={styles.cta} onClick={onEnter}
          onMouseEnter={e => { e.currentTarget.style.background = '#a33a0c'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = '#c1440e'; e.currentTarget.style.transform = 'translateY(0)'; }}>
          Open Dashboard
          <span style={{ marginLeft: 10, fontSize: 18 }}>→</span>
        </button>

        <p style={{ fontSize: 12, color: '#9b9690', marginTop: 20 }}>
          Powered by Johns Hopkins COVID-19 dataset · Random Forest ML model
        </p>
      </div>

      {/* Decorative side panel */}
      <div style={styles.sidePanel}>
        <div style={styles.sidePanelInner}>
          {['Jan 2020', 'Feb 2020', 'Mar 2020', 'Apr 2020', 'May 2020', 'Jun 2020', 'Jul 2020', 'Aug 2020'].map((m, i) => (
            <div key={m} style={{ ...styles.timelineItem, opacity: 0.3 + i * 0.09 }}>
              <div style={{ ...styles.timelineDot, background: i < 2 ? '#2d6a4f' : i < 4 ? '#b5621e' : '#c1440e' }} />
              <span className="mono" style={{ fontSize: 11, color: '#5c5751' }}>{m}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: { position: 'relative', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f7f6f3', overflow: 'hidden' },
  canvas: { position: 'absolute', inset: 0, pointerEvents: 'none' },
  content: { position: 'relative', textAlign: 'center', maxWidth: 600, padding: '0 32px', zIndex: 2 },
  badge: { display: 'inline-flex', alignItems: 'center', gap: 8, background: '#fceae4', border: '1px solid #e8a090', borderRadius: 100, padding: '6px 14px', marginBottom: 32 },
  dot: { width: 6, height: 6, borderRadius: '50%', background: '#c1440e', display: 'inline-block', animation: 'pulse 2s infinite' },
  title: { marginBottom: 24, lineHeight: 1 },
  tagline: { fontSize: 17, color: '#5c5751', lineHeight: 1.7, marginBottom: 40 },
  statsRow: { display: 'flex', justifyContent: 'center', gap: 48, marginBottom: 48 },
  stat: { display: 'flex', flexDirection: 'column', alignItems: 'center' },
  cta: { background: '#c1440e', color: '#fff', border: 'none', borderRadius: 100, padding: '16px 40px', fontSize: 15, fontWeight: 600, cursor: 'pointer', letterSpacing: 0.3, transition: 'all 0.2s', fontFamily: 'DM Sans, sans-serif', display: 'inline-flex', alignItems: 'center' },
  sidePanel: { position: 'fixed', right: 0, top: 0, bottom: 0, width: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  sidePanelInner: { display: 'flex', flexDirection: 'column', gap: 16 },
  timelineItem: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 },
  timelineDot: { width: 8, height: 8, borderRadius: '50%' },
};
