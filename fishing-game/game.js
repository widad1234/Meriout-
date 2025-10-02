(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const timeEl = document.getElementById('time');
  const overlay = document.getElementById('overlay');
  const menuCard = document.getElementById('menu');
  const gameoverCard = document.getElementById('gameover');
  const finalScoreEl = document.getElementById('finalScore');

  const startBtn = document.getElementById('startBtn');
  const restartBtn = document.getElementById('restartBtn');
  const menuBtn = document.getElementById('menuBtn');

  const leftBtn = document.getElementById('leftBtn');
  const rightBtn = document.getElementById('rightBtn');
  const hookBtn = document.getElementById('hookBtn');

  const DPR = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  const BASE_W = 960, BASE_H = 540;

  function fitCanvas() {
    const rect = canvas.getBoundingClientRect();
    const width = rect.width * DPR;
    const height = width * (BASE_H / BASE_W);
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);
  }
  fitCanvas();
  window.addEventListener('resize', fitCanvas);

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  const Keys = {
    left: false,
    right: false,
    hook: false,
  };
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') Keys.left = true;
    if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') Keys.right = true;
    if (e.key === ' ' || e.key.toLowerCase() === 'w' || e.key === 'ArrowUp') Keys.hook = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') Keys.left = false;
    if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') Keys.right = false;
    if (e.key === ' ' || e.key.toLowerCase() === 'w' || e.key === 'ArrowUp') Keys.hook = false;
  });

  const press = (btn, set) => {
    btn.addEventListener('pointerdown', () => set(true));
    btn.addEventListener('pointerup', () => set(false));
    btn.addEventListener('pointerleave', () => set(false));
    btn.addEventListener('touchstart', (e) => { e.preventDefault(); set(true); }, { passive: false });
    btn.addEventListener('touchend', () => set(false));
  };
  press(leftBtn, (v) => Keys.left = v);
  press(rightBtn, (v) => Keys.right = v);
  press(hookBtn, (v) => Keys.hook = v);

  const SURFACE_Y = 90; // water top visual
  class Player {
    constructor(game) {
      this.game = game;
      this.w = 110; this.h = 26;
      this.x = game.width * 0.5 - this.w * 0.5;
      this.y = SURFACE_Y - this.h - 6;
      this.speed = 380;
    }
    update(dt) {
      let dir = (Keys.right ? 1 : 0) - (Keys.left ? 1 : 0);
      this.x += dir * this.speed * dt;
      this.x = clamp(this.x, 8, this.game.width - this.w - 8);
    }
    draw(ctx) {
      const x = this.x, y = this.y;
      ctx.save();
      // body
      ctx.fillStyle = '#8b5cf6';
      ctx.beginPath();
      ctx.roundRect(x, y, this.w, this.h, 8);
      ctx.fill();
      // stripe
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(x + 10, y + this.h * 0.4, this.w - 20, 6);
      // cabin
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(x + this.w * 0.65, y - 18, 20, 18);
      // mast
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + this.w * 0.75, y - 18);
      ctx.lineTo(x + this.w * 0.75, y - 40);
      ctx.stroke();
      ctx.restore();
    }
    hookOrigin() {
      return { x: this.x + this.w * 0.5, y: this.y + this.h - 2 };
    }
  }

  class Fish {
    constructor(game) {
      this.game = game;
      this.w = rand(30, 64);
      this.h = this.w * 0.56;
      this.y = rand(SURFACE_Y + 70, game.height - 40);
      this.dir = Math.random() < 0.5 ? -1 : 1;
      this.x = this.dir < 0 ? rand(game.width * 0.5, game.width + 60) : rand(-60, game.width * 0.5);
      this.speed = rand(40, 120) * (0.8 + (64 - this.w) / 64);
      this.color = `hsl(${Math.floor(rand(180, 260))} 70% 55%)`;
      this.caught = false;
      this.value = Math.max(5, Math.round(200 / this.w));
      this.osc = rand(0.8, 1.6);
    }
    bbox() { return { x: this.x - this.w * 0.5, y: this.y - this.h * 0.5, w: this.w, h: this.h }; }
    update(dt) {
      if (this.caught) return;
      const sway = Math.sin(performance.now() / 1000 * this.osc) * 10;
      this.y = clamp(this.y + sway * dt, SURFACE_Y + 60, this.game.height - 30);
      this.x += this.dir * this.speed * dt;
      if (this.x < -80 && this.dir < 0) this.respawn();
      if (this.x > this.game.width + 80 && this.dir > 0) this.respawn();
    }
    respawn() {
      this.w = rand(30, 64);
      this.h = this.w * 0.56;
      this.y = rand(SURFACE_Y + 70, this.game.height - 40);
      this.dir *= -1;
      this.x = this.dir < 0 ? this.game.width + 60 : -60;
      this.speed = rand(40, 120) * (0.8 + (64 - this.w) / 64);
      this.caught = false;
      this.value = Math.max(5, Math.round(200 / this.w));
      this.osc = rand(0.8, 1.6);
    }
    draw(ctx) {
      const { x, y, w, h } = this.bbox();
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.scale(this.dir, 1);
      // body
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.45, h * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      // tail
      ctx.beginPath();
      ctx.moveTo(-w * 0.5, 0);
      ctx.lineTo(-w * 0.75, h * 0.3);
      ctx.lineTo(-w * 0.75, -h * 0.3);
      ctx.closePath();
      ctx.fill();
      // eye
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(w * 0.15, -h * 0.1, Math.max(2, w * 0.06), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(w * 0.15, -h * 0.1, Math.max(1, w * 0.03), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  class Hook {
    constructor(game, player) {
      this.game = game;
      this.player = player;
      this.state = 'idle'; // idle | dropping | rising
      this.length = 0;
      this.maxLength = Math.min(game.height * 0.72, 400);
      this.dropSpeed = 420;
      this.riseSpeed = 460;
      this.caughtFish = null;
    }
    start() {
      if (this.state === 'idle') this.state = 'dropping';
    }
    update(dt) {
      const origin = this.player.hookOrigin();
      if (this.state === 'dropping') {
        this.length += this.dropSpeed * dt;
        if (this.length >= this.maxLength) {
          this.length = this.maxLength;
          this.state = 'rising';
        }
      } else if (this.state === 'rising') {
        this.length -= this.riseSpeed * dt;
        if (this.length <= 0) {
          this.length = 0; this.state = 'idle';
          if (this.caughtFish) {
            this.game.addScore(this.caughtFish.value);
            this.caughtFish.respawn();
            this.caughtFish = null;
          }
        }
      } else if (this.state === 'idle' && Keys.hook) {
        this.start();
      }

      if (!this.caughtFish && this.state === 'dropping') {
        const tip = this.tipPosition();
        for (const f of this.game.fish) {
          if (f.caught) continue;
          const b = f.bbox();
          if (tip.x >= b.x && tip.x <= b.x + b.w && tip.y >= b.y && tip.y <= b.y + b.h) {
            f.caught = true;
            this.caughtFish = f;
            this.state = 'rising';
            break;
          }
        }
      }

      if (this.caughtFish) {
        const tip = this.tipPosition();
        this.caughtFish.x = tip.x;
        this.caughtFish.y = tip.y;
      }
    }
    tipPosition() {
      const o = this.player.hookOrigin();
      return { x: o.x, y: o.y + this.length };
    }
    draw(ctx) {
      const o = this.player.hookOrigin();
      const tip = this.tipPosition();
      ctx.save();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  class Game {
    constructor() {
      this.width = canvas.width; this.height = canvas.height;
      this.player = new Player(this);
      this.hook = new Hook(this, this.player);
      this.fish = [];
      this.spawnTimer = 0;
      this.spawnEvery = 0.9;
      this.score = 0;
      this.timeLeft = 60;
      this.state = 'menu';
      this.lastMs = 0;
    }
    reset() {
      this.width = canvas.width; this.height = canvas.height;
      this.player = new Player(this);
      this.hook = new Hook(this, this.player);
      this.fish = [];
      this.spawnTimer = 0;
      this.score = 0;
      this.timeLeft = 60;
      this.state = 'playing';
      scoreEl.textContent = '0';
      timeEl.textContent = '60';
    }
    addScore(v) { this.score += v; scoreEl.textContent = String(this.score); }
    update(dt) {
      this.width = canvas.width; this.height = canvas.height;
      if (this.state !== 'playing') return;

      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.state = 'gameover';
        finalScoreEl.textContent = String(this.score);
        showGameover();
        return;
      }
      timeEl.textContent = String(Math.ceil(this.timeLeft));

      this.player.update(dt);
      this.hook.update(dt);

      this.spawnTimer += dt;
      if (this.spawnTimer >= this.spawnEvery) {
        this.spawnTimer = 0;
        if (this.fish.length < 14) this.fish.push(new Fish(this));
      }
      for (const f of this.fish) f.update(dt);
    }
    draw(ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      this.drawBackground(ctx);
      for (const f of this.fish) f.draw(ctx);
      this.player.draw(ctx);
      this.hook.draw(ctx);

      // surface line
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= this.width; x += 12) {
        const y = SURFACE_Y + Math.sin((x + performance.now() * 0.25) / 40) * 2;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    drawBackground(ctx) {
      const w = this.width, h = this.height;
      const grd = ctx.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, '#8fd3ff');
      grd.addColorStop(0.4, '#38bdf8');
      grd.addColorStop(1, '#0284c7');
      ctx.fillStyle = grd; ctx.fillRect(0, 0, w, h);
      // seabed
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      const bedY = h - 40;
      ctx.moveTo(0, bedY);
      for (let x = 0; x <= w; x += 40) {
        const y = bedY + Math.sin((x + performance.now() * 0.3) / 40) * 4 + 4;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
      // bubbles
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      for (let i = 0; i < 40; i++) {
        const bx = (performance.now() * 0.02 + i * 80) % (w + 40) - 20;
        const by = h - ((performance.now() * 0.03 + i * 50) % (h - SURFACE_Y - 60));
        ctx.beginPath(); ctx.arc(bx, by, 2 + (i % 3), 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  let game = new Game();

  function loop(ms) {
    if (!game.lastMs) game.lastMs = ms;
    const dt = Math.min(0.033, (ms - game.lastMs) / 1000);
    game.lastMs = ms;
    game.update(dt);
    game.draw(ctx);
    requestAnimationFrame(loop);
  }

  function showMenu() {
    overlay.classList.remove('hidden');
    menuCard.classList.remove('hidden');
    gameoverCard.classList.add('hidden');
  }
  function showGameover() {
    overlay.classList.remove('hidden');
    menuCard.classList.add('hidden');
    gameoverCard.classList.remove('hidden');
  }
  function hideOverlay() { overlay.classList.add('hidden'); }

  startBtn.addEventListener('click', () => { game.reset(); hideOverlay(); });
  restartBtn.addEventListener('click', () => { game.reset(); hideOverlay(); });
  menuBtn.addEventListener('click', () => { game.state = 'menu'; showMenu(); });

  canvas.addEventListener('pointerdown', () => { Keys.hook = true; });
  canvas.addEventListener('pointerup', () => { Keys.hook = false; });

  overlay.classList.remove('hidden');
  showMenu();
  requestAnimationFrame(loop);
})();
