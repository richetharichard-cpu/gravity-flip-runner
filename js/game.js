(() => {
  // ---------- Setup ----------
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  const BAR = 50;              // thickness of floor and ceiling
  const FLOOR = H - BAR;       // y where the floor starts
  const CEIL = BAR;            // y where the ceiling ends
  const SIZE = 40;             // player size
  const GRAVITY = 2200;        // pixels / s^2
  const START_SPEED = 320;     // world scroll speed, pixels / s
  const MAX_SPEED = 720;
  const PLAYER_X = 150;

  const menuEl = document.getElementById("menu");
  const overEl = document.getElementById("over");
  const charsEl = document.getElementById("chars");

  let state = "menu";          // "menu" | "playing" | "over"
  let selected = Number(localStorage.getItem("gfr-char")) || 0;
  let best = Number(localStorage.getItem("gfr-best")) || 0;
  let muted = false;

  let player, obstacles, particles, speed, distance, nextSpawn, flipBuffer, overAt;

  // ---------- Character select ----------
  CHARACTERS.forEach((c, i) => {
    const card = document.createElement("button");
    card.className = "char-card";
    card.setAttribute("role", "radio");
    card.innerHTML = `<canvas width="80" height="80"></canvas><span>${c.name}</span>`;
    const cctx = card.querySelector("canvas").getContext("2d");
    cctx.translate(40, 40);
    c.draw(cctx, 52);
    card.addEventListener("click", () => select(i));
    charsEl.appendChild(card);
  });

  function select(i) {
    selected = (i + CHARACTERS.length) % CHARACTERS.length;
    localStorage.setItem("gfr-char", selected);
    [...charsEl.children].forEach((el, idx) =>
      el.setAttribute("aria-checked", idx === selected ? "true" : "false")
    );
  }
  select(selected);

  // ---------- Game flow ----------
  function reset() {
    player = { y: FLOOR - SIZE, vy: 0, dir: 1, rot: 0 };
    obstacles = [];
    particles = [];
    speed = START_SPEED;
    distance = 0;
    nextSpawn = W + 200;
    flipBuffer = 0;
  }

  function startGame() {
    reset();
    state = "playing";
    menuEl.classList.add("hidden");
    overEl.classList.add("hidden");
  }

  function gameOver() {
    state = "over";
    overAt = performance.now();
    const score = Math.floor(distance / 10);
    if (score > best) {
      best = score;
      localStorage.setItem("gfr-best", best);
    }
    document.getElementById("finalScore").textContent = `${score} m`;
    document.getElementById("bestScore").textContent = `Best: ${best} m`;
    overEl.classList.remove("hidden");
    beep(120, 0.25, "sawtooth");
    for (let i = 0; i < 24; i++) burst(PLAYER_X + SIZE / 2, player.y + SIZE / 2);
  }

  function showMenu() {
    state = "menu";
    overEl.classList.add("hidden");
    menuEl.classList.remove("hidden");
  }

  // ---------- Input ----------
  function flip() {
    if (state === "playing") flipBuffer = 0.12; // remember a press for a moment
  }

  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const key = e.key;
    if (key === "m" || key === "M") { muted = !muted; return; }

    if (state === "menu") {
      if (key === "ArrowLeft") select(selected - 1);
      else if (key === "ArrowRight") select(selected + 1);
      else if (key === "Enter") startGame();
    } else if (state === "playing") {
      if (key === " " || key === "ArrowUp" || key === "w" || key === "W") {
        e.preventDefault();
        flip();
      }
    } else if (state === "over") {
      if ((key === " " || key === "Enter") && performance.now() - overAt > 400) startGame();
    }
  });

  canvas.addEventListener("pointerdown", flip);
  document.getElementById("startBtn").addEventListener("click", startGame);
  document.getElementById("againBtn").addEventListener("click", startGame);
  document.getElementById("changeBtn").addEventListener("click", showMenu);

  // ---------- Sound (tiny synth, no audio files needed) ----------
  let audio;
  function beep(freq, dur, type = "square") {
    if (muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.value = 0.05;
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
      o.connect(g).connect(audio.destination);
      o.start();
      o.stop(audio.currentTime + dur);
    } catch (_) { /* audio not available, ignore */ }
  }

  // ---------- Obstacles ----------
  function spawn() {
    const side = Math.random() < 0.5 ? "floor" : "ceil";
    const isBlock = Math.random() < 0.4;
    const w = isBlock ? 40 + Math.random() * 30 : 36;
    const h = isBlock ? 50 + Math.random() * 40 : 36;
    obstacles.push({ x: nextSpawn, w, h, side, type: isBlock ? "block" : "spike" });

    // Gap grows with speed so a flip is always possible in time.
    const minGap = speed * 0.9 + 120;
    nextSpawn += w + minGap + Math.random() * 260;
  }

  function hitbox(o) {
    const top = o.side === "floor" ? FLOOR - o.h : CEIL;
    if (o.type === "block") return { x: o.x, y: top, w: o.w, h: o.h };
    // Spikes are triangles, so use a slimmer box to feel fair.
    const w = o.w * 0.55, h = o.h * 0.75;
    return {
      x: o.x + (o.w - w) / 2,
      y: o.side === "floor" ? FLOOR - h : CEIL,
      w, h,
    };
  }

  function hits(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // ---------- Particles ----------
  function burst(x, y) {
    const a = Math.random() * Math.PI * 2;
    const v = 80 + Math.random() * 260;
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7, max: 0.7 });
  }

  // ---------- Update ----------
  function update(dt) {
    if (state === "menu") return;

    // Particles keep animating after a crash.
    particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
    particles = particles.filter((p) => p.life > 0);
    if (state === "over") return;

    speed = Math.min(MAX_SPEED, speed + 6 * dt);
    distance += speed * dt;

    // Gravity and flipping
    player.vy += GRAVITY * player.dir * dt;
    player.y += player.vy * dt;

    let grounded = false;
    if (player.y + SIZE >= FLOOR) { player.y = FLOOR - SIZE; player.vy = 0; grounded = player.dir === 1; }
    if (player.y <= CEIL)         { player.y = CEIL;         player.vy = 0; grounded = player.dir === -1; }

    flipBuffer = Math.max(0, flipBuffer - dt);
    if (flipBuffer > 0 && grounded) {
      player.dir *= -1;
      flipBuffer = 0;
      beep(player.dir === 1 ? 330 : 520, 0.08);
    }

    // Smoothly spin to face the current gravity direction
    const targetRot = player.dir === 1 ? 0 : Math.PI;
    player.rot += (targetRot - player.rot) * Math.min(1, dt * 16);

    // Trail
    if (Math.random() < 0.6) {
      particles.push({ x: PLAYER_X, y: player.y + SIZE / 2 + (Math.random() - 0.5) * SIZE * 0.6,
                       vx: -speed * 0.4, vy: 0, life: 0.3, max: 0.3 });
    }

    // Obstacles
    nextSpawn -= speed * dt;
    obstacles.forEach((o) => (o.x -= speed * dt));
    obstacles = obstacles.filter((o) => o.x + o.w > -20);
    while (nextSpawn < W + 100) {
      // nextSpawn is the screen x of the next obstacle; it scrolls left with the world
      spawn();
    }

    // Collision (slightly forgiving player box)
    const pad = 6;
    const pbox = { x: PLAYER_X + pad, y: player.y + pad, w: SIZE - pad * 2, h: SIZE - pad * 2 };
    if (obstacles.some((o) => hits(pbox, hitbox(o)))) gameOver();
  }

  // ---------- Draw ----------
  const stars = Array.from({ length: 60 }, () => ({
    x: Math.random() * W, y: CEIL + Math.random() * (FLOOR - CEIL),
    s: 1 + Math.random() * 2, z: 0.1 + Math.random() * 0.5,
  }));

  function draw(dt) {
    // Background
    ctx.fillStyle = "#120f2b";
    ctx.fillRect(0, 0, W, H);

    const scroll = state === "playing" ? speed : 40;
    ctx.fillStyle = "rgba(243, 240, 255, 0.5)";
    stars.forEach((st) => {
      st.x -= scroll * st.z * dt;
      if (st.x < 0) st.x += W;
      ctx.fillRect(st.x, st.y, st.s, st.s);
    });

    // Floor and ceiling
    ctx.fillStyle = "#1e1a44";
    ctx.fillRect(0, 0, W, CEIL);
    ctx.fillRect(0, FLOOR, W, BAR);
    ctx.fillStyle = "#2ee6d6";
    ctx.fillRect(0, CEIL - 3, W, 3);
    ctx.fillRect(0, FLOOR, W, 3);

    if (!player) return;

    // Obstacles
    obstacles.forEach(drawObstacle);

    // Particles
    particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = state === "over" ? "#ff3d81" : "#2ee6d6";
      ctx.fillRect(p.x, p.y, 4, 4);
    });
    ctx.globalAlpha = 1;

    // Player
    if (state !== "over") {
      ctx.save();
      ctx.translate(PLAYER_X + SIZE / 2, player.y + SIZE / 2);
      ctx.rotate(player.rot);
      CHARACTERS[selected].draw(ctx, SIZE);
      ctx.restore();
    }

    // Score
    ctx.fillStyle = "#f3f0ff";
    ctx.font = '700 22px "Chakra Petch", system-ui, sans-serif';
    ctx.textAlign = "left";
    ctx.fillText(`${Math.floor(distance / 10)} m`, 16, 32);
    ctx.textAlign = "right";
    ctx.fillStyle = "#a9a3d6";
    ctx.fillText(`Best ${best} m`, W - 16, 32);
  }

  function drawObstacle(o) {
    const onFloor = o.side === "floor";
    const base = onFloor ? FLOOR : CEIL;
    const tip = onFloor ? FLOOR - o.h : CEIL + o.h;

    if (o.type === "block") {
      ctx.fillStyle = "#8f7bff";
      ctx.fillRect(o.x, Math.min(base, tip), o.w, o.h);
      ctx.fillStyle = "#ffc857";
      ctx.fillRect(o.x, onFloor ? tip : tip - 4, o.w, 4);
    } else {
      ctx.fillStyle = "#ff3d81";
      ctx.beginPath();
      ctx.moveTo(o.x, base);
      ctx.lineTo(o.x + o.w / 2, tip);
      ctx.lineTo(o.x + o.w, base);
      ctx.closePath();
      ctx.fill();
    }
  }

  // ---------- Main loop ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000); // clamp so tab-switching can't cause huge jumps
    last = now;
    update(dt);
    draw(dt);
    requestAnimationFrame(frame);
  }

  reset();
  requestAnimationFrame(frame);
})();
