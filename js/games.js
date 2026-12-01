// Each game: mount(body, api) -> cleanup function.
// api.setScore(text), api.finish(score) records a best score, api.beep(...)

function makeCanvas(body, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h; body.appendChild(c);
  return [c, c.getContext('2d')];
}

function swipe(el, cb) {
  let sx, sy;
  el.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    cb(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  });
}

const GAMES = [
  {
    id: 'snake', name: 'Neon Snake', icon: '🐍', better: 'high',
    desc: 'Eat the glowing orbs. Each one makes you longer and faster.',
    help: 'Arrow keys / WASD or swipe. Space to restart.',
    mount(body, api) {
      const N = 20, S = 20;
      const [c, ctx] = makeCanvas(body, N * S, N * S);
      let snake, dir, next, food, score, dead, speed, timer, particles = [];
      const reset = () => {
        snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
        dir = next = { x: 1, y: 0 }; score = 0; dead = false; speed = 120;
        placeFood(); api.setScore('Score 0'); clearTimeout(timer); tick();
      };
      const placeFood = () => {
        do { food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; }
        while (snake.some(s => s.x === food.x && s.y === food.y));
      };
      const tick = () => {
        dir = next;
        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        if (head.x < 0 || head.y < 0 || head.x >= N || head.y >= N || snake.some(s => s.x === head.x && s.y === head.y)) {
          dead = true; api.beep(110, 0.4, 'sawtooth'); api.finish(score); draw(); return;
        }
        snake.unshift(head);
        if (head.x === food.x && head.y === food.y) {
          score++; api.setScore('Score ' + score); api.beep(660 + score * 20, 0.07);
          for (let i = 0; i < 14; i++) particles.push({ x: food.x * S + S / 2, y: food.y * S + S / 2, vx: (Math.random() - .5) * 6, vy: (Math.random() - .5) * 6, l: 1 });
          speed = Math.max(55, speed - 3); placeFood();
        } else snake.pop();
        draw(); timer = setTimeout(tick, speed);
      };
      const draw = () => {
        ctx.fillStyle = '#050410'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.strokeStyle = 'rgba(140,120,255,.06)';
        for (let i = 0; i <= N; i++) { ctx.beginPath(); ctx.moveTo(i * S, 0); ctx.lineTo(i * S, c.height); ctx.moveTo(0, i * S); ctx.lineTo(c.width, i * S); ctx.stroke(); }
        const pulse = 4 + Math.sin(Date.now() / 120) * 2;
        ctx.shadowBlur = 20; ctx.shadowColor = '#ff2e88'; ctx.fillStyle = '#ff2e88';
        ctx.beginPath(); ctx.arc(food.x * S + S / 2, food.y * S + S / 2, pulse + 2, 0, 7); ctx.fill();
        snake.forEach((s, i) => {
          const t = 1 - i / snake.length;
          ctx.shadowColor = '#18f0ff'; ctx.fillStyle = `rgba(24,240,255,${0.35 + t * 0.65})`;
          ctx.fillRect(s.x * S + 2, s.y * S + 2, S - 4, S - 4);
        });
        ctx.shadowBlur = 0;
        particles = particles.filter(p => (p.l -= 0.05) > 0);
        particles.forEach(p => { p.x += p.vx; p.y += p.vy; ctx.globalAlpha = p.l; ctx.fillStyle = '#ffd23f'; ctx.fillRect(p.x, p.y, 3, 3); });
        ctx.globalAlpha = 1;
        if (dead) {
          ctx.fillStyle = 'rgba(5,4,16,.75)'; ctx.fillRect(0, 0, c.width, c.height);
          ctx.fillStyle = '#fff'; ctx.font = '18px "Press Start 2P"'; ctx.textAlign = 'center';
          ctx.fillText('GAME OVER', c.width / 2, c.height / 2 - 10);
          ctx.font = '10px "Press Start 2P"'; ctx.fillStyle = '#9a94c4';
          ctx.fillText('space / tap to retry', c.width / 2, c.height / 2 + 24);
        }
      };
      const turn = d => {
        const m = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[d];
        if (m && (m.x !== -dir.x || m.y !== -dir.y)) next = m;
      };
      const key = e => {
        const map = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
        if (map[e.key]) { e.preventDefault(); turn(map[e.key]); }
        if (e.key === ' ') { e.preventDefault(); if (dead) reset(); }
      };
      addEventListener('keydown', key);
      swipe(c, turn);
      c.addEventListener('click', () => dead && reset());
      reset();
      return () => { clearTimeout(timer); removeEventListener('keydown', key); };
    },
  },

  {
    id: 'breakout', name: 'Brick Blaster', icon: '🧱', better: 'high',
    desc: 'Bounce the ball, smash every brick. Three lives.',
    help: 'Move the mouse or drag to steer. Click to launch.',
    mount(body, api) {
      const [c, ctx] = makeCanvas(body, 480, 400);
      const cols = 8, rows = 5, bw = 52, bh = 16, gap = 6, top = 50;
      const left = (c.width - (cols * bw + (cols - 1) * gap)) / 2;
      const hues = ['#ff2e88', '#ff8a3d', '#ffd23f', '#b6ff3b', '#18f0ff'];
      let paddle, ball, bricks, score, lives, stuck, raf, over, level;
      const newLevel = () => {
        bricks = [];
        for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) bricks.push({ x: left + k * (bw + gap), y: top + r * (bh + gap), c: hues[r], alive: true });
        resetBall();
      };
      const resetBall = () => { stuck = true; ball = { x: paddle.x, y: 360, vx: 0, vy: 0, r: 7 }; };
      const start = () => { paddle = { x: 240, w: 80 }; score = 0; lives = 3; over = false; level = 1; newLevel(); hud(); };
      const hud = () => api.setScore(`Score ${score} · ♥${lives}`);
      const launch = () => {
        if (over) { start(); return; }
        if (stuck) { stuck = false; const sp = 4.5 + level * 0.5; ball.vx = sp * (Math.random() > .5 ? .6 : -.6); ball.vy = -sp; }
      };
      const move = e => {
        const rect = c.getBoundingClientRect();
        const x = ((e.touches ? e.touches[0].clientX : e.clientX) - rect.left) * (c.width / rect.width);
        paddle.x = Math.max(paddle.w / 2, Math.min(c.width - paddle.w / 2, x));
      };
      const loop = () => {
        if (!over) {
          if (stuck) { ball.x = paddle.x; ball.y = 360; }
          else {
            ball.x += ball.vx; ball.y += ball.vy;
            if (ball.x < ball.r || ball.x > c.width - ball.r) { ball.vx *= -1; ball.x = Math.max(ball.r, Math.min(c.width - ball.r, ball.x)); api.beep(300, .03); }
            if (ball.y < ball.r) { ball.vy = Math.abs(ball.vy); api.beep(300, .03); }
            if (ball.y > 370 && ball.y < 382 && Math.abs(ball.x - paddle.x) < paddle.w / 2 + ball.r && ball.vy > 0) {
              const hit = (ball.x - paddle.x) / (paddle.w / 2), sp = Math.hypot(ball.vx, ball.vy);
              ball.vx = sp * hit * 0.85; ball.vy = -Math.sqrt(Math.max(1, sp * sp - ball.vx * ball.vx));
              api.beep(440, .04);
            }
            for (const b of bricks) {
              if (b.alive && ball.x > b.x - ball.r && ball.x < b.x + bw + ball.r && ball.y > b.y - ball.r && ball.y < b.y + bh + ball.r) {
                b.alive = false; score += 10; hud(); api.beep(520 + Math.random() * 300, .05);
                const ox = Math.min(ball.x - b.x + ball.r, b.x + bw + ball.r - ball.x);
                const oy = Math.min(ball.y - b.y + ball.r, b.y + bh + ball.r - ball.y);
                if (ox < oy) ball.vx *= -1; else ball.vy *= -1;
                break;
              }
            }
            if (bricks.every(b => !b.alive)) { level++; api.beep(880, .3, 'triangle'); newLevel(); }
            if (ball.y > c.height + 20) {
              lives--; hud(); api.beep(120, .3, 'sawtooth');
              if (lives <= 0) { over = true; api.finish(score); } else resetBall();
            }
          }
        }
        ctx.fillStyle = 'rgba(5,4,16,.5)'; ctx.fillRect(0, 0, c.width, c.height);
        for (const b of bricks) if (b.alive) { ctx.shadowBlur = 12; ctx.shadowColor = b.c; ctx.fillStyle = b.c; ctx.fillRect(b.x, b.y, bw, bh); }
        ctx.shadowColor = '#18f0ff'; ctx.fillStyle = '#18f0ff'; ctx.shadowBlur = 18;
        ctx.fillRect(paddle.x - paddle.w / 2, 376, paddle.w, 10);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, 7); ctx.fill();
        ctx.shadowBlur = 0; ctx.textAlign = 'center'; ctx.font = '10px "Press Start 2P"';
        ctx.fillStyle = '#9a94c4'; ctx.fillText('LEVEL ' + level, c.width / 2, 26);
        if (stuck && !over) ctx.fillText('click to launch', c.width / 2, 330);
        if (over) {
          ctx.fillStyle = 'rgba(5,4,16,.75)'; ctx.fillRect(0, 0, c.width, c.height);
          ctx.fillStyle = '#fff'; ctx.font = '18px "Press Start 2P"'; ctx.fillText('GAME OVER', c.width / 2, 190);
          ctx.font = '10px "Press Start 2P"'; ctx.fillStyle = '#9a94c4'; ctx.fillText('click to play again', c.width / 2, 225);
        }
        raf = requestAnimationFrame(loop);
      };
      c.addEventListener('mousemove', move);
      c.addEventListener('touchmove', e => { e.preventDefault(); move(e); }, { passive: false });
      c.addEventListener('click', launch);
      c.addEventListener('touchend', launch);
      start(); loop();
      return () => cancelAnimationFrame(raf);
    },
  },

  {
    id: 'memory', name: 'Memory Flip', icon: '🃏', better: 'low',
    desc: 'Find all eight pairs in as few moves as you can.',
    help: 'Click two cards to flip them. Lower score is better.',
    mount(body, api) {
      const icons = ['👾', '🚀', '🍕', '🦄', '⚡', '🎧', '🌈', '🔥'];
      const grid = document.createElement('div'); grid.className = 'mem'; body.appendChild(grid);
      let open = [], moves = 0, found = 0, lock = false, timeouts = [];
      const deck = [...icons, ...icons].sort(() => Math.random() - 0.5);
      api.setScore('Moves 0');
      deck.forEach(icon => {
        const card = document.createElement('div'); card.className = 'mem-card'; card.dataset.icon = icon;
        card.innerHTML = `<div class="mem-inner"><div class="mem-face mem-front"></div><div class="mem-face mem-back">${icon}</div></div>`;
        card.onclick = () => {
          if (lock || card.classList.contains('flip') || card.classList.contains('done')) return;
          card.classList.add('flip'); open.push(card); api.beep(500, .04);
          if (open.length === 2) {
            moves++; api.setScore('Moves ' + moves);
            const [a, b] = open;
            if (a.dataset.icon === b.dataset.icon) {
              a.classList.add('done'); b.classList.add('done'); open = []; found++;
              api.beep(880, .1, 'triangle');
              if (found === icons.length) { api.finish(moves); timeouts.push(setTimeout(() => api.toast(`Cleared in ${moves} moves!`), 400)); }
            } else {
              lock = true;
              timeouts.push(setTimeout(() => { a.classList.remove('flip'); b.classList.remove('flip'); open = []; lock = false; }, 750));
            }
          }
        };
        grid.appendChild(card);
      });
      return () => timeouts.forEach(clearTimeout);
    },
  },

  {
    id: 'reaction', name: 'Quick Draw', icon: '⚡', better: 'low',
    desc: 'Wait for green, then click as fast as humanly possible.',
    help: 'Clicking too early resets the round. Score is in milliseconds.',
    mount(body, api) {
      const box = document.createElement('div'); box.className = 'react'; body.appendChild(box);
      let state = 'idle', t0, timer, results = [];
      const set = (cls, html) => { box.className = 'react ' + cls; box.innerHTML = html; };
      const idle = () => { state = 'idle'; set('', 'CLICK TO START<br><small>5 rounds</small>'); };
      idle(); api.setScore('Round 1/5');
      box.onpointerdown = () => {
        if (state === 'idle' || state === 'result') {
          state = 'wait'; set('wait', 'WAIT FOR GREEN...');
          timer = setTimeout(() => { state = 'go'; t0 = performance.now(); set('go', 'CLICK!'); api.beep(880, .05); }, 1200 + Math.random() * 2500);
        } else if (state === 'wait') {
          clearTimeout(timer); state = 'result'; set('', 'TOO EARLY!<br><small>click to try again</small>'); api.beep(150, .2, 'sawtooth');
        } else if (state === 'go') {
          const ms = Math.round(performance.now() - t0); results.push(ms);
          if (results.length >= 5) {
            const avg = Math.round(results.reduce((a, b) => a + b) / results.length);
            api.finish(avg); api.setScore('Avg ' + avg + 'ms');
            state = 'result'; set('', `AVERAGE: ${avg}ms<br><small>${results.join(' · ')}</small><br><small>click to go again</small>`);
            results = [];
          } else {
            api.setScore(`Round ${results.length + 1}/5`);
            state = 'result'; set('', `${ms}ms<br><small>click for next round</small>`);
          }
        }
      };
      return () => clearTimeout(timer);
    },
  },

  {
    id: 'ttt', name: 'Tic-Tac-Bot', icon: '🤖', better: 'high',
    desc: 'Play X against a bot that never loses. Can you even get a draw?',
    help: 'You are X. Score counts draws and wins in a row.',
    mount(body, api) {
      const wrap = document.createElement('div'); wrap.className = 'ttt-wrap';
      wrap.innerHTML = '<div class="ttt"></div><div class="ttt-status"></div><button class="btn small">New game</button>';
      body.appendChild(wrap);
      const boardEl = wrap.querySelector('.ttt'), status = wrap.querySelector('.ttt-status');
      const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
      let b, streak = 0, done, timer;
      const cells = Array.from({ length: 9 }, (_, i) => {
        const btn = document.createElement('button'); btn.onclick = () => play(i); boardEl.appendChild(btn); return btn;
      });
      const winner = s => { for (const l of lines) if (s[l[0]] && s[l[0]] === s[l[1]] && s[l[0]] === s[l[2]]) return { w: s[l[0]], l }; return s.every(Boolean) ? { w: 'draw' } : null; };
      const minimax = (s, me) => {
        const r = winner(s);
        if (r) return { score: r.w === 'O' ? 10 : r.w === 'X' ? -10 : 0 };
        let best = { score: me === 'O' ? -99 : 99 };
        s.forEach((v, i) => {
          if (v) return;
          s[i] = me; const sc = minimax(s, me === 'O' ? 'X' : 'O').score; s[i] = null;
          if (me === 'O' ? sc > best.score : sc < best.score) best = { score: sc, i };
        });
        return best;
      };
      const render = () => cells.forEach((c, i) => { c.textContent = b[i] || ''; c.className = b[i] ? b[i].toLowerCase() : ''; c.disabled = !!b[i] || done; });
      const check = () => {
        const r = winner(b); if (!r) return false;
        done = true; render();
        if (r.l) r.l.forEach(i => cells[i].classList.add('win'));
        if (r.w === 'O') { status.textContent = 'BOT WINS. STREAK OVER.'; api.finish(streak); streak = 0; api.beep(150, .3, 'sawtooth'); }
        else { streak++; status.textContent = r.w === 'X' ? 'YOU WON?! IMPOSSIBLE!' : 'DRAW! STREAK ' + streak; api.finish(streak); api.beep(880, .15, 'triangle'); }
        api.setScore('Streak ' + streak);
        return true;
      };
      const play = i => {
        if (done || b[i]) return;
        b[i] = 'X'; api.beep(520, .05); render();
        if (check()) return;
        status.textContent = 'BOT IS THINKING...'; done = true; render();
        timer = setTimeout(() => {
          done = false; b[minimax(b, 'O').i] = 'O'; api.beep(380, .05);
          status.textContent = 'YOUR MOVE'; render(); check();
        }, 350);
      };
      const reset = () => { b = Array(9).fill(null); done = false; status.textContent = 'YOUR MOVE'; render(); };
      wrap.querySelector('.btn').onclick = reset;
      api.setScore('Streak 0'); reset();
      return () => clearTimeout(timer);
    },
  },
];
