import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import logoUrl from '../../assets/kelab-movie-logo.svg';
import { createPeelSound } from './peelSound';
import { sheetFragment, sheetVertex, stickerFragment, stickerVertex } from './shaders';
import { BLUR_SPAN, CUT_RADIUS, paintArt, paintBlurMask, paintFoil, paintGems, paintPrint, type TwinPrint } from './textures';

export interface Twin {
  name: string;
  avatar?: string;
  percent: number;
  label: string;
}

/** Half the visible square at z = 0, in world units. The sticker is 2 wide, so this leaves room for the flap and tilt. */
const VIEW = 1.55;
/** How close to the edge (world units) a press starts a peel instead of a tilt. */
const EDGE = 0.34;
/** Curl radius once the peel is under way. */
const CURL = 0.11;
/** The fold may travel this share of the way across. */
const MAX_FOLD = 0.66;
/** Let go with the fold past this share and the sticker comes off; less and it snaps back. */
const PEEL_OFF = 0.58;

const loadImage = (src: string, cors: boolean) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const im = new Image();
    if (cors) {
      im.crossOrigin = 'anonymous';
      im.referrerPolicy = 'no-referrer';
    }
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = src;
  });

function canvasTexture(c: HTMLCanvasElement, renderer: THREE.WebGLRenderer, nearest = false) {
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  if (nearest) {
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
  }
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** Critically-ish damped spring step. */
function spring(x: number, v: number, target: number, dt: number, k = 170, c = 15) {
  const a = (target - x) * k - v * c;
  v += a * dt;
  return [x + v * dt, v] as const;
}

/**
 * A die-cut holographic Kelab Movie sticker on a white sheet. Drag the middle to
 * tilt and bend it; drag an edge or corner to peel it back and read your movie
 * twin printed underneath. Let go early and it snaps flat; peel it most of the
 * way and it comes off and flies away, then `onPeeledOff` fires.
 */
export function HoloSticker({ twin, onPeeledOff }: { twin: Twin; onPeeledOff?: () => void }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(onPeeledOff);
  doneRef.current = onPeeledOff;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup = () => {};

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement;
    // The host is exactly the sticker; the canvas spills past it on every side so
    // the peeled flap and tilt have room. Input comes from the host only, so the
    // overflow never blocks what's around it.
    const spill = `${((VIEW - 1) / 2) * 100}%`;
    Object.assign(canvas.style, {
      position: 'absolute',
      width: `${VIEW * 100}%`,
      height: `${VIEW * 100}%`,
      left: `-${spill}`,
      top: `-${spill}`,
      pointerEvents: 'none',
    });
    host.style.touchAction = 'none';
    host.style.cursor = 'grab';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);

    const setup = async () => {
      const [logo, avatar] = await Promise.all([
        loadImage(logoUrl, false),
        twin.avatar ? loadImage(twin.avatar, true) : Promise.resolve(null),
        document.fonts?.load('170px Anton').catch(() => undefined),
      ]);
      if (disposed) return;
      if (!logo) {
        setFailed(true);
        return;
      }
      const print: TwinPrint = { ...twin, avatar };

      const uniforms = {
        uA: { value: new THREE.Vector2() },
        uD: { value: new THREE.Vector2(1, 0) },
        uSf: { value: 0 },
        uR: { value: CURL },
        uPeel: { value: 0 },
        uBendDir: { value: new THREE.Vector2(1, 0) },
        uBend: { value: 0 },
        uTime: { value: 0 },
        uFade: { value: 1 },
        uBlurSpan: { value: BLUR_SPAN },
        uMaskBlur: { value: canvasTexture(paintBlurMask(), renderer) },
        uArt: { value: canvasTexture(paintArt(logo), renderer) },
        uFoil: { value: canvasTexture(paintFoil(logo), renderer) },
        uGems: { value: canvasTexture(paintGems(), renderer, true) },
        uPrint: { value: null as THREE.Texture | null },
      };
      let printCanvas = paintPrint(print);
      try {
        // A photo served without CORS headers taints the canvas and WebGL can't use it: fall back to initials.
        printCanvas.getContext('2d')!.getImageData(0, 0, 1, 1);
      } catch {
        printCanvas = paintPrint({ ...twin, avatar: null });
      }
      uniforms.uPrint.value = canvasTexture(printCanvas, renderer);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      camera.position.z = VIEW / Math.tan(THREE.MathUtils.degToRad(15));
      const group = new THREE.Group();
      scene.add(group);

      const sheetGeo = new THREE.PlaneGeometry(VIEW * 2, VIEW * 2, 80, 80);
      const sheetMat = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: sheetVertex,
        fragmentShader: sheetFragment,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const sheet = new THREE.Mesh(sheetGeo, sheetMat);
      sheet.renderOrder = 0;
      group.add(sheet);

      const stickerGeo = new THREE.PlaneGeometry(2, 2, 180, 180);
      const stickerMat = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: stickerVertex,
        fragmentShader: stickerFragment,
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: true,
      });
      const sticker = new THREE.Mesh(stickerGeo, stickerMat);
      sticker.renderOrder = 1;
      sticker.frustumCulled = false;
      group.add(sticker);

      const resize = () => {
        const w = host.clientWidth * VIEW;
        renderer.setSize(w, w, false);
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      // --- Interaction ---------------------------------------------------
      const raycaster = new THREE.Raycaster();
      const ndc = new THREE.Vector2();
      const hit = new THREE.Vector3();
      const plane = new THREE.Plane();
      const toLocal = (e: PointerEvent) => {
        const r = canvas.getBoundingClientRect();
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        group.updateMatrixWorld();
        plane.set(new THREE.Vector3(0, 0, 1), 0).applyMatrix4(group.matrixWorld);
        if (!raycaster.ray.intersectPlane(plane, hit)) return null;
        group.worldToLocal(hit);
        return new THREE.Vector2(hit.x, hit.y);
      };

      type Mode =
        | { kind: 'idle' }
        | { kind: 'tilt'; id: number; x: number; y: number }
        | { kind: 'peel'; id: number; start: THREE.Vector2; inward: THREE.Vector2 };
      let mode: Mode = { kind: 'idle' };

      const peel = { len: 0, vel: 0, target: 0, a: new THREE.Vector2(), d: new THREE.Vector2(1, 0), extent: 2 };
      const tilt = { x: 0, vx: 0, tx: 0, y: 0, vy: 0, ty: 0, bend: 0, vb: 0, tb: 0, dir: new THREE.Vector2(1, 0) };
      // stuck: on the sheet. leaving: peeled past the point of no return, flipping and flying off. gone: removed.
      let phase: 'stuck' | 'leaving' | 'gone' = 'stuck';
      let leaveT = 0;
      const sound = createPeelSound();

      const corners = [new THREE.Vector2(-1, -1), new THREE.Vector2(1, -1), new THREE.Vector2(1, 1), new THREE.Vector2(-1, 1)];
      const extentAlong = (a: THREE.Vector2, d: THREE.Vector2) => Math.max(...corners.map((c) => (c.x - a.x) * d.x + (c.y - a.y) * d.y));

      const onDown = (e: PointerEvent) => {
        if (mode.kind !== 'idle' || (e.pointerType === 'mouse' && e.button !== 0)) return;
        const p = toLocal(e);
        try {
          host.setPointerCapture(e.pointerId);
        } catch {
          // Pointer already gone; the move/up listeners still work without capture.
        }
        host.style.cursor = 'grabbing';
        const inside = p && Math.abs(p.x) <= 1.03 && Math.abs(p.y) <= 1.03;
        const edgeDist = p ? Math.min(1 - Math.abs(p.x), 1 - Math.abs(p.y)) : 1;
        if (p && inside && edgeDist < EDGE && phase === 'stuck') {
          sound.wake();
          const sx = Math.sign(p.x) || 1;
          const sy = Math.sign(p.y) || 1;
          const nearX = 1 - Math.abs(p.x) < EDGE;
          const nearY = 1 - Math.abs(p.y) < EDGE;
          let inward: THREE.Vector2;
          if (nearX && nearY) {
            // Corner: start from the rounded corner's tip and peel along the diagonal.
            const tip = 1 - CUT_RADIUS + CUT_RADIUS * Math.SQRT1_2;
            peel.a.set(sx * tip, sy * tip);
            inward = new THREE.Vector2(-sx, -sy).normalize();
          } else if (nearX) {
            peel.a.set(sx, p.y);
            inward = new THREE.Vector2(-sx, 0);
          } else {
            peel.a.set(p.x, sy);
            inward = new THREE.Vector2(0, -sy);
          }
          peel.d.copy(inward);
          peel.vel = 0;
          mode = { kind: 'peel', id: e.pointerId, start: p.clone(), inward };
        } else {
          mode = { kind: 'tilt', id: e.pointerId, x: e.clientX, y: e.clientY };
        }
      };

      const onMove = (e: PointerEvent) => {
        if (mode.kind === 'peel' && e.pointerId === mode.id) {
          const p = toLocal(e);
          if (!p) return;
          const v = p.sub(mode.start);
          const along = v.dot(mode.inward);
          if (v.length() < 1e-3 || along <= 0) {
            peel.target = 0;
            return;
          }
          const d = v.clone().normalize();
          // Keep the peel heading into the sticker, never back off its edge.
          const dot = d.dot(mode.inward);
          if (dot < 0.35) d.addScaledVector(mode.inward, (0.35 - dot) * 1.6).normalize();
          peel.d.lerp(d, 0.5).normalize();
          peel.extent = extentAlong(peel.a, peel.d);
          // Fold sits roughly halfway between the edge and the finger.
          const maxLen = 2 * MAX_FOLD * peel.extent - Math.PI * CURL;
          peel.target = Math.min(v.length(), maxLen);
        } else if (mode.kind === 'tilt' && e.pointerId === mode.id) {
          const w = host.clientWidth || 1;
          const dx = (e.clientX - mode.x) / w;
          const dy = (e.clientY - mode.y) / w;
          tilt.ty = THREE.MathUtils.clamp(dx * 1.3, -0.65, 0.65);
          tilt.tx = THREE.MathUtils.clamp(dy * 1.3, -0.65, 0.65);
          const m = Math.hypot(dx, dy);
          if (m > 0.01) tilt.dir.set(dx / m, -dy / m);
          tilt.tb = Math.min(0.2, m * 0.45);
        } else if (mode.kind === 'idle' && e.pointerType === 'mouse') {
          const p = toLocal(e);
          const near = phase === 'stuck' && p && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && Math.min(1 - Math.abs(p.x), 1 - Math.abs(p.y)) < EDGE;
          host.style.cursor = near ? 'pointer' : 'grab';
        }
      };

      const onUp = (e: PointerEvent) => {
        if (mode.kind === 'idle' || e.pointerId !== mode.id) return;
        // Judge by where the finger is, not the smoothed fold, so a quick flick counts.
        if (mode.kind === 'peel' && (peel.target + Math.PI * CURL) / 2 >= PEEL_OFF * peel.extent) {
          phase = 'leaving';
          sound.rip();
        } else if (mode.kind === 'peel' && peel.len > 0.25) {
          snapping = true;
        }
        mode = { kind: 'idle' };
        peel.target = 0;
        tilt.tx = tilt.ty = tilt.tb = 0;
        host.style.cursor = 'grab';
      };

      host.addEventListener('pointerdown', onDown);
      host.addEventListener('pointermove', onMove);
      host.addEventListener('pointerup', onUp);
      host.addEventListener('pointercancel', onUp);
      host.addEventListener('lostpointercapture', onUp);

      // --- Loop ----------------------------------------------------------
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const clock = new THREE.Clock();
      let raf = 0;
      let idleFor = 0;
      let snapping = false;
      const frame = () => {
        raf = requestAnimationFrame(frame);
        const rawDt = clock.getDelta();
        // Springs get a capped step so a slow frame can't blow them up.
        const dt = Math.min(rawDt, 1 / 30);
        const t = clock.elapsedTime;
        uniforms.uTime.value = t;

        const before = peel.len;
        if (phase === 'leaving') {
          // Finish the peel (the whole sticker folds over), then lift and fly off.
          // Real time here, so the fly-off always ends even on a throttled tab.
          leaveT += Math.min(rawDt, 0.25);
          const full = 2 * (peel.extent + 0.08) - Math.PI * CURL;
          peel.len += (full - peel.len) * Math.min(1, Math.min(rawDt, 0.25) * 9);
          const f = THREE.MathUtils.clamp((leaveT - 0.28) / 0.65, 0, 1);
          const e = f * f;
          sticker.position.set(peel.d.x * e * 2.2, peel.d.y * e * 2.2 + e * 0.6, e * 1.4);
          sticker.rotation.z = e * 0.7 * (peel.d.x >= 0 ? -1 : 1);
          uniforms.uFade.value = 1 - THREE.MathUtils.smoothstep(f, 0.35, 1);
          if (f >= 1) {
            phase = 'gone';
            sticker.visible = false;
            peel.len = 0;
            sound.congrats();
            doneRef.current?.();
          }
        } else if (mode.kind === 'peel') {
          // Follow the finger closely, with a touch of smoothing.
          peel.len += (peel.target - peel.len) * Math.min(1, dt * 22);
          peel.vel = 0;
        } else {
          [peel.len, peel.vel] = spring(peel.len, peel.vel, 0, dt, 260, 18);
          if (peel.len < 0) {
            peel.len = 0;
            peel.vel = Math.abs(peel.vel) * 0.2;
            if (snapping) {
              snapping = false;
              sound.pat();
            }
          }
        }
        sound.speed(mode.kind === 'peel' || (phase === 'leaving' && leaveT < 0.3) ? Math.abs(peel.len - before) / Math.max(dt, 1e-3) / 2 : 0);
        const active = phase !== 'gone' && peel.len > 0.002;
        const R = CURL * THREE.MathUtils.smoothstep(peel.len, 0, 0.35) + 0.004;
        uniforms.uPeel.value = active ? 1 : 0;
        uniforms.uR.value = R;
        uniforms.uSf.value = (peel.len + Math.PI * R) / 2;
        uniforms.uA.value.copy(peel.a);
        uniforms.uD.value.copy(peel.d);

        idleFor = mode.kind === 'idle' ? idleFor + dt : 0;
        const sway = reduceMotion ? 0 : Math.min(1, idleFor / 1.2);
        [tilt.x, tilt.vx] = spring(tilt.x, tilt.vx, tilt.tx, dt, 120, 12);
        [tilt.y, tilt.vy] = spring(tilt.y, tilt.vy, tilt.ty, dt, 120, 12);
        [tilt.bend, tilt.vb] = spring(tilt.bend, tilt.vb, tilt.tb, dt, 140, 11);
        group.rotation.x = tilt.x + sway * (Math.sin(t * 0.8) * 0.09 + Math.sin(t * 1.7) * 0.02);
        group.rotation.y = tilt.y + sway * (Math.sin(t * 0.6 + 1.3) * 0.13);
        group.rotation.z = sway * Math.sin(t * 0.5) * 0.02;
        uniforms.uBend.value = tilt.bend + sway * (Math.sin(t * 0.9) * 0.02 + 0.015);
        uniforms.uBendDir.value.copy(tilt.dir);

        renderer.render(scene, camera);
      };
      frame();

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        sound.dispose();
        host.removeEventListener('pointerdown', onDown);
        host.removeEventListener('pointermove', onMove);
        host.removeEventListener('pointerup', onUp);
        host.removeEventListener('pointercancel', onUp);
        host.removeEventListener('lostpointercapture', onUp);
        sheetGeo.dispose();
        stickerGeo.dispose();
        sheetMat.dispose();
        stickerMat.dispose();
        for (const u of [uniforms.uMaskBlur, uniforms.uArt, uniforms.uFoil, uniforms.uGems, uniforms.uPrint]) u.value?.dispose();
      };
    };
    setup().catch(() => !disposed && setFailed(true));

    return () => {
      disposed = true;
      cleanup();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
  }, [twin.name, twin.avatar, twin.percent, twin.label]);

  if (failed) {
    // No WebGL: show what the sticker was hiding.
    return (
      <div className="flex aspect-square w-full flex-col items-center justify-center gap-5 rounded-2xl bg-[#fbfaf8] p-8 text-center text-surface-base">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent-strong">Your movie twin</p>
        <p className="font-display text-xl uppercase">{twin.name}</p>
        <p className="font-display text-[72px] leading-none text-accent-strong">{twin.percent}%</p>
        <p className="rounded-full bg-surface-base px-7 py-2 text-sm font-bold text-text-primary">{twin.label}</p>
      </div>
    );
  }

  return <div ref={hostRef} role="img" aria-label="Kelab Movie holographic sticker. Peel it off to see your movie twin." className="relative aspect-square w-full select-none" />;
}
