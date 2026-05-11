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
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    canvas,
  });
  const pointer = new THREE.Vector2(0, 0);
  const group = new THREE.Group();
  const frameGroup = new THREE.Group();
  const particleCount = 260;
  const positions = new Float32Array(particleCount * 3);
  const sizes = new Float32Array(particleCount);

  for (let index = 0; index < particleCount; index += 1) {
    const stride = index * 3;
    positions[stride] = (Math.random() - 0.5) * 14;
    positions[stride + 1] = (Math.random() - 0.5) * 7;
    positions[stride + 2] = (Math.random() - 0.5) * 5;
    sizes[index] = 0.018 + Math.random() * 0.034;
  }

  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  particleGeometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));

  const particleMaterial = new THREE.PointsMaterial({
    color: 0x11100e,
    opacity: 0.32,
    size: 0.038,
    transparent: true,
    depthWrite: false,
  });

  const particles = new THREE.Points(particleGeometry, particleMaterial);
  const lineGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-7, -1.5, -1.1),
    new THREE.Vector3(7, 1.2, -1.1),
    new THREE.Vector3(-6.3, 2.2, -1.9),
    new THREE.Vector3(5.4, -2.1, -1.9),
  ]);
  const lineMaterial = new THREE.LineBasicMaterial({
    color: 0x8b3f2f,
    opacity: 0.18,
    transparent: true,
  });
  const line = new THREE.LineSegments(lineGeometry, lineMaterial);

  const frameMaterial = new THREE.LineBasicMaterial({
    color: 0x11100e,
    opacity: 0.1,
    transparent: true,
  });

  [
    { x: -3.8, y: 1.4, z: -1.6, w: 2.6, h: 1.45, r: -0.12 },
    { x: 2.6, y: -0.6, z: -2.2, w: 3.4, h: 1.9, r: 0.18 },
    { x: 5.2, y: 1.9, z: -3.3, w: 2.2, h: 1.25, r: -0.26 },
  ].forEach((frame) => {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-frame.w / 2, -frame.h / 2, 0),
      new THREE.Vector3(frame.w / 2, -frame.h / 2, 0),
      new THREE.Vector3(frame.w / 2, frame.h / 2, 0),
      new THREE.Vector3(-frame.w / 2, frame.h / 2, 0),
      new THREE.Vector3(-frame.w / 2, -frame.h / 2, 0),
    ]);
    const mesh = new THREE.Line(geometry, frameMaterial);
    mesh.position.set(frame.x, frame.y, frame.z);
    mesh.rotation.z = frame.r;
    frameGroup.add(mesh);
  });

  group.add(particles, line, frameGroup);
  scene.add(group);
  camera.position.z = 8;

  function resize() {
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function handlePointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    pointer.y = ((event.clientY - rect.top) / rect.height - 0.5) * -2;
  }

  function animate(time) {
    const seconds = time * 0.001;

    group.rotation.x += (pointer.y * 0.075 - group.rotation.x) * 0.035;
    group.rotation.y += (pointer.x * 0.12 + Math.sin(seconds * 0.18) * 0.08 - group.rotation.y) * 0.035;
    group.position.y = Math.sin(seconds * 0.32) * 0.08;
    particles.rotation.z = seconds * 0.018;
    frameGroup.rotation.z = Math.sin(seconds * 0.16) * 0.045;

    renderer.render(scene, camera);
    window.requestAnimationFrame(animate);
  }

  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", handlePointerMove);
  window.requestAnimationFrame(animate);
}

document.querySelectorAll("[data-three-scene]").forEach(initThreeScene);
updateCarouselState();
