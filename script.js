/* ============================================================
   Happy Birthday, Mary Grace! — interactions
   ============================================================ */

const welcome = document.getElementById("welcome");
const home = document.getElementById("home");
const music = document.getElementById("bgMusic");
const musicBtn = document.getElementById("musicToggle");

/* ---------- floating petals ---------- */
const petalsHost = document.getElementById("petals");
const petalChars = ["🌸", "🎀", "🤍", "❀", "💕"];
for (let i = 0; i < 22; i++) {
  const p = document.createElement("span");
  p.className = "petal";
  p.textContent = petalChars[Math.floor(Math.random() * petalChars.length)];
  p.style.left = Math.random() * 100 + "%";
  p.style.fontSize = 0.7 + Math.random() * 1.1 + "rem";
  p.style.animationDuration = 7 + Math.random() * 9 + "s";
  p.style.animationDelay = -Math.random() * 12 + "s";
  petalsHost.appendChild(p);
}

/* ---------- confetti burst on the welcome screen ---------- */
const canvas = document.getElementById("confetti");
const ctx = canvas.getContext("2d");
let pieces = [];
let confettiRunning = true;

function sizeCanvas() {
  canvas.width = window.innerWidth * devicePixelRatio;
  canvas.height = window.innerHeight * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}
sizeCanvas();
window.addEventListener("resize", sizeCanvas);

const confettiColors = ["#ffc4de", "#f8a8c8", "#ffffff", "#ffeaf3", "#f287b0"];

function spawnConfetti(count) {
  for (let i = 0; i < count; i++) {
    pieces.push({
      x: Math.random() * window.innerWidth,
      y: -20 - Math.random() * window.innerHeight * 0.5,
      w: 6 + Math.random() * 7,
      h: 8 + Math.random() * 8,
      color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
      vy: 1.4 + Math.random() * 2.6,
      vx: -1 + Math.random() * 2,
      rot: Math.random() * Math.PI,
      vr: (-0.5 + Math.random()) * 0.12,
      sway: Math.random() * Math.PI * 2,
    });
  }
}
spawnConfetti(90);

function drawConfetti() {
  if (!confettiRunning) return;
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  for (const p of pieces) {
    p.sway += 0.03;
    p.x += p.vx + Math.sin(p.sway) * 0.7;
    p.y += p.vy;
    p.rot += p.vr;
    if (p.y > window.innerHeight + 30) {
      p.y = -30;
      p.x = Math.random() * window.innerWidth;
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }
  requestAnimationFrame(drawConfetti);
}
drawConfetti();

/* ---------- tap anywhere → home + music ---------- */
let entered = false;

function enterSite() {
  if (entered) return;
  entered = true;

  // bigger burst right as we leave
  spawnConfetti(140);

  welcome.classList.add("leaving");
  home.hidden = false;

  // autoplay (this runs inside the user's tap, so browsers allow it)
  music.volume = 0.75;
  const playAttempt = music.play();
  if (playAttempt && typeof playAttempt.then === "function") {
    playAttempt
      .then(() => musicBtn.classList.add("is-playing"))
      .catch(() => musicBtn.classList.remove("is-playing"));
  }

  setTimeout(() => {
    welcome.remove();
    confettiRunning = false;
  }, 950);
}

welcome.addEventListener("click", enterSite);
welcome.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") enterSite();
});
document.addEventListener("keydown", function onFirstKey(e) {
  if (!entered && (e.key === "Enter" || e.key === " ")) enterSite();
});

/* ---------- music toggle ---------- */
musicBtn.addEventListener("click", () => {
  if (music.paused) {
    music.play().then(() => musicBtn.classList.add("is-playing")).catch(() => {});
  } else {
    music.pause();
    musicBtn.classList.remove("is-playing");
  }
});

/* ---------- phone carousels: 1 photo per view, auto-scroll every 2s ----------
   Used by BOTH the Sweet Memories gallery and the Pickleball row.
   The next/prev buttons (and any swipe or wheel) pause the auto-scroll;
   3 seconds after the last bit of activity it starts moving again. */
const isPhone = () => window.matchMedia("(max-width: 720px)").matches;
const IDLE_MS = 3000;

function makeCarousel(railId, dotsId) {
  const rail = document.getElementById(railId);
  if (!rail) return;
  const cards = Array.from(rail.children).filter((el) => el.tagName === "FIGURE");
  if (cards.length < 2) return;

  const wrap = rail.closest(".rail-wrap");
  const navBtns = wrap ? Array.from(wrap.querySelectorAll(".rail-nav-btn")) : [];

  const dotsHost = dotsId ? document.getElementById(dotsId) : null;
  if (dotsHost) {
    cards.forEach(() => dotsHost.appendChild(document.createElement("i")));
  }
  const dots = dotsHost ? Array.from(dotsHost.children) : [];

  /* a card's centre in the rail's own scroll coordinates — measured with
     rects so it stays correct no matter which element is the offsetParent */
  function cardCentre(card) {
    return (
      card.getBoundingClientRect().left -
      rail.getBoundingClientRect().left +
      rail.scrollLeft +
      card.offsetWidth / 2
    );
  }

  function currentSlide() {
    const mid = rail.scrollLeft + rail.clientWidth / 2;
    let best = 0;
    let bestDist = Infinity;
    cards.forEach((card, i) => {
      const dist = Math.abs(cardCentre(card) - mid);
      if (dist < bestDist) { bestDist = dist; best = i; }
    });
    return best;
  }

  function goTo(index) {
    const card = cards[(index + cards.length) % cards.length];
    rail.scrollTo({
      left: cardCentre(card) - rail.clientWidth / 2,
      behavior: "smooth",
    });
  }

  function syncDots() {
    const idx = currentSlide();
    dots.forEach((d, i) => d.classList.toggle("on", i === idx));
  }
  syncDots();

  /* arrows only make sense (and are only shown) while the rail really scrolls
     sideways — a few px of sliver (rotated cards) is not enough */
  function syncNav() {
    if (wrap) wrap.classList.toggle("on", rail.scrollWidth - rail.clientWidth > 30);
  }
  syncNav();
  cards.forEach((card) => {
    const img = card.querySelector("img");
    if (img && !img.complete) img.addEventListener("load", syncNav, { once: true });
  });

  let autoTimer = null;
  let resumeTimer = null;
  let inView = true;
  let dragging = false;

  function autoAdvance() {
    goTo(currentSlide() + 1);
  }

  function startAuto(immediate) {
    if (autoTimer || !isPhone() || !inView) return;
    if (immediate) autoAdvance();
    autoTimer = setInterval(autoAdvance, 2000);
  }

  function stopAuto() {
    clearInterval(autoTimer);
    autoTimer = null;
  }

  function pauseAuto() {
    stopAuto();
    clearTimeout(resumeTimer);
  }

  /* come back to life 3s after the user stops touching the rail */
  function scheduleResume() {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      if (dragging) { scheduleResume(); return; } // still holding on — wait some more
      startAuto(true); // moves straight away, then keeps its 2s rhythm
    }, IDLE_MS);
  }

  // manual stepping through the photos
  navBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const dir = Number(btn.dataset.nav) || 1;
      pauseAuto();
      goTo(currentSlide() + dir);
      scheduleResume();
    });
  });

  rail.addEventListener(
    "scroll",
    () => {
      syncDots();
      scheduleResume();
    },
    { passive: true }
  );

  // a swipe / drag / wheel pauses the rhythm right away
  rail.addEventListener("pointerdown", () => { dragging = true; pauseAuto(); }, { passive: true });
  rail.addEventListener("touchstart", () => { dragging = true; pauseAuto(); }, { passive: true });
  rail.addEventListener("wheel", () => { pauseAuto(); scheduleResume(); }, { passive: true });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    scheduleResume();
  }
  window.addEventListener("pointerup", endDrag, { passive: true });
  window.addEventListener("pointercancel", endDrag, { passive: true });
  rail.addEventListener("touchend", endDrag, { passive: true });
  rail.addEventListener("touchcancel", endDrag, { passive: true });

  // only run on phone widths
  function watchWidth() {
    if (isPhone()) startAuto();
    else stopAuto();
    syncNav();
  }
  watchWidth();
  window.addEventListener("resize", watchWidth);
  window.addEventListener("load", syncNav);

  // don't advance while the row is off-screen
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) startAuto();
        else stopAuto();
      },
      { threshold: 0.25 }
    ).observe(rail);
  }
}

makeCarousel("galleryRail", "galleryDots");
makeCarousel("courtRail", "courtDots");

/* ---------- reveal polaroids on scroll ---------- */
const cards = document.querySelectorAll(".polaroid");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          entry.target.style.animationDelay = (i % 4) * 0.12 + "s";
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.18 }
  );
  cards.forEach((c) => io.observe(c));
} else {
  cards.forEach((c) => c.classList.add("in"));
}
