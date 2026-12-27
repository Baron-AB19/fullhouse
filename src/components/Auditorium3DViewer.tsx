import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { formatMoney } from '../data/mockData';
import type { AuditoriumLayout, Movie, SeatConfig } from '../types';

export type CameraPreset = 'orbit' | 'pov' | 'balcony' | 'front' | 'sweet';

interface Auditorium3DViewerProps {
  layout: AuditoriumLayout;
  movie: Movie;
  theatreName: string;
  currentCity: string;
  selectedSeats: string[];
  previewSeatId: string;
  onPreviewSeat: (seatId: string) => void;
  onToggleSeat: (seat: SeatConfig) => void;
}

interface PlacedSeat {
  seat: SeatConfig;
  index: number;
  x: number;
  y: number; // floor height under seat
  z: number;
  eyeX: number;
  eyeY: number;
  eyeZ: number;
  distMeters: number;
  horizDeg: number;
  vertDeg: number;
  verdict: 'Sweet Spot' | 'Great View' | 'Neck Tilt Up' | 'Side Angle';
  isRecliner: boolean;
}

// Pre-allocated math helpers outside render/frame loop (zero GC)
const _vec3 = new THREE.Vector3();
const _targetVec = new THREE.Vector3();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _euler = new THREE.Euler();
const _color = new THREE.Color();

function createCarpetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#141118';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      const n = ((x * 37 + y * 17) % 19) / 19;
      ctx.fillStyle = n > 0.55 ? '#1c1721' : '#100d14';
      ctx.fillRect(x, y, 7, 7);
    }
  }
  ctx.strokeStyle = 'rgba(212,175,55,0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createScreenTexture(title: string, format: string, theatreName: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 460;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(512, 220, 40, 512, 230, 560);
  grad.addColorStop(0, '#5a1322');
  grad.addColorStop(0.45, '#190f19');
  grad.addColorStop(1, '#09090e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 460);

  // Subtle widescreen cinema bars
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, 1024, 34);
  ctx.fillRect(0, 426, 1024, 34);

  // Fine gold frame accent inside screen
  ctx.strokeStyle = 'rgba(212,175,55,0.32)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 48, 976, 364);

  // Glow orb
  const orb = ctx.createRadialGradient(512, 200, 12, 512, 200, 190);
  orb.addColorStop(0, 'rgba(220, 38, 56, 0.55)');
  orb.addColorStop(0.6, 'rgba(212, 175, 55, 0.12)');
  orb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb;
  ctx.fillRect(0, 0, 1024, 460);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#D4AF37';
  ctx.font = '600 18px sans-serif';
  ctx.fillText(theatreName.toUpperCase(), 512, 148);

  ctx.fillStyle = '#F5F2F8';
  ctx.font = '700 58px Georgia, serif';
  ctx.fillText(title.toUpperCase().slice(0, 26), 512, 232);

  ctx.fillStyle = '#D4AF37';
  ctx.font = '600 21px sans-serif';
  ctx.fillText(format.toUpperCase(), 512, 286);

  ctx.fillStyle = 'rgba(228,225,234,0.6)';
  ctx.font = '500 15px sans-serif';
  ctx.fillText('DRAG TO LOOK AROUND · CLICK ANY SEAT TO INSPECT VIEW', 512, 362);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createExitSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 48;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#072a17';
  ctx.fillRect(0, 0, 128, 48);
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 44);
  ctx.fillStyle = '#6ee7b7';
  ctx.font = '700 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', 64, 25);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function computeSeatGeometry(layout: AuditoriumLayout) {
  const allRows = layout.tiers.flatMap((t) => t.rows);
  const numRows = allRows.length;
  const isBig = layout.size === 'big';
  const isMedium = layout.size === 'medium';
  const isTiny = layout.size === 'tiny';

  const seatPitchX = isBig ? 0.78 : isMedium ? 0.84 : isTiny ? 1.15 : 0.92;
  const aisleGap = isBig ? 0.95 : isMedium ? 0.88 : 0.8;
  const rowPitchZ = isBig ? 1.18 : isMedium ? 1.24 : isTiny ? 1.42 : 1.3;
  const baseRiseY = isBig ? 0.34 : isMedium ? 0.36 : 0.34;
  const frontSetback = isBig ? 6.2 : isMedium ? 5.6 : isTiny ? 4.4 : 5.0;

  let maxSpanX = 0;
  allRows.forEach((r) => {
    const span = (r.seats - 1) * seatPitchX + r.aislesAfter.length * aisleGap;
    if (span > maxSpanX) maxSpanX = span;
  });

  const hallWidth = maxSpanX + (isBig ? 4.4 : 3.6);
  const hallDepth = frontSetback + numRows * rowPitchZ + 3.2;
  const screenWidth = Math.min(hallWidth - 1.6, isBig ? 22.5 : isMedium ? 18.2 : isTiny ? 10.6 : 13.8);
  const screenHeight = Math.min(isBig ? 10.2 : isMedium ? 8.2 : isTiny ? 4.9 : 6.4, screenWidth * 0.44);
  const screenZ = -(frontSetback);
  const screenCenterY = isBig ? 5.4 : isMedium ? 4.4 : isTiny ? 2.9 : 3.6;

  // Front row (last item in allRows) sits at z = 0; back row rises behind it
  const seatById = new Map<string, SeatConfig>();
  layout.seats.forEach((s) => seatById.set(s.id, s));

  const rowSpecsMeta: {
    row: string;
    z: number;
    yFloor: number;
    aisleXs: number[];
    isRecliner: boolean;
  }[] = [];

  const placedSeats: PlacedSeat[] = [];
  let idx = 0;

  for (let rFromBack = 0; rFromBack < numRows; rFromBack++) {
    const rowSpec = allRows[rFromBack];
    const rFromFront = numRows - 1 - rFromBack;
    const isRecliner = rowSpec.tier === 'royal';
    const yFloor = Number((rFromFront * baseRiseY + (isRecliner ? 0.25 : 0)).toFixed(3));
    const z = Number((rFromFront * rowPitchZ).toFixed(3));

    const totalRowWidth = (rowSpec.seats - 1) * seatPitchX + rowSpec.aislesAfter.length * aisleGap;
    let cursorX = -totalRowWidth / 2;
    const aisleXs: number[] = [];

    for (let num = 1; num <= rowSpec.seats; num++) {
      const seat = seatById.get(`${rowSpec.row}${num}`);
      if (seat) {
        const x = cursorX;
        const eyeX = x;
        const eyeY = yFloor + (isRecliner ? 1.24 : 1.18);
        const eyeZ = z - 0.06;

        const dx = 0 - eyeX;
        const dy = screenCenterY - eyeY;
        const dz = screenZ - eyeZ;
        const distMeters = Number(Math.sqrt(dx * dx + dy * dy + dz * dz).toFixed(1));
        const horizDeg = Math.round(Math.abs(THREE.MathUtils.radToDeg(Math.atan2(dx, Math.abs(dz)))));
        const vertDeg = Math.round(THREE.MathUtils.radToDeg(Math.atan2(dy, Math.abs(dz))));

        let verdict: PlacedSeat['verdict'] = 'Great View';
        if (seat.row === layout.sweetSpotRow && horizDeg <= 14) verdict = 'Sweet Spot';
        else if (vertDeg > 24) verdict = 'Neck Tilt Up';
        else if (horizDeg > 24) verdict = 'Side Angle';

        placedSeats.push({
          seat,
          index: idx++,
          x,
          y: yFloor,
          z,
          eyeX,
          eyeY,
          eyeZ,
          distMeters,
          horizDeg,
          vertDeg,
          verdict,
          isRecliner,
        });
      }

      if (rowSpec.aislesAfter.includes(num)) {
        aisleXs.push(cursorX + (seatPitchX + aisleGap) / 2);
        cursorX += seatPitchX + aisleGap;
      } else {
        cursorX += seatPitchX;
      }
    }

    rowSpecsMeta.push({
      row: rowSpec.row,
      z,
      yFloor,
      aisleXs,
      isRecliner,
    });
  }

  const maxYFloor = rowSpecsMeta.length > 0 ? rowSpecsMeta[0].yFloor : 3;
  const maxZ = rowSpecsMeta.length > 0 ? rowSpecsMeta[0].z : 10;
  const hallHeight = Math.max(screenCenterY + screenHeight / 2 + 2.2, maxYFloor + 4.4);

  return {
    placedSeats,
    rowSpecsMeta,
    hallWidth,
    hallDepth,
    hallHeight,
    maxYFloor,
    maxZ,
    screenWidth,
    screenHeight,
    screenZ,
    screenCenterY,
    seatPitchX,
    rowPitchZ,
    baseRiseY,
    frontSetback,
  };
}

function getSeatColor(
  seat: SeatConfig,
  isSelected: boolean,
  isPreviewed: boolean,
  target: THREE.Color
) {
  if (isPreviewed) {
    target.setHex(0xf2ca52); // Bright gold preview focus
  } else if (isSelected) {
    target.setHex(0xd91a38); // Cinema red selected
  } else if (seat.status === 'sold') {
    target.setHex(0x26262e);
  } else if (seat.status === 'held') {
    target.setHex(0xd97706);
  } else if (seat.status === 'maintenance') {
    target.setHex(0x6b5b2a);
  } else if (seat.accessible) {
    target.setHex(0x3b82f6);
  } else if (seat.tier === 'royal') {
    target.setHex(0x9a7b24);
  } else if (seat.tier === 'prime') {
    target.setHex(0x1f8050);
  } else if (seat.tier === 'executive') {
    target.setHex(0x5b3545);
  } else {
    target.setHex(0x41323b);
  }
}

export const Auditorium3DViewer: React.FC<Auditorium3DViewerProps> = ({
  layout,
  movie,
  theatreName,
  currentCity,
  selectedSeats,
  previewSeatId,
  onPreviewSeat,
  onToggleSeat,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('orbit');
  const [dockOpen, setDockOpen] = useState(true);
  const [hoveredSeatId, setHoveredSeatId] = useState<string | null>(null);

  const geoData = useMemo(() => computeSeatGeometry(layout), [layout]);
  const allRowsOrdered = useMemo(
    () => layout.tiers.flatMap((t) => t.rows.map((r) => r.row)),
    [layout]
  );

  const previewPlaced = useMemo(
    () => geoData.placedSeats.find((p) => p.seat.id === previewSeatId) || geoData.placedSeats[0],
    [geoData.placedSeats, previewSeatId]
  );

  const currentRowSeats = useMemo(
    () => geoData.placedSeats.filter((p) => p.seat.row === previewPlaced.seat.row),
    [geoData.placedSeats, previewPlaced.seat.row]
  );

  // Refs synced to latest React props so Three.js scene never tears down on seat clicks
  const selectedRef = useRef<string[]>(selectedSeats);
  const previewIdRef = useRef<string>(previewPlaced.seat.id);
  const presetRef = useRef<CameraPreset>(cameraPreset);
  const placedRef = useRef<PlacedSeat[]>(geoData.placedSeats);
  const onPreviewRef = useRef(onPreviewSeat);
  const onToggleRef = useRef(onToggleSeat);
  const triggerCameraGoalRef = useRef<((preset: CameraPreset) => void) | null>(null);
  const refreshSeatColorsRef = useRef<(() => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  selectedRef.current = selectedSeats;
  previewIdRef.current = previewPlaced.seat.id;
  presetRef.current = cameraPreset;
  placedRef.current = geoData.placedSeats;
  onPreviewRef.current = onPreviewSeat;
  onToggleRef.current = onToggleSeat;

  // Rebuild Three.js scene only when auditorium layout size/movie/theatre changes
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 480;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07070c);
    scene.fog = new THREE.FogExp2(0x07070c, layout.size === 'big' ? 0.015 : 0.018);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      layout.size === 'big' ? 54 : 52,
      width / height,
      0.1,
      140
    );

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = 0.14;
    controls.minDistance = 4;
    controls.maxDistance = Math.max(38, geoData.maxZ + 22);

    // Lighting Rig: Warm screen/key + cool auditorium hemi + subtle amber wall sconces
    const hemiLight = new THREE.HemisphereLight(0x8899cc, 0x261a1d, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffeed6, 1.35);
    keyLight.position.set(0, geoData.hallHeight - 0.5, geoData.screenZ + 4);
    keyLight.target.position.set(0, geoData.maxYFloor * 0.5, geoData.maxZ * 0.55);
    scene.add(keyLight);
    scene.add(keyLight.target);

    const screenBounce = new THREE.PointLight(0xd9384a, 24, 34, 1.6);
    screenBounce.position.set(0, geoData.screenCenterY, geoData.screenZ + 2.6);
    scene.add(screenBounce);

    const backRimLight = new THREE.DirectionalLight(0xd4af37, 0.65);
    backRimLight.position.set(0, geoData.hallHeight, geoData.maxZ + 8);
    scene.add(backRimLight);

    // Procedural Textures
    const carpetTex = createCarpetTexture();
    carpetTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const screenTex = createScreenTexture(movie.title, movie.format, theatreName);
    screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const exitTex = createExitSignTexture();

    // Shared disposal lists
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [carpetTex, screenTex, exitTex, envTex];

    const floorMat = new THREE.MeshStandardMaterial({
      map: carpetTex,
      roughness: 0.94,
      metalness: 0.05,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x16141d,
      roughness: 0.88,
      metalness: 0.12,
    });
    const slatMat = new THREE.MeshStandardMaterial({
      color: 0x261e21,
      roughness: 0.65,
      metalness: 0.25,
    });
    const goldStripMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      emissive: 0x99731a,
      emissiveIntensity: 0.75,
      roughness: 0.35,
      metalness: 0.85,
    });
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0x0d0d13,
      roughness: 0.95,
      metalness: 0.05,
    });
    materials.push(floorMat, wallMat, slatMat, goldStripMat, ceilingMat);

    // Base auditorium front floor
    const frontFloorGeo = new THREE.BoxGeometry(geoData.hallWidth, 0.4, geoData.frontSetback + 2);
    const frontFloor = new THREE.Mesh(frontFloorGeo, floorMat);
    frontFloor.position.set(0, -0.2, -geoData.frontSetback / 2 - 0.5);
    scene.add(frontFloor);
    geometries.push(frontFloorGeo);

    // Stepped stadium risers + aisle step LED strips
    const riserGeo = new THREE.BoxGeometry(geoData.hallWidth, geoData.baseRiseY + 0.42, geoData.rowPitchZ + 0.04);
    const stripGeo = new THREE.BoxGeometry(0.62, 0.045, 0.07);
    geometries.push(riserGeo, stripGeo);

    const risersGroup = new THREE.Group();
    const totalStrips = geoData.rowSpecsMeta.reduce((acc, r) => acc + r.aisleXs.length, 0);
    const stripInst = new THREE.InstancedMesh(stripGeo, goldStripMat, Math.max(1, totalStrips));
    let stripIdx = 0;

    geoData.rowSpecsMeta.forEach((rm) => {
      const stepMesh = new THREE.Mesh(riserGeo, floorMat);
      stepMesh.position.set(0, rm.yFloor - (geoData.baseRiseY + 0.42) / 2, rm.z);
      risersGroup.add(stepMesh);

      rm.aisleXs.forEach((ax) => {
        _mat4.makeTranslation(ax, rm.yFloor + 0.02, rm.z - geoData.rowPitchZ / 2 + 0.06);
        stripInst.setMatrixAt(stripIdx++, _mat4);
      });
    });
    stripInst.count = stripIdx;
    stripInst.instanceMatrix.needsUpdate = true;
    stripInst.computeBoundingSphere();
    scene.add(risersGroup);
    scene.add(stripInst);

    // Architectural Enclosure Walls
    const wallLen = geoData.hallDepth + 2;
    const wallMidZ = geoData.maxZ / 2 - geoData.frontSetback / 2 + 0.5;
    const sideWallGeo = new THREE.BoxGeometry(0.4, geoData.hallHeight, wallLen);
    const leftWall = new THREE.Mesh(sideWallGeo, wallMat);
    leftWall.position.set(-geoData.hallWidth / 2 - 0.2, geoData.hallHeight / 2 - 0.2, wallMidZ);
    const rightWall = new THREE.Mesh(sideWallGeo, wallMat);
    rightWall.position.set(geoData.hallWidth / 2 + 0.2, geoData.hallHeight / 2 - 0.2, wallMidZ);
    scene.add(leftWall, rightWall);
    geometries.push(sideWallGeo);

    // Acoustic wall slats + warm sconce accents along left & right walls
    const slatCount = Math.floor(wallLen / 2.2);
    const slatGeo = new THREE.BoxGeometry(0.18, geoData.hallHeight - 1.2, 0.22);
    const slatInst = new THREE.InstancedMesh(slatGeo, slatMat, Math.max(1, slatCount * 2));
    const sconceGeo = new THREE.BoxGeometry(0.08, 1.15, 0.14);
    const sconceInst = new THREE.InstancedMesh(sconceGeo, goldStripMat, Math.max(1, Math.floor(slatCount / 2) * 2));
    geometries.push(slatGeo, sconceGeo);

    let slIdx = 0;
    let scIdx = 0;
    for (let i = 0; i < slatCount; i++) {
      const z = geoData.screenZ + 1.4 + i * 2.2;
      _mat4.makeTranslation(-geoData.hallWidth / 2 + 0.09, geoData.hallHeight / 2, z);
      slatInst.setMatrixAt(slIdx++, _mat4);
      _mat4.makeTranslation(geoData.hallWidth / 2 - 0.09, geoData.hallHeight / 2, z);
      slatInst.setMatrixAt(slIdx++, _mat4);

      if (i % 2 === 1 && scIdx + 1 < sconceInst.count) {
        const ySconce = 2.6 + (i / Math.max(1, slatCount)) * geoData.maxYFloor * 0.72;
        _mat4.makeTranslation(-geoData.hallWidth / 2 + 0.18, ySconce, z);
        sconceInst.setMatrixAt(scIdx++, _mat4);
        _mat4.makeTranslation(geoData.hallWidth / 2 - 0.18, ySconce, z);
        sconceInst.setMatrixAt(scIdx++, _mat4);
      }
    }
    slatInst.count = slIdx;
    slatInst.instanceMatrix.needsUpdate = true;
    slatInst.computeBoundingSphere();
    sconceInst.count = scIdx;
    sconceInst.instanceMatrix.needsUpdate = true;
    sconceInst.computeBoundingSphere();
    scene.add(slatInst, sconceInst);

    // Front screen wall, back projection wall & ceiling
    const endWallGeo = new THREE.BoxGeometry(geoData.hallWidth + 0.8, geoData.hallHeight, 0.4);
    const frontWall = new THREE.Mesh(endWallGeo, ceilingMat);
    frontWall.position.set(0, geoData.hallHeight / 2 - 0.2, geoData.screenZ - 1.2);
    const backWall = new THREE.Mesh(endWallGeo, wallMat);
    backWall.position.set(0, geoData.hallHeight / 2 - 0.2, geoData.maxZ + 2.4);
    const ceilingGeo = new THREE.BoxGeometry(geoData.hallWidth + 0.8, 0.4, wallLen);
    const ceiling = new THREE.Mesh(ceilingGeo, ceilingMat);
    ceiling.position.set(0, geoData.hallHeight, wallMidZ);
    scene.add(frontWall, backWall, ceiling);
    geometries.push(endWallGeo, ceilingGeo);

    // Projection Booth Window on back wall
    const boothGeo = new THREE.BoxGeometry(3.2, 0.7, 0.12);
    const boothMat = new THREE.MeshStandardMaterial({
      color: 0x050508,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.4,
      roughness: 0.15,
      metalness: 0.9,
    });
    const boothWindow = new THREE.Mesh(boothGeo, boothMat);
    boothWindow.position.set(0, geoData.maxYFloor + 2.6, geoData.maxZ + 2.15);
    scene.add(boothWindow);
    geometries.push(boothGeo);
    materials.push(boothMat);

    // Giant Curved Cinema Screen with Metallic Gold Trim
    const screenRadius = geoData.screenWidth * 2.2;
    const screenArc = geoData.screenWidth / screenRadius;
    const screenGeo = new THREE.CylinderGeometry(
      screenRadius,
      screenRadius,
      geoData.screenHeight,
      40,
      1,
      true,
      Math.PI - screenArc / 2,
      screenArc
    );
    screenGeo.scale(-1, 1, 1); // face inward toward seats (+Z)
    const screenMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.85,
      roughness: 0.78,
      metalness: 0.05,
      side: THREE.FrontSide,
    });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, geoData.screenCenterY, geoData.screenZ + screenRadius - 0.8);
    scene.add(screenMesh);
    geometries.push(screenGeo);
    materials.push(screenMat);

    // Curved gold screen frame border bars
    const frameGeo = new THREE.BoxGeometry(geoData.screenWidth + 0.5, 0.14, 0.2);
    const topFrame = new THREE.Mesh(frameGeo, goldStripMat);
    topFrame.position.set(0, geoData.screenCenterY + geoData.screenHeight / 2 + 0.08, geoData.screenZ - 0.15);
    const bottomFrame = new THREE.Mesh(frameGeo, goldStripMat);
    bottomFrame.position.set(0, geoData.screenCenterY - geoData.screenHeight / 2 - 0.08, geoData.screenZ - 0.15);
    scene.add(topFrame, bottomFrame);
    geometries.push(frameGeo);

    // EXIT signs near front corners
    const exitGeo = new THREE.BoxGeometry(0.95, 0.34, 0.08);
    const exitMat = new THREE.MeshStandardMaterial({
      map: exitTex,
      emissiveMap: exitTex,
      emissive: 0x34d399,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    });
    const exitL = new THREE.Mesh(exitGeo, exitMat);
    exitL.position.set(-geoData.hallWidth / 2 + 1.2, 2.5, geoData.screenZ + 0.2);
    const exitR = new THREE.Mesh(exitGeo, exitMat);
    exitR.position.set(geoData.hallWidth / 2 - 1.2, 2.5, geoData.screenZ + 0.2);
    scene.add(exitL, exitR);
    geometries.push(exitGeo);
    materials.push(exitMat);

    // =========================================================================
    // MULTI-PART INSTANCED 3D SEATS (Renders ALL 528 / 262 / 118 / 56 Seats!)
    // =========================================================================
    const count = geoData.placedSeats.length;

    const cushionGeo = new THREE.BoxGeometry(0.56, 0.14, 0.52);
    const backGeo = new THREE.BoxGeometry(0.56, 0.66, 0.14);
    const headGeo = new THREE.BoxGeometry(0.46, 0.16, 0.16);
    const armGeo = new THREE.BoxGeometry(0.08, 0.32, 0.54);
    const baseGeo = new THREE.BoxGeometry(0.36, 0.32, 0.28);
    geometries.push(cushionGeo, backGeo, headGeo, armGeo, baseGeo);

    const fabricMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.84,
      metalness: 0.06,
    });
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.12,
    });
    const metalFrameMat = new THREE.MeshStandardMaterial({
      color: 0x1c1c24,
      roughness: 0.34,
      metalness: 0.65,
    });
    materials.push(fabricMat, headMat, metalFrameMat);

    const cushionInst = new THREE.InstancedMesh(cushionGeo, fabricMat, count);
    const backInst = new THREE.InstancedMesh(backGeo, fabricMat, count);
    const headInst = new THREE.InstancedMesh(headGeo, headMat, count);
    const armLeftInst = new THREE.InstancedMesh(armGeo, metalFrameMat, count);
    const armRightInst = new THREE.InstancedMesh(armGeo, metalFrameMat, count);
    const baseInst = new THREE.InstancedMesh(baseGeo, metalFrameMat, count);

    // Put seat hit targets on raycast layer 1 for super fast picking
    cushionInst.layers.enable(1);
    backInst.layers.enable(1);

    geoData.placedSeats.forEach((ps, i) => {
      const wScale = ps.isRecliner ? 1.2 : layout.size === 'tiny' ? 1.18 : 1;
      const hScale = ps.isRecliner ? 1.16 : 1;

      // Pedestal base grounded on floor
      _euler.set(0, 0, 0);
      _quat.setFromEuler(_euler);
      _scale.set(wScale, 1, 1);
      _vec3.set(ps.x, ps.y + 0.16, ps.z);
      _mat4.compose(_vec3, _quat, _scale);
      baseInst.setMatrixAt(i, _mat4);

      // Cushion
      _vec3.set(ps.x, ps.y + 0.37, ps.z - 0.02);
      _mat4.compose(_vec3, _quat, _scale);
      cushionInst.setMatrixAt(i, _mat4);

      // Backrest slightly reclined back (+Z)
      _euler.set(ps.isRecliner ? 0.24 : 0.14, 0, 0);
      _quat.setFromEuler(_euler);
      _scale.set(wScale, hScale, 1);
      _vec3.set(ps.x, ps.y + 0.68 * hScale, ps.z + 0.24);
      _mat4.compose(_vec3, _quat, _scale);
      backInst.setMatrixAt(i, _mat4);

      // Headrest trim cap
      _scale.set(wScale, 1, 1);
      _vec3.set(ps.x, ps.y + 0.99 * hScale, ps.z + (ps.isRecliner ? 0.34 : 0.29));
      _mat4.compose(_vec3, _quat, _scale);
      headInst.setMatrixAt(i, _mat4);

      // Left & Right Armrests
      _euler.set(0, 0, 0);
      _quat.setFromEuler(_euler);
      _scale.set(1, 1, 1);
      _vec3.set(ps.x - 0.3 * wScale, ps.y + 0.48, ps.z);
      _mat4.compose(_vec3, _quat, _scale);
      armLeftInst.setMatrixAt(i, _mat4);
      _vec3.set(ps.x + 0.3 * wScale, ps.y + 0.48, ps.z);
      _mat4.compose(_vec3, _quat, _scale);
      armRightInst.setMatrixAt(i, _mat4);
    });

    [cushionInst, backInst, headInst, armLeftInst, armRightInst, baseInst].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
      scene.add(m);
    });

    // Floating gold beacon ring over the active previewed seat
    const beaconGeo = new THREE.TorusGeometry(0.36, 0.045, 10, 28);
    beaconGeo.rotateX(Math.PI / 2);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xf2ca52,
      emissive: 0xd4af37,
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.9,
    });
    const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
    scene.add(beaconMesh);
    geometries.push(beaconGeo);
    materials.push(beaconMat);

    // Subtle per-instance color update function (called whenever selection/preview changes)
    const applySeatColors = () => {
      const selSet = new Set(selectedRef.current);
      const pId = previewIdRef.current;
      let activePlaced: PlacedSeat | undefined;

      geoData.placedSeats.forEach((ps, i) => {
        const isSel = selSet.has(ps.seat.id);
        const isPrev = ps.seat.id === pId;
        if (isPrev) activePlaced = ps;

        getSeatColor(ps.seat, isSel, isPrev, _color);
        cushionInst.setColorAt(i, _color);
        backInst.setColorAt(i, _color);

        // Slight brightness accent on headrest
        if (isPrev || isSel || ps.isRecliner) {
          _color.multiplyScalar(1.18);
        } else {
          _color.multiplyScalar(0.86);
        }
        headInst.setColorAt(i, _color);
      });

      if (cushionInst.instanceColor) cushionInst.instanceColor.needsUpdate = true;
      if (backInst.instanceColor) backInst.instanceColor.needsUpdate = true;
      if (headInst.instanceColor) headInst.instanceColor.needsUpdate = true;

      if (activePlaced) {
        beaconMesh.position.set(activePlaced.x, activePlaced.y + 1.28, activePlaced.z + 0.08);
        beaconMesh.visible = presetRef.current !== 'pov';
      }
    };

    applySeatColors();
    refreshSeatColorsRef.current = () => {
      applySeatColors();
      requestRender();
    };

    // Camera Transition State (Smooth damped presets)
    let transitionActive = false;
    let povYaw = 0;
    let povPitch = 0;

    const getGoalForPreset = (preset: CameraPreset) => {
      const pSeat =
        placedRef.current.find((p) => p.seat.id === previewIdRef.current) || placedRef.current[0];

      if (preset === 'pov') {
        _camGoalPos.set(pSeat.eyeX, pSeat.eyeY, pSeat.eyeZ);
        _camGoalTarget.set(0, geoData.screenCenterY, geoData.screenZ);
      } else if (preset === 'balcony') {
        _camGoalPos.set(0, geoData.maxYFloor + 4.2, geoData.maxZ + 1.8);
        _camGoalTarget.set(0, geoData.screenCenterY * 0.72, geoData.screenZ);
      } else if (preset === 'front') {
        _camGoalPos.set(geoData.hallWidth * 0.3, 2.2, -1.6);
        _camGoalTarget.set(0, geoData.maxYFloor * 0.55, geoData.maxZ * 0.6);
      } else if (preset === 'sweet') {
        const sweet =
          placedRef.current.find((p) => p.seat.row === layout.sweetSpotRow && p.verdict === 'Sweet Spot') ||
          pSeat;
        _camGoalPos.set(sweet.eyeX, sweet.eyeY, sweet.eyeZ);
        _camGoalTarget.set(0, geoData.screenCenterY, geoData.screenZ);
      } else {
        // Default majestic 3/4 Orbit Hall view showing ALL seats
        _camGoalPos.set(
          geoData.hallWidth * 0.42,
          geoData.maxYFloor + (layout.size === 'big' ? 7.8 : 5.4),
          geoData.maxZ + (layout.size === 'big' ? 5.6 : 4.2)
        );
        _camGoalTarget.set(0, geoData.screenCenterY * 0.52, geoData.maxZ * 0.2);
      }
    };

    const setImmediateCamera = (preset: CameraPreset) => {
      getGoalForPreset(preset);
      camera.position.copy(_camGoalPos);
      if (preset === 'pov' || preset === 'sweet') {
        controls.enabled = false;
        _targetVec.copy(_camGoalTarget);
        camera.lookAt(_targetVec);
        const dir = _vec3.subVectors(_camGoalTarget, _camGoalPos).normalize();
        povYaw = Math.atan2(-dir.x, -dir.z);
        povPitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.7, 0.7));
      } else {
        controls.enabled = true;
        controls.target.copy(_camGoalTarget);
        controls.update();
      }
    };

    setImmediateCamera(presetRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Coalesced On-Demand Render Loop with Software-WebGL Pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        const now = performance.now();
        const delta = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        renderDirty = false;

        if (transitionActive) {
          const isPov = presetRef.current === 'pov' || presetRef.current === 'sweet';
          const lambda = isSoftwareGl ? 18 : 7;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, lambda, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, lambda, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, lambda, delta);

          if (!isPov) {
            controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, lambda, delta);
            controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, lambda, delta);
            controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, lambda, delta);
            controls.update();
          } else {
            _euler.set(povPitch, povYaw, 0, 'YXZ');
            camera.quaternion.setFromEuler(_euler);
          }

          if (camera.position.distanceTo(_camGoalPos) < 0.04) {
            camera.position.copy(_camGoalPos);
            if (!isPov) {
              controls.target.copy(_camGoalTarget);
              controls.update();
            }
            transitionActive = false;
          } else {
            renderDirty = true;
          }
        } else if (controls.enabled) {
          controls.update();
        } else {
          _euler.set(povPitch, povYaw, 0, 'YXZ');
          camera.quaternion.setFromEuler(_euler);
        }

        beaconMesh.visible = presetRef.current !== 'pov' && presetRef.current !== 'sweet';
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    requestRenderRef.current = requestRender;

    triggerCameraGoalRef.current = (preset: CameraPreset) => {
      getGoalForPreset(preset);
      const isPov = preset === 'pov' || preset === 'sweet';
      controls.enabled = !isPov;
      if (isPov) {
        const dir = _vec3.subVectors(_camGoalTarget, _camGoalPos).normalize();
        povYaw = Math.atan2(-dir.x, -dir.z);
        povPitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.7, 0.7));
      }
      transitionActive = true;
      applySeatColors();
      requestRender();
    };

    const onControlsStart = () => {
      transitionActive = false;
    };
    const onControlsChange = () => requestRender();
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('change', onControlsChange);

    // Raycaster & Pointer Interaction (Click ANY seat in 3D + Drag-Look in Seat POV)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let isDraggingPov = false;
    let lastHoverCheck = 0;

    const pickSeat = (clientX: number, clientY: number): PlacedSeat | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects([backInst, cushionInst], false);
      if (hits.length > 0 && hits[0].instanceId !== undefined) {
        return placedRef.current[hits[0].instanceId] || null;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (presetRef.current === 'pov' || presetRef.current === 'sweet') {
        isDraggingPov = true;
        transitionActive = false;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isDraggingPov && (presetRef.current === 'pov' || presetRef.current === 'sweet')) {
        const dx = e.clientX - pointerDownPos.x;
        const dy = e.clientY - pointerDownPos.y;
        pointerDownPos = { x: e.clientX, y: e.clientY };
        povYaw = THREE.MathUtils.clamp(povYaw - dx * 0.0045, -1.25, 1.25);
        povPitch = THREE.MathUtils.clamp(povPitch - dy * 0.0038, -0.55, 0.72);
        requestRender();
        return;
      }

      const now = performance.now();
      if (now - lastHoverCheck < 55) return;
      lastHoverCheck = now;
      if (presetRef.current === 'pov' || presetRef.current === 'sweet') return;

      const hit = pickSeat(e.clientX, e.clientY);
      setHoveredSeatId(hit ? hit.seat.id : null);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasDragging = isDraggingPov;
      isDraggingPov = false;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (wasDragging || dist > 6) return;

      const hit = pickSeat(e.clientX, e.clientY);
      if (hit) {
        onPreviewRef.current(hit.seat.id);
        if (hit.seat.status === 'available' && e.detail >= 2) {
          onToggleRef.current(hit.seat);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
    };
  }, [geoData, layout.size, layout.sweetSpotRow, movie.title, movie.format, theatreName]);

  // Keep seat colors & beacon synced when React selection or preview seat changes
  useEffect(() => {
    refreshSeatColorsRef.current?.();
    if (cameraPreset === 'pov') {
      triggerCameraGoalRef.current?.('pov');
    }
  }, [selectedSeats, previewSeatId]);

  const handlePresetClick = (preset: CameraPreset) => {
    setCameraPreset(preset);
    if (preset === 'sweet') {
      const sweetSeat =
        geoData.placedSeats.find((p) => p.seat.row === layout.sweetSpotRow && p.verdict === 'Sweet Spot') ||
        geoData.placedSeats[0];
      onPreviewSeat(sweetSeat.seat.id);
    }
    triggerCameraGoalRef.current?.(preset);
  };

  const handleStepSeat = (delta: number) => {
    const idx = geoData.placedSeats.findIndex((p) => p.seat.id === previewPlaced.seat.id);
    if (idx === -1) return;
    const nextIdx = (idx + delta + geoData.placedSeats.length) % geoData.placedSeats.length;
    onPreviewSeat(geoData.placedSeats[nextIdx].seat.id);
    if (cameraPreset !== 'pov') {
      setCameraPreset('pov');
      triggerCameraGoalRef.current?.('pov');
    }
  };

  const handleJumpRow = (rowLetter: string) => {
    const rowSeats = geoData.placedSeats.filter((p) => p.seat.row === rowLetter);
    if (rowSeats.length === 0) return;
    const mid = rowSeats[Math.floor(rowSeats.length / 2)];
    onPreviewSeat(mid.seat.id);
    if (cameraPreset === 'pov') {
      triggerCameraGoalRef.current?.('pov');
    }
  };

  const isSelected = selectedSeats.includes(previewPlaced.seat.id);
  const canToggle = previewPlaced.seat.status === 'available';

  return (
    <div className="cinema-3d-stage relative rounded-md overflow-hidden bg-[#07070c] border border-metallic-gold/80 select-none">
      {/* Dedicated Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="w-full h-[470px] sm:h-[540px]" />

      {/* Minimal Top-Left Spec Badge (Zero side clutter) */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1 bg-[#0e0e14]/90 border border-dark-outline-variant rounded px-3 py-2 max-w-[260px]">
        <span className="font-label text-[11px] text-metallic-gold tracking-wide">
          3D AUDITORIUM · {layout.totalSeats} SEATS
        </span>
        <div className="flex items-center gap-2 text-dark-on-surface font-title text-body-md tabular-nums">
          <span>Seat {previewPlaced.seat.id}</span>
          <span className="text-dark-on-surface-variant">·</span>
          <span
            className={
              previewPlaced.verdict === 'Sweet Spot' || previewPlaced.verdict === 'Great View'
                ? 'text-success font-label text-[11px]'
                : 'text-warning font-label text-[11px]'
            }
          >
            {previewPlaced.verdict.toUpperCase()}
          </span>
        </div>
        <span className="font-body text-[11px] text-dark-on-surface-variant tabular-nums">
          {previewPlaced.distMeters}m · {previewPlaced.horizDeg}° off-center · {previewPlaced.vertDeg}° elev
        </span>
      </div>

      {/* Subtle Hover Seat Chip (top-center, only when hovering in Orbit mode) */}
      {hoveredSeatId && cameraPreset !== 'pov' && cameraPreset !== 'sweet' && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-[#0e0e14]/92 border border-metallic-gold/60 rounded px-2.5 py-1 font-label text-[11px] text-metallic-gold tabular-nums">
          Click to preview {hoveredSeatId} · Double-click to select
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[900px] flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="px-3 py-1 rounded-t bg-[#0e0e14]/92 border border-dark-outline-variant border-b-0 font-label text-[10px] text-metallic-gold hover:text-dark-on-surface cursor-pointer tracking-wider"
        >
          {dockOpen ? '▾ HIDE 3D CONTROLS' : '▴ SHOW 3D CONTROLS'}
        </button>

        {dockOpen && (
          <div className="w-full rounded-md bg-[#0e0e14]/95 border border-dark-outline-variant p-3 flex flex-col gap-2.5">
            {/* Row 1: Camera Modes + Select/Book Action */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    ['orbit', 'Orbit Hall', '3d_rotation'],
                    ['pov', 'Seat POV', 'visibility'],
                    ['balcony', 'Balcony', 'stairs'],
                    ['front', 'Front View', 'movie'],
                    ['sweet', 'Sweet Spot', 'auto_awesome'],
                  ] as const
                ).map(([id, label, icon]) => {
                  const active = cameraPreset === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handlePresetClick(id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-label text-[11px] border cursor-pointer transition-colors ${
                        active
                          ? 'bg-cinema-red border-cinema-red text-on-cinema-red'
                          : 'bg-dark-surface-container-high border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        {icon}
                      </span>
                      {label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={!canToggle}
                onClick={() => canToggle && onToggleSeat(previewPlaced.seat)}
                className={`px-3.5 py-1 rounded font-label text-[11px] cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                  !canToggle
                    ? 'bg-dark-surface-container-highest text-dark-on-surface-variant'
                    : isSelected
                      ? 'bg-dark-surface-container-high border border-cinema-red text-cinema-red hover:bg-cinema-red hover:text-on-cinema-red'
                      : 'bg-metallic-gold text-on-metallic-gold hover:opacity-90'
                }`}
              >
                {!canToggle
                  ? `${previewPlaced.seat.id} · ${previewPlaced.seat.status.toUpperCase()}`
                  : isSelected
                    ? `Remove ${previewPlaced.seat.id} (${formatMoney(previewPlaced.seat.price, currentCity)})`
                    : `Select ${previewPlaced.seat.id} (${formatMoney(previewPlaced.seat.price, currentCity)})`}
              </button>
            </div>

            {/* Row 2: Jump to ANY Row & ANY Seat in the Auditorium */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-dark-outline-variant/60">
              <div className="flex items-center gap-2 flex-wrap">
                <label className="inline-flex items-center gap-1.5 font-label text-[11px] text-dark-on-surface-variant">
                  ROW
                  <select
                    value={previewPlaced.seat.row}
                    onChange={(e) => handleJumpRow(e.target.value)}
                    className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-2 py-1 text-dark-on-surface font-label text-[11px] focus:outline-none focus:border-metallic-gold cursor-pointer"
                  >
                    {allRowsOrdered.map((r) => (
                      <option key={r} value={r} className="bg-midnight-black">
                        Row {r}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="inline-flex items-center gap-1.5 font-label text-[11px] text-dark-on-surface-variant">
                  SEAT
                  <select
                    value={previewPlaced.seat.id}
                    onChange={(e) => {
                      onPreviewSeat(e.target.value);
                      if (cameraPreset === 'pov') {
                        triggerCameraGoalRef.current?.('pov');
                      }
                    }}
                    className="rounded bg-dark-surface-container-high border border-dark-outline-variant px-2 py-1 text-dark-on-surface font-label text-[11px] focus:outline-none focus:border-metallic-gold cursor-pointer"
                  >
                    {currentRowSeats.map((ps) => (
                      <option key={ps.seat.id} value={ps.seat.id} className="bg-midnight-black">
                        {ps.seat.id} ({ps.seat.status === 'available' ? formatMoney(ps.seat.price, currentCity) : ps.seat.status})
                      </option>
                    ))}
                  </select>
                </label>

                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleStepSeat(-1)}
                    aria-label="Previous seat 3D view"
                    className="px-2 py-1 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold font-label text-[11px] cursor-pointer"
                  >
                    ← Prev Seat
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepSeat(1)}
                    aria-label="Next seat 3D view"
                    className="px-2 py-1 rounded bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface hover:border-metallic-gold font-label text-[11px] cursor-pointer"
                  >
                    Next Seat →
                  </button>
                </div>
              </div>

              <span className="font-body text-[11px] text-dark-on-surface-variant hidden md:inline">
                {cameraPreset === 'pov' || cameraPreset === 'sweet'
                  ? 'Drag to turn head from seat'
                  : 'Drag to orbit · Scroll to zoom · Click any seat'}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
