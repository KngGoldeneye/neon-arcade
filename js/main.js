// Wires up the page: game cards, modal, scores, stats, typing effect.
(() => {
  const $ = id => document.getElementById(id);
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
  };
  let scores = store.get('na-scores', {});
  const stats = store.get('na-stats', { clicks: 0, plays: 0 });
  const t0 = Date.now();

  // toast
  let toastTimer;
  const toast = msg => {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  };

  // stats
  const renderStats = () => { $('statClicks').textContent = stats.clicks; $('statPlays').textContent = stats.plays; };
  setInterval(() => {
    const s = Math.floor((Date.now() - t0) / 1000);
    $('statTime').textContent = s < 60 ? s + 's' : Math.floor(s / 60) + 'm ' + (s % 60) + 's';
  }, 1000);
  addEventListener('pointerdown', e => {
    if (e.target.closest('button, a, canvas, .card, .modal')) return;
    FX.burst(e.clientX, e.clientY); FX.beep(300 + Math.random() * 500, 0.06, 'triangle', 0.04);
    stats.clicks++; store.set('na-stats', stats); renderStats();
    if (stats.clicks === 50) toast('🏆 50 bursts! You really like clicking.');
  });

  // typing effect
  const lines = ['5 games. 2 toys. 0 downloads.', 'Can you beat the bot?', 'Snake speeds up. Good luck.', 'Turn your sound on 🔊'];
  let li = 0, ci = 0, del = false;
  (function type() {
    const line = lines[li];
    $('typer').textContent = line.slice(0, ci);
    if (!del && ci < line.length) ci++;
    else if (!del) { del = true; return setTimeout(type, 1600); }
    else if (ci > 0) ci--;
    else { del = false; li = (li + 1) % lines.length; }
    setTimeout(type, del ? 30 : 65);
  })();

  // score helpers
  const fmt = (g, v) => v == null ? '—' : g.id === 'reaction' ? v + 'ms' : g.id === 'memory' ? v + ' moves' : g.id === 'ttt' ? v + ' streak' : v;
  const record = (g, v) => {
    const prev = scores[g.id];
    const better = prev == null || (g.better === 'low' ? v < prev : v > prev);
    if (better && (g.better === 'low' || v > 0)) {
      scores[g.id] = v; store.set('na-scores', scores); renderScores();
      if (prev != null) toast('🎉 New best: ' + fmt(g, v));
    }
  };
  const renderScores = () => {
    $('scoreTable').innerHTML = GAMES.map(g => `<div class="score-row"><span>${g.icon} ${g.name}</span><b>${fmt(g, scores[g.id])}</b></div>`).join('');
    document.querySelectorAll('[data-best]').forEach(el => {
      const g = GAMES.find(x => x.id === el.dataset.best); el.textContent = 'BEST: ' + fmt(g, scores[g.id]);
    });
  };
  $('resetScores').onclick = () => { scores = {}; store.set('na-scores', scores); renderScores(); toast('Scores wiped.'); };

  // game cards with 3D tilt
  GAMES.forEach(g => {
    const card = document.createElement('div');
    card.className = 'card game-card'; card.tabIndex = 0;
    card.innerHTML = `<span class="icon">${g.icon}</span><h3>${g.name}</h3><p>${g.desc}</p><span class="best" data-best="${g.id}"></span>`;
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.transform = `perspective(700px) rotateX(${(0.5 - y) * 12}deg) rotateY(${(x - 0.5) * 12}deg) translateY(-4px)`;
      card.style.setProperty('--mx', x * 100 + '%'); card.style.setProperty('--my', y * 100 + '%');
    });
    card.addEventListener('pointerleave', () => card.style.transform = '');
    card.onclick = () => open(g);
    card.onkeydown = e => { if (e.key === 'Enter') open(g); };
    $('gameGrid').appendChild(card);
  });

  // modal
  let cleanup = null;
  const open = g => {
    $('modalTitle').textContent = g.icon + ' ' + g.name;
    $('modalHelp').textContent = g.help;
    $('modalBody').innerHTML = ''; $('modalScore').textContent = '';
    $('modal').hidden = false; document.body.style.overflow = 'hidden';
    stats.plays++; store.set('na-stats', stats); renderStats();
    cleanup = g.mount($('modalBody'), {
      setScore: t => $('modalScore').textContent = t,
      finish: v => record(g, v),
      beep: FX.beep, toast,
    });
  };
  const close = () => {
    if (cleanup) cleanup(); cleanup = null;
    $('modal').hidden = true; $('modalBody').innerHTML = ''; document.body.style.overflow = '';
  };
  $('modalClose').onclick = close;
  $('modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal') close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('modal').hidden) close(); });

  // konami code easter egg
  const konami = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  let kpos = 0;
  addEventListener('keydown', e => {
    kpos = e.key === konami[kpos] ? kpos + 1 : (e.key === konami[0] ? 1 : 0);
    if (kpos === konami.length) {
      kpos = 0; toast('🕹️ CHEAT MODE: FIREWORKS');
      for (let i = 0; i < 12; i++) setTimeout(() => { FX.burst(Math.random() * innerWidth, Math.random() * innerHeight * 0.7, 60); FX.beep(400 + i * 60, .1, 'triangle'); }, i * 180);
    }
  });

  renderStats(); renderScores();
})();
