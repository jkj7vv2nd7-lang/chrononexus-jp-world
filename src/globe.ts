import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { contentRegistry } from './data/contentLoader';
import { CurriculumSubject, HistoricalNode, ThemeTag } from './types';

const GLOBE_RADIUS = 2.0;

interface MarkerEntry {
  node: HistoricalNode;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  worldPos: THREE.Vector3;
}

interface EnergyArc {
  tube: THREE.Mesh;
  pulse: THREE.Mesh;
  curve: THREE.QuadraticBezierCurve3;
  phase: number;
  speed: number;
}

export interface DominoWaypoint {
  lat: number;
  lon: number;
  colorHex: number;
  label?: string;
}

export interface RippleMapVisualConfig {
  epicenterLat: number;
  epicenterLon: number;
  colorHex: number;
  activeStep: number; // 0..waves.length
  waves: Array<{
    lat: number;
    lon: number;
    colorHex: number;
  }>;
}

export interface CrisisCapitalVisual {
  lat: number;
  lon: number;
  colorHex: number;
  tension: number; // 0..100
}

export interface TreatyGlobeOverlay {
  focusLat: number;
  focusLon: number;
  focusDist?: number;
  beacons: Array<{
    lat: number;
    lon: number;
    colorHex: number;
    size?: number;
  }>;
  arcs: Array<{
    latA: number;
    lonA: number;
    latB: number;
    lonB: number;
    colorHex: number;
  }>;
}

interface RippleRingVisual {
  mesh: THREE.Mesh;
  phase: number;
  speed: number;
  maxScale: number;
}

interface DominoSequenceState {
  active: boolean;
  waypoints: DominoWaypoint[];
  elapsed: number;
  stepInterval: number;
  revealedSteps: number;
}

export interface GlobeHeatmapMetric {
  accuracy: number;
  avgSec: number;
  severity: 'critical' | 'warn' | 'strong';
}

export interface GlobeViewOptions {
  year: number;
  selectedNodeId: string | null;
  syncLock: boolean;
  continuityMode?: boolean;
  continuityArcId?: string;
  bridgeNodeId?: string | null;
  subjectFilter?: CurriculumSubject | 'all';
  themeFilter?: ThemeTag | 'all';
  heatmapEnabled?: boolean;
  eraHeatmapMetrics?: Record<string, GlobeHeatmapMetric>;
  highContrast?: boolean;
}

/**
 * Converts geographic latitude & longitude (degrees) into 3D Cartesian coordinates
 * aligned with Three.js SphereGeometry standard equirectangular UV mapping.
 */
export function latLonToVec3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

export class ChronoGlobe {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;

  private globeGroup: THREE.Group;
  private markerGroup: THREE.Group;
  private borderCanvas: HTMLCanvasElement;
  private borderCtx: CanvasRenderingContext2D;
  private borderTexture: THREE.CanvasTexture;

  private ringOuter: THREE.Mesh;
  private ringInner: THREE.Mesh;
  private markers: MarkerEntry[] = [];
  private arcGroup: THREE.Group;
  private activeArcs: EnergyArc[] = [];

  // Domino Effect, Ripple Map & Crisis 3D overlay group
  private fxGroup: THREE.Group;
  private fxArcs: EnergyArc[] = [];
  private fxRipples: RippleRingVisual[] = [];
  private fxObjects: THREE.Object3D[] = [];
  private heatmapGroup: THREE.Group;
  private heatmapRipples: RippleRingVisual[] = [];
  private heatmapObjects: THREE.Object3D[] = [];
  private lastHeatmapSignature = '';
  private dominoState: DominoSequenceState = {
    active: false,
    waypoints: [],
    elapsed: 0,
    stepInterval: 0.55,
    revealedSteps: 0,
  };

  // Time-jump particle burst
  private burstPoints: THREE.Points;
  private burstVelocities: Float32Array;
  private burstAlpha = 0;

  // Camera smooth focus tween
  private camTweenActive = false;
  private camStartDir = new THREE.Vector3();
  private camTargetDir = new THREE.Vector3();
  private camStartDist = 6.2;
  private camTargetDist = 5.4;
  private camTweenProgress = 1;

  // Raycasting for clickable & hoverable 3D markers
  private raycaster = new THREE.Raycaster();
  private pointerDownPos = { x: 0, y: 0 };
  private onNodeClick: (nodeId: string) => void;
  private onNodeHover: ((node: HistoricalNode | null, screenX: number, screenY: number) => void) | null = null;
  private hoveredNodeId: string | null = null;
  private highContrastMode = false;
  private shakeTimer = 0;
  private shakeIntensity = 0;

  private lastRenderedYear = Number.NaN;
  private lastRenderedHC = false;
  private elapsed = 0;
  private autoRotateIdle = true;

  private resizeHandler: () => void;

  constructor(container: HTMLElement, onNodeClick: (nodeId: string) => void) {
    this.container = container;
    this.onNodeClick = onNodeClick;

    this.canvas = document.createElement('canvas');
    this.canvas.id = 'chrono-globe-canvas';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.display = 'block';
    this.canvas.style.touchAction = 'none';
    this.container.appendChild(this.canvas);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setClearColor(0x070d1f, 1);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x070d1f, 0.042);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    this.renderer.setSize(width, height, false);

    // Position camera initially facing East Asia & Eurasia cleanly
    const initDir = latLonToVec3(28, 118, 1).normalize();
    this.camera.position.copy(initDir.multiplyScalar(5.8));

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = false;
    this.controls.minDistance = 3.15;
    this.controls.maxDistance = 9.2;
    this.controls.rotateSpeed = 0.65;
    this.controls.zoomSpeed = 0.85;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };
    this.controls.target.set(0, -0.15, 0);

    this.controls.addEventListener('start', () => {
      this.camTweenActive = false;
      this.autoRotateIdle = false;
    });

    const hemi = new THREE.HemisphereLight(0xcbe8ff, 0x1b2845, 2.2);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d0, 2.4);
    keyLight.position.set(6, 5, 7);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x00f0ff, 1.35);
    rimLight.position.set(-6, -2, -5);
    this.scene.add(rimLight);

    this.globeGroup = new THREE.Group();
    this.scene.add(this.globeGroup);

    // 1. Starfield backdrop
    this.buildStarfield();

    // 2. Earth Base Sphere (instant lightweight boot + async lazy-loaded high-res map)
    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48);
    const earthMat = new THREE.MeshStandardMaterial({
      color: 0x162b4d,
      roughness: 0.68,
      metalness: 0.18,
      emissive: new THREE.Color(0x0a1630),
      emissiveIntensity: 0.35,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    this.globeGroup.add(earthMesh);

    const texLoader = new THREE.TextureLoader();
    texLoader.load('assets/textures/earth_museum.jpg', (earthTex) => {
      earthTex.colorSpace = THREE.SRGBColorSpace;
      earthTex.anisotropy = 4;
      earthMat.color.setHex(0xffffff);
      earthMat.map = earthTex;
      earthMat.needsUpdate = true;
    });

    // 3. Dynamic Geopolitical Borders Overlay Sphere
    this.borderCanvas = document.createElement('canvas');
    this.borderCanvas.width = 2048;
    this.borderCanvas.height = 1024;
    this.borderCtx = this.borderCanvas.getContext('2d')!;
    this.borderTexture = new THREE.CanvasTexture(this.borderCanvas);
    this.borderTexture.colorSpace = THREE.SRGBColorSpace;

    const borderGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.008, 64, 48);
    const borderMat = new THREE.MeshBasicMaterial({
      map: this.borderTexture,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    this.globeGroup.add(new THREE.Mesh(borderGeo, borderMat));

    // 4. Subtle Graticule & Fresnel Atmosphere Glow
    const graticuleGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.014, 24, 12);
    const graticuleMat = new THREE.MeshBasicMaterial({
      color: 0xd4af37,
      wireframe: true,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    });
    this.globeGroup.add(new THREE.Mesh(graticuleGeo, graticuleMat));

    const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.065, 48, 36);
    const atmoMat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.68 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.4);
          vec3 glow = mix(vec3(0.0, 0.94, 1.0), vec3(0.83, 0.69, 0.22), 0.35);
          gl_FragColor = vec4(glow, clamp(intensity * 0.9, 0.0, 0.72));
        }
      `,
    });
    this.globeGroup.add(new THREE.Mesh(atmoGeo, atmoMat));

    // 5. Brass Astrolabe Orbital Rings
    const ringGeoOuter = new THREE.TorusGeometry(GLOBE_RADIUS * 1.28, 0.012, 12, 128);
    const ringMatGold = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.8,
      roughness: 0.28,
      emissive: 0x4a3a10,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.65,
    });
    this.ringOuter = new THREE.Mesh(ringGeoOuter, ringMatGold);
    this.ringOuter.rotation.x = Math.PI * 0.42;
    this.ringOuter.rotation.y = 0.25;
    this.scene.add(this.ringOuter);

    const ringGeoInner = new THREE.TorusGeometry(GLOBE_RADIUS * 1.16, 0.008, 12, 128);
    const ringMatCyan = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.3,
    });
    this.ringInner = new THREE.Mesh(ringGeoInner, ringMatCyan);
    this.ringInner.rotation.x = -Math.PI * 0.34;
    this.ringInner.rotation.z = 0.4;
    this.scene.add(this.ringInner);

    // 6. 3D Historical Markers, Sync/Continuity Arcs & Causality FX Group
    this.markerGroup = new THREE.Group();
    this.globeGroup.add(this.markerGroup);
    this.arcGroup = new THREE.Group();
    this.globeGroup.add(this.arcGroup);
    this.fxGroup = new THREE.Group();
    this.globeGroup.add(this.fxGroup);
    this.heatmapGroup = new THREE.Group();
    this.globeGroup.add(this.heatmapGroup);
    this.rebuildMarkers();

    // 7. Time-Jump Particle Burst
    const burstCount = 260;
    const burstPositions = new Float32Array(burstCount * 3);
    this.burstVelocities = new Float32Array(burstCount * 3);
    const burstColors = new Float32Array(burstCount * 3);
    const colGold = new THREE.Color(0xf3e5ab);
    const colCyan = new THREE.Color(0x00f0ff);

    for (let i = 0; i < burstCount; i++) {
      const c = i % 2 === 0 ? colCyan : colGold;
      burstColors[i * 3] = c.r;
      burstColors[i * 3 + 1] = c.g;
      burstColors[i * 3 + 2] = c.b;
    }

    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPositions, 3));
    burstGeo.setAttribute('color', new THREE.BufferAttribute(burstColors, 3));
    const burstMat = new THREE.PointsMaterial({
      size: 0.075,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.burstPoints = new THREE.Points(burstGeo, burstMat);
    this.scene.add(this.burstPoints);

    // Pointer listeners for clicking & hovering 3D markers
    this.canvas.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });
    this.canvas.addEventListener('pointerup', (e) => {
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      if (Math.hypot(dx, dy) < 8) {
        this.handleMarkerClick(e.clientX, e.clientY);
      }
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (e.buttons > 0) return;
      this.handleMarkerHover(e.clientX, e.clientY);
    });
    this.canvas.addEventListener('pointerleave', () => {
      if (this.hoveredNodeId !== null) {
        this.hoveredNodeId = null;
        this.canvas.style.cursor = 'grab';
        this.onNodeHover?.(null, 0, 0);
      }
    });

    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.resizeHandler = () => this.resize();
    window.addEventListener('resize', this.resizeHandler);
  }

  private buildStarfield(): void {
    const starCount = 700;
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 16 + Math.random() * 24;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xdbeafe,
      size: 0.08,
      transparent: true,
      opacity: 0.55,
    });
    this.scene.add(new THREE.Points(geo, mat));
  }

  public rebuildMarkers(): void {
    for (const m of this.markers) {
      m.coreMesh.geometry.dispose();
      (m.coreMesh.material as THREE.Material).dispose();
      m.ringMesh.geometry.dispose();
      (m.ringMesh.material as THREE.Material).dispose();
      this.markerGroup.remove(m.group);
    }
    this.markers = [];

    const nodes = contentRegistry.getNodes();
    for (const node of nodes) {
      const pos = latLonToVec3(node.lat, node.lon, GLOBE_RADIUS * 1.022);
      const group = new THREE.Group();
      group.position.copy(pos);
      group.lookAt(pos.clone().multiplyScalar(2));

      const color = node.track === 'japan' ? 0xf3e5ab : 0x00f0ff;
      const pinGeo = new THREE.SphereGeometry(0.052, 16, 16);
      const coreMat = new THREE.MeshBasicMaterial({ color });
      const coreMesh = new THREE.Mesh(pinGeo, coreMat);
      coreMesh.userData.nodeId = node.id;
      group.add(coreMesh);

      const ringGeo = new THREE.RingGeometry(0.07, 0.105, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.z = 0.01;
      ringMesh.userData.nodeId = node.id;
      group.add(ringMesh);

      this.markerGroup.add(group);
      this.markers.push({ node, group, coreMesh, ringMesh, worldPos: pos });
    }
  }

  public setHoverHandler(
    handler: (node: HistoricalNode | null, screenX: number, screenY: number) => void
  ): void {
    this.onNodeHover = handler;
  }

  public triggerCameraShake(intensity = 0.08): void {
    this.shakeTimer = 0.36;
    this.shakeIntensity = intensity;
  }

  private handleMarkerHover(clientX: number, clientY: number): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const targets = this.markers
      .filter((m) => m.group.visible)
      .flatMap((m) => [m.coreMesh, m.ringMesh]);
    const hits = this.raycaster.intersectObjects(targets, false);
    const hitId = hits.length > 0 ? ((hits[0].object.userData.nodeId as string | undefined) ?? null) : null;

    if (hitId !== this.hoveredNodeId) {
      this.hoveredNodeId = hitId;
      this.canvas.style.cursor = hitId ? 'pointer' : 'grab';
      const hitNode = hitId ? contentRegistry.getNodeById(hitId) ?? null : null;
      this.onNodeHover?.(hitNode, clientX, clientY);
    } else if (hitId && this.onNodeHover) {
      const hitNode = contentRegistry.getNodeById(hitId) ?? null;
      this.onNodeHover(hitNode, clientX, clientY);
    }
  }

  private handleMarkerClick(clientX: number, clientY: number): void {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const targets = this.markers
      .filter((m) => m.group.visible)
      .flatMap((m) => [m.coreMesh, m.ringMesh]);
    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const nodeId = hits[0].object.userData.nodeId as string | undefined;
      if (nodeId) {
        this.onNodeClick(nodeId);
      }
    }
  }

  public updateGeopolitics(opts: GlobeViewOptions): void {
    const {
      year,
      selectedNodeId,
      syncLock,
      continuityMode = false,
      continuityArcId,
      bridgeNodeId = null,
      subjectFilter = 'all',
      themeFilter = 'all',
      highContrast = false,
    } = opts;

    this.highContrastMode = highContrast;

    const quantizedYear = Math.round(year / 5) * 5;
    if (quantizedYear !== this.lastRenderedYear || highContrast !== this.lastRenderedHC) {
      this.lastRenderedYear = quantizedYear;
      this.lastRenderedHC = highContrast;
      this.drawBordersCanvas(year);
    }

    const allNodes = contentRegistry.getNodes();
    const activeNode = allNodes.find((n) => n.id === selectedNodeId);
    const activeEraId = activeNode?.eraId;

    const activeContinuityArc = continuityMode
      ? contentRegistry.getContinuityArcs().find((a) => a.id === continuityArcId) ??
        contentRegistry.getContinuityArcs()[0]
      : undefined;
    const continuitySet = new Set(activeContinuityArc?.nodeIds ?? []);

    for (const m of this.markers) {
      const isSelected = m.node.id === selectedNodeId;
      const isPartner = Boolean(syncLock && activeNode?.syncPartnerId === m.node.id);
      const isInContinuity = continuityMode && continuitySet.has(m.node.id);
      const isSameEra = activeEraId ? m.node.eraId === activeEraId : Math.abs(m.node.year - year) < 600;
      const matchesSubject = subjectFilter === 'all' || (m.node.subjects ?? []).includes(subjectFilter);
      const matchesTheme = themeFilter === 'all' || (m.node.themes ?? []).includes(themeFilter);
      const filterActive = subjectFilter !== 'all' || themeFilter !== 'all';

      m.group.visible =
        isSelected ||
        isPartner ||
        isInContinuity ||
        (filterActive ? matchesSubject && matchesTheme : isSameEra);

      const pinColor = highContrast
        ? m.node.track === 'japan'
          ? 0xffb000
          : 0x38bdf8
        : m.node.track === 'japan'
          ? 0xf3e5ab
          : 0x00f0ff;
      (m.coreMesh.material as THREE.MeshBasicMaterial).color.setHex(pinColor);
      (m.ringMesh.material as THREE.MeshBasicMaterial).color.setHex(pinColor);

      const baseScale = isSelected
        ? 1.6
        : isInContinuity
          ? 1.35
          : isPartner
            ? 1.35
            : 0.85;
      m.group.userData.baseScale = baseScale;
      m.group.scale.setScalar(baseScale);
    }

    this.rebuildHeatmapOverlay(Boolean(opts.heatmapEnabled), opts.eraHeatmapMetrics);

    this.rebuildArcs({
      year,
      selectedNodeId,
      syncLock,
      continuityMode,
      continuityArcId,
      bridgeNodeId,
      highContrast,
    });
  }

  private clearHeatmapOverlay(): void {
    for (const r of this.heatmapRipples) {
      r.mesh.geometry.dispose();
      (r.mesh.material as THREE.Material).dispose();
      this.heatmapGroup.remove(r.mesh);
    }
    this.heatmapRipples = [];
    for (const obj of this.heatmapObjects) {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        (obj.material as THREE.Material).dispose();
      }
      this.heatmapGroup.remove(obj);
    }
    this.heatmapObjects = [];
  }

  private rebuildHeatmapOverlay(
    enabled: boolean,
    eraMetrics?: Record<string, GlobeHeatmapMetric>
  ): void {
    const sig = enabled
      ? JSON.stringify(eraMetrics ?? {})
      : 'off';
    if (sig === this.lastHeatmapSignature) return;
    this.lastHeatmapSignature = sig;
    this.clearHeatmapOverlay();

    if (!enabled || !eraMetrics) return;

    const allNodes = contentRegistry.getNodes();
    let idx = 0;
    for (const node of allNodes) {
      const m = eraMetrics[node.eraId];
      if (!m || m.severity === 'strong') continue;
      const colorHex = m.severity === 'critical' ? 0xff3b5c : 0xf59e0b;
      const pos = latLonToVec3(node.lat, node.lon, GLOBE_RADIUS * 1.032);

      // Soft glowing heat disc on the globe surface
      const discGeo = new THREE.CircleGeometry(m.severity === 'critical' ? 0.2 : 0.14, 24);
      const discMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: m.severity === 'critical' ? 0.36 : 0.24,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const disc = new THREE.Mesh(discGeo, discMat);
      disc.position.copy(pos);
      disc.lookAt(pos.clone().multiplyScalar(2));
      this.heatmapGroup.add(disc);
      this.heatmapObjects.push(disc);

      // Pulsing heat ring
      const ringGeo = new THREE.RingGeometry(0.09, 0.135, 28);
      const ringMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(pos);
      ring.lookAt(pos.clone().multiplyScalar(2));
      this.heatmapGroup.add(ring);
      this.heatmapRipples.push({
        mesh: ring,
        phase: (idx * 0.17) % 1,
        speed: m.severity === 'critical' ? 0.65 : 0.42,
        maxScale: m.severity === 'critical' ? 3.2 : 2.3,
      });
      idx += 1;
    }
  }

  private drawBordersCanvas(year: number): void {
    const ctx = this.borderCtx;
    const w = this.borderCanvas.width;
    const h = this.borderCanvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    if (year >= -200 && year <= 1450) {
      this.drawGeoPolyline(
        ctx,
        w,
        h,
        [
          [35.0, 135.7],
          [34.3, 108.9],
          [39.6, 66.9],
          [33.3, 44.4],
          [41.9, 12.5],
        ],
        'rgba(243, 229, 171, 0.45)'
      );
    } else if (year > 1450 && year <= 1868) {
      this.drawGeoPolyline(
        ctx,
        w,
        h,
        [
          [38.7, -9.1],
          [-33.9, 18.4],
          [15.3, 73.8],
          [22.2, 113.5],
          [32.7, 129.8],
        ],
        'rgba(0, 240, 255, 0.45)'
      );
    } else if (year > 1868) {
      this.drawGeoPolyline(
        ctx,
        w,
        h,
        [
          [35.7, 139.7],
          [37.7, -122.4],
          [40.7, -74.0],
          [51.5, -0.1],
        ],
        'rgba(0, 240, 255, 0.42)'
      );
    }
    ctx.restore();

    for (const reg of contentRegistry.getGeopoliticalRegions()) {
      const span = Math.max(80, reg.endYear - reg.startYear);
      const margin = Math.min(250, span * 0.2);
      if (year < reg.startYear - margin || year > reg.endYear + margin) continue;

      let alpha = 1;
      if (year < reg.startYear) {
        alpha = 1 - (reg.startYear - year) / margin;
      } else if (year > reg.endYear) {
        alpha = 1 - (year - reg.endYear) / margin;
      }
      alpha = THREE.MathUtils.clamp(alpha, 0, 1);
      if (alpha <= 0.02) continue;

      const lifeT = THREE.MathUtils.clamp((year - reg.startYear) / span, 0, 1);
      const expansion = 0.72 + Math.sin(lifeT * Math.PI) * 0.35;
      const rx = (reg.radiusDeg / 360) * w * expansion;
      const ry = (reg.radiusDeg / 180) * h * expansion * 0.72;
      const cx = ((reg.lon + 180) / 360) * w;
      const cy = ((90 - reg.lat) / 180) * h;

      ctx.save();
      ctx.globalAlpha = alpha;

      const hcFill =
        reg.track === 'japan' ? 'rgba(255, 176, 0, 0.34)' : 'rgba(56, 189, 248, 0.32)';
      const hcStroke = reg.track === 'japan' ? '#FFB000' : '#38BDF8';
      const fillCol = this.highContrastMode ? hcFill : reg.color;
      const strokeCol = this.highContrastMode ? hcStroke : reg.strokeColor;

      const grad = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
      grad.addColorStop(0, fillCol);
      grad.addColorStop(0.75, fillCol);
      grad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.lineWidth = this.highContrastMode ? 3.8 : 2.4;
      ctx.strokeStyle = strokeCol;
      ctx.setLineDash(reg.track === 'japan' ? [] : [10, 6]);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.font = '700 18px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = this.highContrastMode ? 'rgba(4, 8, 18, 0.94)' : 'rgba(7, 13, 31, 0.78)';
      const textW = ctx.measureText(reg.name).width + 18;
      ctx.fillRect(cx - textW / 2, cy - 13, textW, 24);
      ctx.fillStyle = this.highContrastMode
        ? reg.track === 'japan'
          ? '#FFD166'
          : '#7DD3FC'
        : reg.track === 'japan'
          ? '#F3E5AB'
          : '#7CF7FF';
      ctx.fillText(reg.name, cx, cy + 5);

      ctx.restore();
    }

    this.borderTexture.needsUpdate = true;
  }

  private drawGeoPolyline(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    coords: Array<[number, number]>,
    stroke: string
  ): void {
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    coords.forEach(([lat, lon], idx) => {
      const x = ((lon + 180) / 360) * w;
      const y = ((90 - lat) / 180) * h;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  private addArcSegment(
    latA: number,
    lonA: number,
    latB: number,
    lonB: number,
    colorHex: number,
    radius = 0.018,
    phaseOffset = 0,
    speed = 0.45
  ): void {
    const pA = latLonToVec3(latA, lonA, GLOBE_RADIUS * 1.02);
    const pB = latLonToVec3(latB, lonB, GLOBE_RADIUS * 1.02);
    const dist = pA.distanceTo(pB);
    const mid = pA.clone().add(pB).multiplyScalar(0.5);
    if (mid.lengthSq() < 0.01) {
      mid.set(0, 1, 0);
    }
    mid.normalize().multiplyScalar(GLOBE_RADIUS + 0.42 + dist * 0.28);

    const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
    const tubeGeo = new THREE.TubeGeometry(curve, 48, radius, 8, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
    });
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    this.arcGroup.add(tube);

    const pulseGeo = new THREE.SphereGeometry(radius * 2.9, 12, 12);
    const pulseMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    });
    const pulse = new THREE.Mesh(pulseGeo, pulseMat);
    this.arcGroup.add(pulse);

    this.activeArcs.push({ tube, pulse, curve, phase: phaseOffset % 1, speed });
  }

  private rebuildArcs(opts: GlobeViewOptions): void {
    for (const arc of this.activeArcs) {
      arc.tube.geometry.dispose();
      (arc.tube.material as THREE.Material).dispose();
      arc.pulse.geometry.dispose();
      (arc.pulse.material as THREE.Material).dispose();
      this.arcGroup.remove(arc.tube);
      this.arcGroup.remove(arc.pulse);
    }
    this.activeArcs = [];

    const allNodes = contentRegistry.getNodes();

    // 1. Continuity Mode multi-chapter luminous arcs
    if (opts.continuityMode) {
      const arcDef =
        contentRegistry.getContinuityArcs().find((a) => a.id === opts.continuityArcId) ??
        contentRegistry.getContinuityArcs()[0];
      if (arcDef) {
        const arcColor = new THREE.Color(arcDef.color).getHex();
        const chainNodes = arcDef.nodeIds
          .map((id) => allNodes.find((n) => n.id === id))
          .filter((n): n is HistoricalNode => Boolean(n));
        for (let i = 0; i < chainNodes.length - 1; i++) {
          const a = chainNodes[i];
          const b = chainNodes[i + 1];
          // Skip zero-distance segments (e.g. same city across eras) by adding slight arc loft
          if (Math.hypot(a.lat - b.lat, a.lon - b.lon) < 1.5) {
            this.addArcSegment(a.lat, a.lon, b.lat + 2.5, b.lon + 2.5, arcColor, 0.016, i * 0.17, 0.52);
          } else {
            this.addArcSegment(a.lat, a.lon, b.lat, b.lon, arcColor, 0.02, i * 0.17, 0.52);
          }
        }
      }
    }

    // 2. Explicit Global-Local Bridge highlight arc
    if (opts.bridgeNodeId) {
      const bNode = allNodes.find((n) => n.id === opts.bridgeNodeId);
      if (bNode?.globalLocalBridge) {
        this.addArcSegment(
          bNode.lat,
          bNode.lon,
          bNode.globalLocalBridge.targetLat,
          bNode.globalLocalBridge.targetLon,
          0xf3e5ab,
          0.025,
          0.1,
          0.6
        );
      }
    }

    // 3. Sync-Lock parallel pair arc
    if (opts.syncLock) {
      const selected = allNodes.find((n) => n.id === opts.selectedNodeId);
      let pair: [HistoricalNode, HistoricalNode] | null = null;
      if (selected?.syncPartnerId) {
        const partner = allNodes.find((n) => n.id === selected.syncPartnerId);
        if (partner) pair = [selected, partner];
      } else {
        const jpNodes = allNodes.filter((n) => n.track === 'japan' && n.syncPartnerId);
        let best: HistoricalNode | null = null;
        let bestDist = Infinity;
        for (const n of jpNodes) {
          const d = Math.abs(n.year - opts.year);
          if (d < bestDist) {
            bestDist = d;
            best = n;
          }
        }
        if (best?.syncPartnerId) {
          const partner = allNodes.find((n) => n.id === best!.syncPartnerId);
          if (partner) pair = [best, partner];
        }
      }
      if (pair) {
        this.addArcSegment(pair[0].lat, pair[0].lon, pair[1].lat, pair[1].lon, 0x00f0ff, 0.018, 0, 0.45);
      }
    }
  }

  public focusOnBridge(node: HistoricalNode): void {
    if (!node.globalLocalBridge) return;
    const pA = latLonToVec3(node.lat, node.lon, 1).normalize();
    const pB = latLonToVec3(node.globalLocalBridge.targetLat, node.globalLocalBridge.targetLon, 1).normalize();
    const mid = pA.clone().add(pB);
    const targetVec = mid.lengthSq() > 0.05 ? mid.normalize() : pA;

    this.camStartDir.copy(this.camera.position).normalize();
    this.camTargetDir.copy(targetVec);
    this.camStartDist = this.camera.position.length();
    this.camTargetDist = 5.9;
    this.camTweenProgress = 0;
    this.camTweenActive = true;
    this.autoRotateIdle = false;
  }

  public triggerTimeJump(node: HistoricalNode, syncLock: boolean): void {
    const posAttr = this.burstPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const count = arr.length / 3;

    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = GLOBE_RADIUS * 1.05;
      const nx = Math.sin(phi) * Math.cos(theta);
      const ny = Math.cos(phi);
      const nz = Math.sin(phi) * Math.sin(theta);

      arr[i * 3] = nx * r;
      arr[i * 3 + 1] = ny * r;
      arr[i * 3 + 2] = nz * r;

      const speed = 1.2 + Math.random() * 1.8;
      this.burstVelocities[i * 3] = nx * speed;
      this.burstVelocities[i * 3 + 1] = ny * speed;
      this.burstVelocities[i * 3 + 2] = nz * speed;
    }
    posAttr.needsUpdate = true;
    this.burstAlpha = 1.0;

    let targetVec = latLonToVec3(node.lat, node.lon, 1).normalize();
    let targetDist = 4.9;

    if (syncLock && node.syncPartnerId) {
      const partner = contentRegistry.getNodeById(node.syncPartnerId);
      if (partner) {
        const pVec = latLonToVec3(partner.lat, partner.lon, 1).normalize();
        const mid = targetVec.clone().add(pVec);
        if (mid.lengthSq() > 0.05) {
          targetVec = mid.normalize();
          targetDist = 5.7;
        }
      }
    }

    this.camStartDir.copy(this.camera.position).normalize();
    this.camTargetDir.copy(targetVec);
    this.camStartDist = this.camera.position.length();
    this.camTargetDist = targetDist;
    this.camTweenProgress = 0;
    this.camTweenActive = true;
    this.autoRotateIdle = false;
  }

  public zoomBy(delta: number): void {
    const dir = this.camera.position.clone().normalize();
    const nextDist = THREE.MathUtils.clamp(this.camera.position.length() + delta, 3.2, 8.8);
    this.camera.position.copy(dir.multiplyScalar(nextDist));
  }

  public focusLatLon(lat: number, lon: number, dist = 5.4): void {
    const targetVec = latLonToVec3(lat, lon, 1).normalize();
    this.camStartDir.copy(this.camera.position).normalize();
    this.camTargetDir.copy(targetVec);
    this.camStartDist = this.camera.position.length();
    this.camTargetDist = dist;
    this.camTweenProgress = 0;
    this.camTweenActive = true;
    this.autoRotateIdle = false;
  }

  public clearSpecialOverlays(): void {
    this.dominoState.active = false;
    for (const arc of this.fxArcs) {
      arc.tube.geometry.dispose();
      (arc.tube.material as THREE.Material).dispose();
      arc.pulse.geometry.dispose();
      (arc.pulse.material as THREE.Material).dispose();
      this.fxGroup.remove(arc.tube);
      this.fxGroup.remove(arc.pulse);
    }
    this.fxArcs = [];

    for (const r of this.fxRipples) {
      r.mesh.geometry.dispose();
      (r.mesh.material as THREE.Material).dispose();
      this.fxGroup.remove(r.mesh);
    }
    this.fxRipples = [];

    for (const obj of this.fxObjects) {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        (obj.material as THREE.Material).dispose();
      }
      this.fxGroup.remove(obj);
    }
    this.fxObjects = [];
  }

  private addFxArc(
    latA: number,
    lonA: number,
    latB: number,
    lonB: number,
    colorHex: number,
    radius = 0.024,
    phaseOffset = 0,
    speed = 0.72
  ): void {
    const pA = latLonToVec3(latA, lonA, GLOBE_RADIUS * 1.024);
    const pB = latLonToVec3(latB, lonB, GLOBE_RADIUS * 1.024);
    const dist = pA.distanceTo(pB);
    const mid = pA.clone().add(pB).multiplyScalar(0.5);
    if (mid.lengthSq() < 0.01) mid.set(0, 1, 0);
    mid.normalize().multiplyScalar(GLOBE_RADIUS + 0.45 + dist * 0.3);

    const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
    const tubeGeo = new THREE.TubeGeometry(curve, 48, radius, 8, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
    });
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    this.fxGroup.add(tube);

    const pulseGeo = new THREE.SphereGeometry(radius * 2.8, 12, 12);
    const pulseMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
    });
    const pulse = new THREE.Mesh(pulseGeo, pulseMat);
    this.fxGroup.add(pulse);

    this.fxArcs.push({ tube, pulse, curve, phase: phaseOffset % 1, speed });
  }

  private addFxRippleRing(
    lat: number,
    lon: number,
    colorHex: number,
    phase: number,
    speed = 0.55,
    maxScale = 4.2
  ): void {
    const pos = latLonToVec3(lat, lon, GLOBE_RADIUS * 1.028);
    const ringGeo = new THREE.RingGeometry(0.08, 0.125, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(ringGeo, ringMat);
    mesh.position.copy(pos);
    mesh.lookAt(pos.clone().multiplyScalar(2));
    this.fxGroup.add(mesh);
    this.fxRipples.push({ mesh, phase, speed, maxScale });
  }

  private addFxBeacon(lat: number, lon: number, colorHex: number, size = 0.075): void {
    const pos = latLonToVec3(lat, lon, GLOBE_RADIUS * 1.028);
    const geo = new THREE.SphereGeometry(size, 16, 16);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    this.fxGroup.add(mesh);
    this.fxObjects.push(mesh);
  }

  /**
   * 2. Domino Effect 3D Visual Simulation:
   * Sequentially fires glowing energy arcs & expanding pulse rings across the globe.
   */
  public triggerDominoChain(waypoints: DominoWaypoint[]): void {
    this.clearSpecialOverlays();
    if (waypoints.length === 0) return;

    this.dominoState = {
      active: true,
      waypoints,
      elapsed: 0,
      stepInterval: 0.52,
      revealedSteps: 0,
    };

    // Immediately light up the first waypoint & focus camera on the chain midpoint
    const first = waypoints[0];
    this.addFxBeacon(first.lat, first.lon, first.colorHex, 0.085);
    this.addFxRippleRing(first.lat, first.lon, first.colorHex, 0, 0.85, 3.6);
    this.dominoState.revealedSteps = 1;

    // Trigger celebratory particle burst
    this.burstAlpha = 0.85;
    const avgLat = waypoints.reduce((s, w) => s + w.lat, 0) / waypoints.length;
    const avgLon = waypoints.reduce((s, w) => s + w.lon, 0) / waypoints.length;
    this.focusLatLon(avgLat, avgLon, 5.85);
  }

  /**
   * 9. Visual Ripple Map (3D Globe):
   * Radiates concentric shockwave rings from an epicenter and arcs to affected regions.
   */
  public setRippleMap(config: RippleMapVisualConfig | null): void {
    this.clearSpecialOverlays();
    if (!config) return;

    this.addFxBeacon(config.epicenterLat, config.epicenterLon, config.colorHex, 0.095);
    // 3 staggered concentric shockwave rings around epicenter
    for (let i = 0; i < 3; i++) {
      this.addFxRippleRing(
        config.epicenterLat,
        config.epicenterLon,
        config.colorHex,
        i * 0.33,
        0.48,
        5.5
      );
    }

    const activeCount = Math.min(config.activeStep, config.waves.length);
    for (let i = 0; i < activeCount; i++) {
      const w = config.waves[i];
      this.addFxArc(
        config.epicenterLat,
        config.epicenterLon,
        w.lat,
        w.lon,
        w.colorHex,
        0.022,
        i * 0.22,
        0.62
      );
      this.addFxBeacon(w.lat, w.lon, w.colorHex, 0.072);
      this.addFxRippleRing(w.lat, w.lon, w.colorHex, (i * 0.25) % 1, 0.65, 3.2);
    }

    this.focusLatLon(config.epicenterLat, config.epicenterLon, 6.1);
  }

  /**
   * 6. Simultaneous Crisis Manager 3D Capitals Spotlight:
   * Highlights the 4 crisis capitals and diplomatic links between them.
   */
  public setCrisisCapitals(capitals: CrisisCapitalVisual[] | null): void {
    this.clearSpecialOverlays();
    if (!capitals || capitals.length === 0) return;

    for (let i = 0; i < capitals.length; i++) {
      const c = capitals[i];
      const hotColor = c.tension >= 70 ? 0xff4d6d : c.colorHex;
      this.addFxBeacon(c.lat, c.lon, hotColor, 0.078);
      this.addFxRippleRing(c.lat, c.lon, hotColor, i * 0.25, 0.45 + c.tension * 0.005, 3.0);
      if (i > 0) {
        this.addFxArc(capitals[0].lat, capitals[0].lon, c.lat, c.lon, hotColor, 0.015, i * 0.2, 0.45);
      }
    }
    this.focusLatLon(capitals[0].lat, capitals[0].lon, 6.0);
  }

  /**
   * Exam Arena — Diplomatic Treaty Clause Reconstruction 3D Map Consequences:
   * Highlights treaty capitals, treaty ports, and territorial/diplomatic arcs on the 3D globe.
   */
  public setTreatyOverlay(config: TreatyGlobeOverlay | null): void {
    this.clearSpecialOverlays();
    if (!config) return;

    config.beacons.forEach((b, idx) => {
      this.addFxBeacon(b.lat, b.lon, b.colorHex, b.size ?? 0.082);
      this.addFxRippleRing(b.lat, b.lon, b.colorHex, (idx * 0.23) % 1, 0.58, 3.6);
    });

    config.arcs.forEach((a, idx) => {
      this.addFxArc(a.latA, a.lonA, a.latB, a.lonB, a.colorHex, 0.022, (idx * 0.19) % 1, 0.65);
    });

    this.burstAlpha = 0.72;
    this.focusLatLon(config.focusLat, config.focusLon, config.focusDist ?? 5.5);
  }

  public step(dt: number): void {
    const clampedDt = Math.min(dt, 0.05);
    this.elapsed += clampedDt;

    this.ringOuter.rotation.z += clampedDt * 0.06;
    this.ringInner.rotation.y -= clampedDt * 0.09;

    if (this.autoRotateIdle) {
      const angle = clampedDt * 0.08;
      const x = this.camera.position.x;
      const z = this.camera.position.z;
      this.camera.position.x = x * Math.cos(angle) - z * Math.sin(angle);
      this.camera.position.z = x * Math.sin(angle) + z * Math.cos(angle);
    }

    if (this.camTweenActive) {
      this.camTweenProgress = Math.min(1, this.camTweenProgress + clampedDt * 1.45);
      const ease = 1 - Math.pow(1 - this.camTweenProgress, 3);
      const dir = this.camStartDir.clone().lerp(this.camTargetDir, ease).normalize();
      const dist = THREE.MathUtils.lerp(this.camStartDist, this.camTargetDist, ease);
      this.camera.position.copy(dir.multiplyScalar(dist));
      if (this.camTweenProgress >= 1) {
        this.camTweenActive = false;
      }
    }

    for (let i = 0; i < this.markers.length; i++) {
      const m = this.markers[i];
      if (!m.group.visible) continue;
      const isHovered = m.node.id === this.hoveredNodeId;
      const baseScale = (m.group.userData.baseScale as number | undefined) ?? 1.0;
      const targetScale = isHovered ? baseScale * 1.32 : baseScale;
      const curScale = m.group.scale.x;
      m.group.scale.setScalar(curScale + (targetScale - curScale) * Math.min(1, clampedDt * 14));
      const pulse = 1 + Math.sin(this.elapsed * (isHovered ? 6.0 : 3.4) + i) * (isHovered ? 0.24 : 0.16);
      m.ringMesh.scale.setScalar(pulse);
    }

    for (const arc of this.activeArcs) {
      arc.phase = (arc.phase + clampedDt * arc.speed) % 1;
      const pos = arc.curve.getPoint(arc.phase);
      arc.pulse.position.copy(pos);
    }

    // Step Domino Effect sequential revelation
    if (this.dominoState.active) {
      this.dominoState.elapsed += clampedDt;
      const targetSteps = Math.min(
        this.dominoState.waypoints.length,
        1 + Math.floor(this.dominoState.elapsed / this.dominoState.stepInterval)
      );
      while (this.dominoState.revealedSteps < targetSteps) {
        const idx = this.dominoState.revealedSteps;
        const prev = this.dominoState.waypoints[idx - 1];
        const curr = this.dominoState.waypoints[idx];
        this.addFxArc(prev.lat, prev.lon, curr.lat, curr.lon, curr.colorHex, 0.025, 0, 0.85);
        this.addFxBeacon(curr.lat, curr.lon, curr.colorHex, 0.088);
        this.addFxRippleRing(curr.lat, curr.lon, curr.colorHex, 0, 0.85, 3.8);
        this.dominoState.revealedSteps += 1;
      }
      if (this.dominoState.revealedSteps >= this.dominoState.waypoints.length) {
        this.dominoState.active = false;
      }
    }

    for (const arc of this.fxArcs) {
      arc.phase = (arc.phase + clampedDt * arc.speed) % 1;
      arc.pulse.position.copy(arc.curve.getPoint(arc.phase));
    }

    for (const r of this.fxRipples) {
      r.phase = (r.phase + clampedDt * r.speed) % 1;
      const s = 0.65 + r.phase * r.maxScale;
      r.mesh.scale.setScalar(s);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - r.phase) * 0.88;
    }

    for (const r of this.heatmapRipples) {
      r.phase = (r.phase + clampedDt * r.speed) % 1;
      const s = 0.7 + r.phase * r.maxScale;
      r.mesh.scale.setScalar(s);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - r.phase) * 0.78;
    }

    if (this.burstAlpha > 0) {
      this.burstAlpha = Math.max(0, this.burstAlpha - clampedDt * 1.15);
      const posAttr = this.burstPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length; i++) {
        arr[i] += this.burstVelocities[i] * clampedDt;
      }
      posAttr.needsUpdate = true;
      (this.burstPoints.material as THREE.PointsMaterial).opacity = this.burstAlpha * 0.85;
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - clampedDt);
      const decay = this.shakeTimer / 0.36;
      const amp = this.shakeIntensity * decay;
      this.globeGroup.position.set(
        Math.sin(this.elapsed * 58) * amp,
        Math.cos(this.elapsed * 47) * amp * 0.8,
        0
      );
      if (this.shakeTimer === 0) {
        this.globeGroup.position.set(0, 0, 0);
      }
    }

    this.controls.update();
  }

  public render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  public resize(): void {
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  public dispose(): void {
    window.removeEventListener('resize', this.resizeHandler);
    this.clearSpecialOverlays();
    this.borderTexture.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    this.canvas.remove();
  }
}
