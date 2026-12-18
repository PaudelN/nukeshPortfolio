import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  NormalBlending,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  WebGLRenderer,
} from "three";

const canvas = document.getElementById("bg");
const root = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = matchMedia("(max-width: 780px)").matches;

let renderer = null;
try {
  renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !mobile,
    powerPreference: "low-power",
  });
} catch (e) {
  canvas.remove();
}
if (renderer) init();

function init() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 1.75));
  const scene = new Scene();
  const camera = new PerspectiveCamera(60, 1, 0.1, 120);
  const net = new Group();
  scene.add(net);

  const N = mobile ? 380 : 950;
  const X = 30,
    Y = 20,
    Z = 70;
  const pos = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * X;
    pos[i * 3 + 1] = (Math.random() - 0.5) * Y;
    pos[i * 3 + 2] = 10 - Math.random() * Z;
    seed[i] = Math.random();
  }

  // static connections between near neighbours (neural-network look)
  const seg = [];
  const maxD2 = 3.6 * 3.6;
  for (let i = 0; i < N; i++) {
    let c = 0;
    for (let j = i + 1; j < N && c < 3; j++) {
      const dx = pos[i * 3] - pos[j * 3];
      const dy = pos[i * 3 + 1] - pos[j * 3 + 1];
      const dz = pos[i * 3 + 2] - pos[j * 3 + 2];
      if (dx * dx + dy * dy + dz * dz < maxD2) {
        seg.push(
          pos[i * 3],
          pos[i * 3 + 1],
          pos[i * 3 + 2],
          pos[j * 3],
          pos[j * 3 + 1],
          pos[j * 3 + 2],
        );
        c++;
      }
    }
  }

  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const g = sprite.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.4, "rgba(255,255,255,.5)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);

  const pGeo = new BufferGeometry();
  pGeo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  pGeo.setAttribute(
    "color",
    new Float32BufferAttribute(new Float32Array(N * 3), 3),
  );
  const pMat = new PointsMaterial({
    size: 0.28,
    map: new CanvasTexture(sprite),
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    opacity: 0.9,
  });
  const points = new Points(pGeo, pMat);

  const lGeo = new BufferGeometry();
  lGeo.setAttribute("position", new Float32BufferAttribute(seg, 3));
  const lMat = new LineBasicMaterial({ transparent: true, depthWrite: false });
  const lines = new LineSegments(lGeo, lMat);
  net.add(points, lines);

  function paint() {
    const css = getComputedStyle(root);
    const c1 = new Color(css.getPropertyValue("--accent").trim());
    const c2 = new Color(css.getPropertyValue("--accent2").trim());
    const dark = root.dataset.theme !== "light";
    const col = pGeo.attributes.color;
    const t = new Color();
    for (let i = 0; i < N; i++) {
      t.copy(c1).lerp(c2, seed[i]);
      col.setXYZ(i, t.r, t.g, t.b);
    }
    col.needsUpdate = true;
    pMat.blending = lMat.blending = dark ? AdditiveBlending : NormalBlending;
    lMat.color.copy(c1);
    lMat.opacity = dark ? 0.16 : 0.22;
    pMat.needsUpdate = lMat.needsUpdate = true;
  }
  paint();
  new MutationObserver(() => {
    paint();
    if (reduce) renderer.render(scene, camera);
  }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  const mouse = { x: 0, y: 0 },
    m = { x: 0, y: 0 };
  if (!mobile && !reduce) {
    addEventListener(
      "pointermove",
      (e) => {
        mouse.x = (e.clientX / innerWidth) * 2 - 1;
        mouse.y = -((e.clientY / innerHeight) * 2 - 1);
      },
      { passive: true },
    );
  }

  const progress = () => {
    const h = root.scrollHeight - innerHeight;
    return h > 0 ? scrollY / h : 0;
  };

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", () => {
    resize();
    if (reduce) renderer.render(scene, camera);
  });
  resize();

  let prog = 0,
    raf = 0;
  function place() {
    camera.position.set(
      Math.sin(prog * 6.28) * 2 + m.x * 1.5,
      Math.cos(prog * 4.7) + m.y,
      8 - 58 * prog,
    );
    camera.lookAt(
      camera.position.x * 0.4,
      camera.position.y * 0.4,
      camera.position.z - 12,
    );
  }

  if (reduce) {
    place();
    renderer.render(scene, camera);
    return;
  }

  function frame(t) {
    prog += (progress() - prog) * 0.06;
    m.x += (mouse.x - m.x) * 0.05;
    m.y += (mouse.y - m.y) * 0.05;
    net.rotation.z = t * 0.00002;
    place();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) raf = requestAnimationFrame(frame);
  });
}
