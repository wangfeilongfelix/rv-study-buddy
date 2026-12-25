import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { PokemonSpecies } from '../../data/pokemon';
import { assetUrl } from '../../utils/audio';

export type ArenaBiome = 'meadow' | 'sunset' | 'starlight';

export interface Pokemon3DStageProps {
  mode: 'battle' | 'showcase';
  playerPokemon?: PokemonSpecies;
  enemyPokemon?: PokemonSpecies;
  showcasePokemon?: PokemonSpecies;
  battlePhase?: 'idle' | 'fighting' | 'ready_catch' | 'throwing' | 'caught';
  attackTrigger?: number;
  ballKind?: 'poke' | 'great';
  silhouette?: boolean;
  onTapShowcase?: () => void;
  className?: string;
}

interface BoneSlot {
  bone: THREE.Object3D;
  restQ: THREE.Quaternion;
}

interface UniversalRig {
  heads: BoneSlot[];
  ears: BoneSlot[];
  tails: BoneSlot[];
  arms: BoneSlot[];
  wings: BoneSlot[];
  jaws: BoneSlot[];
}

interface ActiveActor {
  root: THREE.Group;
  modelGroup: THREE.Group;
  mixer: THREE.AnimationMixer | null;
  clips: THREE.AnimationClip[];
  rig: UniversalRig | null;
  basePos: THREE.Vector3;
  baseYaw: number;
  floating: boolean;
  dexNumber: number;
  phase: number;
  hitUntil: number;
  lungeStart: number;
  lungeEnd: number;
  hopStart: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  scale0: number;
}

interface ShockRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface Projectile {
  group: THREE.Group;
  start: THREE.Vector3;
  end: THREE.Vector3;
  t: number;
  duration: number;
  colorHex: number;
  impacted: boolean;
}

const BIOME_PALETTES: Record<
  ArenaBiome,
  {
    label: string;
    sky: [string, string, string, string];
    fog: number;
    hemiSky: number;
    hemiGround: number;
    hemiInt: number;
    sunColor: number;
    sunInt: number;
    rimColor: number;
    groundPrimary: string;
    groundSecondary: string;
    hillFar: number;
    hillNear: number;
    grassColor: number;
    rvWindowGlow: number;
    showStars: boolean;
  }
> = {
  meadow: {
    label: '🌿 帕底亚草原',
    sky: ['#2563eb', '#60a5fa', '#bae6fd', '#dcfce7'],
    fog: 0xd4f4dd,
    hemiSky: 0xfffbeb,
    hemiGround: 0x4d7c0f,
    hemiInt: 1.05,
    sunColor: 0xfff4d6,
    sunInt: 1.65,
    rimColor: 0x93c5fd,
    groundPrimary: '#65a34e',
    groundSecondary: '#4d8b3b',
    hillFar: 0x6ee7b7,
    hillNear: 0x4ade80,
    grassColor: 0x22c55e,
    rvWindowGlow: 0x38bdf8,
    showStars: false,
  },
  sunset: {
    label: '🏖️ 海滨日落',
    sky: ['#7c2d12', '#ea580c', '#fb923c', '#fde68a'],
    fog: 0xfed7aa,
    hemiSky: 0xffedd5,
    hemiGround: 0x92400e,
    hemiInt: 1.0,
    sunColor: 0xfdba74,
    sunInt: 1.75,
    rimColor: 0xf472b6,
    groundPrimary: '#eab36c',
    groundSecondary: '#d49a52',
    hillFar: 0xfb923c,
    hillNear: 0xd97706,
    grassColor: 0x84cc16,
    rvWindowGlow: 0xfef08a,
    showStars: false,
  },
  starlight: {
    label: '🌌 星光营地',
    sky: ['#0f172a', '#1e1b4b', '#312e81', '#1e3a5f'],
    fog: 0x1e293b,
    hemiSky: 0x93c5fd,
    hemiGround: 0x1e293b,
    hemiInt: 0.92,
    sunColor: 0xe0e7ff,
    sunInt: 1.25,
    rimColor: 0x38bdf8,
    groundPrimary: '#2d5a4c',
    groundSecondary: '#1f4037',
    hillFar: 0x1e293b,
    hillNear: 0x1e3a5f,
    grassColor: 0x10b981,
    rvWindowGlow: 0xfde047,
    showStars: true,
  },
};

// Per-model orientation & hero sizing tuning
const MODEL_ORIENT_OVERRIDES: Record<number, { preRotX?: number; preRotY?: number; scaleBoost?: number }> = {
  25: { preRotX: -Math.PI / 2, scaleBoost: 1.08 }, // Pikachu
  1007: { preRotY: 0.18, scaleBoost: 1.26 }, // Koraidon Apex Combat Build
  1008: { preRotY: 0.15, scaleBoost: 1.26 }, // Miraidon Unfolded Jet Build
  384: { scaleBoost: 1.22 }, // Rayquaza
  149: { scaleBoost: 1.16 }, // Dragonite
  658: { scaleBoost: 1.1 }, // Greninja
  6: { scaleBoost: 1.15 }, // Charizard
};

const METALLIC_DEX = new Set([1008, 1000, 937, 448]);

const glbTemplateCache = new Map<number, { scene: THREE.Object3D; animations: THREE.AnimationClip[] }>();
const glbInFlight = new Map<number, Promise<{ scene: THREE.Object3D; animations: THREE.AnimationClip[] } | null>>();

let sharedLoader: GLTFLoader | null = null;
function getLoader(): GLTFLoader {
  if (sharedLoader) return sharedLoader;
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath(assetUrl('draco/'));
  loader.setDRACOLoader(draco);
  sharedLoader = loader;
  return loader;
}

// Convert KHR_materials_unlit (MeshBasicMaterial) -> rich Nintendo Switch PBR MeshStandardMaterial!
function upgradePokemonMaterial(rawMat: any, dexNumber: number): THREE.Material {
  if (!rawMat) return rawMat;
  const name = String(rawMat.name || '').toLowerCase();
  const isMetallicMon = METALLIC_DEX.has(dexNumber);
  const isMiraidonPlasma =
    dexNumber === 1008 && (name.includes('body_d') || name.includes('body_c') || name === 'material');
  const isEye = name.includes('eye');

  const tex = rawMat.map || null;
  if (tex) {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
  }

  // Upgrade unlit MeshBasicMaterial (common in Switch Scarlet & Violet rips!) into fully shaded PBR!
  const isUnlit = rawMat.isMeshBasicMaterial || rawMat.type === 'MeshBasicMaterial';
  if (isUnlit) {
    const std = new THREE.MeshStandardMaterial({
      name: rawMat.name,
      map: tex,
      color: rawMat.color ? rawMat.color.clone() : new THREE.Color(0xffffff),
      alphaMap: rawMat.alphaMap || null,
      transparent: Boolean(rawMat.transparent),
      opacity: rawMat.opacity ?? 1,
      alphaTest: rawMat.alphaTest ?? 0,
      side: rawMat.side ?? THREE.FrontSide,
      roughness: isEye ? 0.18 : isMetallicMon ? 0.28 : 0.56,
      metalness: isEye ? 0.1 : isMetallicMon ? 0.36 : 0.05,
      envMapIntensity: isMetallicMon ? 1.35 : 0.9,
    });

    // Give Miraidon's electric plasma tail/thruster accents a true Switch neon cyan glow & glowing yellow pixel eyes!
    if (isMiraidonPlasma) {
      std.color = new THREE.Color(0x38bdf8);
      std.emissive = new THREE.Color(0x0284c7);
      std.emissiveIntensity = 0.72;
      std.roughness = 0.16;
      std.metalness = 0.42;
    } else if (dexNumber === 1008 && isEye) {
      std.emissive = new THREE.Color(0xfacc15);
      std.emissiveIntensity = 0.65;
      std.roughness = 0.12;
    }
    return std;
  }

  // Refine existing Standard/Physical materials for crisp Switch look
  if (rawMat.isMeshStandardMaterial) {
    rawMat.roughness = isEye ? 0.18 : isMetallicMon ? 0.28 : Math.max(0.45, Math.min(0.68, rawMat.roughness ?? 0.56));
    rawMat.metalness = isMetallicMon ? 0.35 : Math.min(0.12, rawMat.metalness ?? 0.04);
    rawMat.envMapIntensity = isMetallicMon ? 1.3 : 0.9;
    rawMat.needsUpdate = true;
  }
  return rawMat;
}

function loadGlbTemplate(dexNumber: number): Promise<{ scene: THREE.Object3D; animations: THREE.AnimationClip[] } | null> {
  const cached = glbTemplateCache.get(dexNumber);
  if (cached) return Promise.resolve(cached);
  const existing = glbInFlight.get(dexNumber);
  if (existing) return existing;

  const promise = new Promise<{ scene: THREE.Object3D; animations: THREE.AnimationClip[] } | null>((resolve) => {
    getLoader().load(
      assetUrl(`models/${dexNumber}.glb`),
      (gltf) => {
        gltf.scene.traverse((obj: any) => {
          if (obj.isMesh) {
            obj.frustumCulled = false;
            // Cast crisp soft shadows onto arena ground; disable self-shadowing to eliminate Pikachu belly shadow acne!
            obj.castShadow = true;
            obj.receiveShadow = false;
            if (obj.geometry && !obj.geometry.attributes.normal) {
              obj.geometry.computeVertexNormals();
            }
            if (Array.isArray(obj.material)) {
              obj.material = obj.material.map((m: any) => upgradePokemonMaterial(m, dexNumber));
            } else {
              obj.material = upgradePokemonMaterial(obj.material, dexNumber);
            }
          }
        });
        const entry = { scene: gltf.scene, animations: gltf.animations || [] };
        glbTemplateCache.set(dexNumber, entry);
        glbInFlight.delete(dexNumber);
        resolve(entry);
      },
      undefined,
      () => {
        glbInFlight.delete(dexNumber);
        resolve(null);
      }
    );
  });

  glbInFlight.set(dexNumber, promise);
  return promise;
}

function pickBestClip(
  clips: THREE.AnimationClip[],
  dexNumber: number,
  want: 'idle' | 'attack' | 'damage' | 'stun' | 'glad'
): THREE.AnimationClip | null {
  if (!clips.length) return null;
  const lower = (c: THREE.AnimationClip) => (c.name || '').toLowerCase();

  if (want === 'idle') {
    if (dexNumber === 25 || dexNumber === 6) return null;
    const pref = [
      'battlewait01_loop',
      'defaultwait01_loop',
      'aidle',
      'idle',
      'wait',
      'take 01',
      'animation',
      'armatureaction',
    ];
    for (const p of pref) {
      const found = clips.find((c) => lower(c).includes(p));
      if (found) return found;
    }
    return null;
  }

  const patterns: Record<string, string[]> = {
    attack: ['attack01', 'rangeattack', 'fight_b', 'impactrueno', 'roar01', 'attack'],
    damage: ['damage01', 'damage02', 'fight_d', 'damage'],
    stun: ['stun01_loop', 'dizzy', 'stun', 'sleep'],
    glad: ['glad01', 'refresh01', 'jump', 'glad'],
  };
  for (const p of patterns[want] || []) {
    const found = clips.find((c) => lower(c).includes(p));
    if (found) return found;
  }
  return null;
}

function extractUniversalRig(root: THREE.Object3D): UniversalRig {
  const rig: UniversalRig = { heads: [], ears: [], tails: [], arms: [], wings: [], jaws: [] };
  root.traverse((o) => {
    if (!o.name) return;
    const n = o.name.toLowerCase();
    if (!((o as any).isBone || o.type === 'Bone' || /head|ear|tail|arm|wing|jaw/.test(n))) return;
    const slot: BoneSlot = { bone: o, restQ: o.quaternion.clone() };
    if (/tail/.test(n) && rig.tails.length < 8) rig.tails.push(slot);
    else if (/ear/.test(n) && rig.ears.length < 4) rig.ears.push(slot);
    else if (/wing/.test(n) && rig.wings.length < 4) rig.wings.push(slot);
    else if (/jaw|mouth/.test(n) && rig.jaws.length < 2) rig.jaws.push(slot);
    else if (/\bhead|head[_0-9]|neck/.test(n) && rig.heads.length < 2) rig.heads.push(slot);
    else if (/arm|hand|paw/.test(n) && !/forearm/.test(n) && rig.arms.length < 4) rig.arms.push(slot);
  });
  return rig;
}

// ==================== PAINTERLY PROCEDURAL TEXTURES & 3D PROPS ====================
function buildSkyTexture(stops: [string, string, string, string]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, stops[0]);
  grad.addColorStop(0.38, stops[1]);
  grad.addColorStop(0.68, stops[2]);
  grad.addColorStop(1, stops[3]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 512x512 Painterly Paldea Pokémon Stadium Grass + Painted Poké Ball Court Markings + Bump Map!
function buildStadiumGroundTextures(primary: string, secondary: string): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const ctx = colCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 260);
  grad.addColorStop(0, primary);
  grad.addColorStop(1, secondary);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Painterly grass brushstrokes
  for (let i = 0; i < 420; i++) {
    const x = (i * 83) % size;
    const y = (i * 137) % size;
    const len = 8 + (i % 12);
    ctx.strokeStyle =
      i % 3 === 0 ? 'rgba(255,255,255,0.11)' : i % 3 === 1 ? 'rgba(0,0,0,0.09)' : 'rgba(220,252,231,0.08)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (i % 5) - 2, y - len);
    ctx.stroke();

    bctx.strokeStyle = i % 2 === 0 ? '#a8a8a8' : '#646464';
    bctx.lineWidth = 2;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x, y - len);
    bctx.stroke();
  }

  // Crisp Painted Pokémon Stadium Court Ring & Center Poké Ball Emblem!
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(256, 256, 118, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(256, 256, 46, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(138, 256);
  ctx.lineTo(210, 256);
  ctx.moveTo(302, 256);
  ctx.lineTo(374, 256);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(256, 256, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  return { map, bumpMap };
}

function buildStorybookTree(scale = 1): THREE.Group {
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.9 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.35, 10), trunkMat);
  trunk.position.y = 0.65;
  trunk.castShadow = true;
  tree.add(trunk);

  const leafColors = [0x15803d, 0x16a34a, 0x22c55e, 0x4ade80];
  const puffs: [number, number, number, number, number][] = [
    [0, 1.7, 0, 0.92, 1],
    [-0.55, 1.48, 0.25, 0.65, 0],
    [0.58, 1.52, -0.18, 0.68, 2],
    [0.12, 2.22, 0.15, 0.62, 3],
    [-0.28, 1.95, -0.35, 0.56, 1],
  ];
  for (const [x, y, z, r, ci] of puffs) {
    const crown = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r, 2),
      new THREE.MeshStandardMaterial({ color: leafColors[ci], roughness: 0.78 })
    );
    crown.position.set(x, y, z);
    crown.scale.y = 0.85;
    crown.castShadow = true;
    tree.add(crown);
  }
  tree.scale.setScalar(scale);
  return tree;
}

// Cozy 3D RV Camper parked by the meadow trees (their own 10-day family road trip RV!)
function buildCozy3DRV(windowGlowHex: number): THREE.Group {
  const rv = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.1 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
  const winMat = new THREE.MeshStandardMaterial({
    color: windowGlowHex,
    emissive: windowGlowHex,
    emissiveIntensity: windowGlowHex === 0xfde047 ? 0.75 : 0.18,
    roughness: 0.15,
    metalness: 0.2,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.3 });

  // Main RV cabin
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.15, 1.15), bodyMat);
  body.position.set(0, 0.82, 0);
  body.castShadow = true;
  rv.add(body);

  // Over-cab sleeper bump
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 1.12), bodyMat);
  cab.position.set(1.45, 0.62, 0);
  cab.castShadow = true;
  rv.add(cab);

  const overCab = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 1.13), bodyMat);
  overCab.position.set(1.32, 1.18, 0);
  rv.add(overCab);

  // Warm orange accent stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.18, 1.17), stripeMat);
  stripe.position.set(0, 0.62, 0);
  rv.add(stripe);

  // Side windows + front windshield
  const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.4, 1.18), winMat);
  w1.position.set(-0.62, 1.0, 0);
  rv.add(w1);
  const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.4, 1.18), winMat);
  w2.position.set(0.38, 1.0, 0);
  rv.add(w2);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.96), winMat);
  windshield.position.set(1.9, 0.78, 0);
  rv.add(windshield);

  // 4 Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 18);
  const rimGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.2, 14);
  for (const [wx, wz] of [[-0.78, 0.54], [-0.78, -0.54], [1.22, 0.54], [1.22, -0.54]]) {
    const wh = new THREE.Mesh(wheelGeo, tireMat);
    wh.rotation.x = Math.PI / 2;
    wh.position.set(wx, 0.28, wz);
    rv.add(wh);
    const rm = new THREE.Mesh(rimGeo, rimMat);
    rm.rotation.x = Math.PI / 2;
    rm.position.set(wx, 0.28, wz);
    rv.add(rm);
  }

  return rv;
}

function buildFluffyCloud(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, emissive: 0xffffff, emissiveIntensity: 0.15 });
  for (const [x, y, z, r] of [[0, 0, 0, 0.72], [-0.62, -0.1, 0.08, 0.52], [0.65, -0.08, -0.05, 0.56], [0.15, 0.28, -0.05, 0.48]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), mat);
    m.position.set(x, y, z);
    m.scale.y = 0.72;
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}

function build3DPokeBall(kind: 'poke' | 'great'): THREE.Group {
  const g = new THREE.Group();
  const topCol = kind === 'great' ? 0x2563eb : 0xef4444;
  const topGeo = new THREE.SphereGeometry(0.34, 28, 20, 0, Math.PI * 2, 0, Math.PI / 2);
  const botGeo = new THREE.SphereGeometry(0.34, 28, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const topMat = new THREE.MeshStandardMaterial({ color: topCol, roughness: 0.18, metalness: 0.22 });
  const botMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.12 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.2 });
  const btnMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.65,
    roughness: 0.15,
  });

  g.add(new THREE.Mesh(topGeo, topMat));
  g.add(new THREE.Mesh(botGeo, botMat));
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.032, 12, 36), bandMat);
  band.rotation.x = Math.PI / 2;
  g.add(band);

  const btnRing = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.06, 22), bandMat);
  btnRing.rotation.x = Math.PI / 2;
  btnRing.position.z = 0.32;
  g.add(btnRing);

  const btnCore = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.075, 22), btnMat);
  btnCore.rotation.x = Math.PI / 2;
  btnCore.position.z = 0.326;
  g.add(btnCore);
  return g;
}

// Sculpted Elemental 3D Projectile per Pokémon Type!
function buildElementalProjectile(mon: PokemonSpecies): THREE.Group {
  const g = new THREE.Group();
  const col = mon.skillHex;
  const coreMat = new THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });
  const whiteGlow = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });

  if (mon.type === '电') {
    // Jagged 3D Electric Lightning Core + Double Spark Rings
    const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), coreMat);
    bolt.scale.set(0.7, 1.5, 0.7);
    g.add(bolt);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 8, 28), whiteGlow);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 8, 28), coreMat);
    r2.rotation.x = Math.PI / 2;
    g.add(r1, r2);
  } else if (mon.type === '火' || mon.type === '龙') {
    // Blazing Layered Fireball
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 16), coreMat));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), whiteGlow));
    for (let i = 0; i < 4; i++) {
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.48, 8), coreMat);
      const a = (i / 4) * Math.PI * 2;
      flame.position.set(Math.cos(a) * 0.25, Math.sin(a) * 0.25, -0.2);
      flame.rotation.z = a;
      g.add(flame);
    }
  } else if (mon.type === '水') {
    // Glossy 3D Water Spheres Cluster
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.5,
      roughness: 0.08,
      transmission: 0.45,
    });
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), waterMat));
    for (let i = 0; i < 4; i++) {
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), whiteGlow);
      const a = (i / 4) * Math.PI * 2;
      drop.position.set(Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0);
      g.add(drop);
    }
  } else {
    // Radiant Star / Fairy / Grass / Psychic Orb
    g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), coreMat));
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.055, 10, 28), whiteGlow);
    g.add(halo);
  }
  return g;
}

export const Pokemon3DStage: React.FC<Pokemon3DStageProps> = ({
  mode,
  playerPokemon,
  enemyPokemon,
  showcasePokemon,
  battlePhase = 'fighting',
  attackTrigger = 0,
  ballKind = 'poke',
  silhouette = false,
  onTapShowcase,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [loadingCount, setLoadingCount] = useState(0);
  const [biome, setBiome] = useState<ArenaBiome>('meadow');

  const sceneRef = useRef<THREE.Scene | null>(null);
  const playerActorRef = useRef<ActiveActor | null>(null);
  const enemyActorRef = useRef<ActiveActor | null>(null);
  const showcaseActorRef = useRef<ActiveActor | null>(null);
  const dizzyGroupRef = useRef<THREE.Group | null>(null);
  const pokeballGroupRef = useRef<THREE.Group | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const ringsRef = useRef<ShockRing[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const fxLightRef = useRef<THREE.PointLight | null>(null);
  const shakeRef = useRef(0);
  const phaseRef = useRef(battlePhase);
  const throwStartRef = useRef(0);
  const dragYawRef = useRef(0);
  const draggingRef = useRef<{ active: boolean; lastX: number; moved: boolean }>({
    active: false,
    lastX: 0,
    moved: false,
  });

  phaseRef.current = battlePhase;

  const spawnBurst = (pos: THREE.Vector3, colorHex: number, count = 28, speed = 2.9) => {
    const scene = sceneRef.current;
    if (!scene) return;
    const geo = new THREE.OctahedronGeometry(0.11, 0);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xffffff : colorHex,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const spd = speed * (0.45 + Math.random() * 0.85);
      const vel = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.abs(Math.cos(phi)) * spd * 0.9 + 0.85,
        Math.sin(phi) * Math.sin(theta) * spd
      );
      scene.add(mesh);
      particlesRef.current.push({
        mesh,
        vel,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45,
        scale0: 0.75 + Math.random() * 0.9,
      });
    }

    // Expanding ground impact shockwave ring!
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.42, 32), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(pos.x, 0.22, pos.z);
    scene.add(ringMesh);
    ringsRef.current.push({ mesh: ringMesh, life: 0, maxLife: 0.55 });
  };

  const spawnActor = async (
    mon: PokemonSpecies,
    targetPos: THREE.Vector3,
    targetHeight: number,
    yaw: number,
    asSilhouette: boolean
  ): Promise<ActiveActor | null> => {
    setLoadingCount((c) => c + 1);
    const tpl = await loadGlbTemplate(mon.dexNumber);
    setLoadingCount((c) => Math.max(0, c - 1));
    if (!tpl || !sceneRef.current) return null;

    const cloned = SkeletonUtils.clone(tpl.scene);
    const override = MODEL_ORIENT_OVERRIDES[mon.dexNumber] || {};

    if (asSilhouette) {
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, metalness: 0.1 });
      cloned.traverse((o: any) => {
        if (o.isMesh) o.material = darkMat;
      });
    }

    const orientGroup = new THREE.Group();
    orientGroup.rotation.order = 'YXZ';
    orientGroup.rotation.set(override.preRotX || 0, override.preRotY || 0, 0);
    orientGroup.add(cloned);

    let mixer: THREE.AnimationMixer | null = null;
    const idleClip = pickBestClip(tpl.animations, mon.dexNumber, 'idle');
    if (idleClip) {
      mixer = new THREE.AnimationMixer(cloned);
      const action = mixer.clipAction(idleClip);
      action.play();
      mixer.update(0.1);
    }

    orientGroup.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(orientGroup);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const safeH = Math.max(size.y, 0.001);
    const safeW = Math.max(size.x, size.z, 0.001);
    let scale = targetHeight / safeH;
    if (safeW * scale > targetHeight * 1.48) {
      scale = (targetHeight * 1.48) / safeW;
    }
    scale *= override.scaleBoost || 1.0;

    const modelGroup = new THREE.Group();
    modelGroup.scale.setScalar(scale);
    modelGroup.position.set(
      -center.x * scale,
      -box.min.y * scale + (mon.floating ? 0.36 : 0),
      -center.z * scale
    );
    modelGroup.add(orientGroup);

    const root = new THREE.Group();
    root.position.copy(targetPos);
    root.rotation.y = yaw;
    root.add(modelGroup);

    const rig = mixer ? null : extractUniversalRig(cloned);

    return {
      root,
      modelGroup,
      mixer,
      clips: tpl.animations,
      rig,
      basePos: targetPos.clone(),
      baseYaw: yaw,
      floating: Boolean(mon.floating),
      dexNumber: mon.dexNumber,
      phase: Math.random() * Math.PI * 2,
      hitUntil: 0,
      lungeStart: 0,
      lungeEnd: 0,
      hopStart: 0,
    };
  };

  // === Initialize Upgraded Studio-PBR Switch 3D World & 60fps Loop ===
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const pal = BIOME_PALETTES[biome];

    const scene = new THREE.Scene();
    scene.background = buildSkyTexture(pal.sky);
    scene.fog = new THREE.FogExp2(pal.fog, 0.022);
    sceneRef.current = scene;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 260);
    const camera = new THREE.PerspectiveCamera(mode === 'battle' ? 37 : 33, width / height, 0.1, 80);
    if (mode === 'battle') {
      camera.position.set(0, 2.75, 7.55);
      camera.lookAt(0, 1.0, -0.1);
    } else {
      camera.position.set(0, 1.85, 5.1);
      camera.lookAt(0, 0.95, 0);
    }

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = biome === 'starlight' ? 1.12 : 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 🔥 STUDIO PBR IBL ENVIRONMENT — transforms every 3D Pokémon into glossy Switch quality!
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;

    // 3-Point Storybook Lighting Rig (Zero Shadow Acne!)
    const hemi = new THREE.HemisphereLight(pal.hemiSky, pal.hemiGround, pal.hemiInt);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(pal.sunColor, pal.sunInt);
    sun.position.set(5.5, 10.5, 6.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 28;
    sun.shadow.camera.left = -7.5;
    sun.shadow.camera.right = 7.5;
    sun.shadow.camera.top = 7.5;
    sun.shadow.camera.bottom = -7.5;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(pal.rimColor, 0.72);
    rim.position.set(-5.5, 4.5, -5.5);
    scene.add(rim);

    const fxLight = new THREE.PointLight(0xfacc15, 0, 12);
    fxLight.position.set(0, 2.2, 0.5);
    scene.add(fxLight);
    fxLightRef.current = fxLight;

    // 1. Painterly 512x512 Stadium Ground + Bump Map
    const { map: groundMap, bumpMap: groundBump } = buildStadiumGroundTextures(
      pal.groundPrimary,
      pal.groundSecondary
    );
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(24, 64),
      new THREE.MeshStandardMaterial({
        map: groundMap,
        bumpMap: groundBump,
        bumpScale: 0.04,
        roughness: 0.88,
        metalness: 0.02,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // 2. Rolling Layered Distant Paldea Hills (Zero flat horizon!)
    const hillPositions: [number, number, number, number, number][] = [
      [-9.5, -1.2, -13.5, 7.5, pal.hillFar],
      [0.5, -1.5, -15.5, 9.0, pal.hillFar],
      [10.2, -1.1, -13.0, 7.2, pal.hillFar],
      [-6.8, -1.1, -9.2, 4.8, pal.hillNear],
      [6.8, -1.0, -9.4, 5.2, pal.hillNear],
    ];
    for (const [hx, hy, hz, hr, hcol] of hillPositions) {
      const hill = new THREE.Mesh(
        new THREE.SphereGeometry(hr, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshStandardMaterial({ color: hcol, roughness: 0.92 })
      );
      hill.position.set(hx, hy, hz);
      hill.scale.set(1.45, 0.58, 0.85);
      scene.add(hill);
    }

    // 3. Sculpted Multi-Tier Stadium Battle Pedestals
    const makePedestal = (x: number, z: number, radius: number, ringColor: number) => {
      const ped = new THREE.Group();
      const stoneRim = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 1.07, radius * 1.16, 0.14, 42),
        new THREE.MeshStandardMaterial({ color: 0xe7dcc8, roughness: 0.72 })
      );
      stoneRim.position.y = 0.07;
      stoneRim.receiveShadow = true;
      ped.add(stoneRim);

      const turfTop = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.96, radius * 1.02, 0.06, 42),
        new THREE.MeshStandardMaterial({ color: pal.grassColor, roughness: 0.82 })
      );
      turfTop.position.y = 0.14;
      turfTop.receiveShadow = true;
      ped.add(turfTop);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 1.01, 0.038, 12, 48),
        new THREE.MeshStandardMaterial({
          color: ringColor,
          emissive: ringColor,
          emissiveIntensity: biome === 'starlight' ? 1.2 : 0.45,
          roughness: 0.25,
        })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.175;
      ped.add(ring);

      ped.position.set(x, 0, z);
      scene.add(ped);
    };

    if (mode === 'battle') {
      makePedestal(-1.88, 0.92, 1.24, 0xfacc15);
      makePedestal(1.88, -0.95, 1.32, 0xf43f5e);
    } else {
      makePedestal(0, 0, 1.48, 0xfbbf24);
    }

    // 4. 260 Instanced Curved 3D Swaying Grass Blades (No more traffic cones!)
    const bladeGeo = new THREE.PlaneGeometry(0.085, 0.38, 1, 3);
    bladeGeo.translate(0, 0.19, 0);
    const posAttr = bladeGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const y = posAttr.getY(i);
      const t = y / 0.38;
      // Taper tip & curve backward gently
      posAttr.setX(i, posAttr.getX(i) * (1 - t * 0.85));
      posAttr.setZ(i, t * t * 0.12);
    }
    bladeGeo.computeVertexNormals();

    const bladeMat = new THREE.MeshStandardMaterial({
      color: pal.grassColor,
      roughness: 0.78,
      side: THREE.DoubleSide,
    });
    const bladeCount = 260;
    const grassInst = new THREE.InstancedMesh(bladeGeo, bladeMat, bladeCount);
    const grassMeta: { x: number; z: number; rotY: number; scale: number; phase: number }[] = [];
    const dummy = new THREE.Object3D();
    for (let i = 0; i < bladeCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = (mode === 'battle' ? 3.55 : 2.15) + Math.random() * 5.2;
      const gx = Math.cos(ang) * rad;
      const gz = Math.sin(ang) * rad - 0.6;
      const sc = 0.7 + Math.random() * 0.95;
      const ry = Math.random() * Math.PI * 2;
      grassMeta.push({ x: gx, z: gz, rotY: ry, scale: sc, phase: Math.random() * Math.PI * 2 });
      dummy.position.set(gx, 0, gz);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      grassInst.setMatrixAt(i, dummy.matrix);
    }
    scene.add(grassInst);

    // 5. Wildflowers, Storybook Layered Trees, Wooden Fence & Cozy 3D RV Camper!
    const flowerColors = [0xf472b6, 0xfde047, 0xffffff, 0x60a5fa];
    const flowerGeo = new THREE.DodecahedronGeometry(0.085, 0);
    for (let i = 0; i < 32; i++) {
      const ang = (i / 32) * Math.PI * 2 + 0.15;
      const rad = (mode === 'battle' ? 3.8 : 2.3) + (i % 4) * 0.9;
      const fm = new THREE.Mesh(
        flowerGeo,
        new THREE.MeshStandardMaterial({
          color: flowerColors[i % flowerColors.length],
          emissive: flowerColors[i % flowerColors.length],
          emissiveIntensity: biome === 'starlight' ? 0.5 : 0.1,
          roughness: 0.6,
        })
      );
      fm.position.set(Math.cos(ang) * rad, 0.12, Math.sin(ang) * rad - 0.5);
      scene.add(fm);
    }

    // Storybook trees framing the battle meadow
    const treePlacements: [number, number, number][] =
      mode === 'battle'
        ? [[-5.6, -3.8, 1.35], [-4.2, -5.8, 1.05], [5.8, -3.5, 1.4], [4.5, -6.2, 1.15]]
        : [[-3.6, -2.8, 1.05], [3.8, -2.9, 1.1]];
    for (const [tx, tz, ts] of treePlacements) {
      const tr = buildStorybookTree(ts);
      tr.position.set(tx, 0, tz);
      scene.add(tr);
    }

    // Cozy Family RV Camper parked in the sunny Paldea background (Battle mode!)
    if (mode === 'battle') {
      const rv = buildCozy3DRV(pal.rvWindowGlow);
      rv.position.set(-2.3, 0, -5.9);
      rv.rotation.y = 0.28;
      rv.scale.setScalar(0.82);
      scene.add(rv);

      // Cute wooden camp fence along background
      const fenceMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.88 });
      for (let i = 0; i < 5; i++) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.65, 0.11), fenceMat);
        post.position.set(1.2 + i * 0.95, 0.32, -5.5);
        scene.add(post);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.08, 0.06), fenceMat);
      rail.position.set(3.1, 0.45, -5.5);
      scene.add(rail);
    }

    // 6. Fluffy Drifting 3D Clouds (or Twinkling Starfield at Starlight Camp!)
    const cloudList: THREE.Group[] = [];
    if (!pal.showStars) {
      const cloudSpots: [number, number, number, number][] = [
        [-6.5, 5.2, -10, 1.25],
        [1.5, 5.9, -12, 1.45],
        [7.2, 4.9, -10.5, 1.15],
      ];
      for (const [cx, cy, cz, cs] of cloudSpots) {
        const cl = buildFluffyCloud(cs);
        cl.position.set(cx, cy, cz);
        scene.add(cl);
        cloudList.push(cl);
      }
    } else {
      const starPos = new Float32Array(120 * 3);
      for (let i = 0; i < 120; i++) {
        starPos[i * 3] = (Math.random() - 0.5) * 28;
        starPos[i * 3 + 1] = 2.6 + Math.random() * 8;
        starPos[i * 3 + 2] = -14 - Math.random() * 6;
      }
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
      const stars = new THREE.Points(
        sGeo,
        new THREE.PointsMaterial({ color: 0xfef08a, size: 0.18, transparent: true, opacity: 0.9 })
      );
      scene.add(stars);
    }

    // Floating Golden Sunlit Pollen Motes / Fireflies
    const moteCount = 36;
    const moteArr = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      moteArr[i * 3] = (Math.random() - 0.5) * 9;
      moteArr[i * 3 + 1] = 0.4 + Math.random() * 3.2;
      moteArr[i * 3 + 2] = (Math.random() - 0.5) * 7;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(moteArr, 3));
    const motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({
        color: biome === 'starlight' ? 0xfde047 : 0xfffbeb,
        size: 0.11,
        transparent: true,
        opacity: 0.72,
      })
    );
    scene.add(motes);

    // Dizzy Orbiting 3D Stars
    const dizzyGroup = new THREE.Group();
    const dStarGeo = new THREE.OctahedronGeometry(0.15, 0);
    const dStarMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
    });
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(dStarGeo, dStarMat);
      const a = (i / 3) * Math.PI * 2;
      s.position.set(Math.cos(a) * 0.68, 0, Math.sin(a) * 0.68);
      dizzyGroup.add(s);
    }
    dizzyGroup.position.set(1.88, 2.38, -0.95);
    dizzyGroup.visible = false;
    scene.add(dizzyGroup);
    dizzyGroupRef.current = dizzyGroup;

    // 3D Glossy Poké Ball
    const pb = build3DPokeBall(ballKind);
    pb.visible = false;
    scene.add(pb);
    pokeballGroupRef.current = pb;

    // Responsive Resize
    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 300);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // Animation loop helpers
    const rigEuler = new THREE.Euler();
    const rigQuat = new THREE.Quaternion();
    const applyDelta = (slot: BoneSlot, rx: number, ry: number, rz: number) => {
      rigEuler.set(rx, ry, rz, 'XYZ');
      rigQuat.setFromEuler(rigEuler);
      slot.bone.quaternion.copy(slot.restQ).multiply(rigQuat);
    };

    const animateActor = (actor: ActiveActor | null, dt: number, t: number, now: number, isDizzy: boolean) => {
      if (!actor) return;
      if (actor.mixer) {
        actor.mixer.update(dt);
      } else if (actor.rig) {
        const ph = actor.phase;
        actor.rig.tails.forEach((slot, i) => {
          applyDelta(slot, 0, Math.sin(t * 5.2 + ph - i * 0.45) * 0.22, Math.sin(t * 3.8 + ph - i * 0.4) * 0.14);
        });
        actor.rig.ears.forEach((slot, i) => {
          const dir = i % 2 === 0 ? 1 : -1;
          const twitch = ((t * 0.45 + ph) % 1) < 0.16 ? Math.sin(t * 26) * 0.18 : Math.sin(t * 2.5 + ph) * 0.05;
          applyDelta(slot, 0, 0, dir * twitch);
        });
        actor.rig.wings.forEach((slot, i) => {
          const dir = i % 2 === 0 ? 1 : -1;
          applyDelta(slot, 0, dir * Math.sin(t * 6.0 + ph) * 0.28, dir * Math.sin(t * 6.0 + ph) * 0.22);
        });
        actor.rig.heads.forEach((slot) => {
          applyDelta(slot, Math.sin(t * 2.1 + ph) * 0.07, Math.sin(t * 1.5 + ph) * 0.14, Math.sin(t * 1.9 + ph) * 0.06);
        });
        actor.rig.arms.forEach((slot, i) => {
          const dir = i % 2 === 0 ? 1 : -1;
          applyDelta(slot, Math.sin(t * 3.6 + ph) * 0.12 * dir, 0, 0);
        });
      }

      const breath = 1 + Math.sin(t * 3.4 + actor.phase) * 0.03;
      actor.root.scale.set(1 / Math.sqrt(breath), breath, 1 / Math.sqrt(breath));

      let posX = actor.basePos.x;
      let posY = actor.basePos.y + (actor.floating ? Math.sin(t * 2.8 + actor.phase) * 0.18 : 0);
      let posZ = actor.basePos.z;
      let rotZ = Math.sin(t * 2.1 + actor.phase) * 0.032;
      let rotY = actor.baseYaw;

      if (mode === 'showcase') {
        if (!draggingRef.current.active) {
          dragYawRef.current += dt * 0.52;
        }
        rotY = actor.baseYaw + dragYawRef.current;
      }

      if (actor.hopStart > 0) {
        const hp = (now - actor.hopStart) / 520;
        if (hp < 1) {
          posY += Math.sin(hp * Math.PI) * 0.65;
          rotY += hp * Math.PI * 2;
        } else {
          actor.hopStart = 0;
        }
      }

      if (actor.lungeEnd > now) {
        const lp = (now - actor.lungeStart) / Math.max(1, actor.lungeEnd - actor.lungeStart);
        const arc = Math.sin(lp * Math.PI);
        posX += arc * 1.18;
        posZ -= arc * 0.55;
        posY += arc * 0.45;
      }

      if (actor.hitUntil > now) {
        posX += Math.sin(now * 0.065) * 0.18;
        rotZ += Math.sin(now * 0.05) * 0.22;
      } else if (isDizzy) {
        rotZ = Math.sin(t * 5.2) * 0.18;
      }

      actor.root.position.set(posX, posY, posZ);
      actor.root.rotation.set(0, rotY, rotZ);
    };

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const t = now * 0.001;

      // Gentle rolling wind wave across 260 grass blades
      for (let i = 0; i < bladeCount; i++) {
        const gm = grassMeta[i];
        dummy.position.set(gm.x, 0, gm.z);
        dummy.rotation.set(Math.sin(t * 2.2 + gm.phase + gm.x * 0.4) * 0.16, gm.rotY, 0);
        dummy.scale.setScalar(gm.scale);
        dummy.updateMatrix();
        grassInst.setMatrixAt(i, dummy.matrix);
      }
      grassInst.instanceMatrix.needsUpdate = true;

      // Drift fluffy 3D clouds
      for (let i = 0; i < cloudList.length; i++) {
        cloudList[i].position.x += dt * (0.14 + i * 0.04);
        if (cloudList[i].position.x > 12) cloudList[i].position.x = -12;
      }

      // Gently float sunlit pollen motes
      motes.rotation.y = t * 0.08;
      motes.position.y = Math.sin(t * 0.9) * 0.15;

      const curPhase = phaseRef.current;

      animateActor(playerActorRef.current, dt, t, now, false);
      if (enemyActorRef.current) {
        enemyActorRef.current.root.visible = curPhase !== 'throwing' && curPhase !== 'caught';
        animateActor(enemyActorRef.current, dt, t, now, curPhase === 'ready_catch');
      }
      animateActor(showcaseActorRef.current, dt, t, now, false);

      if (dizzyGroupRef.current) {
        dizzyGroupRef.current.visible = mode === 'battle' && curPhase === 'ready_catch';
        dizzyGroupRef.current.rotation.y = t * 3.8;
      }

      if (pokeballGroupRef.current) {
        if (curPhase === 'throwing') {
          pokeballGroupRef.current.visible = true;
          const elapsed = (now - throwStartRef.current) / 1000;
          if (elapsed < 0.45) {
            const p = elapsed / 0.45;
            pokeballGroupRef.current.position.set(
              THREE.MathUtils.lerp(-1.4, 1.88, p),
              0.95 + Math.sin(p * Math.PI) * 2.25,
              THREE.MathUtils.lerp(1.4, -0.95, p)
            );
            pokeballGroupRef.current.rotation.x += dt * 16;
          } else {
            const wT = elapsed - 0.45;
            pokeballGroupRef.current.position.set(1.88, 0.5, -0.95);
            pokeballGroupRef.current.rotation.set(0, -0.4, Math.sin(wT * 14) * 0.45);
          }
        } else {
          pokeballGroupRef.current.visible = false;
        }
      }

      // Projectiles
      for (let i = projectilesRef.current.length - 1; i >= 0; i--) {
        const proj = projectilesRef.current[i];
        proj.t += dt / proj.duration;
        const p = Math.min(1, proj.t);
        proj.group.position.lerpVectors(proj.start, proj.end, p);
        proj.group.position.y += Math.sin(p * Math.PI) * 0.85;
        proj.group.rotation.y += dt * 12;
        proj.group.rotation.x += dt * 8;

        if (p >= 1 && !proj.impacted) {
          proj.impacted = true;
          scene.remove(proj.group);
          projectilesRef.current.splice(i, 1);
          spawnBurst(proj.end, proj.colorHex, 34, 3.3);
          if (fxLightRef.current) {
            fxLightRef.current.color.setHex(proj.colorHex);
            fxLightRef.current.position.copy(proj.end);
            fxLightRef.current.intensity = 7;
          }
          shakeRef.current = 0.26;
          if (enemyActorRef.current) {
            enemyActorRef.current.hitUntil = now + 620;
            const dmgClip = pickBestClip(enemyActorRef.current.clips, enemyActorRef.current.dexNumber, 'damage');
            if (dmgClip && enemyActorRef.current.mixer) {
              const act = enemyActorRef.current.mixer.clipAction(dmgClip);
              act.reset().setLoop(THREE.LoopOnce, 1).play();
            }
          }
        }
      }

      // Shockwave rings
      for (let i = ringsRef.current.length - 1; i >= 0; i--) {
        const r = ringsRef.current[i];
        r.life += dt;
        const prog = r.life / r.maxLife;
        if (prog >= 1) {
          scene.remove(r.mesh);
          (r.mesh.material as THREE.Material).dispose();
          r.mesh.geometry.dispose();
          ringsRef.current.splice(i, 1);
        } else {
          r.mesh.scale.setScalar(1 + prog * 4.2);
          (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - prog) * 0.85;
        }
      }

      // Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const pt = particlesRef.current[i];
        pt.life += dt;
        const prog = pt.life / pt.maxLife;
        if (prog >= 1) {
          scene.remove(pt.mesh);
          (pt.mesh.material as THREE.Material).dispose();
          particlesRef.current.splice(i, 1);
        } else {
          pt.mesh.position.addScaledVector(pt.vel, dt);
          pt.vel.y -= 5.2 * dt;
          pt.mesh.rotation.x += dt * 6;
          pt.mesh.rotation.y += dt * 5;
          pt.mesh.scale.setScalar(pt.scale0 * (1 - prog * 0.85));
          (pt.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - prog;
        }
      }

      if (fxLightRef.current && fxLightRef.current.intensity > 0.05) {
        fxLightRef.current.intensity *= Math.pow(0.05, dt);
      }

      if (mode === 'battle') {
        const sx = shakeRef.current > 0.01 ? (Math.random() - 0.5) * shakeRef.current : 0;
        const sy = shakeRef.current > 0.01 ? (Math.random() - 0.5) * shakeRef.current : 0;
        shakeRef.current *= Math.pow(0.015, dt);
        camera.position.set(sx + Math.sin(t * 0.35) * 0.2, 2.75 + sy, 7.55);
        camera.lookAt(0, 1.0, -0.1);
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      pmrem.dispose();
      envRT.dispose();
      renderer.dispose();
      sceneRef.current = null;
      playerActorRef.current = null;
      enemyActorRef.current = null;
      showcaseActorRef.current = null;
      particlesRef.current = [];
      ringsRef.current = [];
      projectilesRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, biome]);

  // Mount Player 3D Model
  useEffect(() => {
    if (mode !== 'battle' || !playerPokemon || !sceneRef.current) return;
    let cancelled = false;
    const prev = playerActorRef.current;
    if (prev) {
      sceneRef.current.remove(prev.root);
      playerActorRef.current = null;
    }
    spawnActor(playerPokemon, new THREE.Vector3(-1.88, 0.17, 0.92), 1.65, Math.PI * 0.32, false).then(
      (actor) => {
        if (!actor || cancelled || !sceneRef.current) return;
        sceneRef.current.add(actor.root);
        playerActorRef.current = actor;
      }
    );
    return () => {
      cancelled = true;
    };
  }, [mode, biome, playerPokemon?.dexNumber]);

  // Mount Enemy 3D Model
  useEffect(() => {
    if (mode !== 'battle' || !enemyPokemon || !sceneRef.current) return;
    let cancelled = false;
    const prev = enemyActorRef.current;
    if (prev) {
      sceneRef.current.remove(prev.root);
      enemyActorRef.current = null;
    }
    spawnActor(enemyPokemon, new THREE.Vector3(1.88, 0.17, -0.95), 1.78, -Math.PI * 0.3, false).then(
      (actor) => {
        if (!actor || cancelled || !sceneRef.current) return;
        sceneRef.current.add(actor.root);
        enemyActorRef.current = actor;
        spawnBurst(new THREE.Vector3(1.88, 0.95, -0.95), enemyPokemon.skillHex, 20, 2.3);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [mode, biome, enemyPokemon?.dexNumber]);

  // Mount Showcase 3D Model
  useEffect(() => {
    if (mode !== 'showcase' || !showcasePokemon || !sceneRef.current) return;
    let cancelled = false;
    const prev = showcaseActorRef.current;
    if (prev) {
      sceneRef.current.remove(prev.root);
      showcaseActorRef.current = null;
    }
    dragYawRef.current = 0;
    spawnActor(showcasePokemon, new THREE.Vector3(0, 0.17, 0), 1.88, 0.15, silhouette).then(
      (actor) => {
        if (!actor || cancelled || !sceneRef.current) return;
        sceneRef.current.add(actor.root);
        showcaseActorRef.current = actor;
        if (!silhouette) {
          spawnBurst(new THREE.Vector3(0, 1.0, 0), showcasePokemon.skillHex, 18, 2.0);
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [mode, biome, showcasePokemon?.dexNumber, silhouette]);

  // Fire Sculpted Elemental 3D Projectile
  useEffect(() => {
    if (mode !== 'battle' || !attackTrigger || !sceneRef.current || !playerPokemon) return;
    const now = performance.now();
    if (playerActorRef.current) {
      playerActorRef.current.lungeStart = now;
      playerActorRef.current.lungeEnd = now + 560;
      const atkClip = pickBestClip(
        playerActorRef.current.clips,
        playerActorRef.current.dexNumber,
        'attack'
      );
      if (atkClip) {
        if (!playerActorRef.current.mixer) {
          playerActorRef.current.mixer = new THREE.AnimationMixer(playerActorRef.current.modelGroup);
        }
        const act = playerActorRef.current.mixer.clipAction(atkClip);
        act.reset().setLoop(THREE.LoopOnce, 1).play();
      }
    }

    const projGroup = buildElementalProjectile(playerPokemon);
    const start = new THREE.Vector3(-1.4, 1.18, 0.65);
    const end = new THREE.Vector3(1.88, 1.12, -0.95);
    projGroup.position.copy(start);
    sceneRef.current.add(projGroup);
    projectilesRef.current.push({
      group: projGroup,
      start,
      end,
      t: 0,
      duration: 0.44,
      colorHex: playerPokemon.skillHex,
      impacted: false,
    });
    spawnBurst(start, playerPokemon.skillHex, 16, 1.9);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attackTrigger]);

  // Track Poké Ball throw
  useEffect(() => {
    if (battlePhase === 'throwing') {
      throwStartRef.current = performance.now();
      if (sceneRef.current && pokeballGroupRef.current) {
        sceneRef.current.remove(pokeballGroupRef.current);
        const freshBall = build3DPokeBall(ballKind);
        sceneRef.current.add(freshBall);
        pokeballGroupRef.current = freshBall;
      }
      spawnBurst(new THREE.Vector3(1.88, 1.1, -0.95), 0xffffff, 24, 2.5);
    }
  }, [battlePhase, ballKind]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = { active: true, lastX: e.clientX, moved: false };
  };
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current.active) return;
    const dx = e.clientX - draggingRef.current.lastX;
    if (Math.abs(dx) > 3) draggingRef.current.moved = true;
    draggingRef.current.lastX = e.clientX;
    dragYawRef.current += dx * 0.014;
  };
  const handlePointerUp = () => {
    const wasTap = draggingRef.current.active && !draggingRef.current.moved;
    draggingRef.current.active = false;
    if (wasTap && mode === 'showcase' && showcaseActorRef.current) {
      showcaseActorRef.current.hopStart = performance.now();
      if (showcasePokemon) {
        spawnBurst(new THREE.Vector3(0, 1.1, 0), showcasePokemon.skillHex, 20, 2.4);
      }
      onTapShowcase?.();
    }
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className={`relative select-none touch-pan-y overflow-hidden ${className}`}
    >
      <div ref={mountRef} className="w-full h-full" />

      {/* Biome Switcher in Battle Mode */}
      {mode === 'battle' && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-3 left-3 z-20 flex gap-1 bg-black/35 backdrop-blur-md p-1 rounded-full"
        >
          {(['meadow', 'sunset', 'starlight'] as ArenaBiome[]).map((b) => (
            <button
              key={b}
              onClick={() => setBiome(b)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition ${
                biome === b ? 'bg-white text-slate-900 shadow' : 'text-white/90 hover:text-white'
              }`}
            >
              {b === 'meadow' ? '🌿 草原' : b === 'sunset' ? '🏖️ 日落' : '🌌 星夜'}
            </button>
          ))}
        </div>
      )}

      {loadingCount > 0 && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-white/85 backdrop-blur text-xs font-extrabold text-emerald-800 shadow pointer-events-none animate-pulse">
          ✨ 正在渲染高清 3D 宝可梦模型...
        </div>
      )}

      {mode === 'showcase' && !silhouette && (
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/35 backdrop-blur text-[11px] font-bold text-white pointer-events-none">
          👆 左右拖动 360° 欣赏 · 点一下跳起来发声！
        </div>
      )}
    </div>
  );
};
