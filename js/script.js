(() => {
  const card = document.getElementById("birthdayCard");
  const music = document.getElementById("birthdayMusic");
  const helper = document.getElementById("helperText");
  const fireworksButton = document.getElementById("fireworkButton");
  const canvas = document.getElementById("fireworks");
  const ctx = canvas.getContext("2d");

  let isOpen = false;
  let animationId = null;
  let lastAutoBurst = 0;
  let particles = [];
  let rockets = [];
  let width = 0;
  let height = 0;
  let dpr = 1;

  const palette = ["#f7b8ff", "#d7baff", "#a8e8ff", "#ffe29a", "#ff9bcf", "#ffffff"];

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function random(min, max) {
    return Math.random() * (max - min) + min;
  }

  function launchRocket(x = random(width * .12, width * .88), targetY = random(height * .12, height * .58)) {
    rockets.push({
      x, y: height + 8, targetY,
      vx: random(-1.1, 1.1), vy: random(-8.8, -6.2),
      color: palette[Math.floor(Math.random() * palette.length)],
      trail: []
    });
  }

  function explode(x, y, color, amount = 64) {
    for (let i = 0; i < amount; i++) {
      const angle = (Math.PI * 2 * i) / amount + random(-.08, .08);
      const speed = random(1.1, 4.7);
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: random(.025, .075),
        friction: random(.982, .992),
        alpha: 1,
        decay: random(.009, .018),
        radius: random(1.1, 2.7),
        color: Math.random() < .18 ? "#ffffff" : color
      });
    }
  }

  function launchSalvo(count = 8) {
    if (!isOpen) return;
    for (let i = 0; i < count; i++) {
      const x = random(width * .08, width * .92);
      const y = random(height * .12, height * .58);
      window.setTimeout(() => {
        if (isOpen) launchRocket(x + random(-35, 35), y);
      }, i * 75);
    }
  }

  function updateAndDraw() {
    ctx.clearRect(0, 0, width, height);

    // Rocket trails and launches.
    rockets = rockets.filter(rocket => rocket.y > rocket.targetY);
    for (const rocket of rockets) {
      rocket.trail.push({ x: rocket.x, y: rocket.y });
      if (rocket.trail.length > 7) rocket.trail.shift();

      rocket.x += rocket.vx;
      rocket.y += rocket.vy;
      rocket.vy += .055;

      ctx.beginPath();
      for (let i = 0; i < rocket.trail.length; i++) {
        const point = rocket.trail[i];
        if (i === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      }
      ctx.strokeStyle = rocket.color;
      ctx.globalAlpha = .65;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;

      if (rocket.y <= rocket.targetY) explode(rocket.x, rocket.y, rocket.color, Math.floor(random(48, 82)));
    }

    // Particle bursts.
    particles = particles.filter(p => p.alpha > 0);
    for (const p of particles) {
      p.vx *= p.friction;
      p.vy = p.vy * p.friction + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;

      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.shadowBlur = 10;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }

  function animate(now) {
    if (!isOpen) return;
    // Continuous ambient bursts while the card remains open.
    if (now - lastAutoBurst > 720) {
      launchRocket(random(width * .12, width * .88), random(height * .12, height * .55));
      if (Math.random() > .38) {
        launchRocket(random(width * .12, width * .88), random(height * .15, height * .52));
      }
      lastAutoBurst = now;
    }
    updateAndDraw();
    animationId = requestAnimationFrame(animate);
  }

  function startFireworks() {
    if (animationId) cancelAnimationFrame(animationId);
    particles = [];
    rockets = [];
    lastAutoBurst = 0;
    animationId = requestAnimationFrame(animate);
    launchSalvo(12);
  }

  function stopFireworks() {
    if (animationId) cancelAnimationFrame(animationId);
    animationId = null;
    rockets = [];
    particles = [];
    ctx.clearRect(0, 0, width, height);
  }

  async function openCard() {
    isOpen = true;
    card.classList.add("is-open");
    card.setAttribute("aria-expanded", "true");
    card.setAttribute("aria-label", "Close the birthday card");
    helper.textContent = "Enjoy your surprise — tap the card to close it";
    startFireworks();

    // Browsers allow audio playback after this user-initiated click.
    try {
      await music.play();
    } catch (error) {
      helper.textContent = "Your surprise is open! Tap play in your browser if music is blocked.";
    }
  }

  function closeCard() {
    isOpen = false;
    card.classList.remove("is-open");
    card.setAttribute("aria-expanded", "false");
    card.setAttribute("aria-label", "Open the birthday card");
    helper.textContent = "Click the card to reveal your surprise";
    music.pause();
    music.currentTime = 0;
    stopFireworks();
  }

  card.addEventListener("click", () => {
    if (isOpen) closeCard();
    else openCard();
  });

  function launchButtonSalvo(event) {
    event.stopPropagation();
    if (!isOpen) return;
    launchSalvo(18);
  }

  fireworksButton.addEventListener("click", launchButtonSalvo);
  fireworksButton.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      launchButtonSalvo(event);
    }
  });

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
})();
