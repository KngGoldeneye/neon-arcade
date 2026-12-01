// Synth pad + gravity box
(() => {
  // ---- Synth pad ----
  const padsEl = document.getElementById('pads');
  const keys = ['1','2','3','4','5','6','7','8','q','w','e','r','t','y','u','i'];
  const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36]; // pentatonic
  const hues = ['#ff2e88', '#ff8a3d', '#ffd23f', '#b6ff3b', '#18f0ff', '#a78bfa'];
  let ac;
  const play = i => {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const f = 220 * Math.pow(2, scale[i] / 12), t = ac.currentTime;
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), flt = ac.createBiquadFilter();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = f; o2.frequency.value = f * 1.005;
    flt.type = 'lowpass'; flt.frequency.setValueAtTime(3000, t); flt.frequency.exponentialRampToValueAtTime(300, t + 0.6);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    o.connect(flt); o2.connect(flt); flt.connect(g).connect(ac.destination);
    o.start(); o2.start(); o.stop(t + 0.8); o2.stop(t + 0.8);
    const pad = pads[i]; pad.classList.add('on');
    setTimeout(() => pad.classList.remove('on'), 160);
    const r = pad.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 12);
  };
  const pads = keys.map((k, i) => {
    const b = document.createElement('button'); b.className = 'pad'; b.textContent = k.toUpperCase();
    b.style.setProperty('--c', hues[i % hues.length]);
    b.addEventListener('pointerdown', e => { e.stopPropagation(); play(i); });
    padsEl.appendChild(b); return b;
  });
  addEventListener('keydown', e => {
    if (!document.getElementById('modal').hidden || e.repeat) return;
    const i = keys.indexOf(e.key.toLowerCase()); if (i >= 0) play(i);
  });

  // ---- Gravity box ----
  const c = document.getElementById('gravity'), ctx = c.getContext('2d');
  let balls = [], g = 0.35, drag = null, last = null;
  const pos = e => { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * c.width / r.width, y: (e.clientY - r.top) * c.height / r.height }; };
  c.addEventListener('pointerdown', e => {
    e.stopPropagation(); c.setPointerCapture(e.pointerId);
    const p = pos(e);
    const hit = balls.find(b => Math.hypot(b.x - p.x, b.y - p.y) < b.r + 4);
    if (hit) { drag = hit; last = p; }
    else if (balls.length < 80) balls.push({ x: p.x, y: p.y, vx: (Math.random() - .5) * 4, vy: 0, r: 8 + Math.random() * 14, c: hues[Math.floor(Math.random() * hues.length)] });
  });
  c.addEventListener('pointermove', e => {
    if (!drag) return; const p = pos(e);
    drag.vx = p.x - last.x; drag.vy = p.y - last.y; drag.x = p.x; drag.y = p.y; last = p;
  });
  c.addEventListener('pointerup', () => drag = null);
  document.getElementById('gravClear').onclick = () => balls = [];
  document.getElementById('gravFlip').onclick = () => g = -g;

  const step = () => {
    for (const b of balls) {
      if (b !== drag) { b.vy += g; b.x += b.vx; b.y += b.vy; b.vx *= 0.995; }
      if (b.x < b.r) { b.x = b.r; b.vx *= -0.8; } if (b.x > c.width - b.r) { b.x = c.width - b.r; b.vx *= -0.8; }
      if (b.y < b.r) { b.y = b.r; b.vy *= -0.75; } if (b.y > c.height - b.r) { b.y = c.height - b.r; b.vy *= -0.75; b.vx *= 0.98; }
    }
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
      if (d > 0 && d < min) {
        const nx = dx / d, ny = dy / d, push = (min - d) / 2;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) { const imp = rel * 0.9; a.vx += imp * nx; a.vy += imp * ny; b.vx -= imp * nx; b.vy -= imp * ny; }
      }
    }
    ctx.clearRect(0, 0, c.width, c.height);
    for (const b of balls) {
      ctx.shadowBlur = 16; ctx.shadowColor = b.c; ctx.fillStyle = b.c;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
    }
    ctx.shadowBlur = 0;
    if (!balls.length) { ctx.fillStyle = '#9a94c4'; ctx.font = '10px "Press Start 2P"'; ctx.textAlign = 'center'; ctx.fillText('click to drop a ball', c.width / 2, c.height / 2); }
    requestAnimationFrame(step);
  };
  step();
})();
