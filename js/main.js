/* La Villa Clémenceau — interactions */

// 1. Menu mobile : ouvre / ferme la navigation
const nav = document.getElementById("nav");
const burger = document.getElementById("burger");

burger.addEventListener("click", () => {
  nav.classList.toggle("open");
});

// 2. Apparition des éléments .rv quand ils entrent à l'écran
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("in");
      observer.unobserve(entry.target);
    });
  },
  { threshold: 0.12 }
);

document.querySelectorAll(".rv").forEach((el) => observer.observe(el));

// 3. Formulaire de contact (démo : à relier à un vrai service d'envoi)
const contactForm = document.getElementById("cf");

if (contactForm) {
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    contactForm.reset();
    document.getElementById("ok").hidden = false;
  });
}

// 4. Photos : si une image est absente, on la retire (le dégradé de secours reste)
const hero = document.querySelector(".hero");

document.querySelectorAll("img.ph, img.hero-bg").forEach((img) => {
  const onMissing = () => img.remove();
  const onLoaded = () => {
    if (img.classList.contains("hero-bg")) hero.classList.add("has-photo");
  };

  img.addEventListener("error", onMissing);
  img.addEventListener("load", onLoaded);

  if (img.complete) {
    img.naturalWidth === 0 ? onMissing() : onLoaded();
  }
});

// 5. Header : fond léger dès que l'on descend
const header = document.querySelector(".top");

window.addEventListener(
  "scroll",
  () => header.classList.toggle("scrolled", window.scrollY > 20),
  { passive: true }
);

// 6. Menu mobile : se ferme au clic sur un lien
nav.querySelectorAll("a").forEach((a) => {
  a.addEventListener("click", () => nav.classList.remove("open"));
});

// 7. Accueil : défilement vraiment bloc par bloc (un geste = un bloc)
const fullpageQuery = window.matchMedia("(min-width: 900px) and (min-height: 600px) and (pointer: fine)");

if (hero) {
  document.documentElement.classList.add("snap");
  initFullpage();
}

function initFullpage() {
  const html = document.documentElement;
  const blocks = [...document.querySelectorAll("main > *"), document.querySelector("footer")];
  const DURATION = 850; // durée du déplacement (ms)
  let animating = false;

  // Pastilles de navigation à droite
  const dots = document.createElement("nav");
  dots.className = "dots";
  dots.setAttribute("aria-label", "Sections");
  blocks.forEach((block, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", `Section ${i + 1}`);
    dot.addEventListener("click", () => goTo(block, i));
    dots.appendChild(dot);
  });
  document.body.appendChild(dots);

  const topOf = (el) => el.getBoundingClientRect().top + window.scrollY;
  const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;

  function currentIndex() {
    const middle = window.scrollY + window.innerHeight / 2;
    let index = 0;
    blocks.forEach((block, i) => {
      if (topOf(block) <= middle) index = i;
    });
    return index;
  }

  function refreshDots() {
    const index = currentIndex();
    [...dots.children].forEach((d, i) => d.classList.toggle("on", i === index));
  }

  function animateTo(y) {
    const target = Math.max(0, Math.min(y, maxScroll()));
    const start = window.scrollY;
    const distance = target - start;
    if (Math.abs(distance) < 2) return;

    animating = true;
    const startTime = performance.now();
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    function step(now) {
      const t = Math.min(1, (now - startTime) / DURATION);
      window.scrollTo(0, start + distance * ease(t));
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        setTimeout(() => (animating = false), 150); // laisse mourir l'inertie du trackpad
      }
    }
    requestAnimationFrame(step);
  }

  function goTo(block) {
    if (!animating) animateTo(topOf(block));
  }

  // Où aller pour un sens donné ? null = laisser le scroll natif (bloc plus haut que l'écran)
  function destination(direction) {
    const i = currentIndex();
    const block = blocks[i];
    const rect = block.getBoundingClientRect();
    const tall = block.offsetHeight > window.innerHeight + 8;

    if (direction > 0) {
      if (tall && rect.bottom > window.innerHeight + 4) return null;
      const next = blocks[i + 1];
      return next ? topOf(next) : false;
    }

    if (tall && rect.top < -4) return null;
    if (window.scrollY > topOf(block) + 4) return topOf(block);
    const previous = blocks[i - 1];
    if (!previous) return false;
    const previousTall = previous.offsetHeight > window.innerHeight + 8;
    return previousTall ? topOf(previous) + previous.offsetHeight - window.innerHeight : topOf(previous);
  }

  function move(direction, event) {
    const y = destination(direction);
    if (y === null) return; // scroll natif dans un grand bloc
    event.preventDefault();
    if (animating || y === false) return;
    animateTo(y);
  }

  window.addEventListener(
    "wheel",
    (event) => {
      if (!html.classList.contains("fullpage") || event.ctrlKey) return;
      if (Math.abs(event.deltaY) < 4) return;
      move(Math.sign(event.deltaY), event);
    },
    { passive: false }
  );

  window.addEventListener("keydown", (event) => {
    if (!html.classList.contains("fullpage")) return;
    if (/INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;

    const down = ["ArrowDown", "PageDown", " "];
    const up = ["ArrowUp", "PageUp"];
    if (down.includes(event.key)) move(1, event);
    else if (up.includes(event.key)) move(-1, event);
    else if (event.key === "Home") { event.preventDefault(); animating || animateTo(0); }
    else if (event.key === "End") { event.preventDefault(); animating || animateTo(maxScroll()); }
  });

  // Active le mode bloc par bloc seulement sur grand écran à souris / trackpad
  const sync = () => html.classList.toggle("fullpage", fullpageQuery.matches);
  fullpageQuery.addEventListener("change", sync);
  window.addEventListener("scroll", refreshDots, { passive: true });
  sync();
  refreshDots();
}

// 8. Mobile : le bouton « Réserver » flottant n'apparaît qu'après avoir quitté le haut de page
const floatingCta = document.querySelector(".mcta");

if (floatingCta) {
  const updateFloatingCta = () => {
    const threshold = hero ? window.innerHeight * 0.9 : 300;
    floatingCta.classList.toggle("show", window.scrollY > threshold);
  };

  window.addEventListener("scroll", updateFloatingCta, { passive: true });
  updateFloatingCta();
}
