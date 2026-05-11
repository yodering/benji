import * as THREE from "/node_modules/three/build/three.module.js";

const filterButtons = document.querySelectorAll(".filter-button");
const workCards = document.querySelectorAll(".work-card");
const carousel = document.querySelector("[data-carousel]");
const previousButton = document.querySelector("[data-carousel-prev]");
const nextButton = document.querySelector("[data-carousel-next]");
const carouselProgress = document.querySelector("[data-carousel-progress]");
const carouselCount = document.querySelector("[data-carousel-count]");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;

    filterButtons.forEach((item) => {
      item.classList.toggle("active", item === button);
    });

    workCards.forEach((card) => {
      const shouldShow = filter === "all" || card.dataset.type === filter;
      card.classList.toggle("is-hidden", !shouldShow);
    });
  });
});

function getCarouselCards() {
  return carousel ? [...carousel.querySelectorAll(".video-card")] : [];
}

function getActiveCarouselIndex() {
  if (!carousel) {
    return 0;
  }

  const cards = getCarouselCards();
  const carouselLeft = carousel.getBoundingClientRect().left;
  let closestIndex = 0;
  let closestDistance = Number.POSITIVE_INFINITY;

  cards.forEach((card, index) => {
    const distance = Math.abs(card.getBoundingClientRect().left - carouselLeft);

    if (distance < closestDistance) {
      closestDistance = distance;
      closestIndex = index;
    }
  });

  return closestIndex;
}

function updateCarouselState() {
  if (!carousel) {
    return;
  }

  const cards = getCarouselCards();
  const activeIndex = getActiveCarouselIndex();
  const total = cards.length;

  cards.forEach((card, index) => {
    card.classList.toggle("is-active", index === activeIndex);
  });

  if (carouselProgress && total > 1) {
    carouselProgress.style.width = `${((activeIndex + 1) / total) * 100}%`;
  }

  if (carouselCount) {
    carouselCount.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
  }
}

function scrollCarousel(direction) {
  if (!carousel) {
    return;
  }

  const card = carousel.querySelector(".video-card");
  const gap = Number.parseFloat(getComputedStyle(carousel).columnGap || "0");
  const step = card ? card.getBoundingClientRect().width + gap : carousel.clientWidth;

  carousel.scrollBy({
    left: direction * step,
    behavior: "smooth",
  });
}

previousButton?.addEventListener("click", () => scrollCarousel(-1));
nextButton?.addEventListener("click", () => scrollCarousel(1));

carousel?.addEventListener("scroll", () => {
  window.requestAnimationFrame(updateCarouselState);
});

carousel?.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") {
    scrollCarousel(-1);
  }

  if (event.key === "ArrowRight") {
    scrollCarousel(1);
  }
});

function initThreeScene(canvas) {
  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const isVideoPage = Boolean(canvas.closest(".video-hero"));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  let renderer;

  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      canvas,
      powerPreference: "high-performance",
    });
  } catch {
    canvas.remove();
    return;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const pointer = new THREE.Vector2(0, 0);
  const group = new THREE.Group();
  const frameGroup = new THREE.Group();
  const particleCount = 340;
  const positions = new Float32Array(particleCount * 3);

  for (let index = 0; index < particleCount; index += 1) {
    const stride = index * 3;
    positions[stride] = (Math.random() - 0.5) * 15;
    positions[stride + 1] = (Math.random() - 0.5) * 7.4;
    positions[stride + 2] = (Math.random() - 0.5) * 4.8;
  }

  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const particleMaterial = new THREE.PointsMaterial({
    color: 0x11100e,
    opacity: 0.48,
    size: 0.058,
    transparent: true,
    depthWrite: false,
  });

  const particles = new THREE.Points(particleGeometry, particleMaterial);
  const lineGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-7.1, -1.8, -1.1),
    new THREE.Vector3(-4.1, 1.25, -1.5),
    new THREE.Vector3(-0.8, -0.45, -1.7),
    new THREE.Vector3(2.2, 1.8, -2.0),
    new THREE.Vector3(6.7, -1.9, -2.4),
  ]);
  const lineMaterial = new THREE.LineBasicMaterial({
    color: 0x8b3f2f,
    opacity: 0.34,
    transparent: true,
  });
  const line = new THREE.Line(lineGeometry, lineMaterial);

  function createFrame({ width, height, color, fillOpacity, lineOpacity }) {
    const frame = new THREE.Group();
    const planeGeometry = new THREE.PlaneGeometry(width, height);
    const plane = new THREE.Mesh(
      planeGeometry,
      new THREE.MeshBasicMaterial({
        color,
        depthWrite: false,
        opacity: fillOpacity,
        side: THREE.DoubleSide,
        transparent: true,
      })
    );
    const outline = new THREE.LineSegments(
      new THREE.EdgesGeometry(planeGeometry),
      new THREE.LineBasicMaterial({
        color: 0x11100e,
        opacity: lineOpacity,
        transparent: true,
      })
    );
    const ruleGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-width * 0.38, height * 0.28, 0.002),
      new THREE.Vector3(width * 0.38, height * 0.28, 0.002),
      new THREE.Vector3(-width * 0.38, -height * 0.28, 0.002),
      new THREE.Vector3(width * 0.38, -height * 0.28, 0.002),
    ]);
    const rules = new THREE.LineSegments(
      ruleGeometry,
      new THREE.LineBasicMaterial({
        color: 0x8b3f2f,
        opacity: lineOpacity * 0.72,
        transparent: true,
      })
    );

    frame.add(plane, outline, rules);
    return frame;
  }

  [
    { x: -4.2, y: 1.35, z: -1.5, w: 2.6, h: 1.45, r: -0.13, color: 0xffffff },
    { x: 2.35, y: -0.7, z: -2.0, w: 3.5, h: 1.95, r: 0.18, color: 0xdfd9cf },
    { x: 5.15, y: 1.75, z: -3.0, w: 2.2, h: 1.25, r: -0.26, color: 0xf7f4ee },
    { x: -1.05, y: -2.2, z: -2.6, w: 2.35, h: 1.32, r: 0.08, color: 0xe9e2d7 },
  ].forEach((frame) => {
    const mesh = createFrame({
      width: frame.w,
      height: frame.h,
      color: frame.color,
      fillOpacity: isVideoPage ? 0.14 : 0.18,
      lineOpacity: isVideoPage ? 0.22 : 0.28,
    });
    mesh.position.set(frame.x, frame.y, frame.z);
    mesh.rotation.z = frame.r;
    frameGroup.add(mesh);
  });

  group.add(particles, line, frameGroup);
  scene.add(group);
  camera.position.z = 8;
  group.rotation.z = isVideoPage ? -0.04 : 0.03;

  let animationFrame = 0;
  let isInView = true;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));
    const aspect = width / height;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    group.scale.setScalar(width < 700 ? 0.78 : 1);
    group.position.x = aspect > 1.25 ? 0.36 : 0;
    render(performance.now());
  }

  function handlePointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    pointer.y = ((event.clientY - rect.top) / rect.height - 0.5) * -2;
  }

  function render(time) {
    const seconds = time * 0.001;
    const motion = reduceMotionQuery.matches ? 0.35 : 1;

    group.rotation.x += (pointer.y * 0.07 * motion - group.rotation.x) * 0.035;
    group.rotation.y += (pointer.x * 0.13 * motion + Math.sin(seconds * 0.18) * 0.07 * motion - group.rotation.y) * 0.035;
    group.position.y = Math.sin(seconds * 0.32) * 0.08 * motion;
    particles.rotation.z = seconds * 0.016 * motion;
    frameGroup.rotation.z = Math.sin(seconds * 0.16) * 0.04 * motion;

    renderer.render(scene, camera);
  }

  function animate(time) {
    animationFrame = 0;
    render(time);
    scheduleAnimation();
  }

  function scheduleAnimation() {
    if (animationFrame || reduceMotionQuery.matches || document.hidden || !isInView) {
      return;
    }

    animationFrame = window.requestAnimationFrame(animate);
  }

  function syncAnimationState() {
    if (animationFrame && (reduceMotionQuery.matches || document.hidden || !isInView)) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    }

    render(performance.now());
    scheduleAnimation();
  }

  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", handlePointerMove);
  document.addEventListener("visibilitychange", syncAnimationState);
  reduceMotionQuery.addEventListener("change", syncAnimationState);

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting;
        syncAnimationState();
      },
      { threshold: 0.02 }
    );
    observer.observe(canvas);
  }

  syncAnimationState();
}

document.querySelectorAll("[data-three-scene]").forEach(initThreeScene);
updateCarouselState();

function initRevealAnimations() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );

  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
}

initRevealAnimations();
