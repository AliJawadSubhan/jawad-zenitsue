import { useEffect, useRef } from 'react';
import * as THREE from 'three';
// @ts-ignore
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';

// ── Non-blade marker ──────────────────────────────────────────────────────────
const isNonBladeRoot = (name: string) => /^cube_?0?5$/i.test(name);

// ── Blade-only bounding box ───────────────────────────────────────────────────
function getBladeBounds(model: THREE.Object3D): THREE.Box3 {
  const bounds = new THREE.Box3();
  let hasSplit = false;
  model.traverse(n => { if (isNonBladeRoot(n.name)) hasSplit = true; });

  const collect = (obj: THREE.Object3D, blocked: boolean) => {
    const nowBlocked = blocked || isNonBladeRoot(obj.name);
    if (!nowBlocked) {
      const m = obj as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.computeBoundingBox();
        if (m.geometry.boundingBox) {
          bounds.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));
        }
      }
    }
    if (!nowBlocked) obj.children.forEach(c => collect(c, false));
  };

  collect(model, false);
  if (!hasSplit || bounds.isEmpty()) bounds.setFromObject(model);
  return bounds;
}

// ── Jagged CatmullRom curve: alternating perpendicular zig-zag ────────────────
function makeJaggedCurve(
  start: THREE.Vector3,
  end: THREE.Vector3,
  bb: THREE.Box3,
  numSegs: number,
  dispFactor: number,
): THREE.CatmullRomCurve3 {
  const arcLen = start.distanceTo(end);
  const dir    = end.clone().sub(start).normalize();
  let perp     = new THREE.Vector3(-dir.y, dir.x, 0);
  if (perp.lengthSq() < 0.001) perp.set(1, 0, 0);
  perp.normalize();

  const clamp = (v: THREE.Vector3) => new THREE.Vector3(
    THREE.MathUtils.clamp(v.x, bb.min.x, bb.max.x),
    THREE.MathUtils.clamp(v.y, bb.min.y, bb.max.y),
    THREE.MathUtils.clamp(v.z, bb.min.z, bb.max.z),
  );

  const pts: THREE.Vector3[] = [start.clone()];
  for (let i = 1; i < numSegs - 1; i++) {
    const t    = i / (numSegs - 1);
    const base = start.clone().lerp(end, t);
    const side = i % 2 === 0 ? 1 : -1;
    const perpOff = side * (0.35 + Math.random() * 0.65) * arcLen * dispFactor;
    const randOff = (Math.random() - 0.5) * arcLen * dispFactor * 0.45;
    base.addScaledVector(perp, perpOff + randOff);
    base.z += (Math.random() - 0.5) * arcLen * dispFactor * 0.25;
    pts.push(clamp(base));
  }
  pts.push(end.clone());

  return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
}

// ── Variable-radius tube geometry ─────────────────────────────────────────────
// Tapers to near-zero at endpoints; bulges at zig-zag bends (deviation from chord).
function makeVariableRadiusTube(
  curve:           THREE.CatmullRomCurve3,
  curveStart:      THREE.Vector3,
  curveEnd:        THREE.Vector3,
  baseRadius:      number,
  tubularSegments: number,
  radialSegments:  number,
): THREE.BufferGeometry {
  const chordLen = Math.max(curveStart.distanceTo(curveEnd), 0.0001);
  const frames   = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const indices:   number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t   = i / tubularSegments;
    const pos = curve.getPoint(t);

    // Deviation from straight chord → radius swells at zig-zag bends
    const straightPt  = curveStart.clone().lerp(curveEnd, t);
    const deviation   = pos.distanceTo(straightPt);
    const thickFactor = 1.0 + (deviation / chordLen) * 14.0;

    // Taper to ~8 % of base radius at each tip
    const endFade = Math.min(t / 0.09, (1.0 - t) / 0.09, 1.0);
    const fade    = 0.08 + 0.92 * endFade;

    const r = baseRadius * fade * thickFactor;

    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j++) {
      const angle = (j / radialSegments) * Math.PI * 2;
      const c = Math.cos(angle), s = Math.sin(angle);
      positions.push(
        pos.x + r * (c * N.x + s * B.x),
        pos.y + r * (c * N.y + s * B.y),
        pos.z + r * (c * N.z + s * B.z),
      );
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = (radialSegments + 1) * i + j;
      const b = (radialSegments + 1) * (i + 1) + j;
      const c = (radialSegments + 1) * (i + 1) + j + 1;
      const d = (radialSegments + 1) * i + j + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  return geo;
}

// ── Spider arc ────────────────────────────────────────────────────────────────
interface BranchDef {
  curve: THREE.CatmullRomCurve3;
  start: THREE.Vector3;
  end:   THREE.Vector3;
}

interface SpiderArc {
  trunk:    THREE.CatmullRomCurve3;
  tStart:   THREE.Vector3;
  tEnd:     THREE.Vector3;
  branches: BranchDef[];
  mid:      THREE.Vector3;
}

function makeSpiderArc(bb: THREE.Box3): SpiderArc {
  const size   = bb.getSize(new THREE.Vector3());
  const center = bb.getCenter(new THREE.Vector3());

  const clamp = (v: THREE.Vector3) => new THREE.Vector3(
    THREE.MathUtils.clamp(v.x, bb.min.x, bb.max.x),
    THREE.MathUtils.clamp(v.y, bb.min.y, bb.max.y),
    THREE.MathUtils.clamp(v.z, bb.min.z, bb.max.z),
  );

  const tStart = clamp(new THREE.Vector3(
    center.x + (Math.random() - 0.5) * size.x * 0.88,
    center.y + (Math.random() - 0.5) * size.y * 0.82,
    center.z + (Math.random() - 0.5) * size.z * 0.12,
  ));
  const tEnd = clamp(new THREE.Vector3(
    center.x + (Math.random() - 0.5) * size.x * 0.88,
    center.y + (Math.random() - 0.5) * size.y * 0.82,
    center.z + (Math.random() - 0.5) * size.z * 0.12,
  ));

  const trunkSegs = 7 + Math.floor(Math.random() * 5);
  const trunk     = makeJaggedCurve(tStart, tEnd, bb, trunkSegs, 0.07);
  const trunkLen  = tStart.distanceTo(tEnd);
  const mid       = trunk.getPoint(0.5);

  const branches: BranchDef[] = [];
  const numBranches = 2 + Math.floor(Math.random() * 3);

  for (let b = 0; b < numBranches; b++) {
    const tParam = THREE.MathUtils.clamp(
      0.1 + ((b + 0.5 + (Math.random() - 0.5) * 0.55) / numBranches) * 0.80,
      0.06, 0.94,
    );
    const bStart  = trunk.getPoint(tParam);
    const tangent = trunk.getTangent(tParam).normalize();
    const perp    = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
    const rotA    = (Math.random() - 0.5) * Math.PI * 0.55;
    const cosA    = Math.cos(rotA), sinA = Math.sin(rotA);
    const bDir    = new THREE.Vector3(
      perp.x * cosA - perp.y * sinA,
      perp.x * sinA + perp.y * cosA,
      0,
    ).normalize();
    const bSide = Math.random() < 0.5 ? 1 : -1;
    const bLen  = trunkLen * (0.18 + Math.random() * 0.30);
    const bEnd  = clamp(new THREE.Vector3(
      bStart.x + bDir.x * bSide * bLen,
      bStart.y + bDir.y * bSide * bLen,
      bStart.z + (Math.random() - 0.5) * size.z * 0.09,
    ));
    const bSegs  = 3 + Math.floor(Math.random() * 4);
    const branch = makeJaggedCurve(bStart, bEnd, bb, bSegs, 0.11);
    branches.push({ curve: branch, start: bStart, end: bEnd });

    // ~35% chance of a sub-branch
    if (Math.random() < 0.35 && bLen > trunkLen * 0.14) {
      const stParam  = 0.3 + Math.random() * 0.45;
      const sStart   = branch.getPoint(stParam);
      const sTangent = branch.getTangent(stParam).normalize();
      const sPerp    = new THREE.Vector3(-sTangent.y, sTangent.x, 0).normalize();
      const sAngle   = (Math.random() - 0.5) * Math.PI * 0.75;
      const sC = Math.cos(sAngle), sS = Math.sin(sAngle);
      const sDir = new THREE.Vector3(
        sPerp.x * sC - sPerp.y * sS,
        sPerp.x * sS + sPerp.y * sC,
        0,
      ).normalize();
      const sSide = Math.random() < 0.5 ? 1 : -1;
      const sLen  = bLen * (0.25 + Math.random() * 0.32);
      const sEnd  = clamp(new THREE.Vector3(
        sStart.x + sDir.x * sSide * sLen,
        sStart.y + sDir.y * sSide * sLen,
        sStart.z + (Math.random() - 0.5) * size.z * 0.05,
      ));
      const sSegs = 2 + Math.floor(Math.random() * 3);
      branches.push({
        curve: makeJaggedCurve(sStart, sEnd, bb, sSegs, 0.13),
        start: sStart,
        end:   sEnd,
      });
    }
  }

  return { trunk, tStart, tEnd, branches, mid };
}

// ── Layered mesh set ──────────────────────────────────────────────────────────
interface MeshSet {
  geos:   THREE.BufferGeometry[];
  mats:   THREE.MeshBasicMaterial[];
  meshes: THREE.Mesh[];
}

interface LayerDef {
  rm:    number;
  r: number; g: number; b: number;
  blend: THREE.Blending;
  side:  THREE.Side;
}

const TRUNK_LAYERS: LayerDef[] = [
  { rm: 5.5,  r: 0.04, g: 0.22, b: 0.90, blend: THREE.AdditiveBlending, side: THREE.FrontSide },
  { rm: 2.1,  r: 0.01, g: 0.01, b: 0.03, blend: THREE.NormalBlending,   side: THREE.BackSide  },
  { rm: 1.35, r: 0.72, g: 0.96, b: 1.00, blend: THREE.AdditiveBlending, side: THREE.FrontSide },
  { rm: 0.55, r: 1.00, g: 1.00, b: 1.00, blend: THREE.AdditiveBlending, side: THREE.FrontSide },
];

const BRANCH_LAYERS: LayerDef[] = [
  { rm: 4.5,  r: 0.04, g: 0.22, b: 0.90, blend: THREE.AdditiveBlending, side: THREE.FrontSide },
  { rm: 1.15, r: 0.68, g: 0.94, b: 1.00, blend: THREE.AdditiveBlending, side: THREE.FrontSide },
  { rm: 0.45, r: 1.00, g: 1.00, b: 1.00, blend: THREE.AdditiveBlending, side: THREE.FrontSide },
];

const TRUNK_OPQ  = [0.20, 0.90, 0.92, 1.00];
const BRANCH_OPQ = [0.16, 0.85, 0.96];

function buildMeshSet(
  curve:      THREE.CatmullRomCurve3,
  cStart:     THREE.Vector3,
  cEnd:       THREE.Vector3,
  baseR:      number,
  isBranch:   boolean,
): MeshSet {
  const r    = baseR * (isBranch ? 0.52 : 1.0);
  const tSeg = isBranch ? 10 : 18;
  const rSeg = 4;
  const defs = isBranch ? BRANCH_LAYERS : TRUNK_LAYERS;

  const geos:   THREE.BufferGeometry[]     = [];
  const mats:   THREE.MeshBasicMaterial[] = [];
  const meshes: THREE.Mesh[]              = [];

  defs.forEach((d, i) => {
    const geo  = makeVariableRadiusTube(curve, cStart, cEnd, r * d.rm, tSeg, rSeg);
    const mat  = new THREE.MeshBasicMaterial({
      color:       new THREE.Color(d.r, d.g, d.b),
      transparent: true,
      blending:    d.blend,
      depthWrite:  false,
      side:        d.side,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = i + 1;
    geos.push(geo);
    mats.push(mat);
    meshes.push(mesh);
  });

  return { geos, mats, meshes };
}

// ── Arc object ────────────────────────────────────────────────────────────────
interface ArcObj {
  sets:      MeshSet[];
  light:     THREE.PointLight;
  startTime: number;
  lifetime:  number;
}

function spawnArc(scene: THREE.Scene, bb: THREE.Box3): ArcObj {
  const size   = bb.getSize(new THREE.Vector3());
  const baseR  = Math.max(size.x, size.y) * 0.0015;
  const spider = makeSpiderArc(bb);

  const sets: MeshSet[] = [];

  const trunkSet = buildMeshSet(spider.trunk, spider.tStart, spider.tEnd, baseR, false);
  sets.push(trunkSet);
  for (const m of trunkSet.meshes) scene.add(m);

  for (const bd of spider.branches) {
    const s = buildMeshSet(bd.curve, bd.start, bd.end, baseR, true);
    sets.push(s);
    for (const m of s.meshes) scene.add(m);
  }

  // Blade illumination: PointLight tracks arc midpoint, intensity follows opacity
  const lightHue   = 0.56 + Math.random() * 0.09;
  const lightColor = new THREE.Color().setHSL(lightHue, 1.0, 0.70);
  const lightRange = Math.max(size.x, size.y) * 2.4;
  const light      = new THREE.PointLight(lightColor, 0, lightRange);
  light.position.copy(spider.mid);
  light.position.z += Math.max(size.x, size.y) * 0.04;
  scene.add(light);

  return {
    sets,
    light,
    startTime: Date.now(),
    lifetime:  100 + Math.random() * 200,
  };
}

function disposeArc(scene: THREE.Scene, arc: ArcObj) {
  for (const set of arc.sets) {
    for (const m of set.meshes) scene.remove(m);
    for (const g of set.geos)   g.dispose();
    for (const m of set.mats)   m.dispose();
  }
  scene.remove(arc.light);
}

// ── Component ─────────────────────────────────────────────────────────────────
export const KatanaSceneStandalone = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const W = container.clientWidth;
    const H = container.clientHeight;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, W / H, 0.01, 100);
    camera.position.set(0, 1.8, 3.0);
    camera.lookAt(0, -0.4, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.8);
    dirLight.position.set(2, 4, 3);
    scene.add(dirLight);
    const rimLight = new THREE.PointLight(0xaaddff, 1.2, 30);
    rimLight.position.set(-4, 2, 2);
    scene.add(rimLight);

    let bladeBounds: THREE.Box3 | null = null;
    let arcs: ArcObj[] = [];
    let rafId = 0;

    // Scroll state
    let scrollVelocity  = 0;
    let lastScrollY     = window.scrollY;
    let lastScrollMs    = 0;
    let isScrolling     = false;
    let scrollStopTimer = 0;

    const onScroll = () => {
      const delta   = Math.abs(window.scrollY - lastScrollY);
      lastScrollY   = window.scrollY;
      lastScrollMs  = Date.now();
      isScrolling   = true;
      scrollVelocity = Math.min(1.0, scrollVelocity + delta * 0.014);

      clearTimeout(scrollStopTimer);
      // Mark scrolling stopped after 120 ms of silence
      scrollStopTimer = window.setTimeout(() => {
        isScrolling    = false;
        scrollVelocity = 0;
      }, 120);
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const loader = new GLTFLoader();
    loader.load(
      '/katana.glb',
      (gltf: { scene: any }) => {
        const model = gltf.scene;
        model.rotation.set(1, Math.PI / 2.1, 0);
        scene.add(model);
        model.updateMatrixWorld(true);

        const box        = new THREE.Box3().setFromObject(model);
        const size       = box.getSize(new THREE.Vector3());
        const center     = box.getCenter(new THREE.Vector3());
        const halfFovRad = (40 / 2) * (Math.PI / 180);
        const visibleW   = 2 * Math.tan(halfFovRad) * camera.position.z * (W / H);
        const fitScale   = (visibleW * 0.82) / size.x;

        model.scale.setScalar(fitScale);
        model.position.set(
          -(center.x * fitScale),
          -(center.y * fitScale) - 0.55,
          -(center.z * fitScale),
        );

        model.traverse((node: THREE.Object3D) => {
          const mesh = node as THREE.Mesh;
          if (!mesh.isMesh) return;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m: THREE.Material) => {
            const mat = m as THREE.MeshStandardMaterial;
            mat.transparent = false;
            mat.opacity     = 1;
            mat.side        = THREE.DoubleSide;
            mat.depthWrite  = true;
            if (mat.color) mat.color.multiplyScalar(0.70);
            mat.needsUpdate = true;
          });
        });

        model.updateMatrixWorld(true);
        bladeBounds = getBladeBounds(model);
      },
      undefined,
      (err: any) => console.error('[Katana] load error:', err),
    );

    const onResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let lastSpawnMs = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const now = Date.now();

      // Natural velocity decay between scroll events
      if (now - lastScrollMs > 60) {
        scrollVelocity = Math.max(0, scrollVelocity - 0.04);
      }

      // Spawn arcs only while scrolling
      // slow (v<0.3)→1-2, medium (0.3-0.65)→2-3, fast (>0.65)→4-5
      const targetCount = !isScrolling
        ? 0
        : scrollVelocity < 0.30 ? Math.min(2, 1 + Math.floor(scrollVelocity * 3.3))
        : scrollVelocity < 0.65 ? Math.min(3, 2 + Math.floor((scrollVelocity - 0.30) * 2.8))
        : Math.min(5, 4 + Math.floor((scrollVelocity - 0.65) * 2.8));

      if (bladeBounds && arcs.length < targetCount && now - lastSpawnMs > 55) {
        arcs.push(spawnArc(scene, bladeBounds));
        lastSpawnMs = now;
      }

      arcs = arcs.filter((arc) => {
        const progress = (now - arc.startTime) / arc.lifetime;
        if (progress >= 1) { disposeArc(scene, arc); return false; }

        // Sharp fade-in (first 12 %), hold, aggressive fade-out (last 38 %)
        let fade = 1.0;
        if (progress < 0.12)      fade = progress / 0.12;
        else if (progress > 0.62) fade = 1.0 - (progress - 0.62) / 0.38;

        const flicker = Math.random() > 0.15 ? 1.0 : 0.15 + Math.random() * 0.55;
        const a = fade * flicker;

        for (let s = 0; s < arc.sets.length; s++) {
          const opq     = s === 0 ? TRUNK_OPQ : BRANCH_OPQ;
          const bFactor = s > 0 ? 0.68 : 1.0;
          arc.sets[s].mats.forEach((mat, i) => {
            mat.opacity = a * opq[i] * bFactor;
          });
        }

        arc.light.intensity = a * 3.5;
        return true;
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(scrollStopTimer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      for (const arc of arcs) disposeArc(scene, arc);
      renderer.dispose();
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        position:      'fixed',
        bottom:        0,
        left:          0,
        width:         '100%',
        height:        '22vh',
        zIndex:        50,
        pointerEvents: 'none',
      }}
    />
  );
};
