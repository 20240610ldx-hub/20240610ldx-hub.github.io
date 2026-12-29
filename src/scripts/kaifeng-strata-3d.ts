/**
 * Real-time Three.js Procedural 3D Stratigraphic Cutaway Engine for Kaifeng PLATE I.
 * Zero external image assets or AI illustrations — every brick course, rammed-earth lift,
 * alluvial silt lamination, flood sand lens, and limestone relief is generated procedurally
 * on offscreen canvases and shaded in real time with dynamic clipping planes, layer explosion,
 * dynasty highlighting, and smooth pointer orbit controls.
 */
import * as THREE from "three";

export type SpecimenId = "t1" | "ramp" | "jinglong" | "zhouqiao";
export type EraKey = "all" | "tang" | "song" | "jin" | "ming" | "loess";

interface TaggedPart {
  mesh: THREE.Object3D;
  era: Exclude<EraKey, "all">;
  baseY: number;
  explodeY: number;
  mat: THREE.MeshStandardMaterial;
}

const seedRand = (s: number) => {
  let x = Math.sin(s * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

function makeProcTex(
  kind: "silt" | "rammed" | "brick" | "tile" | "loess" | "limestone" | "water" | "mingBrick",
): THREE.CanvasTexture {
  const S = 256;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d")!;

  if (kind === "silt") {
    ctx.fillStyle = "#8a7860";
    ctx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 3) {
      const n = seedRand(y * 1.13);
      ctx.fillStyle = n > 0.65 ? "rgba(182,158,124,0.34)" : n < 0.3 ? "rgba(74,60,44,0.28)" : "rgba(130,112,88,0.2)";
      ctx.fillRect(0, y, S, 2 + (y % 4 === 0 ? 1 : 0));
    }
    for (let i = 0; i < 900; i++) {
      const x = seedRand(i * 3.1) * S;
      const y = seedRand(i * 7.7) * S;
      ctx.fillStyle = i % 2 === 0 ? "rgba(42,32,22,0.18)" : "rgba(220,200,168,0.16)";
      ctx.fillRect(x, y, 2, 1.5);
    }
  } else if (kind === "rammed") {
    ctx.fillStyle = "#9f6c47";
    ctx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 14) {
      ctx.fillStyle = (y / 14) % 2 === 0 ? "rgba(128,80,48,0.35)" : "rgba(196,152,110,0.26)";
      ctx.fillRect(0, y, S, 10);
      ctx.fillStyle = "rgba(62,38,22,0.42)";
      ctx.fillRect(0, y + 12, S, 2);
    }
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = i % 3 === 0 ? "rgba(52,32,18,0.22)" : "rgba(235,198,158,0.14)";
      ctx.fillRect(seedRand(i * 2.7) * S, seedRand(i * 5.9) * S, 1.8, 1.4);
    }
  } else if (kind === "brick" || kind === "mingBrick") {
    const base = kind === "mingBrick" ? "#606469" : "#706b61";
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, S, S);
    const rh = 16;
    const bw = 36;
    for (let r = 0; r < S / rh; r++) {
      const off = r % 2 === 0 ? 0 : bw / 2;
      for (let x = -bw; x < S + bw; x += bw) {
        const shade = (seedRand(r * 31 + x * 0.7) - 0.5) * 26;
        const baseLum = kind === "mingBrick" ? 96 : 112;
        ctx.fillStyle = `rgb(${baseLum + shade},${baseLum + shade - 3},${baseLum + shade - 6})`;
        ctx.fillRect(x + off + 1.5, r * rh + 1.5, bw - 3, rh - 3);
      }
      ctx.fillStyle = kind === "mingBrick" ? "rgba(220,218,210,0.45)" : "rgba(44,40,34,0.45)";
      ctx.fillRect(0, r * rh, S, 1.5);
    }
  } else if (kind === "tile") {
    ctx.fillStyle = "#4c3f34";
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 420; i++) {
      const x = seedRand(i * 4.3) * S;
      const y = seedRand(i * 9.1) * S;
      ctx.fillStyle = i % 3 === 0 ? "#9c563a" : i % 2 === 0 ? "#7a756c" : "#3a3028";
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((seedRand(i * 1.9) - 0.5) * 0.9);
      ctx.fillRect(-7, -2.5, 14, 5);
      ctx.restore();
    }
  } else if (kind === "loess") {
    ctx.fillStyle = "#c9a45f";
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 1600; i++) {
      const lum = seedRand(i * 6.3);
      ctx.fillStyle = lum > 0.55 ? "rgba(235,208,150,0.22)" : "rgba(130,96,42,0.18)";
      ctx.fillRect(seedRand(i * 2.1) * S, seedRand(i * 8.4) * S, 2, 2);
    }
  } else if (kind === "limestone") {
    ctx.fillStyle = "#d9d0be";
    ctx.fillRect(0, 0, S, S);
    // Subtle carved cloud-scroll / relief banding
    ctx.strokeStyle = "rgba(110,96,74,0.34)";
    ctx.lineWidth = 2;
    for (let y = 20; y < S; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= S; x += 32) {
        ctx.bezierCurveTo(x + 8, y - 9, x + 24, y + 9, x + 32, y);
      }
      ctx.stroke();
    }
    for (let r = 0; r < S; r += 32) {
      ctx.fillStyle = "rgba(86,74,58,0.26)";
      ctx.fillRect(0, r, S, 1.5);
    }
  } else if (kind === "water") {
    ctx.fillStyle = "#356578";
    ctx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? "rgba(140,196,216,0.24)" : "rgba(22,48,60,0.2)";
      ctx.fillRect(0, y, S, 2.5);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function initStrata3D(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>("[data-s3d-stage]");
  const canvas = root.querySelector<HTMLCanvasElement>("[data-s3d-cv]");
  if (!stage || !canvas) return;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    stage.dataset.fallback = "1";
    return;
  }

  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 100);

  // Studio architectural lighting
  const hemi = new THREE.HemisphereLight(0xfff4df, 0x3b3328, 0.92);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff0d4, 1.55);
  key.position.set(7, 10, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x7ca9be, 0.65);
  rim.position.set(-8, 4, -6);
  scene.add(rim);

  // Shared live clipping plane (slices along X or Z!)
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 10);

  // Architectural laser section-cut frame shown whenever clipping is active
  const cutFrameGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(8.8, 4.9));
  const cutFrameMat = new THREE.LineBasicMaterial({ color: 0xe08358, transparent: true, opacity: 0.78 });
  const cutFrame = new THREE.LineSegments(cutFrameGeo, cutFrameMat);
  cutFrame.position.y = 0.05;
  cutFrame.visible = false;
  scene.add(cutFrame);

  const cutFillMat = new THREE.MeshBasicMaterial({
    color: 0xe08358,
    transparent: true,
    opacity: 0.06,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const cutFill = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 4.9), cutFillMat);
  cutFill.position.y = 0.05;
  cutFill.visible = false;
  scene.add(cutFill);

  // Subtle architectural base grid
  const grid = new THREE.GridHelper(14, 14, 0x6b6050, 0x38322a);
  grid.position.y = -2.2;
  (grid.material as THREE.Material).transparent = true;
  (grid.material as THREE.Material).opacity = 0.35;
  scene.add(grid);

  const tex = {
    silt: makeProcTex("silt"),
    rammed: makeProcTex("rammed"),
    brick: makeProcTex("brick"),
    mingBrick: makeProcTex("mingBrick"),
    tile: makeProcTex("tile"),
    loess: makeProcTex("loess"),
    limestone: makeProcTex("limestone"),
    water: makeProcTex("water"),
  };

  const makeMat = (
    map: THREE.CanvasTexture,
    color: number,
    roughness = 0.86,
    opacity = 1,
  ) =>
    new THREE.MeshStandardMaterial({
      map,
      color,
      roughness,
      metalness: 0.04,
      transparent: opacity < 1,
      opacity,
      clippingPlanes: [clipPlane],
      side: THREE.DoubleSide,
    });

  const holder = new THREE.Group();
  scene.add(holder);

  let parts: TaggedPart[] = [];
  let currentSpecimen: SpecimenId = "t1";
  let explode = 0;
  let clipNorm = 1;
  let eraFilter: EraKey = "all";

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    era: Exclude<EraKey, "all">,
    map: THREE.CanvasTexture,
    tint: number,
    explodeY: number,
    opacity = 1,
    roughness = 0.86,
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = makeMat(map, tint, roughness, opacity);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    // Subtle crisp architectural wireframe edges
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: 0x1e1913, transparent: true, opacity: 0.24, clippingPlanes: [clipPlane] }),
    );
    mesh.add(edges);
    holder.add(mesh);
    parts.push({ mesh, era, baseY: y, explodeY, mat });
    return mesh;
  };

  const buildSpecimen = (id: SpecimenId) => {
    while (holder.children.length) {
      const ch = holder.children.pop()!;
      holder.remove(ch);
    }
    parts = [];

    if (id === "t1") {
      // Base natural soil slab
      addBox(7.2, 0.55, 3.6, 0, -1.9, 0, "loess", tex.loess, 0xffffff, -1.1);
      // Center trapezoidal Song rammed-earth outer wall (base 34.2 m -> top 4 m, H 8.7 m)
      const shape = new THREE.Shape();
      shape.moveTo(-1.3, -1.62);
      shape.lineTo(1.3, -1.62);
      shape.lineTo(0.28, 1.15);
      shape.lineTo(-0.28, 1.15);
      shape.closePath();
      const wallGeo = new THREE.ExtrudeGeometry(shape, { depth: 3.1, bevelEnabled: false });
      wallGeo.translate(0, 0, -1.55);
      const wallMat = makeMat(tex.rammed, 0xd8a882, 0.9);
      const wallMesh = new THREE.Mesh(wallGeo, wallMat);
      wallMesh.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(wallGeo),
          new THREE.LineBasicMaterial({ color: 0x2a1d12, transparent: true, opacity: 0.3, clippingPlanes: [clipPlane] }),
        ),
      );
      holder.add(wallMesh);
      parts.push({ mesh: wallMesh, era: "song", baseY: 0, explodeY: 0.9, mat: wallMat });

      // West side (outside): Song layer starts at ~8m down -> thinner post-Song silt above
      addBox(2.25, 1.05, 3.4, -2.48, -1.1, 0, "song", tex.silt, 0xc8805a, -0.35);
      addBox(2.25, 1.68, 3.4, -2.48, 0.28, 0, "ming", tex.silt, 0xd8ccb4, 0.55, 0.92);

      // East side (inside): Song layer starts at ~11m down -> thicker Ming/Qing silt above
      addBox(2.25, 0.62, 3.4, 2.48, -1.32, 0, "song", tex.silt, 0xc8805a, -0.35);
      addBox(2.25, 2.1, 3.4, 2.48, 0.05, 0, "ming", tex.brick, 0xc8c0b2, 0.55, 0.92);

      // Layer-9 mixed-artifact glowing marker (Song coins + Ming sherds!)
      const markerGeo = new THREE.BoxGeometry(2.3, 0.14, 3.48);
      const markerMat = new THREE.MeshStandardMaterial({
        color: 0xe07b42,
        emissive: 0xad4d2f,
        emissiveIntensity: 0.55,
        roughness: 0.4,
        clippingPlanes: [clipPlane],
      });
      const marker = new THREE.Mesh(markerGeo, markerMat);
      marker.position.set(2.48, -0.58, 0);
      holder.add(marker);
      parts.push({ mesh: marker, era: "ming", baseY: -0.58, explodeY: 0.25, mat: markerMat });
    } else if (id === "ramp") {
      // Natural loess — zero Daliang wall below
      addBox(5.6, 0.95, 3.6, 0, -1.72, 0, "loess", tex.loess, 0xe8cc84, -1.25);
      // Tang Bianzhou west wall foundations (11–11.4 m)
      addBox(4.8, 0.36, 3.2, 0, -1.06, 0, "tang", tex.tile, 0xb88672, -0.45);
      // Northern Song inner city west wall (3–11 m, brick-faced upper + rammed lower)
      addBox(3.6, 1.4, 3.0, 0, -0.18, 0, "song", tex.rammed, 0xd8a882, 0.35);
      addBox(3.8, 1.05, 3.08, 0, 0.52, 0, "song", tex.brick, 0xc2beb6, 0.85);
      // Ming–Qing west wall grouped entry (0–3 m)
      addBox(3.4, 0.82, 2.9, 0, 1.46, 0, "ming", tex.mingBrick, 0x9aa0a6, 1.65);
    } else if (id === "jinglong") {
      // Natural ground base
      addBox(6.6, 0.45, 5.2, 0, -1.96, 0, "loess", tex.loess, 0xd8c49a, -1.0);
      // Late Tang -> Song reused north wall (runs E-W at south half z = +1.15)
      addBox(5.6, 1.45, 1.25, 0, -1.0, 1.15, "tang", tex.rammed, 0xc89a70, -0.2);
      // T-shaped late Northern Song platform overlapping old wall at south, passing under Jin wall at north
      addBox(3.2, 0.72, 1.0, 0, 0.1, 1.15, "song", tex.limestone, 0xede5d2, 0.65);
      addBox(1.35, 0.72, 3.2, 0, 0.1, -0.4, "song", tex.limestone, 0xede5d2, 0.65);
      // Jin Nanjing imperial north wall (overlies NORTH half ONLY: z = -1.65)
      addBox(5.4, 1.25, 1.15, 0, 1.08, -1.65, "jin", tex.mingBrick, 0x8e6b58, 1.55);
      // Contact indicator beacons
      const pinGeo = new THREE.SphereGeometry(0.14, 16, 16);
      const pMat1 = new THREE.MeshStandardMaterial({ color: 0xe08358, emissive: 0xad4d2f, emissiveIntensity: 0.7 });
      const p1 = new THREE.Mesh(pinGeo, pMat1);
      p1.position.set(0, -0.28, 1.72);
      holder.add(p1);
      parts.push({ mesh: p1, era: "song", baseY: -0.28, explodeY: 0.45, mat: pMat1 });
      const pMat2 = new THREE.MeshStandardMaterial({ color: 0x6fb5c9, emissive: 0x2d6f82, emissiveIntensity: 0.7 });
      const p2 = new THREE.Mesh(pinGeo, pMat2);
      p2.position.set(0, 0.46, -1.08);
      holder.add(p2);
      parts.push({ mesh: p2, era: "jin", baseY: 0.46, explodeY: 1.25, mat: pMat2 });
    } else if (id === "zhouqiao") {
      // Base silt bed
      addBox(7.2, 0.48, 4.0, 0, -1.96, 0, "loess", tex.loess, 0xcab082, -1.1);
      // East-area Tang-Song Bian River channel bed (deepest 14.5 m) & water slab
      addBox(3.0, 0.62, 3.3, 1.9, -1.42, 0, "tang", tex.silt, 0x5c6e73, -0.45);
      addBox(3.0, 0.36, 3.1, 1.9, -0.92, 0, "song", tex.water, 0x6cb8cf, -0.1, 0.72, 0.25);
      // North bank Song carved limestone facing (Z3–Z5: H 5.3 m incl. 3.3 m carved)
      addBox(3.0, 1.45, 0.48, 1.9, -0.12, -1.38, "song", tex.limestone, 0xf2e8d4, 0.75);
      // West-side Ming single-span brick arched bridge (Z1: street datum ~4.3 m)
      const bridgeShape = new THREE.Shape();
      bridgeShape.moveTo(-3.3, -1.3);
      bridgeShape.lineTo(-0.3, -1.3);
      bridgeShape.lineTo(-0.3, 0.68);
      bridgeShape.lineTo(-3.3, 0.68);
      bridgeShape.closePath();
      const hole = new THREE.Path();
      hole.absarc(-1.8, -1.3, 1.05, 0, Math.PI, false);
      bridgeShape.holes.push(hole);
      const archGeo = new THREE.ExtrudeGeometry(bridgeShape, { depth: 2.3, bevelEnabled: false });
      archGeo.translate(0, 0, -1.15);
      const archMat = makeMat(tex.mingBrick, 0xb8bec4, 0.84);
      const archMesh = new THREE.Mesh(archGeo, archMat);
      archMesh.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(archGeo),
          new THREE.LineBasicMaterial({ color: 0x1e1913, transparent: true, opacity: 0.28, clippingPlanes: [clipPlane] }),
        ),
      );
      holder.add(archMesh);
      parts.push({ mesh: archMesh, era: "ming", baseY: 0, explodeY: 1.05, mat: archMat });
      // Thin vertical translucent datum-break divider plane between Z1 (street) and Z3–Z7 (ground)
      const divMat = new THREE.MeshStandardMaterial({
        color: 0xe08358,
        emissive: 0xad4d2f,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
      });
      const div = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 3.3), divMat);
      div.rotation.y = Math.PI / 2;
      div.position.set(0.05, -0.35, 0);
      holder.add(div);
      parts.push({ mesh: div, era: "song", baseY: -0.35, explodeY: -0.35, mat: divMat });
    }
    applyState();
  };

  const applyState = () => {
    const zVal = -2.6 + clipNorm * 5.6;
    clipPlane.constant = zVal;
    const slicingActive = clipNorm < 0.985;
    cutFrame.visible = slicingActive;
    cutFill.visible = slicingActive;
    cutFrame.position.z = zVal + 0.005;
    cutFill.position.z = zVal + 0.004;
    for (const p of parts) {
      p.mesh.position.y = p.baseY + (p.explodeY - p.baseY) * explode;
      const match = eraFilter === "all" || p.era === eraFilter;
      p.mat.transparent = !match || p.mat.opacity < 0.99;
      p.mat.opacity = match ? (p.mat.map === tex.water ? 0.76 : 1) : 0.14;
      p.mat.emissiveIntensity = match && eraFilter !== "all" ? 0.25 : p.mat.color.getHex() === 0xe07b42 ? 0.55 : 0;
    }
  };

  // Orbit camera state
  let yaw = 0.62;
  let pitch = 0.44;
  let dist = 9.4;
  let dragging = false;
  let lx = 0;
  let ly = 0;
  let autoRotate = true;

  const updateCamera = () => {
    pitch = Math.max(0.14, Math.min(1.22, pitch));
    dist = Math.max(5.5, Math.min(14.5, dist));
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * dist,
      Math.sin(pitch) * dist,
      Math.cos(yaw) * Math.cos(pitch) * dist,
    );
    camera.lookAt(0, -0.15, 0);
  };

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    autoRotate = false;
    lx = e.clientX;
    ly = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    yaw -= (e.clientX - lx) * 0.008;
    pitch += (e.clientY - ly) * 0.006;
    lx = e.clientX;
    ly = e.clientY;
  });
  const stopDrag = () => (dragging = false);
  canvas.addEventListener("pointerup", stopDrag);
  canvas.addEventListener("pointercancel", stopDrag);
  canvas.addEventListener("wheel", (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    dist += e.deltaY * 0.01;
  }, { passive: false });

  // Resize observer
  const resize = () => {
    const r = stage.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(stage);

  // Wire controls
  const explodeEl = root.querySelector<HTMLInputElement>("[data-s3d-explode]");
  const explodeOut = root.querySelector<HTMLElement>("[data-s3d-explode-out]");
  const clipEl = root.querySelector<HTMLInputElement>("[data-s3d-clip]");
  const clipOut = root.querySelector<HTMLElement>("[data-s3d-clip-out]");
  const spinBtn = root.querySelector<HTMLButtonElement>("[data-s3d-spin]");

  explodeEl?.addEventListener("input", () => {
    explode = Number(explodeEl.value);
    if (explodeOut) explodeOut.textContent = `${Math.round(explode * 100)}%`;
    applyState();
  });
  clipEl?.addEventListener("input", () => {
    clipNorm = Number(clipEl.value);
    if (clipOut) clipOut.textContent = `${Math.round(clipNorm * 100)}%`;
    applyState();
  });
  spinBtn?.addEventListener("click", () => {
    autoRotate = !autoRotate;
    spinBtn.setAttribute("aria-pressed", String(autoRotate));
  });

  root.querySelectorAll<HTMLButtonElement>("[data-s3d-spec]").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentSpecimen = btn.dataset.s3dSpec as SpecimenId;
      root.querySelectorAll<HTMLButtonElement>("[data-s3d-spec]").forEach((b) => b.classList.toggle("active", b === btn));
      buildSpecimen(currentSpecimen);
      root.dispatchEvent(new CustomEvent("s3d-change", { detail: currentSpecimen }));
    });
  });

  root.querySelectorAll<HTMLButtonElement>("[data-s3d-era]").forEach((btn) => {
    btn.addEventListener("click", () => {
      eraFilter = btn.dataset.s3dEra as EraKey;
      root.querySelectorAll<HTMLButtonElement>("[data-s3d-era]").forEach((b) => b.classList.toggle("active", b === btn));
      applyState();
    });
  });

  buildSpecimen(currentSpecimen);
  resize();

  let raf = 0;
  let visible = true;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(loop);
  }).observe(stage);

  const loop = () => {
    raf = 0;
    if (!visible) return;
    if (autoRotate && !dragging) yaw += 0.0028;
    updateCamera();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}
