import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface BirthdayCake3DProps {
  lit: boolean;
  compact?: boolean;
}

const _dummy = new THREE.Object3D();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(6, 2, 12, 0.72)');
  grad.addColorStop(0.55, 'rgba(6, 2, 12, 0.25)');
  grad.addColorStop(1, 'rgba(6, 2, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHaloTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 245, 200, 0.95)');
  grad.addColorStop(0.32, 'rgba(255, 198, 86, 0.45)');
  grad.addColorStop(0.7, 'rgba(235, 130, 48, 0.12)');
  grad.addColorStop(1, 'rgba(235, 130, 48, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCakeStripeTexture(baseHex: string, goldHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = goldHex;
  ctx.lineWidth = 4;
  for (let x = -128; x < 384; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 96, 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function BirthdayCake3D({ lit, compact = false }: BirthdayCake3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const litRef = useRef(lit);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  litRef.current = lit;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || (compact ? 260 : 460);
    const height = container.clientHeight || (compact ? 240 : 400);
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();

    // Studio environment reflection for realistic gold & glaze PBR highlights
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, compact ? 2.55 : 2.9, compact ? 7.6 : 7.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.38, 0);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.05;
    controls.minPolarAngle = Math.PI * 0.24;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = 0.65;
    controls.update();

    // 3-point warm/cool lighting rig
    const hemi = new THREE.HemisphereLight(0xf6e6ff, 0x2d1838, 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe7bd, 1.65);
    keyLight.position.set(4.5, 6.5, 5.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd99bb8, 1.15);
    rimLight.position.set(-4.2, 4.0, -4.5);
    scene.add(rimLight);

    const candleLight = new THREE.PointLight(0xffbe55, 5.2, 11, 2);
    candleLight.position.set(0, 3.05, 0);
    scene.add(candleLight);

    // Track disposable resources
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      textures.push(t);
      return t;
    };

    // Materials with calibrated PBR contrast
    const goldMetal = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xe6c15f,
        metalness: 0.92,
        roughness: 0.22,
        clearcoat: 0.4,
      })
    );

    const ivoryFrosting = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf7eee0,
        roughness: 0.62,
        metalness: 0.02,
      })
    );

    const plumVelvet = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c234d,
        roughness: 0.72,
        metalness: 0.04,
      })
    );

    const roseGoldGlaze = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xc97b8e,
        roughness: 0.24,
        metalness: 0.35,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
      })
    );

    const pearlMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xfff3d4,
        roughness: 0.18,
        metalness: 0.22,
        clearcoat: 0.9,
      })
    );

    const candleTex = trackTex(createCakeStripeTexture('#fff5e0', '#dfba5b'));
    candleTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const candleMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: candleTex,
        roughness: 0.48,
        metalness: 0.05,
      })
    );

    const wickMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e1318, roughness: 0.9 })
    );

    const cakeGroup = new THREE.Group();
    scene.add(cakeGroup);

    // Contact shadow plane directly beneath pedestal
    const shadowTex = trackTex(createContactShadowTexture());
    const shadowPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(5.2, 5.2)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.7,
        })
      )
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.005;
    cakeGroup.add(shadowPlane);

    // 1. Pedestal cake stand (LatheGeometry)
    const standProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(1.08, 0.0),
      new THREE.Vector2(1.02, 0.08),
      new THREE.Vector2(0.62, 0.18),
      new THREE.Vector2(0.28, 0.36),
      new THREE.Vector2(0.22, 0.56),
      new THREE.Vector2(0.32, 0.66),
      new THREE.Vector2(1.86, 0.78),
      new THREE.Vector2(1.94, 0.85),
      new THREE.Vector2(1.84, 0.9),
      new THREE.Vector2(0.0, 0.88),
    ];
    const standGeo = trackGeo(new THREE.LatheGeometry(standProfile, 48));
    const standMesh = new THREE.Mesh(standGeo, goldMetal);
    standMesh.castShadow = !isSoftwareGl;
    standMesh.receiveShadow = !isSoftwareGl;
    cakeGroup.add(standMesh);

    // Helper for soft bevelled cake tiers via CylinderGeometry
    const tierBaseY = 0.88;

    // 2. Bottom Tier (Royal Plum Velvet)
    const t1H = 0.68;
    const t1R = 1.56;
    const tier1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(t1R, t1R * 1.02, t1H, 48)), plumVelvet);
    tier1.position.y = tierBaseY + t1H / 2;
    tier1.castShadow = !isSoftwareGl;
    tier1.receiveShadow = !isSoftwareGl;
    cakeGroup.add(tier1);

    // Bottom gold trim band
    const band1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(t1R + 0.01, 0.032, 16, 64)), goldMetal);
    band1.rotation.x = Math.PI / 2;
    band1.position.y = tierBaseY + 0.03;
    cakeGroup.add(band1);

    // Tier 1 top ivory glaze cap
    const t1Cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(t1R * 1.006, t1R * 1.006, 0.08, 48)), ivoryFrosting);
    t1Cap.position.y = tierBaseY + t1H - 0.01;
    cakeGroup.add(t1Cap);

    // 3. Middle Tier (Ivory Buttercream)
    const t2BaseY = tierBaseY + t1H + 0.02;
    const t2H = 0.62;
    const t2R = 1.14;
    const tier2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(t2R, t2R * 1.015, t2H, 48)), ivoryFrosting);
    tier2.position.y = t2BaseY + t2H / 2;
    tier2.castShadow = !isSoftwareGl;
    tier2.receiveShadow = !isSoftwareGl;
    cakeGroup.add(tier2);

    // Middle gold ribbon band
    const band2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(t2R + 0.014, t2R + 0.016, 0.08, 48)), goldMetal);
    band2.position.y = t2BaseY + 0.08;
    cakeGroup.add(band2);

    // Rose-gold glaze cap ring on middle tier
    const t2Cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(t2R * 1.008, t2R * 1.008, 0.09, 48)), roseGoldGlaze);
    t2Cap.position.y = t2BaseY + t2H - 0.02;
    cakeGroup.add(t2Cap);

    // 4. Top Tier (Ivory Crown)
    const t3BaseY = t2BaseY + t2H + 0.02;
    const t3H = 0.5;
    const t3R = 0.74;
    const tier3 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(t3R, t3R * 1.02, t3H, 48)), ivoryFrosting);
    tier3.position.y = t3BaseY + t3H / 2;
    tier3.castShadow = !isSoftwareGl;
    tier3.receiveShadow = !isSoftwareGl;
    cakeGroup.add(tier3);

    const band3 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(t3R + 0.01, 0.028, 16, 48)), goldMetal);
    band3.rotation.x = Math.PI / 2;
    band3.position.y = t3BaseY + t3H - 0.01;
    cakeGroup.add(band3);

    // 5. Instanced scalloped pearls around all three tiers
    const pearlGeo = trackGeo(new THREE.SphereGeometry(0.055, 12, 10));
    const rings = [
      { radius: t1R + 0.02, y: tierBaseY + 0.05, count: 34, scale: 1.05 },
      { radius: t1R * 0.99, y: tierBaseY + t1H + 0.02, count: 32, scale: 0.9 },
      { radius: t2R + 0.02, y: t2BaseY + t2H + 0.02, count: 26, scale: 0.85 },
      { radius: t3R + 0.02, y: t3BaseY + 0.04, count: 20, scale: 0.72 },
    ];
    const totalPearls = rings.reduce((sum, r) => sum + r.count, 0);
    const pearls = new THREE.InstancedMesh(pearlGeo, pearlMat, totalPearls);
    let idx = 0;
    for (const r of rings) {
      for (let i = 0; i < r.count; i++) {
        const ang = (Math.PI * 2 * i) / r.count;
        _dummy.position.set(Math.cos(ang) * r.radius, r.y, Math.sin(ang) * r.radius);
        _dummy.scale.setScalar(r.scale);
        _dummy.updateMatrix();
        pearls.setMatrixAt(idx++, _dummy.matrix);
      }
    }
    pearls.instanceMatrix.needsUpdate = true;
    pearls.computeBoundingSphere();
    cakeGroup.add(pearls);

    // 6. Sculpted golden/rose frosting rosettes on top edge
    const rosetteGeo = trackGeo(new THREE.DodecahedronGeometry(0.085, 1));
    const topY = t3BaseY + t3H;
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8 + Math.PI / 8;
      const mat = i % 2 === 0 ? roseGoldGlaze : goldMetal;
      const ros = new THREE.Mesh(rosetteGeo, mat);
      ros.position.set(Math.cos(ang) * (t3R - 0.09), topY + 0.04, Math.sin(ang) * (t3R - 0.09));
      ros.scale.set(1.1, 0.75, 1.1);
      cakeGroup.add(ros);
    }

    // 7. Candles + Animated Flames + Halo Sprites + Rising Smoke
    const candlePositions: Array<[number, number, number]> = [[0, 0, 0.56]]; // center slightly taller
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI * 2 * i) / 6;
      candlePositions.push([Math.cos(ang) * 0.42, Math.sin(ang) * 0.42, 0.46]);
    }

    const haloTex = trackTex(createHaloTexture());
    const outerFlameGeo = trackGeo(new THREE.ConeGeometry(0.052, 0.17, 14));
    const innerFlameGeo = trackGeo(new THREE.ConeGeometry(0.026, 0.095, 10));
    const smokeGeo = trackGeo(new THREE.SphereGeometry(0.048, 8, 8));

    interface FlameRig {
      outer: THREE.Mesh;
      inner: THREE.Mesh;
      halo: THREE.Sprite;
      baseY: number;
      phase: number;
      smoke: THREE.Mesh;
      smokeProgress: number;
      candleX: number;
      candleZ: number;
    }

    const flameRigs: FlameRig[] = [];

    candlePositions.forEach(([cx, cz, ch], i) => {
      const candleMesh = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.036, 0.04, ch, 16)),
        candleMat
      );
      candleMesh.position.set(cx, topY + ch / 2, cz);
      candleMesh.castShadow = !isSoftwareGl;
      cakeGroup.add(candleMesh);

      const collar = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.042, 0.012, 8, 16)),
        goldMetal
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.set(cx, topY + 0.01, cz);
      cakeGroup.add(collar);

      const wick = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 6)),
        wickMat
      );
      wick.position.set(cx, topY + ch + 0.03, cz);
      cakeGroup.add(wick);

      const flameBaseY = topY + ch + 0.11;

      const outerMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xffa732,
          transparent: true,
          opacity: 0.92,
        })
      );
      const outer = new THREE.Mesh(outerFlameGeo, outerMat);
      outer.position.set(cx, flameBaseY, cz);
      cakeGroup.add(outer);

      const innerMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xfff8d6,
        })
      );
      const inner = new THREE.Mesh(innerFlameGeo, innerMat);
      inner.position.set(cx, flameBaseY - 0.02, cz);
      cakeGroup.add(inner);

      const haloMat = trackMat(
        new THREE.SpriteMaterial({
          map: haloTex,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0.9,
        })
      );
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(cx, flameBaseY + 0.02, cz);
      halo.scale.set(0.46, 0.46, 1);
      cakeGroup.add(halo);

      const smokeMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xd8cfd9,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      const smoke = new THREE.Mesh(smokeGeo, smokeMat);
      smoke.position.set(cx, topY + ch + 0.08, cz);
      cakeGroup.add(smoke);

      flameRigs.push({
        outer,
        inner,
        halo,
        baseY: flameBaseY,
        phase: i * 1.15,
        smoke,
        smokeProgress: 0,
        candleX: cx,
        candleZ: cz,
      });
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let prevLit = litRef.current;
    let flameStrength = litRef.current ? 1 : 0;
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      elapsed += dt;

      // Detect candle blow-out transition
      const currentlyLit = litRef.current;
      if (prevLit && !currentlyLit) {
        for (const r of flameRigs) r.smokeProgress = 0.001;
      }
      prevLit = currentlyLit;

      flameStrength = THREE.MathUtils.damp(flameStrength, currentlyLit ? 1 : 0, 7, dt);
      candleLight.intensity = flameStrength * (5.1 + Math.sin(elapsed * 9.5) * 0.45);

      for (const r of flameRigs) {
        const flicker = 0.88 + Math.sin(elapsed * 11 + r.phase) * 0.12 + Math.cos(elapsed * 17 + r.phase * 1.3) * 0.06;
        const s = Math.max(0.001, flameStrength * flicker);
        r.outer.visible = flameStrength > 0.03;
        r.inner.visible = flameStrength > 0.03;
        r.halo.visible = flameStrength > 0.03;

        r.outer.scale.set(s * 0.92, s * 1.15, s * 0.92);
        r.outer.position.y = r.baseY + (s - 1) * 0.04;
        r.outer.rotation.z = Math.sin(elapsed * 7 + r.phase) * 0.09;

        r.inner.scale.setScalar(s);
        r.inner.position.y = r.baseY - 0.02;

        r.halo.scale.set(0.45 * s, 0.45 * s, 1);
        (r.halo.material as THREE.SpriteMaterial).opacity = 0.85 * flameStrength;

        // Rising gentle smoke puff after extinguishing
        const sm = r.smoke.material as THREE.MeshBasicMaterial;
        if (r.smokeProgress > 0 && r.smokeProgress < 1) {
          r.smokeProgress += dt * 0.55;
          r.smoke.position.set(
            r.candleX + Math.sin(r.smokeProgress * 7 + r.phase) * 0.09,
            r.baseY + r.smokeProgress * 0.95,
            r.candleZ
          );
          const puffScale = 0.7 + r.smokeProgress * 2.1;
          r.smoke.scale.setScalar(puffScale);
          sm.opacity = Math.sin(r.smokeProgress * Math.PI) * 0.42;
        } else {
          sm.opacity = 0;
        }
      }

      if (isSoftwareGl) {
        cakeGroup.rotation.y += dt * 0.18;
      } else {
        controls.update();
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || width;
      const h = container.clientHeight || height;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    tick();

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [compact]);

  if (webglUnavailable) {
    // Graceful high-craft SVG cake fallback if WebGL is disabled
    return (
      <div className="flex h-full w-full items-center justify-center p-6">
        <svg viewBox="0 0 240 220" className="h-full max-h-[300px] w-auto" aria-label="Birthday cake">
          <ellipse cx="120" cy="196" rx="84" ry="12" fill="#8d6220" opacity="0.5" />
          <rect x="46" y="136" width="148" height="48" rx="8" fill="#5c234d" stroke="#dfba5b" strokeWidth="2" />
          <rect x="64" y="96" width="112" height="42" rx="7" fill="#f7eee0" stroke="#dfba5b" strokeWidth="2" />
          <rect x="82" y="64" width="76" height="34" rx="6" fill="#fff5e6" stroke="#c97b8e" strokeWidth="2" />
          {[96, 120, 144].map((x) => (
            <g key={x}>
              <rect x={x - 3} y="38" width="6" height="26" rx="2" fill="#f5df98" />
              {lit && <ellipse cx={x} cy="30" rx="5" ry="9" fill="#ffb84d" />}
              {lit && <ellipse cx={x} cy="32" rx="2.5" ry="5" fill="#fff7d6" />}
            </g>
          ))}
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="relative h-full w-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D birthday cake with glowing candles"
    />
  );
}
