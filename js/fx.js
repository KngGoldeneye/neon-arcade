// Background starfield, cursor glow, bursts and the shared sound helper.
const FX = (() => {
  const canvas = document.getElementById('bg');
  const ctx = canvas.getContext('2d');
  const glow = document.querySelector('.cursor-glow');
  const colors = ['#18f0ff', '#ff2e88', '#b6ff3b', '#ffd23f', '#a78bfa'];
  const mouse = { x: -9999, y: -9999 };
  let W, H, stars = [], sparks = [];

  function resize() {
    W = canvas.width = innerWidth * devicePixelRatio;
    H = canvas.height = innerHeight * devicePixelRatio;
    const count = Math.min(140, Math.floor((innerWidth * innerHeight) / 9000));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3,
      r: (Math.random() * 1.6 + 0.4) * devicePixelRatio,
      c: colors[Math.floor(Math.random() * colors.length)],
    }));
  }

  function burst(x, y, n = 40) {
    const dpr = devicePixelRatio;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = Math.random() * 6 + 1;
      sparks.push({ x: x * dpr, y: y * dpr, vx: Math.cos(a) * s * dpr, vy: Math.sin(a) * s * dpr, life: 1, c: colors[i % colors.length] });
    }
    // push nearby stars away
    for (const p of stars) {
      const dx = p.x - x * dpr, dy = p.y - y * dpr, d = Math.hypot(dx, dy);
      if (d < 220 * dpr) { p.vx += (dx / d) * 4; p.vy += (dy / d) * 4; }
    }
  }

  function frame() {
    ctx.fillStyle = 'rgba(7, 6, 15, 0.35)';
    ctx.fillRect(0, 0, W, H);
    const mx = mouse.x * devicePixelRatio, my = mouse.y * devicePixelRatio;
    const link = 120 * devicePixelRatio;

    for (const p of stars) {
      const dx = mx - p.x, dy = my - p.y, d = Math.hypot(dx, dy);
      if (d < 200 * devicePixelRatio) { p.vx += dx / d * 0.05; p.vy += dy / d * 0.05; }
      p.vx *= 0.98; p.vy *= 0.98;
      p.x += p.vx + (Math.random() - 0.5) * 0.1; p.y += p.vy + (Math.random() - 0.5) * 0.1;
      if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
    }
    ctx.lineWidth = devicePixelRatio * 0.6;
    for (let i = 0; i < stars.length; i++) {
      const a = stars[i];
      for (let j = i + 1; j < stars.length; j++) {
        const b = stars[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < link) {
          ctx.strokeStyle = `rgba(140,120,255,${(1 - d / link) * 0.35})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      const dm = Math.hypot(a.x - mx, a.y - my);
      if (dm < link * 1.5) {
        ctx.strokeStyle = `rgba(24,240,255,${(1 - dm / (link * 1.5)) * 0.6})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mx, my); ctx.stroke();
      }
      ctx.fillStyle = a.c; ctx.shadowColor = a.c; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx; s.y += s.vy; s.vy += 0.08 * devicePixelRatio; s.vx *= 0.97; s.life -= 0.018;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = s.life; ctx.fillStyle = s.c; ctx.shadowColor = s.c;
      ctx.beginPath(); ctx.arc(s.x, s.y, 2.2 * devicePixelRatio, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    requestAnimationFrame(frame);
  }

  addEventListener('resize', resize);
  addEventListener('pointermove', e => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px';
  });
  resize(); frame();

  // tiny WebAudio beeper
  let ac;
  function beep(freq = 440, dur = 0.08, type = 'square', vol = 0.06) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
    } catch (_) { /* audio unavailable */ }
  }

  return { burst, beep };
})();
