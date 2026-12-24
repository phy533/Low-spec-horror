/* =====================================================
   저사양 호러 — ALPHA v1.0.0
   Three.js WebGL2 1인칭 공포: 밤의 학교 복도 탈출
   ===================================================== */
(function () {
'use strict';

const A = window.LSHAudio;
let THREE = null;

/* ---------------- DOM ---------------- */
const $ = function (id) { return document.getElementById(id); };
const dom = {};
['app', 'game', 'fxDark', 'fxDanger', 'fxNoise', 'fxFlash', 'hideMask', 'hud', 'keyVal', 'batFill', 'staFill',
 'btnMute', 'btnGear', 'btnPause', 'prompt', 'joy', 'joyKnob', 'btnAct', 'btnActIc', 'btnActTxt', 'btnRun', 'btnFlash',
 'hideHint', 'titleScreen', 'btnStart', 'btnTitleSettings', 'btnTitleLog', 'pauseModal', 'pauseInfo', 'btnResume',
 'btnPauseSettings', 'btnPauseRestart', 'btnPauseTitle', 'settingsModal', 'btnSettingsClose', 'setSens', 'sensVal',
 'setMute', 'setLowSpec', 'setEffects', 'setVibrate', 'logModal', 'btnLogClose', 'overScreen', 'overSub', 'overStats',
 'btnRetry', 'btnOverTitle', 'clearScreen', 'clearStats', 'btnAgain', 'btnClearTitle', 'boot', 'bootFill'
].forEach(function (id) { dom[id] = $(id); });

/* ---------------- 상수 ---------------- */
const W = 66, D = 34, WALL_H = 3.1;
const PLAYER_R = 0.36, EYE_H = 1.62;
const WALK = 3.15, RUN = 5.25;
const STAM_MAX = 100, STAM_DRAIN = 16, STAM_REGEN = 13;
const BATTERY_MAX = 100, BATTERY_DRAIN = 1.15, BATTERY_GAIN = 38;
const STALK_R = 0.33, STALK_PATROL = 1.28, STALK_SEARCH = 1.95, STALK_CHASE = 3.55;
const GS = 0.5, GW = Math.round(W / GS), GH = Math.round(D / GS);
const VERSION = 'ALPHA v1.0.0';

let TORCH_I = 46, SPILL_I = 1.1;

/* ---------------- 상태 ---------------- */
const S = {
  screen: 'boot', // boot | title | playing | paused | jump | gameover | clear
  time: 0, elapsed: 0,
  keys: 0, keysTotal: 3,
  battery: BATTERY_MAX, flashlight: true,
  stamina: STAM_MAX, running: false, runHold: false, regenDelay: 0,
  hideId: null, hideSpot: null,
  sens: 1.0, muted: false, lowSpec: false, effects: true, vibrate: true,
  danger: 0, shake: 0, hbT: 0,
  toast: '', toastT: 0,
  interact: null,
  jumpT: 0, exitOpen: 0,
  settingsReturn: false,
  ready: false
};

const player = {
  x: 4.2, z: 17.0, yaw: -Math.PI / 2, pitch: 0,
  bobT: 0, stepAcc: 0, hideOffYaw: 0, hideOffPitch: 0
};

const stalker = {
  x: 34.5, z: 17.05, yaw: Math.PI / 2, state: 'patrol', phase: 0, moving: false,
  path: [], waitT: 0, waitMax: 1, scanBase: 0, repathT: 0, lostT: 0, alertT: 0,
  lastKnown: { x: 34.5, z: 17 }, knowsHidden: false, stepAcc: 0, searchPhase: 'go', searchT: 0,
  model: null, legL: null, legR: null, armL: null, armR: null, head: null, body: null, torso: null, eyeSprite: null
};

const input = { moveX: 0, moveY: 0, joyId: null, joyMax: 44, joyCX: 0, joyCY: 0 };
const KB = {};
const look = { id: null, x: 0, y: 0 };

/* ---------------- Three.js 오브젝트 ---------------- */
let renderer, scene, cam;
let hemi, dirLight, torch, torchTarget, spill, exitLight;
let lockerMesh, deskTopMesh, deskLegMesh, seatMesh, backMesh, cbBaseMesh, wallLowMesh, wallUpMesh;
const wallBoxes = [];   // {x1,z1,x2,z2,h}
const lintelBoxes = []; // {x1,z1,x2,z2,y1,h}
const COL = [];         // colliders {x1,z1,x2,z2,h,kind}
let sightBoxes = [];
const hideSpots = [];
const doorLeaves = [];
const lampMeshes = [];
const items = [];
let stalkerRoot = null, jumpFace = null, exitDoorPivot = null;
let glowTex, lockerTex, floorTex, ceilTex, windowTex, noticeTex, boardTex, exitSignTex, faceTex, doorSignTex;

/* A* 작업용 */
const pathG = new Float32Array(GW * GH);
const pathF = new Float32Array(GW * GH);
const pathCame = new Int32Array(GW * GH);
const pathStamp = new Int32Array(GW * GH);
const pathClosed = new Uint8Array(GW * GH);
let pathEpoch = 0;
const gridBlocked = new Uint8Array(GW * GH);

/* ---------------- 유틸 ---------------- */
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function damp(cur, tgt, k, dt) { return cur + (tgt - cur) * (1 - Math.exp(-k * dt)); }
function turnToward(cur, tgt, maxStep) {
  let d = tgt - cur;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  if (Math.abs(d) <= maxStep) return tgt;
  return cur + Math.sign(d) * maxStep;
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function fmtTime(t) {
  const s = Math.max(0, Math.floor(t));
  const m = Math.floor(s / 60), ss = s % 60;
  return m + ':' + (ss < 10 ? '0' : '') + ss;
}
function vibrate(p) { try { if (S.vibrate && navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
function statHtml(pairs) {
  return pairs.map(function (p) { return '<div class="rs">' + p[0] + '<b>' + p[1] + '</b></div>'; }).join('');
}

/* =====================================================
   텍스처 (모두 캔버스 절차 생성)
   ===================================================== */
function makeTex(w, h, draw, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (rx || ry) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); }
  t.anisotropy = 4;
  return t;
}

function buildTextures() {
  glowTex = makeTex(128, 128, function (g) {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.28, 'rgba(255,255,255,0.62)');
    gr.addColorStop(0.62, 'rgba(255,255,255,0.16)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  });

  floorTex = makeTex(256, 256, function (g) {
    g.fillStyle = '#6b6a60'; g.fillRect(0, 0, 256, 256);
    let seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 4; tx++) {
      const v = 100 + Math.floor(rnd() * 22);
      g.fillStyle = 'rgb(' + (v + 8) + ',' + (v + 7) + ',' + (v - 4) + ')';
      g.fillRect(tx * 64 + 2, ty * 64 + 2, 60, 60);
      for (let k = 0; k < 26; k++) {
        g.fillStyle = 'rgba(' + (40 + Math.floor(rnd() * 40)) + ',' + (40 + Math.floor(rnd() * 40)) + ',35,' + (0.12 + rnd() * 0.16) + ')';
        g.fillRect(tx * 64 + 4 + rnd() * 56, ty * 64 + 4 + rnd() * 56, 1 + rnd() * 3, 1 + rnd() * 2);
      }
    }
    g.strokeStyle = '#3a3832'; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke();
    }
  }, W / 2.4, D / 2.4);

  ceilTex = makeTex(128, 128, function (g) {
    g.fillStyle = '#2a2f37'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#343a44'; g.fillRect(3, 3, 122, 122);
    g.strokeStyle = '#15181d'; g.lineWidth = 5;
    g.strokeRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 10; i++) g.fillRect(10 + i * 12, 20 + (i % 3) * 30, 4, 12);
  }, W / 2.4, D / 2.4);

  lockerTex = makeTex(128, 256, function (g) {
    const gr = g.createLinearGradient(0, 0, 128, 0);
    gr.addColorStop(0, '#4a5a60'); gr.addColorStop(0.5, '#5b6e75'); gr.addColorStop(1, '#46555b');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
    g.strokeStyle = '#232d31'; g.lineWidth = 8; g.strokeRect(4, 4, 120, 248);
    g.strokeStyle = 'rgba(255,255,255,0.09)'; g.lineWidth = 2; g.strokeRect(12, 12, 104, 232);
    g.fillStyle = '#182126';
    for (let i = 0; i < 4; i++) g.fillRect(34, 26 + i * 12, 60, 5);
    g.fillStyle = '#1a2429'; g.fillRect(34, 88, 60, 3);
    g.fillStyle = '#202b30'; g.fillRect(96, 112, 12, 44);
    g.fillStyle = '#9fb3b8'; g.fillRect(99, 118, 6, 10);
    g.fillStyle = '#c9d6d2'; g.fillRect(40, 96, 42, 18);
    g.fillStyle = '#3c4a4f';
    g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillText('2-1', 61, 111);
    g.fillStyle = 'rgba(0,0,0,0.22)';
    for (let i = 0; i < 22; i++) g.fillRect(14 + Math.random() * 100, 128 + Math.random() * 110, 1 + Math.random() * 14, 1);
    g.fillStyle = 'rgba(10,14,16,0.5)'; g.fillRect(0, 236, 128, 20);
  });

  windowTex = makeTex(256, 96, function (g) {
    const gr = g.createLinearGradient(0, 0, 0, 96);
    gr.addColorStop(0, '#22355f'); gr.addColorStop(0.55, '#152645'); gr.addColorStop(1, '#0c1730');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 96);
    const mg = g.createRadialGradient(196, 24, 2, 196, 24, 34);
    mg.addColorStop(0, 'rgba(230,240,255,0.95)'); mg.addColorStop(0.25, 'rgba(190,214,255,0.7)'); mg.addColorStop(1, 'rgba(150,180,255,0)');
    g.fillStyle = mg; g.fillRect(150, 0, 100, 70);
    g.fillStyle = '#dbe8ff'; g.beginPath(); g.arc(196, 24, 8, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#060b18';
    g.fillRect(0, 74, 256, 22);
    for (let i = 0; i < 9; i++) {
      const x = i * 30 + (i % 2) * 10;
      g.beginPath(); g.ellipse(x, 72, 14 + (i % 3) * 4, 16 + (i % 4) * 5, 0, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#070c17'; g.fillRect(20, 52, 26, 30); g.fillRect(118, 58, 18, 24);
    g.fillStyle = '#0a0f1b';
    for (let i = 1; i < 4; i++) g.fillRect(i * 64 - 3, 0, 6, 96);
    g.fillRect(0, 45, 256, 5);
    g.strokeStyle = '#0a0f1b'; g.lineWidth = 10; g.strokeRect(0, 0, 256, 96);
  });

  noticeTex = makeTex(192, 96, function (g) {
    g.fillStyle = '#3a2617'; g.fillRect(0, 0, 192, 96);
    g.fillStyle = '#6b4a2e'; g.fillRect(6, 6, 180, 84);
    const papers = [[16, 14, 40, 46, '#e2dcc8'], [62, 10, 34, 34, '#d8e3ee'], [102, 18, 44, 40, '#f0e7c8'], [152, 12, 30, 50, '#e6d3c8'], [58, 50, 52, 36, '#d9dfd2']];
    papers.forEach(function (p, i) {
      g.fillStyle = p[4]; g.fillRect(p[0], p[1], p[2], p[3]);
      g.fillStyle = 'rgba(40,44,52,0.55)';
      for (let l = 0; l < 4; l++) g.fillRect(p[0] + 4, p[1] + 7 + l * 7, p[2] - 8 - (l % 2) * 6, 2);
      g.fillStyle = i % 2 ? '#c33' : '#36c'; g.beginPath(); g.arc(p[0] + p[2] / 2, p[1] + 3, 2.6, 0, Math.PI * 2); g.fill();
    });
  });

  boardTex = makeTex(256, 80, function (g) {
    g.fillStyle = '#3f2c1c'; g.fillRect(0, 0, 256, 80);
    g.fillStyle = '#15362c'; g.fillRect(7, 7, 242, 66);
    g.strokeStyle = 'rgba(255,255,255,0.32)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(18, 26); g.lineTo(92, 25); g.stroke();
    g.beginPath(); g.moveTo(18, 44); g.lineTo(140, 42); g.stroke();
    g.beginPath(); g.moveTo(160, 24); g.lineTo(236, 28); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.14)';
    g.beginPath(); g.moveTo(30, 62); g.bezierCurveTo(70, 48, 110, 68, 160, 56); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(12, 54, 80, 10);
  });

  exitSignTex = makeTex(256, 72, function (g) {
    g.fillStyle = '#0a8a48'; g.fillRect(0, 0, 256, 72);
    const gr = g.createLinearGradient(0, 0, 0, 72);
    gr.addColorStop(0, 'rgba(120,255,180,0.30)'); gr.addColorStop(1, 'rgba(0,50,20,0.35)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 72);
    g.strokeStyle = '#c8ffdc'; g.lineWidth = 4; g.strokeRect(4, 4, 248, 64);
    g.fillStyle = '#f0fff5';
    g.font = '900 34px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('비상구  EXIT ▶', 128, 38);
  });

  doorSignTex = {};
  faceTex = makeTex(256, 256, function (g) {
    g.clearRect(0, 0, 256, 256);
    // 머리 실루엣
    g.fillStyle = 'rgba(4,5,8,0.96)';
    g.beginPath(); g.ellipse(128, 130, 108, 122, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(128, 250, 120, 70, 0, 0, Math.PI * 2); g.fill();
    // 창백한 얼굴
    const gr = g.createRadialGradient(128, 122, 18, 128, 132, 112);
    gr.addColorStop(0, '#d9d3cb'); gr.addColorStop(0.62, '#a9a39c'); gr.addColorStop(1, '#4e4a48');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(128, 132, 80, 104, 0, 0, Math.PI * 2); g.fill();
    // 이마 그림자/금
    g.strokeStyle = 'rgba(30,24,24,0.55)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(96, 54); g.lineTo(108, 90); g.lineTo(100, 112); g.stroke();
    g.beginPath(); g.moveTo(164, 62); g.lineTo(156, 96); g.stroke();
    // 눈구멍
    g.fillStyle = '#050507';
    g.beginPath(); g.ellipse(98, 124, 25, 31, 0.14, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(160, 122, 25, 31, -0.14, 0, Math.PI * 2); g.fill();
    // 붉은 눈동자
    [[98, 130], [160, 128]].forEach(function (e) {
      const eg = g.createRadialGradient(e[0], e[1], 1, e[0], e[1], 13);
      eg.addColorStop(0, '#fff0e8'); eg.addColorStop(0.3, '#ff5a3c'); eg.addColorStop(1, 'rgba(255,40,20,0)');
      g.fillStyle = eg; g.beginPath(); g.arc(e[0], e[1], 13, 0, Math.PI * 2); g.fill();
    });
    // 콧구멍
    g.fillStyle = 'rgba(8,6,8,0.85)';
    g.beginPath(); g.ellipse(126, 162, 5, 8, 0.2, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(137, 162, 5, 8, -0.2, 0, Math.PI * 2); g.fill();
    // 벌어진 입
    g.fillStyle = '#050307';
    g.beginPath(); g.ellipse(128, 204, 34, 42, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c9c2b6';
    for (let i = 0; i < 6; i++) g.fillRect(100 + i * 10, 166, 8, 14 + (i % 2) * 4);
    for (let i = 0; i < 5; i++) g.fillRect(104 + i * 10, 232, 8, 12);
    // 핏줄/그림자
    g.strokeStyle = 'rgba(110,20,16,0.5)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(90, 152); g.lineTo(84, 196); g.stroke();
    g.beginPath(); g.moveTo(170, 150); g.lineTo(176, 188); g.stroke();
    // 노이즈
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '255,255,255' : '0,0,0') + ',' + (0.03 + Math.random() * 0.05) + ')';
      g.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
    }
  });
}

function makeDoorSign(text) {
  return makeTex(128, 48, function (g) {
    g.fillStyle = '#141c2a'; g.fillRect(0, 0, 128, 48);
    g.strokeStyle = '#7b8aa0'; g.lineWidth = 3; g.strokeRect(3, 3, 122, 42);
    g.fillStyle = '#e8eef6'; g.font = '900 26px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 25);
  });
}

/* =====================================================
   맵 데이터
   ===================================================== */
const DOORS = [
  { x1: 10.0, x2: 11.9, side: 'n', label: '2-1' },
  { x1: 30.0, x2: 31.9, side: 'n', label: '2-2' },
  { x1: 52.0, x2: 53.9, side: 'n', label: '2-3' },
  { x1: 8.0, x2: 9.9, side: 's', label: '2-4' },
  { x1: 26.0, x2: 27.9, side: 's', label: '급식실' },
  { x1: 48.0, x2: 49.9, side: 's', label: '현관' }
];

const LOCKER_BANKS = [
  { x0: 1.2, n: 8 }, { x0: 12.6, n: 16 }, { x0: 32.6, n: 18 }, { x0: 54.6, n: 10 }
];
// 숨을 수 있는 사물함: [bankIndex, lockerIndex]
const HIDE_DEF = [[0, 4], [1, 4], [1, 13], [2, 6], [2, 15], [3, 5]];

const KEY_SPOTS = {
  N1: [[10.95, 12.2], [18.6, 5.6], [1.7, 10.5], [18.6, 11.2], [10.95, 5.2]],
  N2: [[30.95, 12.2], [23.3, 5.6], [40.3, 5.6], [23.3, 11.2], [30.95, 5.2]],
  N3: [[52.95, 12.2], [64.0, 11.2], [44.0, 5.6], [64.0, 5.6], [52.95, 5.2]],
  S1: [[8.85, 22.4], [1.7, 25.8], [16.1, 31.6], [16.1, 23.0], [8.85, 23.2]],
  S2: [[28.0, 22.4], [20.4, 31.5], [35.6, 28.5], [20.4, 25.5], [35.6, 24.0]],
  S3: [[48.85, 23.0], [62.5, 22.5], [41.0, 31.6], [62.5, 31.5], [54.0, 26.0], [47.5, 29.0]]
};
const BATTERY_SPOTS = [
  [13.0, 18.5], [45.5, 15.2], [22.5, 18.8], [56.0, 18.8], [30.95, 13.15], [8.85, 21.1], [48.85, 21.2],
  [28.0, 31.9], [62.0, 26.5], [3.0, 18.8], [39.5, 26.0], [16.2, 28.6], [23.4, 28.4], [44.0, 5.6],
  [10.95, 13.1], [52.95, 13.1], [60.5, 17.8], [7.5, 17.9], [35.6, 26.8], [41.0, 23.4]
];
const WAYPOINTS = [
  [3.8, 17.0], [12.0, 17.0], [20.5, 17.0], [31.0, 17.0], [42.0, 17.0], [52.9, 17.0], [60.5, 17.0], [63.2, 17.0],
  [10.95, 12.4], [10.95, 8.1], [10.95, 5.2],
  [30.95, 12.4], [30.95, 8.1], [30.95, 5.2],
  [52.95, 12.4], [52.95, 8.1], [52.95, 5.2],
  [8.85, 21.6], [8.85, 23.0],
  [27.95, 21.6], [27.95, 22.8],
  [48.85, 21.6], [50.5, 25.2], [54.0, 28.0]
];
const SPAWN_POINTS = [[60.5, 17.0], [52.95, 8.1], [50.5, 25.2], [27.95, 22.8], [30.95, 8.1]];

function wall(x1, z1, x2, z2, h) {
  h = h || WALL_H;
  COL.push({ x1: x1, z1: z1, x2: x2, z2: z2, h: h, kind: 'wall' });
  wallBoxes.push({ x1: x1, z1: z1, x2: x2, z2: z2, h: h });
}
function addCol(x1, z1, x2, z2, h, kind) {
  COL.push({ x1: x1, z1: z1, x2: x2, z2: z2, h: h, kind: kind });
}

/* =====================================================
   월드 구축
   ===================================================== */
function buildWorld() {
  // ---- 바닥 / 천장 ----
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.82, metalness: 0.04, color: 0xd8d8d0 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, D / 2);
  scene.add(floor);

  const ceilMat = new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.95, color: 0xb8bcc4 });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat);
  ceil.rotation.x = Math.PI / 2; ceil.position.set(W / 2, WALL_H, D / 2);
  scene.add(ceil);

  // ---- 벽 ----
  wall(0, 0, W, 0.4); wall(0, D - 0.4, W, D); wall(0, 0, 0.4, D); wall(W - 0.4, 0, W, D);
  const nDoors = [[10.0, 11.9], [30.0, 31.9], [52.0, 53.9]];
  const sDoors = [[8.0, 9.9], [26.0, 27.9], [48.0, 49.9]];
  function wallWithGaps(z1, z2, gaps) {
    let cur = 0.4;
    for (let i = 0; i < gaps.length; i++) {
      if (gaps[i][0] > cur) wall(cur, z1, gaps[i][0], z2);
      cur = gaps[i][1];
    }
    if (cur < W - 0.4) wall(cur, z1, W - 0.4, z2);
  }
  wallWithGaps(13.65, 14.0, nDoors);
  wallWithGaps(20.0, 20.35, sDoors);
  wall(20.8, 0.4, 21.15, 13.65);
  wall(41.8, 0.4, 42.15, 13.65);
  wall(17.8, 20.35, 18.15, 33.6);
  wall(37.8, 20.35, 38.15, 33.6);

  // 문 위 상인방(렌더 전용)
  DOORS.forEach(function (d) {
    const zc = d.side === 'n' ? 13.825 : 20.175;
    lintelBoxes.push({ x1: d.x1, z1: zc - 0.175, x2: d.x2, z2: zc + 0.175, y1: 2.15, h: WALL_H - 2.15 });
  });

  // ---- 벽 인스턴스 메시 ----
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const lowMat = new THREE.MeshStandardMaterial({ color: 0x315749, roughness: 0.78, metalness: 0.02 });
  const upMat = new THREE.MeshStandardMaterial({ color: 0x8e9288, roughness: 0.95, metalness: 0.0 });
  wallLowMesh = new THREE.InstancedMesh(unitBox, lowMat, wallBoxes.length);
  wallUpMesh = new THREE.InstancedMesh(unitBox, upMat, wallBoxes.length + lintelBoxes.length);
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  wallBoxes.forEach(function (b, i) {
    const dx = b.x2 - b.x1, dz = b.z2 - b.z1;
    const cx = (b.x1 + b.x2) / 2, cz = (b.z1 + b.z2) / 2;
    v3.set(cx, 1.06 / 2, cz); s3.set(dx, 1.06, dz); m4.compose(v3, q0, s3); wallLowMesh.setMatrixAt(i, m4);
    const uh = b.h - 1.06;
    v3.set(cx, 1.06 + uh / 2, cz); s3.set(dx, uh, dz); m4.compose(v3, q0, s3); wallUpMesh.setMatrixAt(i, m4);
  });
  lintelBoxes.forEach(function (b, i) {
    const dx = b.x2 - b.x1, dz = b.z2 - b.z1;
    const cx = (b.x1 + b.x2) / 2, cz = (b.z1 + b.z2) / 2;
    v3.set(cx, b.y1 + b.h / 2, cz); s3.set(dx, b.h, dz); m4.compose(v3, q0, s3); wallUpMesh.setMatrixAt(wallBoxes.length + i, m4);
  });
  wallLowMesh.instanceMatrix.needsUpdate = true; wallUpMesh.instanceMatrix.needsUpdate = true;
  wallLowMesh.frustumCulled = false; wallUpMesh.frustumCulled = false;
  scene.add(wallLowMesh); scene.add(wallUpMesh);

  // ---- 문틀 · 문짝 · 표지 ----
  const jambMat = new THREE.MeshStandardMaterial({ color: 0x3a2b1e, roughness: 0.8 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4a3624, roughness: 0.78 });
  DOORS.forEach(function (d) {
    const zc = d.side === 'n' ? 13.825 : 20.175;
    const mid = (d.x1 + d.x2) / 2;
    [-1, 1].forEach(function (s) {
      const jx = s < 0 ? d.x1 - 0.035 : d.x2 + 0.035;
      const j = new THREE.Mesh(new THREE.BoxGeometry(0.075, 2.16, 0.42), jambMat);
      j.position.set(jx, 1.08, zc); scene.add(j);
    });
    // 문짝 (활짝 열린 상태)
    const pivot = new THREE.Group();
    const hz = d.side === 'n' ? 13.73 : 20.27;
    pivot.position.set(d.x2 - 0.04, 0, hz);
    const geo = new THREE.BoxGeometry(0.94, 2.06, 0.05); geo.translate(-0.47, 1.03, 0);
    const leaf = new THREE.Mesh(geo, leafMat);
    // 문 손잡이
    const hMat = new THREE.MeshStandardMaterial({ color: 0x9aa2a8, metalness: 0.7, roughness: 0.35 });
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.13), hMat); hd.position.set(-0.86, 1.02, 0.05); leaf.add(hd);
    pivot.add(leaf); pivot.rotation.y = d.side === 'n' ? -1.72 : 1.72;
    scene.add(pivot);
    if (!doorSignTex[d.label]) doorSignTex[d.label] = makeDoorSign(d.label);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.3), new THREE.MeshBasicMaterial({ map: doorSignTex[d.label] }));
    sign.position.set(mid, 2.44, d.side === 'n' ? 14.012 : 19.988);
    if (d.side === 's') sign.rotation.y = Math.PI;
    scene.add(sign);
  });

  // ---- 창문 (북쪽 교실 + 현관 홀) ----
  const winMat = new THREE.MeshBasicMaterial({ map: windowTex, color: 0xc4d2ee });
  const winGeo = new THREE.PlaneGeometry(5.2, 1.72);
  [[5.6, 1.98, 0.415, 0], [15.0, 1.98, 0.415, 0], [26.0, 1.98, 0.415, 0], [36.6, 1.98, 0.415, 0],
   [47.5, 1.98, 0.415, 0], [58.5, 1.98, 0.415, 0],
   [44.5, 2.05, 33.585, Math.PI], [56.5, 2.05, 33.585, Math.PI]].forEach(function (w) {
    const m = new THREE.Mesh(winGeo, winMat);
    m.position.set(w[0], w[1], w[2]); m.rotation.y = w[3]; scene.add(m);
  });

  // ---- 사물함 (북쪽 복도 벽) ----
  const lockerMat = new THREE.MeshStandardMaterial({ map: lockerTex, roughness: 0.55, metalness: 0.35 });
  let total = 0; LOCKER_BANKS.forEach(function (b) { total += b.n; });
  lockerMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.92, 1.95, 0.45), lockerMat, total);
  let li = 0;
  LOCKER_BANKS.forEach(function (b) {
    const xEnd = b.x0 + b.n * 0.95 - 0.03;
    addCol(b.x0, 14.0, xEnd, 14.45, 1.95, 'locker');
    for (let i = 0; i < b.n; i++) {
      const cx = b.x0 + 0.46 + i * 0.95;
      v3.set(cx, 0.975, 14.225); s3.set(1, 1, 1); m4.compose(v3, q0, s3);
      lockerMesh.setMatrixAt(li++, m4);
    }
  });
  lockerMesh.instanceMatrix.needsUpdate = true; lockerMesh.frustumCulled = false;
  scene.add(lockerMesh);

  // 숨는 사물함 + 분필 표시
  const chalkMat = new THREE.MeshBasicMaterial({ color: 0xe4ddc8 });
  const chalkGeo = new THREE.PlaneGeometry(0.26, 0.07);
  HIDE_DEF.forEach(function (hd, idx) {
    const b = LOCKER_BANKS[hd[0]];
    const cx = b.x0 + 0.46 + hd[1] * 0.95;
    hideSpots.push({ id: idx, x: cx, z: 14.22, faceYaw: Math.PI });
    const mark = new THREE.Mesh(chalkGeo, chalkMat);
    mark.position.set(cx, 1.42, 14.453); mark.rotation.z = 0.5; scene.add(mark);
    const mark2 = new THREE.Mesh(chalkGeo, chalkMat);
    mark2.position.set(cx + 0.09, 1.36, 14.454); mark2.rotation.z = -0.35; mark2.scale.set(0.7, 1, 1); scene.add(mark2);
  });

  // ---- 책상·의자 (교실 2-1 ~ 2-4) ----
  const rooms = [
    { x0: 0.4, x1: 20.8, rows: [4.2, 7.0, 9.8], dir: -1 },   // N1 (북쪽 벽 칠판 → -z 방향)
    { x0: 21.15, x1: 41.8, rows: [4.2, 7.0, 9.8], dir: -1 }, // N2
    { x0: 42.15, x1: 65.6, rows: [4.2, 7.0, 9.8], dir: -1 }, // N3
    { x0: 0.4, x1: 17.8, rows: [24.6, 27.4, 30.2], dir: 1 }  // S1
  ];
  const desks = [];
  rooms.forEach(function (r) {
    const w = r.x1 - r.x0;
    const cols = [0.16, 0.38, 0.62, 0.84].map(function (k) { return r.x0 + k * w; });
    r.rows.forEach(function (rz) {
      cols.forEach(function (cx) {
        const chairZ = rz + (r.dir < 0 ? -0.72 : 0.72);
        desks.push({ x: cx, z: rz, cz: chairZ, dir: r.dir });
        const z1 = Math.min(rz - 0.32, chairZ - 0.24), z2 = Math.max(rz + 0.32, chairZ + 0.24);
        addCol(cx - 0.57, z1, cx + 0.57, z2, 0.95, 'desk');
      });
    });
  });
  const woodTop = new THREE.MeshStandardMaterial({ color: 0x8a7454, roughness: 0.78 });
  const woodSeat = new THREE.MeshStandardMaterial({ color: 0x5f4c36, roughness: 0.85 });
  const metalDark = new THREE.MeshStandardMaterial({ color: 0x2a2e34, roughness: 0.6, metalness: 0.4 });
  deskTopMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.05, 0.6), woodTop, desks.length);
  deskLegMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.7, 0.05), metalDark, desks.length * 4);
  seatMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.045, 0.42), woodSeat, desks.length);
  backMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.44, 0.045), woodSeat, desks.length);
  cbBaseMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.43, 0.36), metalDark, desks.length);
  let dli = 0;
  desks.forEach(function (d, i) {
    v3.set(d.x, 0.72, d.z); s3.set(1, 1, 1); m4.compose(v3, q0, s3); deskTopMesh.setMatrixAt(i, m4);
    [[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]].forEach(function (L) {
      v3.set(d.x + L[0], 0.35, d.z + L[1]); m4.compose(v3, q0, s3); deskLegMesh.setMatrixAt(dli++, m4);
    });
    v3.set(d.x, 0.46, d.cz); m4.compose(v3, q0, s3); seatMesh.setMatrixAt(i, m4);
    const backOff = d.dir < 0 ? 0.2 : -0.2;
    v3.set(d.x, 0.73, d.cz + backOff); m4.compose(v3, q0, s3); backMesh.setMatrixAt(i, m4);
    v3.set(d.x, 0.225, d.cz); m4.compose(v3, q0, s3); cbBaseMesh.setMatrixAt(i, m4);
  });
  [deskTopMesh, deskLegMesh, seatMesh, backMesh, cbBaseMesh].forEach(function (m) { m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; scene.add(m); });

  // 교탁
  const teacherSpots = [[2.2, 2.3, 1.5, 0.7], [23.3, 2.3, 1.5, 0.7], [63.0, 2.3, 1.5, 0.7], [12.6, 32.4, 1.5, 0.7]];
  teacherSpots.forEach(function (t) {
    const dt = new THREE.Mesh(new THREE.BoxGeometry(t[2], 0.86, t[3]), woodTop);
    dt.position.set(t[0], 0.43, t[1]); scene.add(dt);
    addCol(t[0] - t[2] / 2, t[1] - t[3] / 2, t[0] + t[2] / 2, t[1] + t[3] / 2, 0.9, 'desk');
  });

  // ---- 급식실 테이블 · 배식대 ----
  const steel = new THREE.MeshStandardMaterial({ color: 0x8d949a, roughness: 0.45, metalness: 0.5 });
  [24.2, 27.4, 30.6].forEach(function (tz) {
    const top = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.08, 1.1), steel);
    top.position.set(28.0, 0.76, tz); scene.add(top);
    [-2.3, 2.3].forEach(function (lx) {
      [-0.42, 0.42].forEach(function (lz) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), metalDark);
        leg.position.set(28.0 + lx, 0.36, tz + lz); scene.add(leg);
      });
    });
    [-0.92, 0.92].forEach(function (bz) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.07, 0.38), woodSeat);
      bench.position.set(28.0, 0.45, tz + bz); scene.add(bench);
      [-2.3, 2.3].forEach(function (lx) {
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.3), metalDark);
        bl.position.set(28.0 + lx, 0.22, tz + bz); scene.add(bl);
      });
    });
    addCol(25.3, tz - 1.18, 30.7, tz + 1.18, 0.82, 'table');
  });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(14, 0.95, 1.0), steel);
  counter.position.set(28.0, 0.475, 33.05); scene.add(counter);
  addCol(21.0, 32.5, 35.0, 33.6, 0.95, 'counter');

  // ---- 현관 홀: 사물함 · 벤치 · 정문 ----
  let hallLockerCount = 6;
  const hallLock = new THREE.InstancedMesh(new THREE.BoxGeometry(0.92, 1.95, 0.45), lockerMat, hallLockerCount);
  for (let i = 0; i < hallLockerCount; i++) {
    v3.set(40.2 + 0.46 + i * 0.95, 0.975, 20.625); s3.set(1, 1, 1); m4.compose(v3, q0, s3);
    hallLock.setMatrixAt(i, m4);
  }
  hallLock.instanceMatrix.needsUpdate = true; scene.add(hallLock);
  addCol(40.2, 20.4, 40.2 + hallLockerCount * 0.95 - 0.03, 20.85, 1.95, 'locker');

  [[57.5, 29.6], [42.0, 29.8]].forEach(function (b) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.45, 0.55), woodSeat);
    bench.position.set(b[0], 0.225, b[1]); scene.add(bench);
    addCol(b[0] - 1.5, b[1] - 0.275, b[0] + 1.5, b[1] + 0.275, 0.5, 'bench');
  });
  const mainDoor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.35, 0.09), new THREE.MeshStandardMaterial({ color: 0x39444b, roughness: 0.5, metalness: 0.5 }));
  mainDoor.position.set(50.5, 1.175, 33.56); scene.add(mainDoor);
  const mainFrame = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.55, 0.06), jambMat);
  mainFrame.position.set(50.5, 1.275, 33.58); scene.add(mainFrame);

  // ---- 게시판 · 칠판 ----
  const noticeMat = new THREE.MeshBasicMaterial({ map: noticeTex, color: 0xc9c2b4 });
  const noticeGeo = new THREE.PlaneGeometry(1.9, 0.95);
  [17.5, 36.5, 57.0].forEach(function (nx) {
    const m = new THREE.Mesh(noticeGeo, noticeMat);
    m.position.set(nx, 1.58, 19.985); m.rotation.y = Math.PI; scene.add(m);
  });
  const boardMat = new THREE.MeshBasicMaterial({ map: boardTex, color: 0xcfd4c8 });
  const boardGeo = new THREE.PlaneGeometry(4.4, 1.3);
  [[0.42, 1.62, 6.8, Math.PI / 2], [21.17, 1.62, 7.0, Math.PI / 2], [65.58, 1.62, 7.0, -Math.PI / 2], [8.85, 1.62, 33.585, Math.PI]].forEach(function (b) {
    const m = new THREE.Mesh(boardGeo, boardMat);
    m.position.set(b[0], b[1], b[2]); m.rotation.y = b[3]; scene.add(m);
  });

  // ---- 비상구 문 (동쪽 복도 끝) ----
  const exMat = new THREE.MeshStandardMaterial({ color: 0x2f5d4c, roughness: 0.5, metalness: 0.55, emissive: 0x0b2a1c, emissiveIntensity: 0.8 });
  exitDoorPivot = new THREE.Group();
  exitDoorPivot.position.set(65.5, 0, 16.0);
  const exGeo = new THREE.BoxGeometry(0.09, 2.3, 2.0); exGeo.translate(0, 1.15, 1.0);
  const exLeaf = new THREE.Mesh(exGeo, exMat); exitDoorPivot.add(exLeaf);
  const barMat = new THREE.MeshStandardMaterial({ color: 0xb9c4c4, metalness: 0.7, roughness: 0.35, emissive: 0x2c3a34, emissiveIntensity: 0.4 });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 1.4), barMat); bar.position.set(-0.07, 1.05, 1.0); exitDoorPivot.add(bar);
  scene.add(exitDoorPivot);
  // 창틀 (문 위 유리)
  const exWin = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.5), new THREE.MeshBasicMaterial({ map: windowTex, color: 0x8ea4c8 }));
  exWin.position.set(65.45, 1.82, 17.0); exWin.rotation.y = -Math.PI / 2; scene.add(exWin);

  const exSign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.48), new THREE.MeshBasicMaterial({ map: exitSignTex, fog: false }));
  exSign.position.set(65.42, 2.62, 17.0); exSign.rotation.y = -Math.PI / 2; scene.add(exSign);
  const exSignBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.54, 1.78), new THREE.MeshStandardMaterial({ color: 0x0b1a12, emissive: 0x0e5a30, emissiveIntensity: 0.8 }));
  exSignBack.position.set(65.54, 2.62, 17.0); scene.add(exSignBack);
  // 문 옆 초록 유도등
  const exBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.6), new THREE.MeshBasicMaterial({ color: 0x59ffa0, fog: false }));
  exBar.position.set(65.44, 2.25, 15.7); scene.add(exBar);

  // ---- 천장 조명 ----
  const lampGeo = new THREE.BoxGeometry(1.5, 0.07, 0.26);
  const lampDefs = [
    { x: 5.5, z: 17, mode: 'steady', i: 0.55 },
    { x: 15.5, z: 17, mode: 'steady', i: 0.95, light: 4.6 },
    { x: 26.0, z: 17, mode: 'flicker', i: 0.8 },
    { x: 36.5, z: 17, mode: 'dead', i: 0.05 },
    { x: 47.0, z: 17, mode: 'flicker', i: 0.85, light: 3.6 },
    { x: 58.0, z: 17, mode: 'steady', i: 0.5 },
    { x: 50.5, z: 27.0, mode: 'flicker', i: 0.6 }
  ];
  lampDefs.forEach(function (ld, i) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const m = new THREE.Mesh(lampGeo, mat);
    m.position.set(ld.x, WALL_H - 0.06, ld.z);
    scene.add(m);
    let pl = null;
    if (ld.light) {
      pl = new THREE.PointLight(0xd2e4c6, ld.light, 12.5, 1.6);
      pl.position.set(ld.x, WALL_H - 0.45, ld.z);
      scene.add(pl);
    }
    lampMeshes.push({ mesh: m, mat: mat, mode: ld.mode, base: ld.i, light: pl, lightBase: ld.light || 0, seed: i * 3.7 + 1 });
  });

  // ---- 조명 ----
  hemi = new THREE.HemisphereLight(0x33456b, 0x15171e, 0.52);
  scene.add(hemi);
  dirLight = new THREE.DirectionalLight(0x9db4e0, 0.42);
  dirLight.position.set(-12, 18, -16);
  scene.add(dirLight);
  exitLight = new THREE.PointLight(0x3bff92, 3.4, 8.5, 1.7);
  exitLight.position.set(64.5, 2.3, 17.0);
  scene.add(exitLight);

  // ---- 시야 차단용 박스 ----
  sightBoxes = COL.filter(function (c) { return c.h >= 1.55; });
}

/* ---------------- 추격자 모델 ---------------- */
function buildStalker() {
  stalkerRoot = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x07070b, roughness: 1.0, metalness: 0.0 });
  const body = new THREE.Group(); stalkerRoot.add(body); stalker.body = body;

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.6, 4, 10), mat);
  torso.position.y = 1.3; torso.scale.set(1.0, 1.0, 0.62); body.add(torso); stalker.torso = torso;
  // 어깨
  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.2), mat);
  shoulders.position.y = 1.66; body.add(shoulders);
  // 목
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 0.2, 8), mat);
  neck.position.y = 1.79; body.add(neck);
  // 머리
  const headG = new THREE.Group(); headG.position.y = 1.94; body.add(headG); stalker.head = headG;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), mat);
  head.scale.set(0.9, 1.18, 0.92); headG.add(head);
  // 눈
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3a2a, fog: false });
  [-0.062, 0.062].forEach(function (ex) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.027, 8, 8), eyeMat);
    e.position.set(ex, 1.975, -0.135); body.add(e);
  });
  const spMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xff2a1e, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.95 });
  const sp = new THREE.Sprite(spMat); sp.scale.set(0.38, 0.24, 1); sp.position.set(0, 1.975, -0.16); body.add(sp); stalker.eyeSprite = sp;

  // 팔
  function makeArm(sx) {
    const pv = new THREE.Group(); pv.position.set(sx * 0.31, 1.62, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.62, 4, 8), mat);
    arm.position.y = -0.38; pv.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat);
    hand.position.y = -0.74; hand.scale.set(0.9, 1.3, 0.7); pv.add(hand);
    body.add(pv); return pv;
  }
  stalker.armL = makeArm(-1); stalker.armR = makeArm(1);
  // 다리
  function makeLeg(sx) {
    const pv = new THREE.Group(); pv.position.set(sx * 0.115, 0.88, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.64, 4, 8), mat);
    leg.position.y = -0.4; pv.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.24), mat);
    foot.position.set(0, -0.78, -0.05); pv.add(foot);
    body.add(pv); return pv;
  }
  stalker.legL = makeLeg(-1); stalker.legR = makeLeg(1);

  scene.add(stalkerRoot);
  stalker.model = stalkerRoot;
  stalkerRoot.position.set(stalker.x, 0, stalker.z);
  stalkerRoot.rotation.y = stalker.yaw;
}

function animStalker() {
  const st = stalker;
  stalkerRoot.position.set(st.x, 0, st.z);
  stalkerRoot.rotation.y = st.yaw;
  const sw = st.moving ? Math.sin(st.phase) * (st.state === 'chase' ? 0.72 : 0.5) : 0;
  st.legL.rotation.x = sw; st.legR.rotation.x = -sw;
  if (st.state === 'chase') {
    st.armL.rotation.x = -1.18 + Math.sin(st.phase * 2) * 0.1;
    st.armR.rotation.x = -1.18 - Math.sin(st.phase * 2) * 0.1;
    st.torso.rotation.x = 0.2; st.head.rotation.x = -0.12;
  } else {
    st.armL.rotation.x = -sw * 0.7; st.armR.rotation.x = sw * 0.7;
    st.torso.rotation.x = 0.05; st.head.rotation.x = 0.1;
  }
  st.body.position.y = st.moving ? Math.abs(Math.sin(st.phase)) * 0.035 : Math.sin(S.time * 1.3) * 0.012;
  st.head.rotation.z = Math.sin(S.time * 0.8) * 0.07 + (st.state === 'chase' ? Math.sin(st.phase * 3) * 0.06 : 0);
  st.head.rotation.y = st.state === 'patrol' && st.waitT > 0 ? Math.sin(S.time * 1.1) * 0.4 : Math.sin(S.time * 0.5) * 0.12;
  st.moving = false;
}

/* ---------------- 손전등 · 점프스케어 얼굴 ---------------- */
function buildTorch() {
  torch = new THREE.SpotLight(0xfff0d2, TORCH_I, 28, 0.56, 0.6, 1.35);
  torch.position.set(0.26, -0.2, -0.05);
  torchTarget = new THREE.Object3D(); torchTarget.position.set(0.06, -0.12, -6);
  cam.add(torchTarget);
  torch.target = torchTarget;
  cam.add(torch);
  spill = new THREE.PointLight(0xffe9c8, SPILL_I, 3.2, 2.0);
  spill.position.set(0.1, -0.15, 0.1);
  cam.add(spill);
  torch.visible = false; spill.visible = false;
}

function buildJumpFace() {
  const mat = new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  jumpFace = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), mat);
  jumpFace.position.set(0, 0.0, -0.62);
  jumpFace.renderOrder = 999;
  jumpFace.visible = false;
  cam.add(jumpFace);
}

/* =====================================================
   충돌 · 시야 · A*
   ===================================================== */
function resolveCollision(x, z, r) {
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < COL.length; i++) {
      const c = COL[i];
      const cx = clamp(x, c.x1, c.x2), cz = clamp(z, c.z1, c.z2);
      let dx = x - cx, dz = z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        x = cx + dx / d * r; z = cz + dz / d * r;
      } else {
        // 박스 안쪽에 깊이 들어간 경우 가장 가까운 변으로
        const l = x - c.x1, rr = c.x2 - x, t = z - c.z1, b = c.z2 - z;
        const m = Math.min(l, rr, t, b);
        if (m === l) x = c.x1 - r; else if (m === rr) x = c.x2 + r;
        else if (m === t) z = c.z1 - r; else z = c.z2 + r;
      }
    }
  }
  x = clamp(x, 0.45 + r - 0.36, W - 0.45 - r + 0.36);
  z = clamp(z, 0.45 + r - 0.36, D - 0.45 - r + 0.36);
  return { x: x, z: z };
}

function spotFree(x, z, pad) {
  if (x < 0.5 + pad || z < 0.5 + pad || x > W - 0.5 - pad || z > D - 0.5 - pad) return false;
  for (let i = 0; i < COL.length; i++) {
    const c = COL[i];
    if (x > c.x1 - pad && x < c.x2 + pad && z > c.z1 - pad && z < c.z2 + pad) return false;
  }
  return true;
}

function segBox(ax, az, bx, bz, c) {
  let tmin = 0, tmax = 1;
  const dx = bx - ax, dz = bz - az;
  if (Math.abs(dx) < 1e-9) { if (ax < c.x1 || ax > c.x2) return false; }
  else {
    let t1 = (c.x1 - ax) / dx, t2 = (c.x2 - ax) / dx;
    if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }
  if (Math.abs(dz) < 1e-9) { if (az < c.z1 || az > c.z2) return false; }
  else {
    let t1 = (c.z1 - az) / dz, t2 = (c.z2 - az) / dz;
    if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }
  return true;
}
function segBlockedWall(ax, az, bx, bz) {
  for (let i = 0; i < sightBoxes.length; i++) if (segBox(ax, az, bx, bz, sightBoxes[i])) return true;
  return false;
}

function buildGrid() {
  for (let gz = 0; gz < GH; gz++) {
    for (let gx = 0; gx < GW; gx++) {
      const x = gx * GS + GS / 2, z = gz * GS + GS / 2;
      let b = (x < 0.8 || z < 0.8 || x > W - 0.8 || z > D - 0.8);
      if (!b) {
        for (let i = 0; i < COL.length; i++) {
          const c = COL[i];
          if (x > c.x1 - 0.3 && x < c.x2 + 0.3 && z > c.z1 - 0.3 && z < c.z2 + 0.3) { b = true; break; }
        }
      }
      gridBlocked[gz * GW + gx] = b ? 1 : 0;
    }
  }
}
function cellBlocked(gx, gz) { return gx < 0 || gz < 0 || gx >= GW || gz >= GH || gridBlocked[gz * GW + gx] === 1; }
function nearestFreeCell(x, z) {
  const gx = Math.floor(x / GS), gz = Math.floor(z / GS);
  if (!cellBlocked(gx, gz)) return [gx, gz];
  for (let r = 1; r <= 10; r++) {
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      if (!cellBlocked(gx + dx, gz + dz)) return [gx + dx, gz + dz];
    }
  }
  return null;
}
function lineFree(ax, az, bx, bz) {
  const d = Math.hypot(bx - ax, bz - az);
  const steps = Math.max(1, Math.ceil(d / 0.25));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (cellBlocked(Math.floor((ax + (bx - ax) * t) / GS), Math.floor((az + (bz - az) * t) / GS))) return false;
  }
  return true;
}
function findPath(sx, sz, tx, tz) {
  const s = nearestFreeCell(sx, sz), t = nearestFreeCell(tx, tz);
  if (!s || !t) return [];
  const sidx = s[1] * GW + s[0], tidx = t[1] * GW + t[0];
  if (sidx === tidx) return [[t[0] * GS + GS / 2, t[1] * GS + GS / 2]];
  pathEpoch++;
  const ep = pathEpoch;
  const heap = [];
  function push(idx, f) {
    heap.push([f, idx]); let i = heap.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; const tmp = heap[p]; heap[p] = heap[i]; heap[i] = tmp; i = p; }
  }
  function pop() {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last; let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        const tmp = heap[m]; heap[m] = heap[i]; heap[i] = tmp; i = m;
      }
    }
    return top;
  }
  function h(gx, gz) {
    const dx = Math.abs(gx - t[0]), dz = Math.abs(gz - t[1]);
    return (dx + dz) + (Math.SQRT2 - 2) * Math.min(dx, dz);
  }
  pathStamp[sidx] = ep; pathG[sidx] = 0; pathF[sidx] = h(s[0], s[1]); pathCame[sidx] = -1; pathClosed[sidx] = 0;
  push(sidx, pathF[sidx]);
  let found = false, guard = 0;
  while (heap.length && guard++ < 200000) {
    const top = pop(); const cur = top[1];
    if (pathClosed[cur] === 1 && pathStamp[cur] === ep) continue;
    pathClosed[cur] = 1;
    if (cur === tidx) { found = true; break; }
    const cx = cur % GW, cz = (cur - cx) / GW;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const nx = cx + dx, nz = cz + dz;
      if (cellBlocked(nx, nz)) continue;
      if (dx && dz && (cellBlocked(cx + dx, cz) || cellBlocked(cx, cz + dz))) continue;
      const nidx = nz * GW + nx;
      const step = (dx && dz) ? Math.SQRT2 : 1;
      const g = pathG[cur] + step;
      if (pathStamp[nidx] !== ep || g < pathG[nidx]) {
        pathStamp[nidx] = ep; pathG[nidx] = g; pathF[nidx] = g + h(nx, nz); pathCame[nidx] = cur; pathClosed[nidx] = 0;
        push(nidx, pathF[nidx]);
      }
    }
  }
  if (!found) return [];
  const pts = [];
  let cur = tidx;
  while (cur !== -1) { const cx = cur % GW, cz = (cur - cx) / GW; pts.push([cx * GS + GS / 2, cz * GS + GS / 2]); cur = pathCame[cur]; }
  pts.reverse();
  // 스무딩
  const full = [[sx, sz]].concat(pts);
  const out = []; let i = 0;
  while (i < full.length - 1) {
    let j = full.length - 1;
    while (j > i + 1 && !lineFree(full[i][0], full[i][1], full[j][0], full[j][1])) j--;
    out.push(full[j]); i = j;
  }
  while (out.length && Math.hypot(out[0][0] - sx, out[0][1] - sz) < 0.3) out.shift();
  return out;
}

/* =====================================================
   아이템
   ===================================================== */
let keyGeo = null, keyMat = null, batBodyGeo = null, batBandGeo = null, batBodyMat = null, batBandMat = null, glowSpriteMat = {};

function buildItemAssets() {
  keyMat = new THREE.MeshStandardMaterial({ color: 0xe9b855, emissive: 0xffa424, emissiveIntensity: 1.15, metalness: 0.75, roughness: 0.3 });
  batBodyMat = new THREE.MeshStandardMaterial({ color: 0x20352a, roughness: 0.5, metalness: 0.4, emissive: 0x0a2014, emissiveIntensity: 0.7 });
  batBandMat = new THREE.MeshStandardMaterial({ color: 0x8dffb8, emissive: 0x54ff96, emissiveIntensity: 1.6, roughness: 0.4 });
  glowSpriteMat.key = new THREE.SpriteMaterial({ map: glowTex, color: 0xffbe50, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.72 });
  glowSpriteMat.battery = new THREE.SpriteMaterial({ map: glowTex, color: 0x62ffa4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 });
}

function makeItem(type, x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const inner = new THREE.Group();
  group.add(inner);
  if (type === 'key') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.024, 8, 16), keyMat); ring.position.x = -0.15; inner.add(ring);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.04), keyMat); shaft.position.x = 0.1; inner.add(shaft);
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.095, 0.035), keyMat); t1.position.set(0.19, -0.06, 0); inner.add(t1);
    const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.035), keyMat); t2.position.set(0.11, -0.05, 0); inner.add(t2);
    inner.scale.setScalar(1.55);
    inner.position.y = 0.74;
    const sp = new THREE.Sprite(glowSpriteMat.key); sp.scale.set(1.35, 1.35, 1); sp.position.y = 0.74; group.add(sp);
  } else {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.19, 12), batBodyMat); inner.add(body);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.053, 0.06, 12), batBandMat); band.position.y = 0.02; inner.add(band);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.025, 8), batBodyMat); cap.position.y = 0.105; inner.add(cap);
    inner.scale.setScalar(1.65);
    inner.position.y = 0.56;
    const sp = new THREE.Sprite(glowSpriteMat.battery); sp.scale.set(1.0, 1.0, 1); sp.position.y = 0.56; group.add(sp);
  }
  return { type: type, x: x, z: z, group: group, inner: inner, taken: false, phase: Math.random() * 6.28, baseY: inner.position.y };
}

function removeItems() {
  for (let i = 0; i < items.length; i++) scene.remove(items[i].group);
  items.length = 0;
}

function spawnItems() {
  removeItems();
  const rooms = shuffle(Object.keys(KEY_SPOTS).slice());
  let placedKeys = 0;
  for (let r = 0; r < rooms.length && placedKeys < 3; r++) {
    const cands = KEY_SPOTS[rooms[r]].filter(function (s) { return spotFree(s[0], s[1], 0.42); });
    if (!cands.length) continue;
    const s = cands[Math.floor(Math.random() * cands.length)];
    items.push(makeItem('key', s[0], s[1]));
    placedKeys++;
  }
  // 후보가 부족할 때를 대비한 안전장치: 복도에라도 열쇠 배치
  const fallback = [[20.5, 17.0], [42.0, 17.0], [60.5, 18.0]];
  let fi = 0;
  while (placedKeys < 3 && fi < fallback.length) {
    items.push(makeItem('key', fallback[fi][0], fallback[fi][1])); placedKeys++; fi++;
  }
  const bc = shuffle(BATTERY_SPOTS.filter(function (s) { return spotFree(s[0], s[1], 0.42); }));
  let placedB = 0;
  for (let i = 0; i < bc.length && placedB < 5; i++) {
    let ok = true;
    for (let k = 0; k < items.length; k++) if (Math.hypot(items[k].x - bc[i][0], items[k].z - bc[i][1]) < 2.2) { ok = false; break; }
    if (!ok) continue;
    items.push(makeItem('battery', bc[i][0], bc[i][1])); placedB++;
  }
  for (let i = 0; i < items.length; i++) scene.add(items[i].group);
}

/* =====================================================
   게임 루프: 플레이어 · 추격자
   ===================================================== */
function toggleFlash() {
  if (S.screen !== 'playing') return;
  if (!S.flashlight && S.battery <= 0.5) { A.click(); showToast('배터리가 없다 — 바닥의 배터리를 찾자', 1.8); return; }
  S.flashlight = !S.flashlight;
  A.flashlight();
}

function applyLook(dx, dy) {
  const k = 0.0031 * S.sens;
  if (S.hideId) {
    player.hideOffYaw = clamp(player.hideOffYaw - dx * k, -0.62, 0.62);
    player.hideOffPitch = clamp(player.hideOffPitch - dy * k * 0.9, -0.42, 0.42);
  } else {
    player.yaw -= dx * k;
    player.pitch = clamp(player.pitch - dy * k * 0.9, -1.15, 1.15);
  }
}

function updatePlayer(dt) {
  const p = player;
  let mx = input.moveX, my = input.moveY;
  if (KB.KeyW || KB.ArrowUp) my += 1;
  if (KB.KeyS || KB.ArrowDown) my -= 1;
  if (KB.KeyD || KB.ArrowRight) mx += 1;
  if (KB.KeyA || KB.ArrowLeft) mx -= 1;
  const mlen = Math.hypot(mx, my);
  if (mlen > 1) { mx /= mlen; my /= mlen; }
  const moving = mlen > 0.08;

  const shift = !!(KB.ShiftLeft || KB.ShiftRight);
  const wantRun = (S.runHold || shift) && moving && S.stamina > 0.5;
  S.running = wantRun;
  if (S.running) {
    S.stamina = Math.max(0, S.stamina - STAM_DRAIN * dt);
    S.regenDelay = 0.85;
    if (S.stamina <= 0) { S.running = false; S.runHold = false; }
  } else {
    S.regenDelay -= dt;
    if (S.regenDelay <= 0) S.stamina = Math.min(STAM_MAX, S.stamina + STAM_REGEN * dt);
  }

  const speed = S.running ? RUN : WALK;
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
  const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
  let vx = fx * my + rx * mx, vz = fz * my + rz * mx;
  const vlen = Math.hypot(vx, vz);
  if (vlen > 1) { vx /= vlen; vz /= vlen; }
  const nx = p.x + vx * speed * dt, nz = p.z + vz * speed * dt;
  const res = resolveCollision(nx, nz, PLAYER_R);
  const moved = Math.hypot(res.x - p.x, res.z - p.z);
  p.x = res.x; p.z = res.z;

  if (moved > 0.0004) {
    p.bobT += moved * (S.running ? 2.35 : 2.8);
    p.stepAcc += moved;
    const stepLen = S.running ? 1.95 : 1.42;
    if (p.stepAcc >= stepLen) { p.stepAcc = 0; A.footstep(S.running); }
  } else {
    p.bobT += dt * 0.6;
  }
}

function updateHidden(dt) {
  const p = player;
  S.running = false;
  S.stamina = Math.min(STAM_MAX, S.stamina + STAM_REGEN * 1.5 * dt);
  p.yaw = Math.PI + p.hideOffYaw;
  p.pitch = p.hideOffPitch;
  p.x = S.hideSpot.x; p.z = 14.24;
}

function updateFlashlight(dt) {
  if (S.flashlight && S.battery > 0) {
    S.battery = Math.max(0, S.battery - BATTERY_DRAIN * dt);
    if (S.battery <= 0) {
      S.flashlight = false;
      A.flashlight();
      showToast('배터리 방전! 희미한 달빛만으로 비상구를 찾아야 한다', 2.8);
    }
  }
  const on = S.flashlight && S.battery > 0;
  let k = on ? 1 : 0;
  if (on && S.battery < 18) {
    k = 0.78 + 0.22 * Math.sin(S.time * 27);
    if (Math.random() < 0.05) k *= 0.35;
    k = Math.max(0.2, k);
  }
  torch.intensity = TORCH_I * k; torch.visible = on;
  spill.intensity = SPILL_I * k; spill.visible = on;
}

function updateCamera(dt) {
  if (S.hideId && S.hideSpot) {
    cam.position.set(S.hideSpot.x, 1.52 + Math.sin(S.time * 1.5) * 0.004, 14.24);
    cam.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
    return;
  }
  const p = player;
  const amp = S.running ? 0.06 : 0.032;
  const bobY = Math.sin(p.bobT * 2) * amp + Math.sin(S.time * 1.6) * 0.008;
  const roll = Math.sin(p.bobT) * (S.running ? 0.009 : 0.005);
  let sx = 0, sy = 0, sz = 0;
  if (S.shake > 0.0004 && S.effects) {
    const t = S.time;
    sx = Math.sin(t * 37.3) * S.shake * 0.9;
    sy = Math.sin(t * 29.1 + 1.3) * S.shake * 0.7;
    sz = Math.sin(t * 23.7 + 0.7) * S.shake * 1.2;
  }
  cam.position.set(p.x, EYE_H + bobY, p.z);
  cam.rotation.set(p.pitch + sx, p.yaw + sy, roll + sz, 'YXZ');
}

/* ---------------- 추격자 AI ---------------- */
function resetStalker() {
  const st = stalker;
  const far = SPAWN_POINTS.filter(function (p) { return Math.hypot(p[0] - player.x, p[1] - player.z) > 20; });
  const pool = far.length ? far : SPAWN_POINTS;
  const sp = pool[Math.floor(Math.random() * pool.length)];
  st.x = sp[0]; st.z = sp[1];
  st.yaw = Math.random() * Math.PI * 2;
  st.state = 'patrol'; st.path = []; st.waitT = 1.0 + Math.random() * 1.2; st.waitMax = st.waitT;
  st.scanBase = st.yaw; st.repathT = 0; st.lostT = 0; st.alertT = 0;
  st.lastKnown = { x: st.x, z: st.z };
  st.knowsHidden = false; st.phase = 0; st.moving = false; st.stepAcc = 0; st.searchPhase = 'go'; st.searchT = 0;
  st.model.visible = true;
}

function stalkerPickWaypoint() {
  const st = stalker;
  const cands = WAYPOINTS.filter(function (w) { return Math.hypot(w[0] - st.x, w[1] - st.z) > 5.5; });
  if (!cands.length) return;
  cands.sort(function (a, b) { return Math.hypot(a[0] - st.x, a[1] - st.z) - Math.hypot(b[0] - st.x, b[1] - st.z); });
  const pool = cands.slice(0, Math.min(7, cands.length));
  const w = pool[Math.floor(Math.random() * pool.length)];
  st.path = findPath(st.x, st.z, w[0], w[1]);
}

function enterSearch(st) {
  st.state = 'search'; st.waitT = 0; st.alertT = 0;
  st.searchPhase = 'go'; st.searchT = 0;
  st.path = findPath(st.x, st.z, st.lastKnown.x, st.lastKnown.z);
}

function updateStalker(dt) {
  const st = stalker, p = player;
  const dx = p.x - st.x, dz = p.z - st.z;
  const dist = Math.hypot(dx, dz);
  const los = !segBlockedWall(st.x, st.z, p.x, p.z);

  // ---- 감지 ----
  let sees = false, hears = false;
  if (!S.hideId) {
    if (dist < 2.3 && los) sees = true;
    else {
      const fx = -Math.sin(st.yaw), fz = -Math.cos(st.yaw);
      const cosA = (dx * fx + dz * fz) / (dist || 1e-3);
      const fovCos = st.state === 'chase' ? -0.05 : 0.36;
      let sight = (S.flashlight && S.battery > 0) ? 16.5 : 6.0;
      if (S.running) sight += 2.0;
      if (st.state === 'chase') sight += 4.0;
      if (dist < sight && cosA > fovCos && los) sees = true;
    }
    if (S.running && dist < 9.5) hears = true;
    else if (dist < 2.0) hears = true;
  }
  const noticed = sees || hears;

  if (st.alertT > 0) {
    st.alertT -= dt;
    if (noticed) { st.lastKnown.x = p.x; st.lastKnown.z = p.z; }
    if (st.alertT <= 0 && st.state === 'noticed') {
      st.state = 'chase'; st.lostT = 0; st.repathT = 0;
    }
  } else if (noticed) {
    st.lastKnown.x = p.x; st.lastKnown.z = p.z; st.lostT = 0;
    if (st.state === 'chase') { /* 유지 */ }
    else if (st.state === 'search') { st.state = 'chase'; st.repathT = 0; }
    else if (st.state !== 'noticed') {
      st.state = 'noticed'; st.alertT = 0.27; st.path = []; st.waitT = 0;
      A.sting(); vibrate(35);
    }
  }

  if (st.state === 'noticed') {
    // 플레이어 쪽으로 고개를 돌린다
    const ty = Math.atan2(-dx, -dz);
    st.yaw = turnToward(st.yaw, ty, dt * 7);
  } else if (st.state === 'chase') {
    if (!noticed) st.lostT += dt;
    const hideTarget = S.hideId && st.knowsHidden && S.hideSpot;
    if (hideTarget) {
      if (dist < 1.1 || Math.hypot(st.x - S.hideSpot.x, st.z - 14.9) < 1.0) { triggerJumpscare(); return; }
    }
    if (st.lostT > 4.2) { enterSearch(st); }
    else {
      st.repathT -= dt;
      if (st.repathT <= 0) {
        const gx = hideTarget ? S.hideSpot.x : st.lastKnown.x;
        const gz = hideTarget ? 15.0 : st.lastKnown.z;
        st.path = findPath(st.x, st.z, gx, gz);
        st.repathT = 0.42;
      }
    }
    if (!S.hideId && dist < 0.95) { triggerJumpscare(); return; }
  } else if (st.state === 'search') {
    if (st.searchPhase === 'go') {
      if (!st.path.length) { st.searchPhase = 'look'; st.searchT = 2.5; st.scanBase = st.yaw; }
    } else {
      st.searchT -= dt;
      st.yaw = st.scanBase + Math.sin((2.5 - st.searchT) * 2.4) * 1.15;
      if (st.searchT <= 0) { st.state = 'patrol'; st.waitT = 0; st.path = []; }
    }
  } else if (st.state === 'patrol') {
    if (st.waitT > 0) {
      st.waitT -= dt;
      st.yaw = st.scanBase + Math.sin((st.waitMax - st.waitT) * 1.7) * 0.8;
    } else if (!st.path.length) {
      st.waitT = 1.0 + Math.random() * 1.5; st.waitMax = st.waitT; st.scanBase = st.yaw;
      stalkerPickWaypoint();
    }
  }

  // ---- 이동 ----
  if (st.state !== 'noticed' && !(st.state === 'search' && st.searchPhase === 'look') && st.waitT <= 0 && st.path.length) {
    const spd = st.state === 'chase' ? STALK_CHASE : st.state === 'search' ? STALK_SEARCH : STALK_PATROL;
    const tgt = st.path[0];
    let mx = tgt[0] - st.x, mz = tgt[1] - st.z;
    const d = Math.hypot(mx, mz);
    if (d < 0.24) { st.path.shift(); }
    else {
      mx /= d; mz /= d;
      st.x += mx * spd * dt; st.z += mz * spd * dt;
      st.moving = true;
      const ty = Math.atan2(-mx, -mz);
      st.yaw = turnToward(st.yaw, ty, dt * (st.state === 'chase' ? 9 : 5));
      st.phase += dt * spd * 2.35;
      st.stepAcc += spd * dt;
      if (st.stepAcc > 1.45) {
        st.stepAcc = 0;
        const sv = 1 - dist / 11;
        if (sv > 0.05) A.stalkerStep(sv * (st.state === 'chase' ? 1.0 : 0.55));
      }
    }
  }
}

/* ---------------- 상호작용 ---------------- */
function updateInteract() {
  if (S.hideId) { S.interact = { type: 'leave', label: '나가기', ic: '🚪' }; return; }
  const p = player;
  let best = null, bestD = 1e9;
  const de = Math.hypot(p.x - 64.9, p.z - 17.0);
  if (de < 2.15 && (-Math.sin(p.yaw)) > 0.25) {
    S.interact = { type: 'exit', label: S.keys >= S.keysTotal ? '비상구 열기' : '비상구', ic: '🚪' };
    return;
  }
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.taken) continue;
    const d = Math.hypot(it.x - p.x, it.z - p.z);
    if (d < 1.45 && d < bestD) { bestD = d; best = { type: 'item', it: it, label: it.type === 'key' ? '열쇠 줍기' : '배터리 줍기', ic: it.type === 'key' ? '🔑' : '🔋' }; }
  }
  for (let i = 0; i < hideSpots.length; i++) {
    const hs = hideSpots[i];
    const d = Math.hypot(hs.x - p.x, hs.z - p.z);
    if (d < 1.4 && d < bestD) { bestD = d; best = { type: 'hide', hs: hs, label: '사물함에 숨기', ic: '🚪' }; }
  }
  const dm = Math.hypot(p.x - 50.5, p.z - 32.5);
  if (!best && dm < 2.0) best = { type: 'maindoor', label: '정문 확인', ic: '🚪' };
  S.interact = best;
}

function showToast(text, dur) { S.toast = text; S.toastT = dur || 2.0; }

function enterLocker(hs) {
  const st = stalker;
  S.hideId = hs.id; S.hideSpot = hs;
  player.x = hs.x; player.z = 14.24; player.hideOffYaw = 0; player.hideOffPitch = 0;
  const d = Math.hypot(st.x - hs.x, st.z - hs.z);
  if (st.state === 'chase' && d < 7.5) {
    st.knowsHidden = true; st.alertT = 0; st.lostT = 0; st.repathT = 0;
    A.sting();
  } else {
    st.knowsHidden = false;
    if (st.state === 'chase' || st.state === 'noticed') {
      st.lastKnown.x = player.x; st.lastKnown.z = 15.0;
      enterSearch(st);
    }
  }
  A.locker(); vibrate(16);
  S.running = false; S.runHold = false;
  input.moveX = 0; input.moveY = 0; resetJoy();
  dom.hideMask.classList.remove('off');
  dom.hideHint.classList.remove('off');
  showToast('사물함 안 — 틈새로 밖을 살핀다', 1.6);
}

function exitLocker() {
  const hs = S.hideSpot;
  if (!hs) return;
  S.hideId = null; S.hideSpot = null;
  stalker.knowsHidden = false;
  player.x = hs.x; player.z = 15.08; player.yaw = Math.PI; player.pitch = 0;
  A.locker(); vibrate(10);
  dom.hideMask.classList.add('off');
  dom.hideHint.classList.add('off');
}

function doInteract() {
  if (S.screen !== 'playing') return;
  const it = S.interact;
  if (!it) return;
  if (it.type === 'leave') { exitLocker(); S.interact = null; return; }
  if (it.type === 'item') {
    if (it.it.taken) return;
    it.it.taken = true;
    scene.remove(it.it.group);
    if (it.it.type === 'key') {
      S.keys++;
      A.key();
      if (S.keys >= S.keysTotal) showToast('열쇠 3개를 모두 모았다! 비상구로 가자', 3.0);
      else showToast('열쇠를 얻었다 (' + S.keys + '/3)', 1.8);
    } else {
      S.battery = Math.min(BATTERY_MAX, S.battery + BATTERY_GAIN);
      A.battery();
      showToast('배터리 충전 (+' + BATTERY_GAIN + '%)', 1.6);
    }
    vibrate(14);
    S.interact = null;
    return;
  }
  if (it.type === 'hide') { enterLocker(it.hs); S.interact = null; return; }
  if (it.type === 'exit') {
    if (S.keys >= S.keysTotal) clearGame();
    else { A.locked(); vibrate(35); showToast('비상구가 잠겨 있다 — 열쇠가 ' + (3 - S.keys) + '개 부족하다', 2.4); }
    return;
  }
  if (it.type === 'maindoor') { A.locked(); vibrate(30); showToast('정문은 굳게 잠겨 있다. 비상구를 찾자', 2.2); }
}

/* ---------------- 위험도 · 효과 ---------------- */
function updateDanger(dt) {
  const st = stalker;
  const dist = Math.hypot(st.x - player.x, st.z - player.z);
  const chasing = st.state === 'chase' || st.state === 'noticed';
  let d = clamp((13 - dist) / 11.5, 0, 1);
  if (chasing) d = Math.max(d, 0.38 + 0.62 * clamp((9 - dist) / 9, 0, 1));
  if (S.hideId) d *= 0.75;
  S.danger = damp(S.danger, d, 4.5, dt);

  if (S.danger > 0.07) {
    S.hbT -= dt;
    if (S.hbT <= 0) {
      A.heartbeat(S.danger * (chasing ? 1 : 0.78));
      S.hbT = 60 / (56 + 98 * S.danger);
    }
  } else S.hbT = 0;

  A.setDrone(chasing ? 1 : (st.state === 'search' ? 0.4 : 0));

  if (S.effects) {
    dom.fxDanger.style.opacity = (S.danger * 0.84).toFixed(3);
    if (S.danger > 0.55) dom.fxDanger.classList.add('on'); else dom.fxDanger.classList.remove('on');
    if (!S.lowSpec) dom.fxNoise.style.opacity = (0.045 + S.danger * 0.11).toFixed(3);
    S.shake = S.danger * 0.011 + (chasing ? 0.006 : 0);
  } else {
    dom.fxDanger.style.opacity = 0;
    S.shake = 0;
  }
}

/* ---------------- HUD ---------------- */
const hudCache = { keys: '', bat: -1, sta: -1, fl: null, dead: null, run: null, prompt: null, actShow: null, actLabel: '', actCls: '' };

function updateHUD() {
  const kt = S.keys + '/' + S.keysTotal;
  if (hudCache.keys !== kt) {
    hudCache.keys = kt;
    dom.keyVal.textContent = kt;
    dom.keyVal.parentElement.classList.toggle('full', S.keys >= S.keysTotal);
  }
  const bw = Math.max(0, Math.min(100, S.battery));
  if (hudCache.bat !== Math.round(bw)) {
    hudCache.bat = Math.round(bw);
    dom.batFill.style.width = bw.toFixed(0) + '%';
    dom.batFill.parentElement.parentElement.classList.toggle('low', bw <= 20);
  }
  const sw = Math.round(S.stamina);
  if (hudCache.sta !== sw) {
    hudCache.sta = sw;
    dom.staFill.style.width = sw + '%';
    dom.staFill.parentElement.parentElement.classList.toggle('tired', sw < 15);
  }
  const fl = S.flashlight && S.battery > 0;
  const dead = S.battery <= 0;
  if (hudCache.fl !== fl || hudCache.dead !== dead) {
    hudCache.fl = fl; hudCache.dead = dead;
    dom.btnFlash.classList.toggle('on', fl);
    dom.btnFlash.classList.toggle('dead', dead);
  }
  const runOn = S.running;
  if (hudCache.run !== runOn) { hudCache.run = runOn; dom.btnRun.classList.toggle('on', runOn); }

  let ptext = '', actShow = false, actLabel = '', actIc = '', actCls = 'abtn act';
  if (S.hideId) { actShow = true; actLabel = '나가기'; actIc = '🚪'; actCls = 'abtn act leave'; ptext = '사물함에 숨기'; }
  else if (S.interact) {
    actShow = true;
    if (S.interact.type === 'exit') {
      const ok = S.keys >= S.keysTotal;
      actLabel = ok ? '열기' : '잠김'; actIc = '🚪';
      actCls = ok ? 'abtn act exit' : 'abtn act';
      ptext = ok ? '비상구 열기' : '비상구 — 열쇠 ' + S.keys + '/3';
    } else if (S.interact.type === 'item') {
      actLabel = '줍기'; actIc = S.interact.ic; ptext = S.interact.label;
    } else if (S.interact.type === 'hide') {
      actLabel = '숨기'; actIc = '🚪'; ptext = '사물함에 숨기';
    } else {
      actLabel = '확인'; actIc = '🚪'; ptext = '정문 확인';
    }
  }
  if (S.toastT > 0) ptext = S.toast;
  if (hudCache.prompt !== ptext) {
    hudCache.prompt = ptext;
    dom.prompt.textContent = ptext;
    dom.prompt.classList.toggle('off', !ptext);
  }
  if (hudCache.actShow !== actShow) {
    hudCache.actShow = actShow;
    dom.btnAct.classList.toggle('off', !actShow);
  }
  if (actShow) {
    if (dom.btnAct.className !== actCls) dom.btnAct.className = actCls;
    const lab = actLabel + '|' + actIc;
    if (hudCache.actLabel !== lab) {
      hudCache.actLabel = lab;
      dom.btnActTxt.textContent = actLabel;
      dom.btnActIc.textContent = actIc;
    }
  }
}

/* ---------------- 화면 전환 ---------------- */
function unlockAudio() {
  try {
    const ctx = A.init();
    A.resume();
    A.setMuted(S.muted);
  } catch (e) {}
}

function startGame() {
  unlockAudio();
  S.screen = 'playing';
  S.elapsed = 0; S.keys = 0; S.battery = BATTERY_MAX; S.stamina = STAM_MAX;
  S.flashlight = true; S.running = false; S.runHold = false;
  S.hideId = null; S.hideSpot = null; S.danger = 0; S.shake = 0;
  S.toast = ''; S.toastT = 0; S.interact = null; S.regenDelay = 0; S.hbT = 0;
  S.jumpT = 0; S.exitOpen = 0;
  player.x = 4.2; player.z = 17.0; player.yaw = -Math.PI / 2; player.pitch = 0;
  player.bobT = 0; player.stepAcc = 0; player.hideOffYaw = 0; player.hideOffPitch = 0;
  exitDoorPivot.rotation.y = 0;
  [dom.titleScreen, dom.overScreen, dom.clearScreen, dom.pauseModal, dom.settingsModal, dom.logModal].forEach(function (e) { e.classList.add('hidden'); });
  dom.hud.classList.remove('off');
  dom.hideMask.classList.add('off'); dom.hideHint.classList.add('off');
  dom.fxFlash.classList.remove('on');
  dom.fxDanger.style.opacity = 0; dom.fxDanger.classList.remove('on');
  jumpFace.visible = false;
  spawnItems();
  resetStalker();
  resetJoy();
  A.setPlaying(true); A.setPaused(false); A.setDrone(0);
  hudCache.keys = ''; hudCache.bat = -1; hudCache.sta = -1; hudCache.fl = null; hudCache.dead = null; hudCache.run = null; hudCache.prompt = null; hudCache.actShow = null; hudCache.actCls = '';
}

function pauseGame() {
  if (S.screen !== 'playing') return;
  S.screen = 'paused';
  S.runHold = false; input.moveX = 0; input.moveY = 0; resetJoy();
  dom.pauseInfo.textContent = '열쇠 ' + S.keys + '/3 · ' + fmtTime(S.elapsed);
  dom.settingsModal.classList.add('hidden');
  dom.pauseModal.classList.remove('hidden');
  A.setPaused(true); A.setDrone(0);
  S.danger = 0; S.shake = 0;
  if (S.effects) dom.fxDanger.style.opacity = 0;
}

function resumeGame() {
  if (S.screen !== 'paused') return;
  dom.pauseModal.classList.add('hidden');
  dom.settingsModal.classList.add('hidden');
  S.screen = 'playing';
  A.setPaused(false);
}

function toTitle() {
  S.screen = 'title'; S.hideId = null; S.hideSpot = null; S.jumpT = 0;
  jumpFace.visible = false;
  S.toast = ''; S.toastT = 0; S.interact = null;
  [dom.overScreen, dom.clearScreen, dom.pauseModal, dom.settingsModal, dom.logModal].forEach(function (e) { e.classList.add('hidden'); });
  dom.hud.classList.add('off'); dom.hideMask.classList.add('off'); dom.hideHint.classList.add('off');
  dom.titleScreen.classList.remove('hidden');
  dom.fxFlash.classList.remove('on');
  dom.fxDanger.style.opacity = 0; dom.fxDanger.classList.remove('on');
  if (!S.lowSpec) dom.fxNoise.style.opacity = '';
  removeItems();
  resetTitleStalker();
  exitDoorPivot.rotation.y = 0;
  A.setPlaying(false); A.setPaused(false); A.setDrone(0);
  torch.visible = false; spill.visible = false;
  S.danger = 0; S.shake = 0;
}

function resetTitleStalker() {
  const st = stalker;
  st.model.visible = true;
  st.state = 'patrol'; st.path = []; st.waitT = 0; st.phase = 0; st.moving = false;
  st.alertT = 0; st.lostT = 0; st.knowsHidden = false;
  st.x = 27.5; st.z = 17.05; st.yaw = Math.PI / 2;
}

function triggerJumpscare() {
  if (S.screen !== 'playing') return;
  S.screen = 'jump'; S.jumpT = 0;
  S.running = false; S.runHold = false; S.hideId = null; S.hideSpot = null;
  dom.hud.classList.add('off'); dom.hideMask.classList.add('off'); dom.hideHint.classList.add('off');
  dom.fxFlash.classList.remove('on'); void dom.fxFlash.offsetWidth; dom.fxFlash.classList.add('on');
  jumpFace.visible = true;
  jumpFace.scale.setScalar(0.35);
  A.jumpscare(); A.setDrone(0); A.setPlaying(false);
  vibrate([90, 60, 160]);
}

function updateJump(dt) {
  S.jumpT += dt;
  const k = Math.min(1, S.jumpT / 0.32);
  const ease = 1 - Math.pow(1 - k, 3);
  jumpFace.scale.setScalar(0.35 + 0.9 * ease);
  jumpFace.position.set(Math.sin(S.jumpT * 43) * 0.018, Math.sin(S.jumpT * 35) * 0.018, -0.62 + 0.13 * ease);
  cam.position.set(player.x, EYE_H + Math.sin(S.jumpT * 55) * 0.03, player.z);
  cam.rotation.set(player.pitch + Math.sin(S.jumpT * 47) * 0.07, player.yaw + Math.sin(S.jumpT * 41) * 0.09, Math.sin(S.jumpT * 39) * 0.12, 'YXZ');
  if (S.jumpT > 1.12) showGameOver();
}

function showGameOver() {
  S.screen = 'gameover';
  jumpFace.visible = false;
  dom.fxFlash.classList.remove('on');
  dom.overSub.textContent = S.keys >= S.keysTotal ? '비상구까지 한 걸음 남았었다.' : '어둠 속에서 붙잡혔다.';
  dom.overStats.innerHTML = statHtml([['버틴 시간', fmtTime(S.elapsed)], ['모은 열쇠', S.keys + '/3'], ['남은 배터리', Math.round(S.battery) + '%']]);
  dom.overScreen.classList.remove('hidden');
}

function clearGame() {
  if (S.screen !== 'playing') return;
  S.screen = 'clear'; S.exitOpen = 0;
  S.hideId = null; S.hideSpot = null; S.runHold = false;
  A.exitOpen(); setTimeout(function () { A.chime(); }, 620);
  A.setDrone(0); A.setPlaying(false);
  dom.hud.classList.add('off'); dom.hideMask.classList.add('off'); dom.hideHint.classList.add('off');
  dom.fxDanger.style.opacity = 0; dom.fxDanger.classList.remove('on');
  dom.clearStats.innerHTML = statHtml([['탈출 시간', fmtTime(S.elapsed)], ['모은 열쇠', S.keys + '/3'], ['남은 배터리', Math.round(S.battery) + '%']]);
  dom.clearScreen.classList.remove('hidden');
  vibrate([20, 40, 20]);
  if (S.effects) S.shake = 0;
}

/* ---------------- 타이틀 카메라 ---------------- */
function updateTitle(dt) {
  const t = S.time;
  cam.position.set(8.2 + Math.sin(t * 0.09) * 1.1, 1.66 + Math.sin(t * 0.6) * 0.02, 17.32 + Math.sin(t * 0.14) * 0.35);
  cam.rotation.set(-0.03 + Math.sin(t * 0.21) * 0.012, -Math.PI / 2 + Math.sin(t * 0.08) * 0.07, Math.sin(t * 0.5) * 0.006, 'YXZ');
  stalker.x = 27.5; stalker.z = 17.05; stalker.yaw = Math.PI / 2 + Math.sin(t * 0.33) * 0.12;
  stalker.moving = false; stalker.phase = 0;
}

/* ---------------- 월드 연출 (조명 깜빡임 · 아이템 회전) ---------------- */
function updateWorldFx(dt) {
  const t = S.time;
  for (let i = 0; i < lampMeshes.length; i++) {
    const L = lampMeshes[i];
    let f = L.base;
    if (L.mode === 'flicker') {
      const n1 = Math.sin(t * 13.7 + L.seed) * Math.sin(t * 7.3 + L.seed * 2.1);
      const n2 = Math.sin(t * 31.1 + L.seed * 1.7);
      let on = n1 + n2 * 0.35 > 0.1;
      const burst = (Math.sin(t * 0.9 + L.seed) > 0.72);
      if (burst) on = (Math.sin(t * 47) > 0);
      f = on ? L.base * (0.85 + 0.15 * Math.abs(n2)) : L.base * 0.06;
    } else if (L.mode === 'steady') {
      f = L.base * (0.94 + 0.06 * Math.sin(t * 2.3 + L.seed));
    } else {
      f = L.base;
    }
    const c = 0.55 * f + 0.12;
    L.mat.color.setRGB(c * 1.05, c * 1.02, c * 0.82);
    if (L.light) L.light.intensity = L.lightBase * (f / Math.max(0.01, L.base)) * (L.base ? 1 : 0);
  }
  // 비상구등 미세 깜빡임
  exitLight.intensity = 3.3 + Math.sin(t * 3.1) * 0.25;

  // 아이템 부유·회전
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.taken) continue;
    it.inner.rotation.y += dt * 1.7;
    it.inner.position.y = it.baseY + Math.sin(t * 2.2 + it.phase) * 0.07;
  }
  // 비상구 문 열림
  if (S.screen === 'clear' && exitDoorPivot.rotation.y > -1.85) {
    exitDoorPivot.rotation.y = Math.max(-1.85, exitDoorPivot.rotation.y - dt * 1.6);
  }
}

/* ---------------- 메인 루프 ---------------- */
let lastT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - lastT) / 1000;
  lastT = now;
  if (!isFinite(dt) || dt < 0) dt = 0.016;
  if (dt > 0.05) dt = 0.05;
  S.time += dt;

  if (S.screen === 'title') {
    updateTitle(dt);
  } else if (S.screen === 'playing') {
    S.elapsed += dt;
    if (S.toastT > 0) S.toastT -= dt;
    if (S.hideId) updateHidden(dt); else updatePlayer(dt);
    updateFlashlight(dt);
    updateStalker(dt);
    if (S.screen === 'playing') {
      updateDanger(dt);
      updateInteract();
      updateCamera(dt);
      updateHUD();
    }
  } else if (S.screen === 'jump') {
    updateJump(dt);
  } else if (S.screen === 'paused') {
    dom.fxDanger.style.opacity = 0;
  }

  updateWorldFx(dt);
  animStalker();
  if (renderer) renderer.render(scene, cam);
}

/* =====================================================
   설정
   ===================================================== */
function loadSettings() {
  try {
    const j = JSON.parse(localStorage.getItem('lsh.v1.settings') || 'null');
    if (j) {
      if (typeof j.sens === 'number') S.sens = clamp(j.sens, 0.4, 2.2);
      S.muted = !!j.muted;
      S.lowSpec = !!j.lowSpec;
      S.effects = j.effects !== false;
      S.vibrate = j.vibrate !== false;
    }
  } catch (e) {}
  dom.setSens.value = String(S.sens);
}
function saveSettings() {
  try {
    localStorage.setItem('lsh.v1.settings', JSON.stringify({ sens: S.sens, muted: S.muted, lowSpec: S.lowSpec, effects: S.effects, vibrate: S.vibrate }));
  } catch (e) {}
}
function applySettings(save) {
  S.sens = clamp(parseFloat(dom.setSens.value) || 1.0, 0.4, 2.2);
  dom.sensVal.textContent = S.sens.toFixed(1) + '×';
  function setTgl(el, on, txt) { el.classList.toggle('on', on); el.textContent = txt || (on ? '켜짐' : '꺼짐'); el.setAttribute('aria-pressed', String(on)); }
  setTgl(dom.setMute, !S.muted); setTgl(dom.setLowSpec, S.lowSpec); setTgl(dom.setEffects, S.effects); setTgl(dom.setVibrate, S.vibrate);
  dom.btnMute.textContent = S.muted ? '🔇' : '🔊';
  dom.btnMute.classList.toggle('off2', S.muted);
  A.setMuted(S.muted);
  if (renderer) {
    const pr = S.lowSpec ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (scene && scene.fog) scene.fog.density = S.lowSpec ? 0.035 : 0.028;
  }
  dom.fxNoise.style.display = (S.effects && !S.lowSpec) ? '' : 'none';
  dom.fxDark.style.display = S.effects ? '' : 'none';
  if (!S.effects) { dom.fxDanger.style.opacity = 0; dom.fxDanger.classList.remove('on'); }
  if (save !== false) saveSettings();
}

function openSettings() {
  S.settingsReturn = (S.screen === 'playing');
  if (S.settingsReturn) {
    S.screen = 'paused';
    S.runHold = false; input.moveX = 0; input.moveY = 0; resetJoy();
    A.setPaused(true); A.setDrone(0);
    S.danger = 0; S.shake = 0;
    dom.fxDanger.style.opacity = 0;
    dom.pauseModal.classList.add('hidden');
  }
  dom.settingsModal.classList.remove('hidden');
}
function closeSettings() {
  dom.settingsModal.classList.add('hidden');
  if (S.settingsReturn) {
    S.settingsReturn = false;
    S.screen = 'playing';
    A.setPaused(false);
  }
}

/* =====================================================
   입력 · UI 바인딩
   ===================================================== */
function resetJoy() {
  input.joyId = null; input.moveX = 0; input.moveY = 0;
  if (dom.joyKnob) dom.joyKnob.style.transform = 'translate(0px, 0px)';
  if (dom.joy) dom.joy.classList.add('idle');
}

function bindInput() {
  const canvas = dom.game;

  // ---- 시점 드래그 (마우스·터치 공용) ----
  canvas.addEventListener('pointerdown', function (e) {
    if (S.screen !== 'playing') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (look.id !== null) return;
    look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });
  canvas.addEventListener('pointermove', function (e) {
    if (look.id !== e.pointerId) return;
    const dx = e.clientX - look.x, dy = e.clientY - look.y;
    look.x = e.clientX; look.y = e.clientY;
    applyLook(dx, dy);
  });
  function lookEnd(e) { if (look.id === e.pointerId) look.id = null; }
  canvas.addEventListener('pointerup', lookEnd);
  canvas.addEventListener('pointercancel', lookEnd);
  canvas.addEventListener('lostpointercapture', lookEnd);
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ---- 조이스틱 ----
  const joy = dom.joy, knob = dom.joyKnob;
  function joyMove(e) {
    const r = joy.getBoundingClientRect();
    input.joyCX = r.left + r.width / 2; input.joyCY = r.top + r.height / 2;
    const max = r.width / 2 - 20;
    input.joyMax = max;
    let dx = e.clientX - input.joyCX, dy = e.clientY - input.joyCY;
    const d = Math.hypot(dx, dy);
    if (d > max) { dx = dx / d * max; dy = dy / d * max; }
    knob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
    let nx = dx / max, ny = -dy / max;
    if (Math.hypot(nx, ny) < 0.14) { nx = 0; ny = 0; }
    input.moveX = nx; input.moveY = ny;
  }
  joy.addEventListener('pointerdown', function (e) {
    if (S.screen !== 'playing' || S.hideId) return;
    e.preventDefault(); e.stopPropagation();
    if (input.joyId !== null) return;
    input.joyId = e.pointerId;
    try { joy.setPointerCapture(e.pointerId); } catch (err) {}
    joy.classList.remove('idle');
    joyMove(e);
  });
  joy.addEventListener('pointermove', function (e) { if (e.pointerId !== input.joyId) return; e.preventDefault(); joyMove(e); });
  function joyEnd(e) { if (e.pointerId !== input.joyId) return; resetJoy(); }
  joy.addEventListener('pointerup', joyEnd);
  joy.addEventListener('pointercancel', joyEnd);
  joy.addEventListener('lostpointercapture', joyEnd);

  // ---- 조작 버튼 ----
  function bindPress(el, down, up) {
    if (!el) return;
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (S.screen !== 'playing') return;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      down(e);
    });
    if (up) {
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) {
        el.addEventListener(ev, function (e) { if (S.screen === 'playing' || ev === 'pointerup' || ev === 'pointercancel') up(e); });
      });
    }
  }
  bindPress(dom.btnFlash, function () { toggleFlash(); });
  bindPress(dom.btnRun, function () { S.runHold = true; }, function () { S.runHold = false; });
  bindPress(dom.btnAct, function () { doInteract(); });

  // ---- 상단 HUD 버튼 ----
  dom.btnMute.addEventListener('click', function () { S.muted = !S.muted; applySettings(); if (!S.muted) A.unlock && A.unlock(); });
  dom.btnGear.addEventListener('click', function () { unlockAudio(); openSettings(); });
  dom.btnPause.addEventListener('click', function () { pauseGame(); });

  // ---- 타이틀 ----
  dom.btnStart.addEventListener('click', function () { A.click(); startGame(); });
  dom.btnTitleSettings.addEventListener('click', function () { unlockAudio(); openSettings(); });
  dom.btnTitleLog.addEventListener('click', function () { dom.logModal.classList.remove('hidden'); });
  dom.btnLogClose.addEventListener('click', function () { dom.logModal.classList.add('hidden'); });
  dom.logModal.addEventListener('click', function (e) { if (e.target === dom.logModal) dom.logModal.classList.add('hidden'); });

  // ---- 설정 모달 ----
  dom.btnSettingsClose.addEventListener('click', function () { A.click(); closeSettings(); });
  dom.setSens.addEventListener('input', function () { applySettings(); });
  dom.setMute.addEventListener('click', function () { S.muted = !S.muted; A.click(); applySettings(); });
  dom.setLowSpec.addEventListener('click', function () { S.lowSpec = !S.lowSpec; A.click(); applySettings(); });
  dom.setEffects.addEventListener('click', function () { S.effects = !S.effects; A.click(); applySettings(); });
  dom.setVibrate.addEventListener('click', function () { S.vibrate = !S.vibrate; A.click(); if (S.vibrate) vibrate(20); applySettings(); });

  // ---- 일시정지 ----
  dom.btnResume.addEventListener('click', function () { A.click(); resumeGame(); });
  dom.btnPauseSettings.addEventListener('click', function () { A.click(); openSettings(); });
  dom.btnPauseRestart.addEventListener('click', function () { A.click(); startGame(); });
  dom.btnPauseTitle.addEventListener('click', function () { A.click(); toTitle(); });
  dom.pauseModal.addEventListener('click', function (e) { if (e.target === dom.pauseModal) resumeGame(); });

  // ---- 결과 ----
  dom.btnRetry.addEventListener('click', function () { A.click(); startGame(); });
  dom.btnAgain.addEventListener('click', function () { A.click(); startGame(); });
  dom.btnOverTitle.addEventListener('click', function () { A.click(); toTitle(); });
  dom.btnClearTitle.addEventListener('click', function () { A.click(); toTitle(); });

  // ---- 키보드 ----
  window.addEventListener('keydown', function (e) {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(code) >= 0) e.preventDefault();
    if (e.repeat) { KB[code] = true; return; }
    KB[code] = true;
    if (!dom.settingsModal.classList.contains('hidden')) {
      if (code === 'Escape') { closeSettings(); }
      return;
    }
    if (!dom.logModal.classList.contains('hidden')) {
      if (code === 'Escape') dom.logModal.classList.add('hidden');
      return;
    }
    if (S.screen === 'playing') {
      if (code === 'KeyF') toggleFlash();
      else if (code === 'KeyE' || code === 'Space') doInteract();
      else if (code === 'KeyP' || code === 'Escape') pauseGame();
    } else if (S.screen === 'paused') {
      if (code === 'KeyP' || code === 'Escape' || code === 'Enter') resumeGame();
    } else if (S.screen === 'title') {
      if (code === 'Enter') startGame();
    } else if (S.screen === 'gameover' || S.screen === 'clear') {
      if (code === 'Enter') startGame();
    }
  });
  window.addEventListener('keyup', function (e) { KB[e.code] = false; });
  window.addEventListener('blur', function () {
    for (const k in KB) KB[k] = false;
    S.runHold = false; resetJoy(); look.id = null;
    if (S.screen === 'playing') pauseGame();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && S.screen === 'playing') pauseGame();
  });
}

function onResize() {
  if (!renderer) return;
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(S.lowSpec ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(w, h, false);
  cam.aspect = w / h;
  cam.fov = (h > w) ? 84 : 72;
  cam.updateProjectionMatrix();
}

/* =====================================================
   초기화
   ===================================================== */
function init() {
  THREE = window.THREE;
  if (!THREE) throw new Error('Three.js를 불러오지 못했다');

  // 노이즈 타일
  (function () {
    const c = document.createElement('canvas'); c.width = c.height = 160;
    const g = c.getContext('2d'); const img = g.createImageData(160, 160);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255 | 0;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = Math.random() * 95 | 0;
    }
    g.putImageData(img, 0, 0);
    dom.app.style.setProperty('--noise-url', 'url(' + c.toDataURL('image/png') + ')');
  })();

  loadSettings();

  renderer = new THREE.WebGLRenderer({ canvas: dom.game, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
  renderer.setPixelRatio(S.lowSpec ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x04060a);
  scene.fog = new THREE.FogExp2(0x060911, S.lowSpec ? 0.035 : 0.028);

  cam = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.06, 150);
  cam.rotation.order = 'YXZ';
  scene.add(cam);

  buildTextures();
  buildWorld();
  buildGrid();
  buildStalker();
  buildTorch();
  buildJumpFace();
  buildItemAssets();
  bindInput();
  bindUIHelpers();
  applySettings(false);
  resetTitleStalker();

  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', function () { setTimeout(onResize, 150); });
  onResize();

  S.screen = 'title';
  dom.titleScreen.classList.remove('hidden');
  dom.hud.classList.add('off');
  if (dom.bootFill) dom.bootFill.style.width = '100%';
  dom.boot.classList.add('done');
  setTimeout(function () { dom.boot.style.display = 'none'; }, 500);

  S.ready = true;
  window.__LSH.ready = true;
  window.__lshReady = true;

  if ('serviceWorker' in navigator) {
    try { navigator.serviceWorker.register('./sw.js').catch(function () {}); } catch (e) {}
  }

  lastT = performance.now();
  requestAnimationFrame(frame);
}

function bindUIHelpers() {
  // 화면 밖 클릭으로 설정 닫기
  dom.settingsModal.addEventListener('click', function (e) { if (e.target === dom.settingsModal) closeSettings(); });
  // 타이틀 첫 터치에서 오디오 잠금 해제 시도
  dom.titleScreen.addEventListener('pointerdown', function () { unlockAudio(); }, { passive: true });
}

/* =====================================================
   공개 API
   ===================================================== */
window.__LSH = {
  version: VERSION,
  init: init,
  ready: false,
  debug: {
    state: S, player: player, stalker: stalker, hideSpots: hideSpots, waypoints: WAYPOINTS,
    keys: function () { return items.filter(function (i) { return i.type === 'key'; }).map(function (i) { return { x: i.x, z: i.z, taken: i.taken }; }); },
    batteries: function () { return items.filter(function (i) { return i.type === 'battery'; }).map(function (i) { return { x: i.x, z: i.z, taken: i.taken }; }); },
    start: startGame, pause: pauseGame, resume: resumeGame, toTitle: toTitle, interact: doInteract,
    setPlayer: function (x, z, yaw, pitch) { player.x = x; player.z = z; if (yaw != null) player.yaw = yaw; if (pitch != null) player.pitch = pitch; },
    look: function (yaw, pitch) { player.yaw = yaw; if (pitch != null) player.pitch = pitch; },
    setTorch: function (on) { S.flashlight = !!on; },
    setBattery: function (v) { S.battery = v; },
    giveKey: function (n) { S.keys = Math.min(3, S.keys + (n || 1)); },
    teleportStalker: function (x, z, yaw, state) {
      const st = stalker; st.x = x; st.z = z;
      if (yaw != null) st.yaw = yaw;
      if (state) st.state = state;
      st.path = []; st.waitT = 0; st.repathT = 0; st.alertT = 0; st.lostT = 0; st.knowsHidden = false;
    },
    freezeStalker: function (on) { stalker.waitT = on ? 9999 : 0; stalker.path = []; },
    forceChase: function () {
      const st = stalker; st.state = 'chase'; st.alertT = 0; st.lostT = 0; st.repathT = 0;
      st.lastKnown = { x: player.x, z: player.z };
    },
    enterHide: function (i) { enterLocker(hideSpots[i || 0]); },
    exitHide: exitLocker,
    forceClear: function () { S.keys = 3; clearGame(); },
    forceGameOver: triggerJumpscare,
    setTorchI: function (v) { TORCH_I = v; },
    setLights: function (h, d) { if (h != null) hemi.intensity = h; if (d != null) dirLight.intensity = d; },
    spotFree: spotFree,
    findPath: findPath,
    segBlockedWall: segBlockedWall,
    viewInfo: function () { return { w: window.innerWidth, h: window.innerHeight, fov: cam.fov, aspect: cam.aspect, dpr: renderer.getPixelRatio() }; }
  }
};

})();
