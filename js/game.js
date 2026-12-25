/* =====================================================
   저사양 호러 — ALPHA v1.2.0
   Three.js WebGL2 1인칭 공포: 밤의 학교 복도 탈출
   ===================================================== */
(function () {
'use strict';

const A = window.LSHAudio;
let THREE = null;

/* ---------------- DOM ---------------- */
const $ = function (id) { return document.getElementById(id); };
const dom = {};
['app', 'game', 'fxDark', 'fxDanger', 'fxNoise', 'fxFlash', 'hud', 'keyVal', 'batFill', 'staFill',
 'btnMute', 'btnGear', 'btnPause', 'prompt', 'joy', 'joyKnob', 'btnAct', 'btnActIc', 'btnActTxt', 'btnRun', 'btnFlash', 'btnCrouch',
 'noiseStat', 'noiseIc', 'noiseLab', 'rhythm', 'rhythmRound', 'rhDots', 'rhSweet', 'rhCursor', 'btnHold',
 'intro', 'introLine', 'introCount', 'btnIntroSkip', 'note', 'noteTitle', 'noteBody', 'btnNoteClose',
 'dialog', 'dlgWho', 'dlgLine', 'dlgChoices', 'dlgChoice1', 'dlgChoice2', 'dlgOk',
 'hideHint', 'titleScreen', 'btnStart', 'btnTitleSettings', 'btnTitleLog', 'pauseModal', 'pauseInfo', 'btnResume',
 'btnPauseSettings', 'btnPauseRestart', 'btnPauseTitle', 'settingsModal', 'btnSettingsClose', 'setSens', 'sensVal',
 'setMute', 'setLowSpec', 'setEffects', 'setVibrate', 'setFullscreen', 'logModal', 'btnLogClose', 'overScreen', 'overSub', 'overStats',
 'btnRetry', 'btnOverTitle', 'clearScreen', 'clearStats', 'btnAgain', 'btnClearTitle', 'boot', 'bootFill',
 'setDev', 'devHud', 'devToggle', 'devStat', 'devPanel', 'devGod', 'devBright', 'devInf', 'devFlash', 'devKeys', 'devBlackout', 'devHorror', 'devFreeze', 'devJump', 'devFloor'
].forEach(function (id) { dom[id] = $(id); });

/* ---------------- 상수 ---------------- */
const W = 66, D = 34, YARD_Z = 96, OUTER_Z = 104, WALL_H = 3.1;   // v1.2.0: 운동장 깊이 26m → 62m (교문↔정문 거리 ~62m)
const FLOOR_H = 3.4, FLOOR2_TOP = FLOOR_H + WALL_H;   // 비워 둔 빈 2층: 바닥·천장 높이
// v1.2.0: 정중앙 현관(정문) + 좌우 대칭 1층 복도(중앙 로비 → 서쪽·동쪽 날개) + 계단 2개
const ENTR_X = 33.0, ENTR_HX = 1.15;                 // 정문 위치 = 학교 건물 정중앙(x 33) · 문짝 반폭 1.15
const LOBBY_X0 = 27.0, LOBBY_X1 = 39.0, LOBBY_IN0 = 27.35, LOBBY_IN1 = 38.65, LOBBY_Z0 = 20.35;
const STAIR_Z0 = 18.3, STAIR_Z1 = 19.8;
const STAIRS = [
  { id: 'west', bx: 1.9, tx: 7.7, z0: STAIR_Z0, z1: STAIR_Z1, holeX0: 4.0, holeX1: 7.7 },      // 1층 바닥 x 1.9 → 꼭대기 7.7
  { id: 'east', bx: 64.1, tx: 58.3, z0: STAIR_Z0, z1: STAIR_Z1, holeX0: 58.3, holeX1: 62.0 }   // 좌우 대칭(동쪽)
];
const HEMI_I = 0.085, DIR_I = 0.05;
const PLAYER_R = 0.36, EYE_H = 1.58, EYE_CROUCH = 0.95, EYE_HIDE = 1.55;   // v1.1.4: 숨을 때 눈높이를 일반 사물함 통풍구 둘째 줄(1.531~1.569) 정중앙에 맞춤
const WALK = 3.15, RUN = 5.25, CROUCH_SPD = 1.72;
const STAM_MAX = 100, STAM_DRAIN = 16, STAM_REGEN = 13;
const BATTERY_MAX = 100, BATTERY_DRAIN = 1.15, BATTERY_GAIN = 38;
const STALK_R = 0.33, STALK_PATROL = 1.28, STALK_SEARCH = 1.95, STALK_CHASE = 3.55;
const GS = 0.5, GW = Math.round(W / GS), GH = Math.round(D / GS);
const VERSION = 'ALPHA v1.2.1';
const CUT_ARM_L = 2.05;      // 어둠에서 뻗어 나오는 괴물 팔: 어깨 → 손목 길이
const CUT_VOID_D = 3.7;      // 경비 아저씨가 서 있는 곳에서 바라보는 앞쪽 어둠 장막까지 거리
const CUT_REACH_T0 = 0.10;   // 팔이 어둠에서 뻗기 시작하는 시점
const CUT_GRAB_T = 0.62;     // 갈고리 손이 아저씨를 덥석 붙잡는 시점
const CUT_PULL_END = 1.62;   // 아저씨를 어둠 속으로 완전히 끌어들이는 시점
const JUMP_FALLBACK_DUR = 2.6; // 점프스케어 비명 길이(2.60초) — 이 시점에 맞춰 게임 오버로 전환
const PIXEL_RATIO_MAX = 1.15, PIXEL_RATIO_LOW = 0.85; // v1.1.3 픽셀 비율 상한(기본 1.15 · 저사양 0.85) — 모바일 GPU 부하 절감
const GUARD_WALK_SPD = 2.4;    // 경비 아저씨 동행 이동 속도 — 따라가기 좋은 속도
const GUARD_STOP_X = 4.6;      // 중앙 현관에서 먼 서쪽 복도 끝 벽(x 0.4) 앞 — 여기서 정전·피습
const GUARD_TALK_DIST = 2.4;   // 경비 아저씨가 학생 발소리를 듣고 다가와 멈춰 서는 대화 거리(m)
const GUARD_PATROL_X0 = 39.2, GUARD_PATROL_X1 = 60.0;   // 불 켜진 동쪽 복도 순찰 범위
const GUARD_START_X = 48.5, GUARD_Z = 17.15;

/* 청각 반경(m) — 괴물은 눈이 없다. 소리만 듣는다. */
const NOISE = { IDLE: 0, CROUCH: 2.0, WALK: 6.0, RUN: 15.0, FLASH: 8.0, PICKUP: 9.0, LOCKER: 10.5, EXIT: 12.0, SPLASH: 4.6, DOOR: 7.0 };
const CONTACT_CATCH = 1.15, CONTACT_NOTICE = 1.5;
const DOOR_OPEN = 1.5, RHYTHM_RANGE = 5.2, RHYTHM_ROUNDS = 10, RHYTHM_COOL = 12;
const INTRO_LINES = [
  '23:42 — 내일 제출할 숙제를 학교에 두고 왔다.',
  '비 오는 밤, 긴 운동장을 가로질러 불 켜진 학교 정문 앞에 섰다.',
  '빨리 챙겨서 나가면 될 줄 알았다.'
];
const KEY_NOTES = [
  { t: '쪽지 1 — 당직일지', b: '숙제는 챙겼는데 정문이 잠겼다. 정문 열쇠 3개가 교실과 급식실에 흩어져 있다.' },
  { t: '쪽지 2 — 누군가의 메모', b: '손전등 빛은 괜찮다. 절대 뛰지 마라. 웅크리고 걸어라. 놈이 사물함 앞에 서면 숨을 10번 참아라.' },
  { t: '쪽지 3 — 찢어진 마지막 줄', b: '열쇠가 다 모였다. 정중앙 현관, 그 정문이다. …뒤에서 발소리가 멈췄다.' }
];

// v1.1.5: 손전등 빔을 좁은 레이저 핫스팟(0.50rad·penumbra 0.42·decay 1.75·세기 78)에서
//         넓고 부드럽게 퍼지는 손전등(각도 0.80rad·penumbra 0.87·decay 1.05·세기 14·거리 30m)으로 조정 — 근거리 백색 포화 제거
let TORCH_I = 14, SPILL_I = 0.5;
const TORCH_ANGLE = 0.80, TORCH_PENUMBRA = 0.87, TORCH_DECAY = 1.05, TORCH_DIST = 30;

/* ---------------- 상태 ---------------- */
const S = {
  screen: 'boot', // boot | title | playing | paused | jump | gameover | clear
  time: 0, elapsed: 0,
  keys: 0, keysTotal: 3,
  battery: BATTERY_MAX, flashlight: true,
  stamina: STAM_MAX, running: false, runToggle: false, crouch: false, camH: EYE_H, moving: false, regenDelay: 0,
  hideId: null, hideSpot: null,
  noise: { last: null, heard: false }, flick: { mode: 0, t: 0, next: 1.4, k: 1, chain: 0 }, flickActive: false,
  hideSeq: null, rhythm: { active: false, round: 0, t: 0, dur: 0.95, cur: 0, sa: 0.4, sb: 0.68, cool: 0, msgT: 0 },
  rhythmFailPending: false, rhythmFailT: 0, introOn: false, introIdx: 0, introT: 0, noteT: 0,
  enteredSchool: false, entranceAngle: 1.5, boltT: 8, boltOn: 0,
  phase: 'yard', hemiBase: HEMI_I, dirBase: DIR_I, blackoutFlick: 1, blackoutT: 8, blackoutT2: 0,
  dialogOpen: false, pendingToast: null, talkPos: null, cutT: 0, cutDur: 2.25, cutX0: 0, cutZ0: 0, cutDir: 1, cutGrabbed: false, cutPause: false,
  hasFlashlight: false, torchPickPos: null,
  guard: makeGuardState(),
  guardShock: false, guardListenT: 0, stepEvent: 0, stairWalk: null, entranceSlamAt: 0,
  splashCount: 0, lastSplash: null,
  dlgStep: 0,
  sens: 1.0, muted: false, lowSpec: false, effects: true, vibrate: true, fullscreen: true,
  danger: 0, shake: 0, hbT: 0,
  toast: '', toastT: 0,
  interact: null,
  jumpT: 0, jumpDur: JUMP_FALLBACK_DUR, exitOpen: 0, levelY: 0,
  settingsReturn: false,
  dev: { on: false, god: false, bright: false, inf: false, frozen: false, hudT: 0 },
  ready: false
};

const player = {
  x: 4.2, z: 17.0, yaw: -Math.PI / 2, pitch: 0,
  bobT: 0, stepAcc: 0, hideOffYaw: 0, hideOffPitch: 0
};

// v1.2.0 경비 아저씨 상태 — 순찰 → (발소리) 접근 → 대화 → 서쪽 끝 복도로 동행 → 정전 충격
function makeGuardState() {
  return {
    x: GUARD_START_X, z: GUARD_Z, dir: -1, yaw: Math.PI / 2, phase: 0, talked: false, talk: false, approach: false, swing: 0, dirBeforeTalk: null,
    path: [], repathT: 0, moveYaw: Math.PI / 2, reachedStop: false, shock: false, walking: false
  };
}

const stalker = {
  x: 33.0, z: 17.05, yaw: Math.PI / 2, state: 'patrol', phase: 0, moving: false,
  path: [], waitT: 0, waitMax: 1, scanBase: 0, repathT: 0, lostT: 0, alertT: 0, heardT: -99, heardLabel: '',
  lastKnown: { x: 33.0, z: 17 }, soundPos: { x: 33.0, z: 17 }, knowsHidden: false, stepAcc: 0, searchPhase: 'go', searchT: 0, scanDur: 3, frozen: false,
  model: null, legL: null, legR: null, kneeL: null, kneeR: null, armL: null, armR: null, head: null, body: null, torso: null, upper: null,
  tailG: null, tentacles: [], eyeHaloMat: null, mats: null
};

const input = { moveX: 0, moveY: 0, joyId: null, joyMax: 44, joyCX: 0, joyCY: 0 };
const KB = {};
const look = { id: null, x: 0, y: 0 };

/* ---------------- Three.js 오브젝트 ---------------- */
let renderer, scene, cam;
let yardGroup = null, indoorGroup = null;      // v1.1.3: 야외/실내 구역 컬링용 그룹
let yardFacadeGroup = null;                    // v1.1.5: 야외 2~4층 외벽 장식(실내에선 안 보이므로 실내에서 끔)
let extInteriorGroup = null;                   // v1.2.1: 실외에서 정문·1층 창문 너머로 보이는 경량 1층 내부 뷰(로비·복도·교실)
let extDetailGroup = null;                     // v1.2.1: 그중 가구·문·게시판 세부(가까울 때만 — 먼 교문에선 드로우콜 절감)
let extLobbyLight = null, extCorridorLight = null;   // v1.2.1: 실외 1층 내부 뷰 조명(불 켜진 구간 + 가까울 때만)
let lampStripIM = null;                        // v1.2.1: 천장 형광등 10개 → InstancedMesh 1드로우콜(실내·실외 공용)
const extMirror = [];                          // v1.2.1: 실외 1층 내부 뷰로 복제할 1층 기본 메시(바닥·천장·벽·사물함·유도등)
const extMirrorDetail = [];                    // v1.2.1: 실외 1층 내부 뷰 세부 메시(책상·급식실·벤치·게시판·문)
let facadeGlassTex = [], glassSheenTex = null; // v1.2.1: 외벽 유리 텍스처(2~4층 변형 5종 + 1층 반사 시트)
let facadeWinStats = null;                     // v1.2.1: 외벽 창문 구성 통계(검증용)
let lampLights = [], floor2Lights = [], yardLampLight = null;   // 구간별로 켜고 끄는 동적 라이트
let perfFrameEma = 0;                          // 최근 프레임 간격 EMA(ms)
let hemi, dirLight, torch, torchTarget, spill, exitLight;
let lockerMesh, deskTopMesh, deskLegMesh, seatMesh, backMesh, cbBaseMesh, wallLowMesh, wallUpMesh;
const lowBoxes = [];    // 벽 렌더용(초록 아랫도장) {x1,z1,x2,z2,y0,y1}
const upBoxes = [];     // 벽 렌더용(회색 윗벽면) {x1,z1,x2,z2,y0,y1}
const windowSpecs = []; // 실제로 뚫린 창 개구부 {x0,x1,z1,z2,y0,y1}
const COL = [];         // colliders {x1,z1,x2,z2,h,kind,y0,y1}
let sightBoxes = [];
const hideSpots = [];
const doorLeaves = [];
const lampMeshes = [];
const items = [];
let hideInterior = null, hideInteriorLight = null;
let rainLines = null, rainVel = null, rainPairs = -1, entranceDoorL = null, entranceDoorR = null, entranceLight = null, entranceCol = null;
let doorLeafIM = null, doorHandleIM = null;                   // v1.2.0: 여닫는 교실 문 (InstancedMesh 인스턴스 회전)
let puddleMesh = null, puddles = [], splashPool = [];         // v1.2.0: 운동장 웅덩이 · 첨벙 파티클 풀
let _dQ = null, _dE = null, _dV = null, _dS = null, _dM = null, _dP = null, _lampC = null;
let guardRoot = null, guardHead = null, guardArmL = null, guardArmR = null, guardLegL = null, guardLegR = null, guardBeam = null, guardTorch = null;
let cutArmRoot = null, cutClawWrap = null, cutClawInner = null, cutClaw = null, cutVoid = null, cutGlow = null;
let dropTorch = null, dropTorchLight = null, dropTorchHalo = null;
let stalkerRoot = null, jumpFace = null, jumpHead = null, jumpLight = null, jumpTentacles = [], jumpHandL = null, jumpHandR = null, jumpMats = null;
let glowTex, lockerTex, floorTex, ceilTex, windowTex, noticeTex, boardTex, exitSignTex, doorSignTex, hideInnerTex, yardTex, gateSignTex, entranceSignTex, lockerNameTex, hideMarkTex, puddleTex, walkwayTex;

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
// 2층 바닥 높이: 좌우 계단 구간(z STAIR_Z0~STAIR_Z1)에서 x에 따라 부드럽게 오르내림 (v1.2.0: 서쪽·동쪽 두 계단)
function floorLevelY(x, z, curY) {
  const onTop = curY > FLOOR_H * 0.5;
  if (z >= STAIR_Z0 - 0.01 && z <= STAIR_Z1 + 0.01) {
    for (let i = 0; i < STAIRS.length; i++) {
      const st = STAIRS[i];
      const lo = Math.min(st.bx, st.tx), hi = Math.max(st.bx, st.tx);
      if (x < lo - 0.01 || x > hi + 0.01) continue;
      if (onTop && (x < st.holeX0 - 0.01 || x > st.holeX1 + 0.01)) return FLOOR_H;   // 2층 슬래브 위
      return clamp((x - st.bx) / (st.tx - st.bx), 0, 1) * FLOOR_H;
    }
  }
  return onTop ? FLOOR_H : 0;
}
function damp(cur, tgt, k, dt) { return cur + (tgt - cur) * (1 - Math.exp(-k * dt)); }
function turnToward(cur, tgt, maxStep) {
  let d = tgt - cur;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  if (Math.abs(d) <= maxStep) return tgt;
  return cur + Math.sign(d) * maxStep;
}
function lerpAngle(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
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
  t.anisotropy = 2;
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
    g.fillText('정문  EXIT ▶', 128, 38);
  });

  doorSignTex = {};
  hideInnerTex = makeTex(64, 128, function (g) {
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#242b32'); gr.addColorStop(0.5, '#303941'); gr.addColorStop(1, '#1c2228');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.strokeRect(1, 1, 62, 126);
    g.strokeStyle = 'rgba(255,255,255,0.07)';
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(6, 18 + i * 24); g.lineTo(58, 14 + i * 24); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,0.32)';
    for (let i = 0; i < 16; i++) g.fillRect(4 + Math.random() * 54, 4 + Math.random() * 118, 1 + Math.random() * 7, 1);
    g.fillStyle = 'rgba(165,180,195,0.3)';
    [[8, 8], [56, 8], [8, 120], [56, 120]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 2, 0, 6.28); g.fill(); });
  });

  yardTex = makeTex(256, 256, function (g) {
    g.fillStyle = '#212429'; g.fillRect(0, 0, 256, 256);
    let seed = 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (let i = 0; i < 900; i++) {
      const v = 20 + Math.floor(rnd() * 34);
      g.fillStyle = 'rgba(' + v + ',' + (v + 2) + ',' + (v + 6) + ',' + (0.25 + rnd() * 0.4).toFixed(2) + ')';
      g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 5, 1 + rnd() * 3);
    }
    // 비에 젖은 흙 · 웅덩이 반사
    for (let i = 0; i < 10; i++) {
      const x = rnd() * 256, y = rnd() * 256, r = 12 + rnd() * 34;
      const gr = g.createRadialGradient(x, y, 2, x, y, r);
      gr.addColorStop(0, 'rgba(140,165,200,0.22)'); gr.addColorStop(0.6, 'rgba(70,90,120,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.5, rnd() * 3, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(200,205,210,0.10)'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(128, 128, 92, 58, 0, 0, Math.PI * 2); g.stroke();
  }, 11, 10.3);

  gateSignTex = makeTex(512, 80, function (g) {
    g.fillStyle = '#18211e'; g.fillRect(0, 0, 512, 80);
    g.strokeStyle = '#8a7a52'; g.lineWidth = 4; g.strokeRect(4, 4, 504, 72);
    g.fillStyle = '#e8e2cc'; g.font = '900 40px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('저사양고등학교', 256, 43);
  });

  entranceSignTex = makeTex(256, 64, function (g) {
    g.fillStyle = '#2a2012'; g.fillRect(0, 0, 256, 64);
    g.strokeStyle = '#c9a05a'; g.lineWidth = 3; g.strokeRect(3, 3, 250, 58);
    g.fillStyle = '#ffd9a0'; g.font = '900 30px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('현  관', 128, 34);
  });

  // 사물함 문짝 하단 통판에 한 번만 붙는 2-1 이름표 (v1.1.3 — 전체 사물함 텍스처 반복 제거)
  lockerNameTex = makeTex(96, 48, function (g) {
    g.clearRect(0, 0, 96, 48);
    g.fillStyle = '#e7e3d5'; g.fillRect(6, 6, 84, 36);
    g.strokeStyle = '#8c897b'; g.lineWidth = 2; g.strokeRect(6, 6, 84, 36);
    g.fillStyle = '#262d33';
    g.font = '900 26px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('2-1', 48, 26);
  });

  // (v1.1.4) 숨는 사물함 표시 — 문짝 왼쪽 아래에 작고 깔끔하게 그린 분필 X 하나 (문짝 디자인 자체는 일반 사물함과 동일)
  hideMarkTex = makeTex(64, 64, function (g) {
    g.clearRect(0, 0, 64, 64);
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(236,232,218,0.95)';
    g.lineWidth = 7;
    g.beginPath(); g.moveTo(15, 13); g.lineTo(49, 51); g.stroke();
    g.beginPath(); g.moveTo(49, 13); g.lineTo(15, 51); g.stroke();
    g.strokeStyle = 'rgba(255,252,240,0.32)';   // 분필 가루 — 가는 덧선
    g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(18, 15); g.lineTo(46, 48); g.stroke();
    g.globalCompositeOperation = 'destination-out';   // 살짝 긁힌 분필 질감
    g.fillStyle = 'rgba(0,0,0,0.85)';
    [[22, 30, 3, 1.5], [38, 20, 2, 1.5], [30, 44, 3, 1.4], [44, 40, 2, 1.2], [20, 42, 2, 1.3]].forEach(function (q) { g.fillRect(q[0], q[1], q[2], q[3]); });
  });

  // v1.2.0: 운동장 웅덩이 — 반사되는 밤하늘·현관 불빛 하이라이트가 들어간 타원형 알파 텍스처
  puddleTex = makeTex(128, 128, function (g) {
    g.clearRect(0, 0, 128, 128);
    const gr = g.createRadialGradient(64, 64, 8, 64, 64, 62);
    gr.addColorStop(0, 'rgba(168,198,238,0.92)');
    gr.addColorStop(0.45, 'rgba(96,132,186,0.82)');
    gr.addColorStop(0.8, 'rgba(44,68,104,0.62)');
    gr.addColorStop(1, 'rgba(20,32,52,0)');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(64, 64, 62, 52, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(220,238,255,0.55)'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.ellipse(50, 48, 26, 11, -0.4, 0.15 * Math.PI, 0.95 * Math.PI); g.stroke();
    g.strokeStyle = 'rgba(255,236,200,0.40)'; g.lineWidth = 2.4;
    g.beginPath(); g.ellipse(84, 76, 20, 8, 0.3, 0.05 * Math.PI, 0.9 * Math.PI); g.stroke();
    g.strokeStyle = 'rgba(190,220,255,0.30)'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(64, 64, 40, 30, 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(235,246,255,0.5)';
    g.beginPath(); g.ellipse(38, 40, 8, 3, -0.5, 0, Math.PI * 2); g.fill();
  });
  // v1.2.0: 중앙 진입로 — 비에 젖은 보도블록
  walkwayTex = makeTex(128, 128, function (g) {
    g.fillStyle = '#4c5661'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#5a6570'; g.fillRect(2, 2, 60, 60); g.fillRect(66, 2, 60, 60); g.fillRect(2, 66, 60, 60); g.fillRect(66, 66, 60, 60);
    g.strokeStyle = '#333b44'; g.lineWidth = 4; g.strokeRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 1.5; g.strokeRect(5, 5, 54, 54); g.strokeRect(69, 5, 54, 54); g.strokeRect(5, 69, 54, 54); g.strokeRect(69, 69, 54, 54);
    g.fillStyle = 'rgba(20,26,34,0.35)';
    for (let i = 0; i < 26; i++) g.fillRect(4 + Math.random() * 118, 4 + Math.random() * 118, 2 + Math.random() * 10, 1 + Math.random() * 2);
  }, 3, 40);
  buildFacadeGlassTextures();   // v1.2.1: 외벽 창문 유리 텍스처
}

/* =====================================================
   v1.2.1: 비 오는 밤 외벽 창문 유리 — 2~4층 빈 교실 실루엣 5종 변형 + 1층 반투명 반사 시트
   ===================================================== */
function buildFacadeGlassTextures() {
  const GW = 512, GH = 208;
  function seeded(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
  // 공통: 유리에 비친 밤하늘 그라데이션 + 대각선 반사 띠 + 빗방울·흘려 내린 자국
  function glassSheen(g, w, h, rnd, strength) {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.55);
    sky.addColorStop(0, 'rgba(150,182,238,' + (0.20 * strength) + ')');
    sky.addColorStop(0.5, 'rgba(110,140,200,' + (0.07 * strength) + ')');
    sky.addColorStop(1, 'rgba(80,110,170,0)');
    g.fillStyle = sky; g.fillRect(0, 0, w, h * 0.55);
    for (let k = 0; k < 2; k++) {
      const x0 = w * (0.08 + k * 0.34 + rnd() * 0.08), bw = w * (0.07 + rnd() * 0.05);
      const gr = g.createLinearGradient(x0, 0, x0 + bw + 60, 0);
      gr.addColorStop(0, 'rgba(190,214,255,0)');
      gr.addColorStop(0.5, 'rgba(190,214,255,' + (0.11 * strength) + ')');
      gr.addColorStop(1, 'rgba(190,214,255,0)');
      g.save(); g.transform(1, 0, -0.42, 1, 60, 0); g.fillStyle = gr; g.fillRect(x0, 0, bw * 2.2, h); g.restore();
    }
    for (let i = 0; i < 26; i++) {
      const x = rnd() * w, y = rnd() * h * 0.92, r = 1.2 + rnd() * 1.9;
      g.fillStyle = 'rgba(205,226,255,' + (0.30 + rnd() * 0.3) + ')';
      g.beginPath(); g.ellipse(x, y, r * 0.8, r * 1.25, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,' + (0.45 + rnd() * 0.3) + ')';
      g.beginPath(); g.arc(x - r * 0.25, y - r * 0.4, r * 0.32, 0, Math.PI * 2); g.fill();
      if (rnd() < 0.42) {
        const len = 14 + rnd() * 58;
        g.strokeStyle = 'rgba(190,216,255,' + (0.12 + rnd() * 0.14) + ')'; g.lineWidth = 1.1;
        g.beginPath(); g.moveTo(x, y + r); g.quadraticCurveTo(x + (rnd() - 0.5) * 5, y + r + len * 0.5, x + (rnd() - 0.5) * 4, y + r + len); g.stroke();
      }
    }
    const wet = g.createLinearGradient(0, h * 0.72, 0, h);
    wet.addColorStop(0, 'rgba(120,150,200,0)'); wet.addColorStop(1, 'rgba(120,150,200,' + (0.09 * strength) + ')');
    g.fillStyle = wet; g.fillRect(0, h * 0.72, w, h * 0.28);
  }
  // 빈 교실 책상·의자 실루엣
  function desks(g, w, h, rnd, baseY, rows, color) {
    for (let r = 0; r < rows; r++) {
      const y = baseY - r * (h * 0.075), sc = 1 - r * 0.16;
      const dw = 44 * sc, dh = 13 * sc;
      const n = Math.ceil(w / (dw * 1.55));
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * (w / n) + (rnd() - 0.5) * 8;
        g.fillStyle = color;
        g.fillRect(x - dw / 2, y - dh, dw, dh * 0.36);
        g.fillRect(x - dw * 0.42, y - dh + dh * 0.36, 3 * sc, dh * 0.9);
        g.fillRect(x + dw * 0.42 - 3 * sc, y - dh + dh * 0.36, 3 * sc, dh * 0.9);
        g.fillRect(x - dw * 0.30, y - dh * 0.18, dw * 0.60, dh * 0.34);
        g.fillStyle = 'rgba(150,180,230,0.16)';
        g.fillRect(x - dw / 2, y - dh, dw, 1.4);
      }
    }
  }
  const variants = [];
  // 0) 달빛 든 빈 교실 — 달빛이 교실 바닥에 사선으로 드리우고 책상 줄이 어렴풋이
  variants.push(function (g, w, h) {
    const rnd = seeded(1013);
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#12203c'); bg.addColorStop(0.55, '#0c1628'); bg.addColorStop(1, '#060b16');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.save(); g.globalAlpha = 0.16; g.fillStyle = '#9fc0f2';
    g.beginPath(); g.moveTo(w * 0.10, h); g.lineTo(w * 0.30, h); g.lineTo(w * 0.62, h * 0.56); g.lineTo(w * 0.44, h * 0.56); g.closePath(); g.fill(); g.restore();
    g.fillStyle = 'rgba(8,14,26,0.85)'; g.fillRect(w * 0.40, h * 0.30, w * 0.26, h * 0.16);
    g.strokeStyle = 'rgba(90,120,165,0.22)'; g.lineWidth = 2; g.strokeRect(w * 0.40, h * 0.30, w * 0.26, h * 0.16);
    desks(g, w, h, rnd, h * 0.93, 3, '#04070f');
    glassSheen(g, w, h, rnd, 1.0);
  });
  // 1) 블라인드 반쯤 내린 창
  variants.push(function (g, w, h) {
    const rnd = seeded(2027);
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#16243f'); bg.addColorStop(1, '#070b15');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    desks(g, w, h, rnd, h * 0.96, 2, '#03060c');
    const slatH = 9, bottom = h * 0.64;
    for (let y = 2; y < bottom; y += slatH) {
      const off = (y * 0.13) % 2;
      g.fillStyle = 'rgba(150,175,208,0.30)';
      g.fillRect(0, y + off, w, slatH * 0.56);
      g.fillStyle = 'rgba(4,7,14,0.72)';
      g.fillRect(0, y + off + slatH * 0.56, w, slatH * 0.44);
    }
    g.fillStyle = '#1a2432'; g.fillRect(0, bottom - 3, w, 5);
    g.fillStyle = 'rgba(120,140,170,0.55)'; g.fillRect(0, bottom - 3, w, 1.4);
    g.strokeStyle = 'rgba(180,200,228,0.25)'; g.lineWidth = 1.2;
    for (let c = 1; c < 4; c++) { g.beginPath(); g.moveTo(w * c / 4, 0); g.lineTo(w * c / 4, bottom - 2); g.stroke(); }
    glassSheen(g, w, h, rnd, 0.8);
  });
  // 2) 커튼을 양옆으로 걷어 둔 창
  variants.push(function (g, w, h) {
    const rnd = seeded(3049);
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#101d36'); bg.addColorStop(1, '#070c17');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(5,9,17,0.72)'; g.fillRect(w * 0.20, h * 0.10, w * 0.60, h * 0.80);
    desks(g, w, h, rnd, h * 0.94, 2, '#02050b');
    for (let side = 0; side < 2; side++) {
      const cw = w * 0.245, x0 = side === 0 ? 0 : w - cw;
      for (let i = 0; i < 7; i++) {
        const fx = x0 + (cw * i) / 7;
        const fold = g.createLinearGradient(fx, 0, fx + cw / 7, 0);
        fold.addColorStop(0, 'rgba(96,116,150,0.56)'); fold.addColorStop(0.5, 'rgba(32,44,68,0.72)'); fold.addColorStop(1, 'rgba(120,140,172,0.50)');
        g.fillStyle = fold; g.fillRect(fx, 0, cw / 7 + 1, h);
      }
      g.fillStyle = 'rgba(150,170,205,0.5)'; g.fillRect(x0, 0, cw, 4);
    }
    g.strokeStyle = 'rgba(160,180,210,0.35)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 5); g.lineTo(w, 5); g.stroke();
    glassSheen(g, w, h, rnd, 0.9);
  });
  // 3) 빈 교실 실루엣 — 책상·교탁·벽시계·칠판이 어렴풋한 창
  variants.push(function (g, w, h) {
    const rnd = seeded(4073);
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0d1830'); bg.addColorStop(1, '#050911');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(26,42,70,0.55)'; g.fillRect(0, h * 0.16, w, h * 0.42);
    g.fillStyle = 'rgba(120,150,200,0.28)'; g.fillRect(w * 0.10, h * 0.26, w * 0.13, h * 0.22); g.fillRect(w * 0.78, h * 0.26, w * 0.13, h * 0.22);
    g.fillStyle = 'rgba(7,11,20,0.9)'; g.fillRect(w * 0.36, h * 0.27, w * 0.28, h * 0.15);
    g.strokeStyle = 'rgba(80,105,148,0.30)'; g.lineWidth = 2; g.strokeRect(w * 0.36, h * 0.27, w * 0.28, h * 0.15);
    g.fillStyle = 'rgba(170,190,220,0.5)'; g.beginPath(); g.arc(w * 0.69, h * 0.24, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0b111c'; g.beginPath(); g.arc(w * 0.69, h * 0.24, 7, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(190,210,235,0.65)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(w * 0.69, h * 0.24); g.lineTo(w * 0.69, h * 0.24 - 5); g.moveTo(w * 0.69, h * 0.24); g.lineTo(w * 0.69 + 4, h * 0.24 + 1); g.stroke();
    g.fillStyle = 'rgba(26,34,50,0.95)'; g.fillRect(w * 0.44, h * 0.56, w * 0.12, h * 0.13);
    desks(g, w, h, rnd, h * 0.95, 3, '#03060d');
    g.fillStyle = 'rgba(40,52,74,0.8)'; g.fillRect(w * 0.40, h * 0.035, w * 0.20, h * 0.035);
    glassSheen(g, w, h, rnd, 1.0);
  });
  // 4) 희미한 불빛 — 안쪽 보안등 한 줄기만 켜진 듯 아주 약한 따뜻한 빛
  variants.push(function (g, w, h) {
    const rnd = seeded(5099);
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#161a24'); bg.addColorStop(1, '#07080e');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const gl = g.createRadialGradient(w * 0.5, h * 0.26, 4, w * 0.5, h * 0.3, w * 0.42);
    gl.addColorStop(0, 'rgba(238,206,130,0.50)'); gl.addColorStop(0.35, 'rgba(180,148,84,0.22)'); gl.addColorStop(1, 'rgba(120,96,50,0)');
    g.fillStyle = gl; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,236,180,0.85)'; g.fillRect(w * 0.42, h * 0.13, w * 0.16, h * 0.035);
    desks(g, w, h, rnd, h * 0.94, 3, 'rgba(10,10,14,0.92)');
    glassSheen(g, w, h, rnd, 0.7);
  });
  facadeGlassTex = variants.map(function (draw) { return makeTex(GW, GH, function (g, w, h) { draw(g, w, h); }); });
  // 1층 실제 창문용 반투명 반사 시트(배경 투명 — 뒤의 진짜 실내가 비쳐 보이며 유리 반사·빗방울만 얹는다)
  glassSheenTex = makeTex(GW, GH, function (g, w, h) {
    g.clearRect(0, 0, w, h);
    const rnd = seeded(6131);
    const sky = g.createLinearGradient(0, 0, 0, h * 0.6);
    sky.addColorStop(0, 'rgba(166,198,244,0.30)'); sky.addColorStop(0.45, 'rgba(120,152,206,0.12)'); sky.addColorStop(1, 'rgba(90,120,180,0)');
    g.fillStyle = sky; g.fillRect(0, 0, w, h * 0.6);
    for (let k = 0; k < 2; k++) {
      const x0 = w * (0.06 + k * 0.36 + rnd() * 0.08), bw = w * (0.09 + rnd() * 0.06);
      const gr = g.createLinearGradient(x0, 0, x0 + bw * 2.4 + 80, 0);
      gr.addColorStop(0, 'rgba(205,226,255,0)'); gr.addColorStop(0.5, 'rgba(205,226,255,' + (k === 0 ? 0.26 : 0.16) + ')'); gr.addColorStop(1, 'rgba(205,226,255,0)');
      g.save(); g.transform(1, 0, -0.42, 1, 70, 0); g.fillStyle = gr; g.fillRect(x0, 0, bw * 2.4, h); g.restore();
    }
    const lamp = g.createRadialGradient(w * 0.18, h * 0.30, 2, w * 0.18, h * 0.30, 74);
    lamp.addColorStop(0, 'rgba(255,226,170,0.42)'); lamp.addColorStop(0.35, 'rgba(240,200,140,0.16)'); lamp.addColorStop(1, 'rgba(240,200,140,0)');
    g.fillStyle = lamp; g.fillRect(w * 0.18 - 80, h * 0.30 - 80, 160, 160);
    for (let i = 0; i < 46; i++) {
      const x = rnd() * w, y = rnd() * h * 0.95, r = 1.1 + rnd() * 2.2;
      g.fillStyle = 'rgba(210,232,255,' + (0.34 + rnd() * 0.34) + ')';
      g.beginPath(); g.ellipse(x, y, r * 0.8, r * 1.3, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,' + (0.5 + rnd() * 0.3) + ')';
      g.beginPath(); g.arc(x - r * 0.25, y - r * 0.4, r * 0.34, 0, Math.PI * 2); g.fill();
      if (rnd() < 0.5) {
        const len = 12 + rnd() * 64;
        g.strokeStyle = 'rgba(196,222,255,' + (0.14 + rnd() * 0.16) + ')'; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(x, y + r); g.quadraticCurveTo(x + (rnd() - 0.5) * 5, y + r + len * 0.5, x + (rnd() - 0.5) * 4, y + r + len); g.stroke();
      }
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
   v1.1.3 최적화 유틸: 정적 메시 병합(드로우콜 절감)
   ===================================================== */
// parts: [{ geo: BufferGeometry, mat: Matrix4 }] → 비인덱스 병합 BufferGeometry(position·normal·uv)
function mergeGeoms(parts) {
  let total = 0;
  const prepared = [];
  for (let i = 0; i < parts.length; i++) {
    const src = parts[i].geo;
    const g = src.index ? src.toNonIndexed() : src.clone();
    g.applyMatrix4(parts[i].mat);
    prepared.push(g); total += g.attributes.position.count;
  }
  const pos = new Float32Array(total * 3), nrm = new Float32Array(total * 3), uv = new Float32Array(total * 2);
  let o = 0;
  for (let i = 0; i < prepared.length; i++) {
    const g = prepared[i], n = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    if (g.attributes.normal) nrm.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    o += n;
  }
  for (let i = 0; i < prepared.length; i++) prepared[i].dispose();
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeBoundingSphere();
  return out;
}
// 그룹의 직계 Mesh 자식(하위 Group은 그대로 둠)을 재질별로 병합 — 애니메이션 피벗을 깨지 않는다
function compactGroup(group) {
  if (!group) return;
  const byMat = new Map();
  const ch = group.children;
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i];
    if (c.isMesh && !c.isInstancedMesh && c.children.length === 0) {
      c.updateMatrix();
      let list = byMat.get(c.material);
      if (!list) { list = []; byMat.set(c.material, list); }
      list.push({ mesh: c, geo: c.geometry, mat: c.matrix.clone() });
    }
  }
  byMat.forEach(function (list, mat) {
    if (list.length < 2) return;
    for (let i = 0; i < list.length; i++) group.remove(list[i].mesh);
    group.add(new THREE.Mesh(mergeGeoms(list), mat));
  });
}
// group 아래 모든 Mesh(하위 Group 포함)를 재질별로 병합 — 내부에 움직이는 그룹이 없을 때만 사용(손·발톱·꼬리 등)
function mergeStaticSubtree(group) {
  if (!group) return;
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const byMat = new Map(), list = [];
  group.traverse(function (o) { if (o.isMesh && !o.isInstancedMesh) list.push(o); });
  if (list.length < 2) return;
  for (let i = 0; i < list.length; i++) {
    const o = list[i];
    const rel = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    let arr = byMat.get(o.material);
    if (!arr) { arr = []; byMat.set(o.material, arr); }
    arr.push({ geo: o.geometry, mat: rel });
  }
  for (let j = 0; j < list.length; j++) { if (list[j].parent) list[j].parent.remove(list[j]); }
  const empty = [];
  group.traverse(function (o) { if (o !== group && o.isGroup && o.children.length === 0) empty.push(o); });
  for (let k = 0; k < empty.length; k++) { if (empty[k].parent) empty[k].parent.remove(empty[k]); }
  byMat.forEach(function (arr, mat) { group.add(new THREE.Mesh(mergeGeoms(arr), mat)); });
}
function detachObj(o) { if (o && o.parent) o.parent.remove(o); }

/* =====================================================
   맵 데이터
   ===================================================== */
const DOORS = [
  { x1: 7.8, x2: 9.7, side: 'n', label: '2-1' },
  { x1: 24.4, x2: 26.3, side: 'n', label: '2-2' },
  { x1: 39.7, x2: 41.6, side: 'n', label: '2-3' },
  { x1: 56.3, x2: 58.2, side: 'n', label: '2-4' },
  { x1: 7.8, x2: 9.7, side: 's', label: '급식실' },
  { x1: 20.6, x2: 22.5, side: 's', label: '2-5' },
  { x1: 43.5, x2: 45.4, side: 's', label: '2-6' },
  { x1: 56.3, x2: 58.2, side: 's', label: '과학실' }
];
const DOOR_Z_N = 13.825, DOOR_Z_S = 20.175;

const LOCKER_BANKS = [
  { x0: 1.0, n: 6 }, { x0: 10.2, n: 14 }, { x0: 26.8, n: 13 }, { x0: 42.5, n: 14 }, { x0: 59.3, n: 6 }
];
// 숨을 수 있는 사물함: [bankIndex, lockerIndex] — 좌우 대칭 8곳
const HIDE_DEF = [[0, 2], [1, 4], [1, 11], [2, 3], [2, 9], [3, 2], [3, 9], [4, 3]];

// v1.2.0: 픽업 후보 위치는 숨을 곳 정면(ox,oz)에서 1.75m 이상 떨어뜨린다 — 숨기 프롬프트가 픽업에 가려지지 않게
const KEY_SPOTS = {
  N1: [[8.3, 12.2], [2.0, 5.6], [14.6, 5.6], [2.0, 11.2], [14.6, 8.4], [8.3, 1.2]],
  N2: [[24.675, 12.2], [18.0, 5.6], [31.3, 5.6], [18.0, 11.2], [31.3, 8.4]],
  N3: [[41.325, 12.2], [34.8, 5.6], [47.9, 5.6], [34.8, 8.4], [47.9, 11.2]],
  N4: [[57.7, 12.2], [51.2, 5.6], [64.4, 5.6], [51.2, 8.4], [64.4, 11.2]],
  S1: [[2.0, 21.8], [14.6, 25.6], [2.0, 29.4], [14.6, 29.4], [3.2, 31.2], [13.4, 31.2]],
  S2: [[21.775, 22.4], [17.6, 25.8], [26.0, 28.8], [17.6, 30.4], [26.0, 30.4], [21.775, 23.2]],
  S3: [[44.225, 22.4], [40.0, 28.8], [48.5, 25.8], [40.0, 30.4], [48.5, 30.4], [44.225, 23.2]],
  S4: [[57.7, 22.4], [51.2, 25.8], [64.4, 25.8], [51.2, 30.4], [64.4, 30.4], [57.7, 23.2]]
};
const BATTERY_SPOTS = [
  [13.0, 18.4], [22.5, 16.2], [30.0, 17.8], [36.0, 17.8], [45.5, 18.4], [55.0, 16.2], [60.5, 15.6], [3.0, 16.9],
  [33.0, 25.5], [30.2, 32.6], [36.4, 32.6], [33.0, 22.2],
  [8.3, 13.1], [24.675, 13.1], [41.325, 13.1], [57.7, 13.1],
  [8.3, 21.1], [21.775, 21.1], [44.225, 21.1], [57.7, 21.1],
  [12.0, 13.1], [54.0, 13.1], [12.0, 21.1], [54.0, 21.1]
];
// v1.2.0: 바닥에 떨어진 단서 쪽지 3장 (쪽지 1·2·3 — 열쇠 줍기 팝업과 같은 문구)
const NOTE_SPOTS = [[29.4, 26.4], [24.675, 10.6], [44.225, 29.0]];
const WAYPOINTS = [
  [3.5, 17.0], [10.0, 17.0], [18.0, 17.0], [25.0, 17.0], [33.0, 17.0], [41.0, 17.0], [50.0, 17.0], [58.0, 17.0], [63.0, 17.0],
  [8.3, 12.4], [8.3, 8.1], [8.3, 5.2], [24.675, 12.4], [24.675, 8.1], [24.675, 5.2],
  [41.325, 12.4], [41.325, 8.1], [41.325, 5.2], [57.7, 12.4], [57.7, 8.1], [57.7, 5.2],
  [8.3, 21.6], [3.0, 26.5], [13.6, 26.5], [21.775, 21.6], [44.225, 21.6], [57.7, 21.6], [54.0, 26.5], [62.0, 29.5],
  [33.0, 24.0], [30.0, 29.0], [36.0, 29.0], [33.0, 30.0]
];
const SPAWN_POINTS = [[3.5, 17.0], [62.5, 17.0], [8.3, 6.0], [57.7, 6.0], [21.775, 24.0], [44.225, 24.0], [33.0, 27.5]];

function addWallVisual(x1, z1, x2, z2, y0, y1) {
  // 1.06m 아랫도장(초록)과 그 위 회색 벽면으로 나눠 인스턴스 메시에 쌓는다
  const loEnd = Math.min(y1, 1.06);
  if (loEnd > y0 + 0.001) lowBoxes.push({ x1: x1, z1: z1, x2: x2, z2: z2, y0: y0, y1: loEnd });
  const upStart = Math.max(y0, 1.06);
  if (y1 > upStart + 0.001) upBoxes.push({ x1: x1, z1: z1, x2: x2, z2: z2, y0: upStart, y1: y1 });
}
function wall(x1, z1, x2, z2, h, openings, yBase) {
  h = h || WALL_H; yBase = yBase || 0;
  COL.push({ x1: x1, z1: z1, x2: x2, z2: z2, h: h, kind: 'wall', y0: yBase, y1: yBase + h });
  if (!openings || !openings.length) { addWallVisual(x1, z1, x2, z2, yBase, yBase + h); return; }
  // 창 개구부(가로 벽 전용): 개구부 주변을 상·하·좌·우 벽 조각으로 나눠 실제로 뚫는다
  const ops = openings.slice().sort(function (a, b) { return a.x0 - b.x0; });
  let cur = x1;
  for (let i = 0; i < ops.length; i++) {
    const o = ops[i];
    if (o.x0 > cur + 0.001) addWallVisual(cur, z1, o.x0, z2, yBase, yBase + h);
    if (o.y0 > yBase + 0.02) addWallVisual(o.x0, z1, o.x1, z2, yBase, o.y0);
    if (yBase + h > o.y1 + 0.02) addWallVisual(o.x0, z1, o.x1, z2, o.y1, yBase + h);
    windowSpecs.push({ x0: o.x0, x1: o.x1, z1: z1, z2: z2, y0: o.y0, y1: o.y1 });
    cur = o.x1;
  }
  if (cur < x2 - 0.001) addWallVisual(cur, z1, x2, z2, yBase, yBase + h);
}
function addCol(x1, z1, x2, z2, h, kind, y0) {
  y0 = y0 || 0;
  COL.push({ x1: x1, z1: z1, x2: x2, z2: z2, h: h, kind: kind, y0: y0, y1: y0 + h });
}

/* =====================================================
   월드 구축
   ===================================================== */
function buildWorld() {
  const _scene = scene; scene = indoorGroup;   // v1.1.3: 실내 오브젝트는 indoorGroup에 모아 구역 컬링
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const qFloor = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  const qCeil = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitPlane = new THREE.PlaneGeometry(1, 1);

  // ---- 1층 바닥 ----
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.82, metalness: 0.04, color: 0xd8d8d0 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, D / 2);
  scene.add(floor);
  extMirror.push(floor);   // v1.2.1: 실외 1층 내부 뷰에도 복제

  // ---- 1층 천장: 계단이 뚫고 올라가는 개구부(STAIR_HOLE_X0~STAIR_X1 × STAIR_Z0~STAIR_Z1)만 비워 둔다 ----
  const ceilMat = new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.95, color: 0xb8bcc4 });
  const ceilingPieces = [
    [0, 0, W, STAIR_Z0],
    [0, STAIR_Z1, W, D - STAIR_Z1],
    [0, STAIR_Z0, STAIRS[0].holeX0, STAIR_Z1 - STAIR_Z0],
    [STAIRS[0].holeX1, STAIR_Z0, STAIRS[1].holeX0 - STAIRS[0].holeX1, STAIR_Z1 - STAIR_Z0],
    [STAIRS[1].holeX1, STAIR_Z0, W - STAIRS[1].holeX1, STAIR_Z1 - STAIR_Z0]
  ];
  const ceilMesh = new THREE.InstancedMesh(unitPlane, ceilMat, ceilingPieces.length);
  ceilingPieces.forEach(function (p, i) {
    v3.set(p[0] + p[2] / 2, WALL_H, p[1] + p[3] / 2); s3.set(p[2], p[3], 1);
    m4.compose(v3, qCeil, s3); ceilMesh.setMatrixAt(i, m4);
  });
  ceilMesh.instanceMatrix.needsUpdate = true; ceilMesh.frustumCulled = false;
  scene.add(ceilMesh);
  extMirror.push(ceilMesh);   // v1.2.1

  // ---- 1층 벽 (창문은 벽을 실제로 뚫고 창틀+유리를 끼운다) ----
  // v1.2.0 좌우 대칭 구조: 정중앙 로비(x 27.35~38.65) · 좌우 교실 2-1~2-4 · 남쪽 급식실 / 2-5 / [로비] / 2-6 / 과학실
  const nDoors = DOORS.filter(function (d) { return d.side === 'n'; }).map(function (d) { return [d.x1, d.x2]; });
  const sDoors = DOORS.filter(function (d) { return d.side === 's'; }).map(function (d) { return [d.x1, d.x2]; });
  sDoors.push([LOBBY_IN0, LOBBY_IN1]);                      // 로비와 복도를 잇는 중앙 개구부
  sDoors.sort(function (a, b) { return a[0] - b[0]; });
  nDoors.sort(function (a, b) { return a[0] - b[0]; });
  // 북쪽 외벽: 교실 2-1~2-4 외벽 창문 8개 실제 개구부
  const N_EXT_WIN = [[2.0, 7.5], [9.0, 14.5], [17.5, 23.0], [24.5, 31.5], [34.0, 40.5], [42.0, 48.5], [51.0, 56.5], [58.0, 63.8]].map(function (w) {
    return { x0: w[0], x1: w[1], y0: 1.1, y1: 2.8 };
  });
  wall(0, 0, W, 0.4, WALL_H, N_EXT_WIN);
  // 남쪽 외벽: 실제 3D 창문 개구부 + 정중앙 현관 출입구(x 31.85~34.15) 비움
  const S_EXT_WIN_L = [[2.0, 6.0], [7.8, 11.8], [15.0, 19.0], [21.0, 25.5], [28.2, 31.4]].map(function (w) {
    return { x0: w[0], x1: w[1], y0: 1.15, y1: 2.85 };
  });
  const S_EXT_WIN_R = [[34.6, 37.8], [41.0, 45.0], [46.8, 50.8], [54.5, 58.5], [60.5, 64.5]].map(function (w) {
    return { x0: w[0], x1: w[1], y0: 1.15, y1: 2.85 };
  });
  wall(0, D - 0.4, ENTR_X - ENTR_HX - 0.02, D, WALL_H, S_EXT_WIN_L);
  wall(ENTR_X + ENTR_HX + 0.02, D - 0.4, W, D, WALL_H, S_EXT_WIN_R);
  wall(0, 0, 0.4, D); wall(W - 0.4, 0, W, D);
  // 북쪽 복도 벽(z 13.65~14.0): 사물함 위 높이(y 1.98~2.82) 통창 — 교실 2-1~2-4
  const N_COR_WIN = [[1.5, 7.3], [10.4, 16.0], [17.2, 23.8], [27.0, 32.6], [33.4, 39.0], [42.2, 49.0], [50.2, 55.7], [59.0, 65.0]].map(function (w) {
    return { x0: w[0], x1: w[1], y0: 1.98, y1: 2.82 };
  });
  // 남쪽 복도 벽(z 20.0~20.35): 눈높이 창 — 급식실 · 2-5 · [로비 개구부] · 2-6 · 과학실
  const S_COR_WIN = [[1.4, 6.8], [10.6, 15.2], [17.0, 20.0], [23.2, 26.6], [39.4, 42.9], [46.1, 49.1], [50.4, 55.7], [58.9, 64.8]].map(function (w) {
    return { x0: w[0], x1: w[1], y0: 1.06, y1: 2.26 };
  });
  function wallWithGapsWindows(z1, z2, gaps, wins) {
    let cur = 0.4;
    const segs = [];
    for (let i = 0; i < gaps.length; i++) {
      if (gaps[i][0] > cur + 0.001) segs.push([cur, gaps[i][0]]);
      cur = gaps[i][1];
    }
    if (cur < W - 0.4 - 0.001) segs.push([cur, W - 0.4]);
    segs.forEach(function (sg) {
      const ops = wins.filter(function (w) { return w.x0 >= sg[0] - 0.001 && w.x1 <= sg[1] + 0.001; });
      wall(sg[0], z1, sg[1], z2, WALL_H, ops);
    });
  }
  wallWithGapsWindows(13.65, 14.0, nDoors, N_COR_WIN);
  wallWithGapsWindows(20.0, 20.35, sDoors, S_COR_WIN);
  // 교실·방 칸막이 벽 (좌우 대칭)
  wall(16.2, 0.4, 16.55, 13.65); wall(32.8, 0.4, 33.2, 13.65); wall(49.45, 0.4, 49.8, 13.65);
  wall(16.2, 20.35, 16.55, 33.6); wall(49.45, 20.35, 49.8, 33.6);
  // 중앙 로비 좌우 벽 (z 20.35~33.6)
  wall(LOBBY_X0, 20.35, LOBBY_IN0, 33.6); wall(LOBBY_IN1, 20.35, LOBBY_X1, 33.6);

  // 문 위 상인방(렌더 전용)
  DOORS.forEach(function (d) {
    const zc = d.side === 'n' ? 13.825 : 20.175;
    upBoxes.push({ x1: d.x1, z1: zc - 0.175, x2: d.x2, z2: zc + 0.175, y0: 2.15, y1: WALL_H });
  });

  // ---- 2층(비워 둔 빈 위층) 외벽·기둥·계단 수집 (벽 인스턴스 메시보다 먼저 호출) ----
  buildUpperFloor();

  // ---- 벽 인스턴스 메시 (아랫도장·윗벽면 각 1 드로우콜) ----
  const lowMat = new THREE.MeshStandardMaterial({ color: 0x315749, roughness: 0.78, metalness: 0.02 });
  const upMat = new THREE.MeshStandardMaterial({ color: 0x8e9288, roughness: 0.95, metalness: 0.0 });
  wallLowMesh = new THREE.InstancedMesh(unitBox, lowMat, lowBoxes.length);
  wallUpMesh = new THREE.InstancedMesh(unitBox, upMat, upBoxes.length);
  lowBoxes.forEach(function (b, i) {
    v3.set((b.x1 + b.x2) / 2, (b.y0 + b.y1) / 2, (b.z1 + b.z2) / 2);
    s3.set(b.x2 - b.x1, b.y1 - b.y0, b.z2 - b.z1); m4.compose(v3, q0, s3); wallLowMesh.setMatrixAt(i, m4);
  });
  upBoxes.forEach(function (b, i) {
    v3.set((b.x1 + b.x2) / 2, (b.y0 + b.y1) / 2, (b.z1 + b.z2) / 2);
    s3.set(b.x2 - b.x1, b.y1 - b.y0, b.z2 - b.z1); m4.compose(v3, q0, s3); wallUpMesh.setMatrixAt(i, m4);
  });
  wallLowMesh.instanceMatrix.needsUpdate = true; wallUpMesh.instanceMatrix.needsUpdate = true;
  wallLowMesh.frustumCulled = false; wallUpMesh.frustumCulled = false;
  scene.add(wallLowMesh); scene.add(wallUpMesh);

  // v1.2.1: 실외 1층 내부 뷰 — 1층 벽체만(2층 기둥·벽 제외) 별도 InstancedMesh로 복제해 extInteriorGroup에 둔다
  (function buildExtWalls1F() {
    if (!extInteriorGroup) return;
    const lo1 = lowBoxes.filter(function (b) { return b.y0 < 0.5; });
    const up1 = upBoxes.filter(function (b) { return b.y0 < 2.5; });
    const lm = new THREE.InstancedMesh(unitBox, lowMat, lo1.length);
    const um = new THREE.InstancedMesh(unitBox, upMat, up1.length);
    lo1.forEach(function (b, i) { v3.set((b.x1 + b.x2) / 2, (b.y0 + b.y1) / 2, (b.z1 + b.z2) / 2); s3.set(b.x2 - b.x1, b.y1 - b.y0, b.z2 - b.z1); m4.compose(v3, q0, s3); lm.setMatrixAt(i, m4); });
    up1.forEach(function (b, i) { v3.set((b.x1 + b.x2) / 2, (b.y0 + b.y1) / 2, (b.z1 + b.z2) / 2); s3.set(b.x2 - b.x1, b.y1 - b.y0, b.z2 - b.z1); m4.compose(v3, q0, s3); um.setMatrixAt(i, m4); });
    lm.instanceMatrix.needsUpdate = true; um.instanceMatrix.needsUpdate = true;
    lm.frustumCulled = false; um.frustumCulled = false;
    lm.name = 'extWallLow1F'; um.name = 'extWallUp1F';
    extInteriorGroup.add(lm); extInteriorGroup.add(um);
  })();

  // ---- 실제 3D 창문: 뚫린 개구부마다 창틀(상·하·좌·우 + 중간살/멀리언)과 반투명 유리 (창틀 1 + 유리 1 드로우콜) ----
  (function buildRealWindows() {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x2b333a, roughness: 0.55, metalness: 0.45, emissive: 0x0a1016, emissiveIntensity: 0.35 });
    // v1.1.3: 반투명 유리(오버드로우) — 조명 연산 없는 MeshBasicMaterial로 경량화(연출 유지)
    const glassMat = new THREE.MeshBasicMaterial({
      color: 0x33506a, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide
    });
    const parts = [];
    function fp(x, y, z, w, h, d) { parts.push({ x: x, y: y, z: z, w: w, h: h, d: d }); }
    windowSpecs.forEach(function (w) {
      const cx = (w.x0 + w.x1) / 2, cy = (w.y0 + w.y1) / 2;
      const tw = w.x1 - w.x0, th = w.y1 - w.y0;
      const zc = (w.z1 + w.z2) / 2, fd = Math.max(0.1, (w.z2 - w.z1) + 0.04);
      const RR = 0.07;
      fp(cx, w.y0 + RR / 2, zc, tw + RR * 1.4, RR, fd + 0.06);          // 아래 창틀(턱)
      fp(cx, w.y1 - RR / 2, zc, tw + RR * 1.4, RR, fd);                 // 위 창틀
      fp(w.x0 + RR / 2, cy, zc, RR, th, fd);                            // 왼쪽 창틀
      fp(w.x1 - RR / 2, cy, zc, RR, th, fd);                            // 오른쪽 창틀
      const nPanes = Math.max(2, Math.round(tw / 1.25));
      for (let i = 1; i < nPanes; i++) fp(w.x0 + tw * i / nPanes, cy, zc, 0.055, th - RR, 0.09);   // 세로 중간살
      if (th > 0.95) fp(cx, w.y0 + th * 0.72, zc, tw - RR, 0.045, 0.09);                            // 가로 중간살
    });
    const frameMesh = new THREE.InstancedMesh(unitBox, frameMat, parts.length);
    parts.forEach(function (p, i) {
      v3.set(p.x, p.y, p.z); s3.set(p.w, p.h, p.d); m4.compose(v3, q0, s3); frameMesh.setMatrixAt(i, m4);
    });
    const glassMesh = new THREE.InstancedMesh(unitPlane, glassMat, windowSpecs.length);
    windowSpecs.forEach(function (w, i) {
      v3.set((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, (w.z1 + w.z2) / 2);
      s3.set((w.x1 - w.x0) - 0.05, (w.y1 - w.y0) - 0.05, 1);
      m4.compose(v3, q0, s3); glassMesh.setMatrixAt(i, m4);
    });
    frameMesh.instanceMatrix.needsUpdate = true; glassMesh.instanceMatrix.needsUpdate = true;
    frameMesh.frustumCulled = false; glassMesh.frustumCulled = false;
    glassMesh.renderOrder = 2;
    frameMesh.name = 'windowFrames'; glassMesh.name = 'windowGlass';
    // v1.2.1: 창틀·유리는 루트 scene 소속 — 실외에서도 1층 진짜 창문 살과 유리가 보인다(실내·실외 공용 2드로우콜)
    _scene.add(frameMesh); _scene.add(glassMesh);
  })();

  // ---- 문틀 · 문짝 · 표지 (문틀 12 · 문짝 6 · 손잡이 6 → InstancedMesh 3드로우콜 + 표지 6) ----
  const jambMat = new THREE.MeshStandardMaterial({ color: 0x3a2b1e, roughness: 0.8 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4a3624, roughness: 0.78 });
  const hMat = new THREE.MeshStandardMaterial({ color: 0x9aa2a8, metalness: 0.7, roughness: 0.35 });
  const signGeo = new THREE.PlaneGeometry(0.82, 0.3);
  const jambIM = new THREE.InstancedMesh(unitBox, jambMat, DOORS.length * 2);
  const leafGeo = new THREE.BoxGeometry(1.88, 2.06, 0.05); leafGeo.translate(-0.94, 1.03, 0);   // v1.2.0: 문 전체 폭(1.88) 한 짝 — 닫으면 출입구를 완전히 막는다
  const leafIM = new THREE.InstancedMesh(leafGeo, leafMat, DOORS.length);
  const handleIM = new THREE.InstancedMesh(unitBox, hMat, DOORS.length);
  const dq = new THREE.Quaternion(), dv = new THREE.Vector3(), ds = new THREE.Vector3(), dm = new THREE.Matrix4(), dp = new THREE.Vector3();
  doorLeafIM = leafIM; doorHandleIM = handleIM;
  DOORS.forEach(function (d, di) {
    const zc = d.side === 'n' ? DOOR_Z_N : DOOR_Z_S;
    const mid = (d.x1 + d.x2) / 2;
    [-1, 1].forEach(function (sg, si) {
      const jx = sg < 0 ? d.x1 - 0.035 : d.x2 + 0.035;
      dv.set(jx, 1.08, zc); ds.set(0.075, 2.16, 0.42); dm.compose(dv, dq.identity(), ds); jambIM.setMatrixAt(di * 2 + si, dm);
    });
    // 문짝 상태 (처음엔 활짝 열림) — 상호작용(문 닫기/열기)으로 회전, updateDoors()가 인스턴스 행렬 갱신
    const hz = d.side === 'n' ? 13.73 : 20.27;
    d.zc = zc; d.hz = hz; d.hx = d.x2 - 0.02; d.openAngle = d.side === 'n' ? -1.72 : 1.72;
    d.angle = d.openAngle; d.target = d.openAngle; d.closed = false;
    dq.setFromEuler(new THREE.Euler(0, d.angle, 0));
    dv.set(d.hx, 0, hz); ds.set(1, 1, 1); dm.compose(dv, dq, ds); leafIM.setMatrixAt(di, dm);
    // 문 손잡이: 문짝 로컬 (-1.74, 1.02, 0.05)을 문짝 회전에 실어 월드 행렬로
    dp.set(-1.74, 1.02, 0.05).applyQuaternion(dq);
    dv.set(d.hx + dp.x, dp.y, hz + dp.z); ds.set(0.03, 0.03, 0.13); dm.compose(dv, dq, ds); handleIM.setMatrixAt(di, dm);
    // v1.2.0: 문 닫힘 충돌체 (열려 있을 땐 off=true 로 비활성)
    d.col = { x1: d.x1 - 0.02, z1: zc - 0.16, x2: d.x2 + 0.02, z2: zc + 0.16, h: 2.25, kind: 'door', off: true, y0: 0, y1: 2.25 };
    COL.push(d.col);
    if (!doorSignTex[d.label]) doorSignTex[d.label] = makeDoorSign(d.label);
    const sign = new THREE.Mesh(signGeo, new THREE.MeshStandardMaterial({ map: doorSignTex[d.label], color: 0xbfc6cf, roughness: 0.85, emissive: 0x0f141c, emissiveIntensity: 0.5 }));
    sign.position.set(mid, 2.44, d.side === 'n' ? 14.012 : 19.988);
    if (d.side === 's') sign.rotation.y = Math.PI;
    scene.add(sign);
  });
  [jambIM, leafIM, handleIM].forEach(function (m) { m.instanceMatrix.needsUpdate = true; scene.add(m); });
  extMirrorDetail.push(jambIM, leafIM, handleIM);   // v1.2.1: 실외 1층 내부 뷰(복도 교실 문·문틀·손잡이)

  // ---- (폐기) 가짜 창문 평면 배열 — 실제 개구부 창문은 buildRealWindows에서 제작 ----

  // ---- 사물함 (북쪽 복도 벽) ----
  const lockerMat = new THREE.MeshStandardMaterial({ map: lockerTex, roughness: 0.55, metalness: 0.35 });
  let total = 0; LOCKER_BANKS.forEach(function (b) { total += b.n; });
  lockerMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.92, 1.95, 0.45), lockerMat, total);
  const hideKeys = {};
  HIDE_DEF.forEach(function (hd) { hideKeys[hd[0] + ':' + hd[1]] = 1; });
  let li = 0;
  LOCKER_BANKS.forEach(function (b, bi) {
    const xEnd = b.x0 + b.n * 0.95 - 0.03;
    addCol(b.x0, 14.0, xEnd, 14.45, 1.95, 'locker');
    for (let i = 0; i < b.n; i++) {
      const cx = b.x0 + 0.46 + i * 0.95;
      const idx = li++;
      if (hideKeys[bi + ':' + i]) {
        // 숨을 곳 사물함은 경첩 문짝이 있는 전용 3D 메시로 대체 (아래 buildHideFurniture)
        v3.set(cx, -60, 14.225); s3.set(0.001, 0.001, 0.001); m4.compose(v3, q0, s3);
        lockerMesh.setMatrixAt(idx, m4);
        continue;
      }
      v3.set(cx, 0.975, 14.225); s3.set(1, 1, 1); m4.compose(v3, q0, s3);
      lockerMesh.setMatrixAt(idx, m4);
    }
  });
  lockerMesh.instanceMatrix.needsUpdate = true; lockerMesh.frustumCulled = false;
  extMirror.push(lockerMesh);   // v1.2.1
  scene.add(lockerMesh);

  // ---- 숨을 곳 12곳: 복도 사물함 6 + 교실·급식실·현관 캐비닛 6 (실제 3D 경첩 문짝 + 내부) ----
  // v1.1.3: 문짝·몸통을 매끈한 무광 철제(단색)로 통일하고 조각을 InstancedMesh로 병합(깨진 텍스처 반복 제거)
  //         · 눈높이 실제 뚫린 3D 가로 통풍구 슬릿 7줄 · 2-1 이름표는 하단 통판에 한 번만
  // v1.1.4: 복도 숨는 사물함은 아래 buildLockerHideFurniture — 일반 사물함과 똑같은 lockerTex 외형 + 실제 뚫린 통풍구 4줄
  //         (교실·급식실·현관 캐비닛은 기존 철제 캐비닛 그대로)
  const chalkMat = new THREE.MeshStandardMaterial({ color: 0xd9d3c2, emissive: 0x585343, emissiveIntensity: 0.65, roughness: 0.9 });
  const reflMat = new THREE.MeshStandardMaterial({ color: 0xd8efc9, emissive: 0x9fd6a4, emissiveIntensity: 1.25, roughness: 0.25, metalness: 0.15 });
  const knobMat = new THREE.MeshStandardMaterial({ color: 0xb9c2c8, emissive: 0x3b444b, emissiveIntensity: 0.55, metalness: 0.75, roughness: 0.3 });
  const innerMat = new THREE.MeshStandardMaterial({ map: hideInnerTex, color: 0x9aa3ac, roughness: 0.6, metalness: 0.45 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x55646b, roughness: 0.62, metalness: 0.32 });
  const nameMat = new THREE.MeshStandardMaterial({ map: lockerNameTex, color: 0xd8dad4, roughness: 0.85, emissive: 0x1b2024, emissiveIntensity: 0.45, alphaTest: 0.4 });
  const chalkGeo = new THREE.PlaneGeometry(0.26, 0.07);
  const reflGeo = new THREE.PlaneGeometry(0.2, 0.055);
  const nameGeo = new THREE.PlaneGeometry(0.3, 0.15);

  // =====================================================================
  // v1.1.4: 복도 숨는 사물함 — 옆 일반 사물함(Box 0.92×1.95×0.45 + lockerTex)과 똑같은 외형
  //   · 문짝 외피는 일반 사물함 +Z 면과 같은 UV(0.92×1.95에 같은 픽셀 투영)를 쓰는 lockerTex 그대로
  //   · lockerTex에 그려진 통풍구 4줄과 '정확히 같은 좌표'에 실제 뚫린 3D 구멍 → 바깥에서는 일반 사물함과 구분이 안 되고,
  //     안에 들어갔을 때는 그 가로 줄 틈새로 복도가 보인다
  //   · 숨을 수 있다는 표시는 문짝 왼쪽 아래의 작은 분필 X 하나만 (큰 분필 X·초록 반사 스티커 없음)
  // =====================================================================
  const lockerInnerMat = new THREE.MeshStandardMaterial({ map: hideInnerTex, color: 0x565e66, roughness: 0.6, metalness: 0.45 });
  // v1.1.4: 사물함 뒷판(바깥에서 통풍구 구멍으로 보이는 면) — lockerTex의 검은 통풍구(#182126)와 같은 색으로 칠해
  //         뚫린 구멍이 일반 사물함 통풍구처럼 어둡게 보이게 한다
  const lockerVentMat = new THREE.MeshStandardMaterial({ color: 0x182126, roughness: 0.55, metalness: 0.35 });
  const hideMarkMat = new THREE.MeshBasicMaterial({ map: hideMarkTex, color: 0xcfd0c6, transparent: true, alphaTest: 0.3, depthWrite: false });
  const hideMarkGeo = new THREE.PlaneGeometry(0.11, 0.11);
  const LK_W = 0.92, LK_H = 1.95, LK_D = 0.45, LK_T = 0.03;
  // lockerTex(128×256)의 통풍구 4줄: 이미지 픽셀 y [62,67]·[50,55]·[38,43]·[26,31] (아래→위), x 34..94
  const LK_VENT_PX = [[62, 67], [50, 55], [38, 43], [26, 31]];
  const lockerVentRects = LK_VENT_PX.map(function (p) {
    return { x0: 34 / 128 * LK_W, x1: 94 / 128 * LK_W, y0: LK_H * (1 - p[1] / 256), y1: LK_H * (1 - p[0] / 256) };
  });
  // 경첩 로컬(=문짝) 좌표: x 0..0.92(왼쪽→오른쪽은 그룹 yaw π 때문에 뒤집힘) · y 0..1.95 · z -0.015..+0.015
  function buildLockerDoorGeos() {
    const rects = [];
    let prevY = 0;
    for (let i = 0; i < lockerVentRects.length; i++) {
      const v = lockerVentRects[i];
      if (v.y0 > prevY + 0.0005) rects.push([0, LK_W, prevY, v.y0]);
      rects.push([0, v.x0, v.y0, v.y1]);
      rects.push([v.x1, LK_W, v.y0, v.y1]);
      prevY = v.y1;
    }
    rects.push([0, LK_W, prevY, LK_H]);
    const ident = new THREE.Matrix4();
    const z0 = -LK_T / 2, z1 = LK_T / 2;
    const outerParts = [], innerParts = [];
    rects.forEach(function (r) {
      const w = r[1] - r[0], h = r[3] - r[2], cx = (r[0] + r[1]) / 2, cy = (r[2] + r[3]) / 2;
      // 바깥 외피: 두께 없는 앞면 판(법선 → 복도) — 테두리 옆면이 없어서 옆 일반 사물함과 똑같이 보인다
      const pl = new THREE.PlaneGeometry(w, h).toNonIndexed();
      pl.rotateY(Math.PI); pl.translate(cx, cy, z0);
      const pp = pl.attributes.position, pu = pl.attributes.uv;
      for (let i = 0; i < pp.count; i++) pu.setXY(i, 1 - pp.getX(i) / LK_W, pp.getY(i) / LK_H);   // 일반 사물함 +Z 면과 같은 UV
      outerParts.push({ geo: pl, mat: ident });
      // 안쪽 면 (문 안쪽에서 보이는 판) — 어두운 내부 마감
      const pin = new THREE.PlaneGeometry(w, h).toNonIndexed();
      pin.translate(cx, cy, z1 + 0.003);
      const ip = pin.attributes.position, iu = pin.attributes.uv;
      for (let i = 0; i < ip.count; i++) iu.setXY(i, ip.getX(i) / LK_W, ip.getY(i) / LK_H);
      innerParts.push({ geo: pin, mat: ident });
    });
    return { outer: mergeGeoms(outerParts), inner: mergeGeoms(innerParts) };
  }
  function buildLockerHideFurniture(hs) {
    const g = new THREE.Group(); g.position.set(hs.x, 0, hs.z); g.rotation.y = hs.yaw; scene.add(g);
    const Wd = LK_W, Ht = LK_H, Dp = LK_D, th = LK_T;
    const hm = new THREE.Matrix4(), hq = new THREE.Quaternion(), hx = new THREE.Vector3(), hsx = new THREE.Vector3(), heu = new THREE.Euler();
    const bodySphere = new THREE.Sphere(new THREE.Vector3(0, Ht / 2, 0), 1.25);
    // 몸통: 일반 사물함 박스와 같은 0.92×1.95×0.45 — 뒤판·옆판 2·천장·바닥 5조각 1드로우콜
    // (앞끝은 문짝 면보다 6mm 뒤로 물러나게 해서 문짝과 겹치거나 z-파이팅이 나지 않게)
    const bBack = Dp / 2, bFront = -Dp / 2 + 0.006, bD = bBack - bFront, bZ = (bBack + bFront) / 2;
    const bodySpec = [
      [Wd, Ht, th, 0, Ht / 2, bBack - th / 2],
      [th, Ht, bD, -(Wd / 2 - th / 2), Ht / 2, bZ],
      [th, Ht, bD, (Wd / 2 - th / 2), Ht / 2, bZ],
      [Wd, th, bD, 0, Ht - th / 2, bZ],
      [Wd, th, bD, 0, th / 2 + 0.02, bZ]
    ];
    const bodyIM = new THREE.InstancedMesh(unitBox, steelMat, bodySpec.length);
    bodySpec.forEach(function (b, i) { hx.set(b[3], b[4], b[5]); hsx.set(b[0], b[1], b[2]); hm.compose(hx, hq.identity(), hsx); bodyIM.setMatrixAt(i, hm); });
    bodyIM.instanceMatrix.needsUpdate = true; bodyIM.boundingSphere = bodySphere; g.add(bodyIM);
    // 안쪽 벽면 4면(옆판 2·바닥·천장) → 어두운 내부 마감 1드로우콜
    const innerSpec = [
      [Dp - 0.07, Ht - 0.07, -Wd / 2 + th + 0.002, Ht / 2, 0, 0, Math.PI / 2],
      [Dp - 0.07, Ht - 0.07, Wd / 2 - th - 0.002, Ht / 2, 0, 0, -Math.PI / 2],
      [Wd - 0.07, Dp - 0.07, 0, 0.06, 0, -Math.PI / 2, 0],
      [Wd - 0.07, Dp - 0.07, 0, Ht - th - 0.004, 0, Math.PI / 2, 0]
    ];
    const innerIM = new THREE.InstancedMesh(unitPlane, lockerInnerMat, innerSpec.length);
    innerSpec.forEach(function (p, i) {
      heu.set(p[5], p[6], 0, 'XYZ'); hq.setFromEuler(heu);
      hx.set(p[2], p[3], p[4]); hsx.set(p[0], p[1], 1); hm.compose(hx, hq, hsx); innerIM.setMatrixAt(i, hm);
    });
    innerIM.instanceMatrix.needsUpdate = true; innerIM.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, Ht / 2, 0), 1.05); g.add(innerIM);
    // 뒷판 (복도에서 통풍구 구멍으로 들여다보면 보이는 면) — 검은 통풍구 색 그대로, 바깥을 향한다
    const backP = new THREE.Mesh(unitPlane, lockerVentMat);
    backP.position.set(0, Ht / 2, Dp / 2 - th - 0.002); backP.rotation.y = Math.PI; backP.scale.set(Wd - 0.07, Ht - 0.07, 1); g.add(backP);
    // 경첩 피벗(왼쪽 모서리): 닫혔을 때 문짝 바깥면이 일반 사물함 앞면과 정확히 같은 평면(로컬 z = -Dp/2)에 오도록
    const hinge = new THREE.Group(); hinge.position.set(-Wd / 2, 0, -Dp / 2 + LK_T / 2); g.add(hinge);
    const dg = buildLockerDoorGeos();
    hinge.add(new THREE.Mesh(dg.outer, lockerMat));
    hinge.add(new THREE.Mesh(dg.inner, lockerInnerMat));
    // 숨을 수 있다는 표시만: 문짝 왼쪽 아래에 작은 분필 X 하나
    const mark = new THREE.Mesh(hideMarkGeo, hideMarkMat);
    mark.position.set(0.72, 0.62, -LK_T / 2 - 0.0015); mark.rotation.y = Math.PI; hinge.add(mark);
    hs.door = { pivot: hinge, angle: 0, target: 0, k: 8 };
    return g;
  }

  // 경첩 문이 달린 캐비닛 1개 (로컬 -Z가 문 앞쪽) — 몸통 2 + 문짝 1 + 장식 4 = 7드로우콜(이전 27)
  function buildHideFurniture(hs) {
    const g = new THREE.Group(); g.position.set(hs.x, 0, hs.z); g.rotation.y = hs.yaw; scene.add(g);
    const Wd = 0.92, Ht = 1.95, Dp = 0.46, th = 0.03;
    const hm = new THREE.Matrix4(), hq = new THREE.Quaternion(), hx = new THREE.Vector3(), hsx = new THREE.Vector3(), heu = new THREE.Euler();
    const bodySphere = new THREE.Sphere(new THREE.Vector3(0, Ht / 2, 0), 1.25);
    // 몸통: 뒤판·옆판 2·천장·바닥 5조각 → 무광 철제 InstancedMesh 1드로우콜
    const bodySpec = [
      [Wd, Ht, th, 0, Ht / 2, Dp / 2 - th / 2],
      [th, Ht, Dp, -(Wd / 2 - th / 2), Ht / 2, 0],
      [th, Ht, Dp, (Wd / 2 - th / 2), Ht / 2, 0],
      [Wd, th, Dp, 0, Ht - th / 2, 0],
      [Wd, th, Dp, 0, th / 2 + 0.02, 0]
    ];
    const bodyIM = new THREE.InstancedMesh(unitBox, steelMat, bodySpec.length);
    bodySpec.forEach(function (b, i) { hx.set(b[3], b[4], b[5]); hsx.set(b[0], b[1], b[2]); hm.compose(hx, hq.identity(), hsx); bodyIM.setMatrixAt(i, hm); });
    bodyIM.instanceMatrix.needsUpdate = true; bodyIM.boundingSphere = bodySphere; g.add(bodyIM);
    // 안쪽 벽면 5면 (안에서 볼 수 있는 마감) → 1드로우콜
    const innerSpec = [
      [Wd - 0.07, Ht - 0.07, 0, Ht / 2, Dp / 2 - th - 0.002, 0, Math.PI],
      [Dp - 0.07, Ht - 0.07, -Wd / 2 + th + 0.002, Ht / 2, 0, 0, Math.PI / 2],
      [Dp - 0.07, Ht - 0.07, Wd / 2 - th - 0.002, Ht / 2, 0, 0, -Math.PI / 2],
      [Wd - 0.07, Dp - 0.07, 0, 0.06, 0, -Math.PI / 2, 0],
      [Wd - 0.07, Dp - 0.07, 0, Ht - th - 0.004, 0, Math.PI / 2, 0]
    ];
    const innerIM = new THREE.InstancedMesh(unitPlane, innerMat, innerSpec.length);
    innerSpec.forEach(function (p, i) {
      heu.set(p[5], p[6], 0, 'XYZ'); hq.setFromEuler(heu);
      hx.set(p[2], p[3], p[4]); hsx.set(p[0], p[1], 1); hm.compose(hx, hq, hsx); innerIM.setMatrixAt(i, hm);
    });
    innerIM.instanceMatrix.needsUpdate = true; innerIM.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, Ht / 2, 0), 1.05); g.add(innerIM);

    // 경첩 피벗(왼쪽 모서리) + 문짝: 통판 4 + 실제 3D 통풍구 슬릿 살 8 = 12조각 → InstancedMesh 1드로우콜
    const hinge = new THREE.Group(); hinge.position.set(-Wd / 2 + 0.01, 0, -Dp / 2 - 0.012); g.add(hinge);
    const LW = Wd - 0.02, LH = Ht - 0.02, LT = 0.03;
    const SLIT_Y0 = 1.14, SLIT_Y1 = 1.86, SLIT_X0 = 0.14, SLIT_X1 = 0.76, SLIT_N = 7, SLIT_H = 0.062;
    const slitBarH = ((SLIT_Y1 - SLIT_Y0) - SLIT_N * SLIT_H) / (SLIT_N + 1);
    const dParts = [];
    dParts.push([LW, SLIT_Y0, LW / 2, SLIT_Y0 / 2]);                                             // 아래 통판
    dParts.push([LW, LH - SLIT_Y1, LW / 2, (SLIT_Y1 + LH) / 2]);                                 // 위 통판
    dParts.push([SLIT_X0, SLIT_Y1 - SLIT_Y0, SLIT_X0 / 2, (SLIT_Y0 + SLIT_Y1) / 2]);             // 왼쪽 세로 살
    dParts.push([LW - SLIT_X1, SLIT_Y1 - SLIT_Y0, (SLIT_X1 + LW) / 2, (SLIT_Y0 + SLIT_Y1) / 2]); // 오른쪽 세로 살
    for (let i = 0; i <= SLIT_N; i++) dParts.push([SLIT_X1 - SLIT_X0, slitBarH, (SLIT_X0 + SLIT_X1) / 2, SLIT_Y0 + slitBarH / 2 + i * (SLIT_H + slitBarH)]);
    const doorIM = new THREE.InstancedMesh(unitBox, steelMat, dParts.length);
    dParts.forEach(function (p, i) { hx.set(p[2], p[3], 0); hsx.set(p[0], p[1], LT); hm.compose(hx, hq.identity(), hsx); doorIM.setMatrixAt(i, hm); });
    doorIM.instanceMatrix.needsUpdate = true;
    doorIM.boundingSphere = new THREE.Sphere(new THREE.Vector3(LW / 2, Ht / 2, 0), 1.3);        // 문이 활짝 열려도 잘리지 않게 여유 있게
    hinge.add(doorIM);
    // 문 바깥면 장식: 분필 X자(2) · 반사 스티커(1) · 손잡이+안쪽 잠금쇠(2) · 2-1 이름표(1·아래 통판에 한 번만)
    const chalkIM = new THREE.InstancedMesh(chalkGeo, chalkMat, 2);
    [[0.24, 0.97, 0.5, 1], [0.33, 0.91, -0.35, 0.7]].forEach(function (mk, i) {
      heu.set(0, Math.PI, mk[2], 'XYZ'); hq.setFromEuler(heu);
      hx.set(mk[0], mk[1], -0.017); hsx.set(mk[3], 1, 1); hm.compose(hx, hq, hsx); chalkIM.setMatrixAt(i, hm);
    });
    chalkIM.instanceMatrix.needsUpdate = true; hinge.add(chalkIM);
    const rf = new THREE.Mesh(reflGeo, reflMat); rf.position.set(0.26, 0.75, -0.018); rf.rotation.y = Math.PI; hinge.add(rf);
    const knobIM = new THREE.InstancedMesh(unitBox, knobMat, 2);
    hx.set(Wd - 0.14, 1.04, -0.036); hsx.set(0.035, 0.15, 0.045); hm.compose(hx, hq.identity(), hsx); knobIM.setMatrixAt(0, hm);   // 손잡이
    hx.set(Wd - 0.14, 1.04, 0.028); hsx.set(0.05, 0.12, 0.03); hm.compose(hx, hq.identity(), hsx); knobIM.setMatrixAt(1, hm);      // 안쪽 잠금쇠
    knobIM.instanceMatrix.needsUpdate = true; hinge.add(knobIM);
    const nm = new THREE.Mesh(nameGeo, nameMat); nm.position.set(0.42, 0.44, -0.017); nm.rotation.y = Math.PI; hinge.add(nm);
    hs.door = { pivot: hinge, angle: 0, target: 0, k: 8 };
    return g;
  }
  HIDE_DEF.forEach(function (hd, idx) {
    const b = LOCKER_BANKS[hd[0]];
    const cx = b.x0 + 0.46 + hd[1] * 0.95;
    const hs = { id: idx, kind: 'locker', x: cx, z: 14.225, yaw: Math.PI, ox: cx, oz: 15.08, label: '사물함에 숨기' };
    hideSpots.push(hs);
    buildLockerHideFurniture(hs);   // v1.1.4: 일반 사물함과 똑같은 외형 + 텍스처와 같은 좌표에 실제 뚫린 통풍구 4줄
  });
  // 교실(2-1~2-4)·급식실·현관 홀 철제 캐비닛 (어느 방에 들어가도 숨을 곳이 있다)
  const EXTRA_HIDE = [                                                   // v1.2.0 좌우 대칭 캐비닛 10곳
    { x: 14.6, z: 13.29, yaw: 0, label: '캐비닛에 숨기' },               // 2-1 (북벽)
    { x: 30.8, z: 13.29, yaw: 0, label: '캐비닛에 숨기' },               // 2-2
    { x: 35.2, z: 13.29, yaw: 0, label: '캐비닛에 숨기' },               // 2-3
    { x: 51.4, z: 13.29, yaw: 0, label: '캐비닛에 숨기' },               // 2-4
    { x: 15.82, z: 22.4, yaw: Math.PI / 2, label: '청소도구함에 숨기' },  // 급식실 (동벽)
    { x: 26.56, z: 25.0, yaw: Math.PI / 2, label: '캐비닛에 숨기' },       // 2-5 (동벽)
    { x: 39.44, z: 25.0, yaw: -Math.PI / 2, label: '캐비닛에 숨기' },      // 2-6 (서벽)
    { x: 64.96, z: 21.6, yaw: Math.PI / 2, label: '캐비닛에 숨기' },       // 과학실 (동벽)
    { x: 27.62, z: 30.2, yaw: -Math.PI / 2, label: '캐비닛에 숨기' },      // 로비 서벽
    { x: 38.38, z: 30.2, yaw: Math.PI / 2, label: '캐비닛에 숨기' }        // 로비 동벽
  ];
  EXTRA_HIDE.forEach(function (c, k) {
    const idx = hideSpots.length;
    const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
    const hs = { id: idx, kind: k === 4 ? 'closet' : 'cabinet', x: c.x, z: c.z, yaw: c.yaw, ox: c.x + fx * 0.85, oz: c.z + fz * 0.85, label: c.label };
    hideSpots.push(hs);
    buildHideFurniture(hs);
    const ax = Math.abs(Math.sin(c.yaw)) > 0.5;
    const hx2 = ax ? 0.24 : 0.51, hz2 = ax ? 0.51 : 0.24;
    addCol(c.x - hx2, c.z - hz2, c.x + hx2, c.z + hz2, 1.95, 'cabinet');
  });
  // 숨는 동안 내부에 켜지는 약한 채움등 (어둠 속에서 사물함 안 윤곽이 겨우 보이게)
  hideInterior = new THREE.Group(); hideInterior.visible = false; scene.add(hideInterior);
  hideInteriorLight = new THREE.PointLight(0xa8bcd8, 0.3, 1.9, 2.0);
  hideInteriorLight.position.set(0, 1.66, 0.04); hideInterior.add(hideInteriorLight);

  // ---- 책상·의자 (교실 2-1 ~ 2-4) ----
  const rooms = [
    { x0: 0.4, x1: 16.2, rows: [4.2, 7.0, 9.8], dir: -1 },     // N1 = 2-1
    { x0: 16.55, x1: 32.8, rows: [4.2, 7.0, 9.8], dir: -1 },   // N2 = 2-2
    { x0: 33.2, x1: 49.45, rows: [4.2, 7.0, 9.8], dir: -1 },   // N3 = 2-3
    { x0: 49.8, x1: 65.6, rows: [4.2, 7.0, 9.8], dir: -1 },    // N4 = 2-4
    { x0: 16.55, x1: 27.0, rows: [24.6, 27.4, 30.2], dir: 1 }, // S2 = 2-5
    { x0: 39.0, x1: 49.45, rows: [24.6, 27.4, 30.2], dir: 1 }, // S3 = 2-6
    { x0: 49.8, x1: 65.6, rows: [24.6, 27.4, 30.2], dir: 1 }   // S4 = 과학실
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
  extMirrorDetail.push(deskTopMesh, deskLegMesh, seatMesh, backMesh, cbBaseMesh);   // v1.2.1: 실외 창문 너머 1층 교실 책상

  // 교탁 (4개 → InstancedMesh 1드로우콜)
  const teacherSpots = [[8.3, 2.3, 1.5, 0.7], [24.675, 2.3, 1.5, 0.7], [41.325, 2.3, 1.5, 0.7], [57.7, 2.3, 1.5, 0.7], [21.775, 32.3, 1.5, 0.7], [44.225, 32.3, 1.5, 0.7], [57.7, 32.3, 1.5, 0.7]];
  const teacherIM = new THREE.InstancedMesh(unitBox, woodTop, teacherSpots.length);
  teacherSpots.forEach(function (t, ti) {
    v3.set(t[0], 0.43, t[1]); s3.set(t[2], 0.86, t[3]); m4.compose(v3, q0, s3); teacherIM.setMatrixAt(ti, m4);
    addCol(t[0] - t[2] / 2, t[1] - t[3] / 2, t[0] + t[2] / 2, t[1] + t[3] / 2, 0.9, 'desk');
  });
  teacherIM.instanceMatrix.needsUpdate = true; scene.add(teacherIM);
  extMirrorDetail.push(teacherIM);   // v1.2.1

  // ---- 급식실 테이블 · 배식대 (서쪽 남쪽 방 x 0.4~16.2 · 좌우 대칭) — 강철 상판·다리·벤치 InstancedMesh 3드로우콜 ----
  const steel = new THREE.MeshStandardMaterial({ color: 0x8d949a, roughness: 0.45, metalness: 0.5 });
  const CAFE_X = 8.3;
  (function buildCafeteria() {
    const steelSpecs = [], legSpecs = [], benchSpecs = [];
    [24.4, 27.6, 30.8].forEach(function (tz) {
      steelSpecs.push([CAFE_X, 0.76, tz, 6.4, 0.08, 1.1]);
      [-2.9, 2.9].forEach(function (lx) {
        [-0.42, 0.42].forEach(function (lz) { legSpecs.push([CAFE_X + lx, 0.36, tz + lz, 0.08, 0.72, 0.08]); });
      });
      [-0.92, 0.92].forEach(function (bz) {
        benchSpecs.push([CAFE_X, 0.45, tz + bz, 6.4, 0.07, 0.38]);
        [-2.9, 2.9].forEach(function (lx) { legSpecs.push([CAFE_X + lx, 0.22, tz + bz, 0.06, 0.44, 0.3]); });
      });
      addCol(CAFE_X - 3.4, tz - 1.18, CAFE_X + 3.4, tz + 1.18, 0.82, 'table');
    });
    steelSpecs.push([CAFE_X, 0.475, 33.05, 14.0, 0.95, 1.0]);   // 배식대
    addCol(1.4, 32.5, 15.2, 33.6, 0.95, 'counter');
    [ [steelSpecs, steel], [legSpecs, metalDark], [benchSpecs, woodSeat] ].forEach(function (pair) {
      const list = pair[0];
      const im = new THREE.InstancedMesh(unitBox, pair[1], list.length);
      list.forEach(function (b, i) { v3.set(b[0], b[1], b[2]); s3.set(b[3], b[4], b[5]); m4.compose(v3, q0, s3); im.setMatrixAt(i, m4); });
      im.instanceMatrix.needsUpdate = true; scene.add(im);
      extMirrorDetail.push(im);   // v1.2.1: 실외 창문 너머 급식실 테이블
    });
  })();

  // ---- 중앙 로비: 좌우 벽 사물함 · 벤치 (v1.2.0) ----
  (function buildLobbyLockers() {
    const spots = [];
    for (let i = 0; i < 5; i++) {
      spots.push({ x: 27.58, z: 21.8 + i * 0.95, ry: -Math.PI / 2 });   // 로비 서쪽 벽
      spots.push({ x: 38.42, z: 21.8 + i * 0.95, ry: Math.PI / 2 });    // 로비 동쪽 벽
    }
    const hallLock = new THREE.InstancedMesh(new THREE.BoxGeometry(0.92, 1.95, 0.45), lockerMat, spots.length);
    const lq = new THREE.Quaternion(), le = new THREE.Euler();
    spots.forEach(function (p, i) { le.set(0, p.ry, 0); lq.setFromEuler(le); v3.set(p.x, 0.975, p.z); s3.set(1, 1, 1); m4.compose(v3, lq, s3); hallLock.setMatrixAt(i, m4); });
    hallLock.instanceMatrix.needsUpdate = true; scene.add(hallLock);
    extMirrorDetail.push(hallLock);   // v1.2.1
    addCol(27.35, 21.33, 27.81, 26.07, 1.95, 'locker');
    addCol(38.19, 21.33, 38.65, 26.07, 1.95, 'locker');
  })();

  (function buildHallBenches() {
    const spots = [[29.7, 23.6, 2.2, 0.5], [36.3, 23.6, 2.2, 0.5], [29.7, 31.7, 2.2, 0.5], [36.3, 31.7, 2.2, 0.5]];
    const im = new THREE.InstancedMesh(unitBox, woodSeat, spots.length);
    spots.forEach(function (b, i) {
      v3.set(b[0], 0.225, b[1]); s3.set(b[2], 0.45, b[3]); m4.compose(v3, q0, s3); im.setMatrixAt(i, m4);
      addCol(b[0] - b[2] / 2, b[1] - b[3] / 2, b[0] + b[2] / 2, b[1] + b[3] / 2, 0.5, 'bench');
    });
    im.instanceMatrix.needsUpdate = true; scene.add(im);
    extMirrorDetail.push(im);   // v1.2.1: 로비 벤치
  })();
  // (정문/현관 출입문은 야외 구역 buildYard()에서 문틀·여닫는 문짝과 함께 만든다 — 정중앙 x 33)

  // ---- 게시판 · 칠판 ----
  const noticeMat = new THREE.MeshStandardMaterial({ map: noticeTex, color: 0xa9a399, roughness: 0.92 });
  (function buildNoticeBoards() {
    const nx = [[LOBBY_IN0 + 0.012, 1.58, 27.6, Math.PI / 2], [LOBBY_IN1 - 0.012, 1.58, 27.6, -Math.PI / 2]];   // v1.2.0: 로비 좌우 벽 게시판
    const nim = new THREE.InstancedMesh(unitPlane, noticeMat, nx.length);
    nx.forEach(function (p, i) { v3.set(p[0], p[1], p[2]); q0.setFromEuler(new THREE.Euler(0, p[3], 0)); s3.set(1.9, 0.95, 1); m4.compose(v3, q0, s3); nim.setMatrixAt(i, m4); });
    nim.instanceMatrix.needsUpdate = true; scene.add(nim);
    extMirrorDetail.push(nim);   // v1.2.1
    q0.identity();
    const boardMat = new THREE.MeshStandardMaterial({ map: boardTex, color: 0xb4b9ae, roughness: 0.92 });
    const bs = [[8.3, 1.62, 0.42, 0], [24.675, 1.62, 0.42, 0], [41.325, 1.62, 0.42, 0], [57.7, 1.62, 0.42, 0],
                [21.775, 1.62, 33.585, Math.PI], [44.225, 1.62, 33.585, Math.PI], [57.7, 1.62, 33.585, Math.PI]];   // v1.2.0: 교실 7곳 칠판 (좌우 대칭)
    const bim = new THREE.InstancedMesh(unitPlane, boardMat, bs.length);
    bs.forEach(function (b, i) { v3.set(b[0], b[1], b[2]); q0.setFromEuler(new THREE.Euler(0, b[3], 0)); s3.set(4.4, 1.3, 1); m4.compose(v3, q0, s3); bim.setMatrixAt(i, m4); });
    bim.instanceMatrix.needsUpdate = true; scene.add(bim);
    extMirrorDetail.push(bim);   // v1.2.1
    q0.identity();
  })();

  // ---- v1.2.0: 비상구 문 제거 — 탈출구는 정중앙 현관(정문) 하나. 로비 안쪽 정문 위에 정문 표지·초록 유도등 ----
  const exitSignIn = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.52), new THREE.MeshBasicMaterial({ map: exitSignTex, fog: false }));
  exitSignIn.position.set(ENTR_X, 2.62, 33.55); exitSignIn.rotation.y = Math.PI; scene.add(exitSignIn);
  const exSignBackI = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.6, 0.06), new THREE.MeshStandardMaterial({ color: 0x0b1a12, emissive: 0x0e5a30, emissiveIntensity: 0.8 }));
  exSignBackI.position.set(ENTR_X, 2.62, 33.62); scene.add(exSignBackI);
  extMirror.push(exSignBackI);   // v1.2.1: 실외에서 정문 너머로 보이는 초록 유도등
  [-1.38, 1.38].forEach(function (bx) {   // 정문 좌우 벽기둥(x 31.62 / 34.38)에 세로 유도등
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.05), new THREE.MeshBasicMaterial({ color: 0x59ffa0, fog: false }));
    bar.position.set(ENTR_X + bx, 1.9, 33.56); scene.add(bar);
  });

  // ---- 천장 조명 ----
  const lampGeo = new THREE.BoxGeometry(1.5, 0.07, 0.26);
  const lampDefs = [                                   // v1.2.0: 좌우 대칭 복도 + 중앙 로비
    { x: 4.6, z: 17, mode: 'steady', i: 0.55 },
    { x: 12.5, z: 17, mode: 'steady', i: 0.95, light: 0.55 },
    { x: 21.5, z: 17, mode: 'flicker', i: 0.8 },
    { x: 28.5, z: 17, mode: 'steady', i: 0.75 },
    { x: 33.0, z: 17, mode: 'dead', i: 0.05 },
    { x: 37.5, z: 17, mode: 'steady', i: 0.7 },
    { x: 44.5, z: 17, mode: 'flicker', i: 0.85 },
    { x: 53.5, z: 17, mode: 'flicker', i: 0.85, light: 0.45 },
    { x: 61.5, z: 17, mode: 'steady', i: 0.5 },
    { x: 33.0, z: 27.0, mode: 'steady', i: 0.85, light: 0.6 }
  ];
  lampDefs.forEach(function (ld, i) {
    let pl = null;
    if (ld.light) {
      pl = new THREE.PointLight(0xd2e4c6, ld.light, 10.5, 1.6);
      pl.position.set(ld.x, WALL_H - 0.45, ld.z);
      pl.visible = false;   // v1.1.3: 구간·거리 조건에 맞을 때만 updateLightZones가 켠다
      lampLights.push(pl);
      scene.add(pl);
    }
    lampMeshes.push({ mode: ld.mode, base: ld.i, light: pl, lightBase: ld.light || 0, seed: i * 3.7 + 1 });
  });
  // v1.2.1: 천장 형광등 10개 → InstancedMesh 1드로우콜(인스턴스 색으로 개별 밝기·깜빡임) · 루트 소속이라 실내·실외 모두 보인다
  lampStripIM = new THREE.InstancedMesh(lampGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), lampDefs.length);
  lampDefs.forEach(function (ld, i) {
    v3.set(ld.x, WALL_H - 0.06, ld.z); s3.set(1, 1, 1); m4.compose(v3, q0, s3); lampStripIM.setMatrixAt(i, m4);
    lampStripIM.setColorAt(i, _lampC.setRGB(1, 1, 1));
  });
  lampStripIM.instanceMatrix.needsUpdate = true; if (lampStripIM.instanceColor) lampStripIM.instanceColor.needsUpdate = true;
  lampStripIM.frustumCulled = false; lampStripIM.name = 'lampStrips';
  _scene.add(lampStripIM);

  // ---- 조명 (v1.2.0: hemi·달빛은 루트 scene 소속 — 실외 운동장에서도 밤하늘 달빛이 비친다) ----
  hemi = new THREE.HemisphereLight(0x26334d, 0x040508, 0.085);
  _scene.add(hemi);
  dirLight = new THREE.DirectionalLight(0x8ea4cc, 0.05);
  dirLight.position.set(-12, 18, -16);
  _scene.add(dirLight);
  exitLight = new THREE.PointLight(0x3bff92, 1.5, 9.0, 1.7);   // 중앙 정문(로비 안쪽) 초록 유도등
  exitLight.position.set(ENTR_X, 2.3, 31.6);
  _scene.add(exitLight);
  // v1.2.1: 실외 1층 내부 뷰 조명 — 정문 너머 로비·복도가 밝게 읽히도록(실외일 때만 updateLightZones가 켠다)
  extLobbyLight = new THREE.PointLight(0xe2eeda, 0, 18, 1.45);
  extLobbyLight.position.set(ENTR_X, 2.55, 27.4); extLobbyLight.visible = false;
  _scene.add(extLobbyLight);
  extCorridorLight = new THREE.PointLight(0xe2eeda, 0, 19, 1.45);
  extCorridorLight.position.set(ENTR_X, 2.55, 17.0); extCorridorLight.visible = false;
  _scene.add(extCorridorLight);

  // ---- 야외 교문·운동장·학교 정면 ----
  buildYard();

  // ---- v1.2.1: 실외에서 보이는 경량 1층 내부 뷰(로비·복도·교실) — 복제 메시를 extInteriorGroup에 모은다 ----
  buildExtInteriorView();

  // ---- 시야 차단용 박스 ----
  sightBoxes = COL.filter(function (c) { return c.h >= 1.55 && (c.y0 || 0) < 0.5; });
  scene = _scene;
}

/* ---------------- v1.2.1: 실외 1층 내부 뷰 — 1층 메시 복제본(첫 프레임에 한 번만) ---------------- */
function buildExtInteriorView() {
  if (!extInteriorGroup) return;
  extMirror.forEach(function (m) { const c = m.clone(); if (c.name) c.name = c.name + 'Ext'; extInteriorGroup.add(c); });
  if (extDetailGroup) extMirrorDetail.forEach(function (m) { const c = m.clone(); if (c.name) c.name = c.name + 'Ext'; extDetailGroup.add(c); });
}

/* ---------------- 비워 둔 2층(추후 업데이트용 빈 위층) + 좌우 대칭 계단 2개 (v1.2.0) ---------------- */
function buildUpperFloor() {
  const _scene = scene; scene = indoorGroup;
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const qFloor = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  const qCeil = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
  const unitPlane = new THREE.PlaneGeometry(1, 1);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  // ---- 2층 외벽: 북쪽은 실제 창문 개구부 8개, 남·동·서는 통벽 ----
  const N2_WIN = [[2.0, 7.5], [9.0, 14.5], [17.5, 23.0], [24.5, 31.5], [34.0, 40.5], [42.0, 48.5], [51.0, 56.5], [58.0, 63.8]].map(function (w) {
    return { x0: w[0], x1: w[1], y0: FLOOR_H + 1.15, y1: FLOOR_H + 2.65 };
  });
  wall(0, 0, W, 0.4, WALL_H, N2_WIN, FLOOR_H);
  wall(0, D - 0.4, W, D, WALL_H, null, FLOOR_H);
  wall(0, 0, 0.4, D, WALL_H, null, FLOOR_H);
  wall(W - 0.4, 0, W, D, WALL_H, null, FLOOR_H);

  // ---- 2층 바닥 슬래브 (계단 개구부 2곳만 비움) ----
  const floor2Mat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.88, metalness: 0.03, color: 0xa9aeb4 });
  const pieces = [
    [0, 0, W, STAIR_Z0],
    [0, STAIR_Z1, W, D - STAIR_Z1],
    [0, STAIR_Z0, STAIRS[0].holeX0, STAIR_Z1 - STAIR_Z0],
    [STAIRS[0].holeX1, STAIR_Z0, STAIRS[1].holeX0 - STAIRS[0].holeX1, STAIR_Z1 - STAIR_Z0],
    [STAIRS[1].holeX1, STAIR_Z0, W - STAIRS[1].holeX1, STAIR_Z1 - STAIR_Z0]
  ];
  const slab = new THREE.InstancedMesh(unitPlane, floor2Mat, pieces.length);
  pieces.forEach(function (p, i) {
    v3.set(p[0] + p[2] / 2, FLOOR_H, p[1] + p[3] / 2); s3.set(p[2], p[3], 1);
    m4.compose(v3, qFloor, s3); slab.setMatrixAt(i, m4);
  });
  slab.instanceMatrix.needsUpdate = true; slab.frustumCulled = false;
  scene.add(slab);

  // ---- 2층 천장 ----
  const ceil2Mat = new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.95, color: 0x70757d });
  const ceil2 = new THREE.Mesh(unitPlane, ceil2Mat);
  ceil2.quaternion.copy(qCeil); ceil2.scale.set(W, D, 1); ceil2.position.set(W / 2, FLOOR2_TOP, D / 2);
  scene.add(ceil2);

  // ---- 2층 구조 기둥 9개 (텅 빈 층 · 좌우 대칭) ----
  [16.375, 33.0, 49.625].forEach(function (px) {
    [7.0, 17.0, 27.0].forEach(function (pz) {
      addWallVisual(px - 0.3, pz - 0.3, px + 0.3, pz + 0.3, FLOOR_H, FLOOR2_TOP);
      addCol(px - 0.3, pz - 0.3, px + 0.3, pz + 0.3, WALL_H, 'pillar2', FLOOR_H);
    });
  });

  // ---- 1층 복도 좌우 계단 2개: 17칸 계단이 2층으로 올라간다 (서쪽 x 1.9→7.7 · 동쪽 x 64.1→58.3) ----
  const stepMat = new THREE.MeshStandardMaterial({ color: 0x5b626a, roughness: 0.86, metalness: 0.05 });
  const STEPS = 17;
  const rise = FLOOR_H / STEPS;
  const stairMesh = new THREE.InstancedMesh(unitBox, stepMat, STEPS * STAIRS.length);
  STAIRS.forEach(function (st, si) {
    const span = Math.abs(st.tx - st.bx), tread = span / STEPS, sgn = st.tx > st.bx ? 1 : -1;
    for (let i = 0; i < STEPS; i++) {
      const topY = (i + 1) * rise;
      v3.set(st.bx + (i + 0.5) * tread * sgn, topY / 2, (st.z0 + st.z1) / 2);
      s3.set(tread + 0.002, topY, st.z1 - st.z0);
      m4.compose(v3, q0, s3); stairMesh.setMatrixAt(si * STEPS + i, m4);
    }
    // 계단 북쪽 옆 벽(1·2층 모두 막음) + 1층 꼭대기 면 막기
    addWallVisual(Math.min(st.bx, st.tx), 18.22, Math.max(st.bx, st.tx), 18.42, 0, FLOOR_H);
    addCol(Math.min(st.bx, st.tx), 18.22, Math.max(st.bx, st.tx), 18.42, FLOOR2_TOP, 'stairwall');
    if (st.tx > st.bx) addCol(st.tx, st.z0, st.tx + 0.3, st.z1, 2.8, 'stairface');
    else addCol(st.tx - 0.3, st.z0, st.tx, st.z1, 2.8, 'stairface');
  });
  stairMesh.instanceMatrix.needsUpdate = true; stairMesh.frustumCulled = false;
  scene.add(stairMesh);

  // 2층 계단 개구부 난간 충돌체 (서쪽: holeX0 쪽 / 동쪽: holeX1 쪽)
  addCol(STAIRS[0].holeX0 - 0.06, 18.42, STAIRS[0].holeX0 + 0.06, STAIR_Z1, 1.2, 'rail2', 3.35);
  addCol(STAIRS[0].holeX0 + 0.06, 19.78, STAIRS[0].holeX1, 19.88, 1.2, 'rail2', 3.35);
  addCol(STAIRS[1].holeX1 - 0.06, 18.42, STAIRS[1].holeX1 + 0.06, STAIR_Z1, 1.2, 'rail2', 3.35);
  addCol(STAIRS[1].holeX0, 19.78, STAIRS[1].holeX1 - 0.06, 19.88, 1.2, 'rail2', 3.35);

  const railMat = new THREE.MeshStandardMaterial({ color: 0x262d33, roughness: 0.55, metalness: 0.45 });
  const railParts = [];
  function railX(x0, x1, z, yb) {
    railParts.push({ x: (x0 + x1) / 2, y: yb + 1.05, z: z, w: x1 - x0, h: 0.06, d: 0.06 });
    railParts.push({ x: (x0 + x1) / 2, y: yb + 0.55, z: z, w: x1 - x0, h: 0.04, d: 0.04 });
    const n = Math.max(2, Math.round((x1 - x0) / 0.85));
    for (let i = 0; i <= n; i++) railParts.push({ x: x0 + (x1 - x0) * i / n, y: yb + 0.55, z: z, w: 0.055, h: 1.1, d: 0.055 });
  }
  function railZ(z0, z1, x, yb) {
    railParts.push({ x: x, y: yb + 1.05, z: (z0 + z1) / 2, w: 0.06, h: 0.06, d: z1 - z0 });
    railParts.push({ x: x, y: yb + 0.55, z: (z0 + z1) / 2, w: 0.04, h: 0.04, d: z1 - z0 });
    const n = Math.max(2, Math.round((z1 - z0) / 0.85));
    for (let i = 0; i <= n; i++) railParts.push({ x: x, y: yb + 0.55, z: z0 + (z1 - z0) * i / n, w: 0.055, h: 1.1, d: 0.055 });
  }
  STAIRS.forEach(function (st) {
    railX(Math.min(st.bx, st.tx), Math.max(st.bx, st.tx), 18.32, FLOOR_H);
    railX(st.holeX0, st.holeX1, 19.84, FLOOR_H);
    railZ(18.42, 19.8, st.tx > st.bx ? st.holeX0 : st.holeX1, FLOOR_H);
  });
  const railMesh = new THREE.InstancedMesh(unitBox, railMat, railParts.length);
  railParts.forEach(function (p, i) {
    v3.set(p.x, p.y, p.z); s3.set(p.w, p.h, p.d); m4.compose(v3, q0, s3); railMesh.setMatrixAt(i, m4);
  });
  railMesh.instanceMatrix.needsUpdate = true; railMesh.frustumCulled = false;
  scene.add(railMesh);

  // ---- 2층 희미한 푸른 달빛 (텅 빈 층이 어둠 속에 은은히 보이도록) ----
  [[12.0, 5.4, 6.0, 0.7], [54.0, 5.4, 6.0, 0.7], [33.0, 5.4, 26.0, 0.5]].forEach(function (L) {
    const pl = new THREE.PointLight(0x7c93bd, L[3], 24, 1.5);
    pl.position.set(L[0], L[1], L[2]);
    pl.visible = false;   // v1.1.3: 2층에 올라갔을 때만 켠다
    floor2Lights.push(pl);
    scene.add(pl);
  });
  scene = _scene;
}

/* ---------------- 야외: 중앙 교문 · 확장된 밤 운동장(62m) · 정중앙 현관 (비 오는 밤 · v1.2.0) ---------------- */
function buildYard() {
  const _scene = scene; scene = yardGroup;   // 야외 오브젝트는 yardGroup으로 (실내에선 통째로 끈다)
  const ub = new THREE.BoxGeometry(1, 1, 1), up = new THREE.PlaneGeometry(1, 1);
  const q0 = new THREE.Quaternion(), qTmp = new THREE.Quaternion();
  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const qFlat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  const y0 = D, y1 = YARD_Z, len = y1 - y0, zc = (y0 + y1) / 2;   // v1.2.0: 운동장 깊이 26m → 62m

  // ---- 운동장 흙바닥 (확장: 66m × 62m) ----
  yardTex.repeat.set(W / 6, len / 6);
  const groundMat = new THREE.MeshStandardMaterial({ map: yardTex, roughness: 0.55, metalness: 0.12, color: 0x9aa4b0 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, len), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.position.set(W / 2, 0.002, zc);
  scene.add(ground);

  // ---- 중앙 진입로: 교문(x 33) → 정문(x 33)까지 곧게 뻗은 젖은 보도블록 길 ----
  const walkMat = new THREE.MeshStandardMaterial({ map: walkwayTex, roughness: 0.32, metalness: 0.25, color: 0xa8b2bd, emissive: 0x0c1219, emissiveIntensity: 0.8 });
  const walkway = new THREE.Mesh(new THREE.PlaneGeometry(4.5, len), walkMat);
  walkway.rotation.x = -Math.PI / 2; walkway.position.set(ENTR_X, 0.006, zc);
  scene.add(walkway);
  const curbMat2 = new THREE.MeshStandardMaterial({ color: 0x6e7782, roughness: 0.8, emissive: 0x10151c, emissiveIntensity: 0.7 });
  const walkCurbs = new THREE.InstancedMesh(ub, curbMat2, 2);
  [ENTR_X - 2.33, ENTR_X + 2.33].forEach(function (px, i) {
    v3.set(px, 0.05, zc); s3.set(0.16, 0.1, len); m4.compose(v3, q0, s3); walkCurbs.setMatrixAt(i, m4);
  });
  walkCurbs.instanceMatrix.needsUpdate = true; scene.add(walkCurbs);

  // ---- 교문 바깥: 인도·어두운 도로·차선 (플레이어는 교문 앞 도로 위에서 시작) ----
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x4c525b, roughness: 0.92 });
  const sidewalk = new THREE.Mesh(new THREE.PlaneGeometry(W, 1.7), sidewalkMat);
  sidewalk.rotation.x = -Math.PI / 2; sidewalk.position.set(W / 2, 0.003, y1 + 0.85); scene.add(sidewalk);
  const curb = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, 0.13), curbMat2);
  curb.position.set(W / 2, 0.06, y1 + 1.72); scene.add(curb);
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.38, metalness: 0.2 });
  const roadZ0 = y1 + 1.79, roadZ1 = OUTER_Z - 0.7;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(W, roadZ1 - roadZ0), roadMat);
  road.rotation.x = -Math.PI / 2; road.position.set(W / 2, 0.002, (roadZ0 + roadZ1) / 2); scene.add(road);
  const laneMat = new THREE.MeshStandardMaterial({ color: 0x9c8a46, roughness: 0.7, emissive: 0x2a2408, emissiveIntensity: 0.5 });
  (function buildLaneDashes() {
    const xs = [];
    for (let lx = 2.5; lx < W - 3.5; lx += 5.5) xs.push(lx + 1.2);
    const im = new THREE.InstancedMesh(up, laneMat, xs.length);
    const v = new THREE.Vector3(), sc = new THREE.Vector3(2.4, 0.14, 1), m = new THREE.Matrix4();
    xs.forEach(function (x, i) { v.set(x, 0.006, (roadZ0 + roadZ1) / 2); m.compose(v, qFlat, sc); im.setMatrixAt(i, m); });
    im.instanceMatrix.needsUpdate = true; scene.add(im);
  })();
  const farWalk = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.7), sidewalkMat);
  farWalk.rotation.x = -Math.PI / 2; farWalk.position.set(W / 2, 0.003, roadZ1 + 0.35); scene.add(farWalk);

  // ---- 펜스/담장 (서·동·남쪽 + 교문 바깥 남쪽 경계) + 충돌 ----
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x232a2f, roughness: 0.8, metalness: 0.25 });
  const fenceTopMat = new THREE.MeshStandardMaterial({ color: 0x3a4248, roughness: 0.7, metalness: 0.3 });
  const fenceSpecs = [];
  function fenceBox(x1, z1, x2, z2) { fenceSpecs.push([x1, z1, x2, z2]); addCol(x1, z1, x2, z2, 2.1, 'fence'); }
  function flushFences() {
    const body = new THREE.InstancedMesh(ub, fenceMat, fenceSpecs.length), top = new THREE.InstancedMesh(ub, fenceTopMat, fenceSpecs.length);
    const fv = new THREE.Vector3(), fs = new THREE.Vector3(), fm = new THREE.Matrix4(), fq = new THREE.Quaternion();
    fenceSpecs.forEach(function (sp, i) {
      const w = sp[2] - sp[0], d = sp[3] - sp[1], cx = (sp[0] + sp[2]) / 2, cz = (sp[1] + sp[3]) / 2;
      fv.set(cx, 1.05, cz); fs.set(w, 2.1, d); fm.compose(fv, fq, fs); body.setMatrixAt(i, fm);
      fv.set(cx, 2.14, cz); fs.set(w + 0.02, 0.08, d + 0.02); fm.compose(fv, fq, fs); top.setMatrixAt(i, fm);
    });
    body.instanceMatrix.needsUpdate = true; top.instanceMatrix.needsUpdate = true;
    scene.add(body); scene.add(top);
  }
  fenceBox(0.4, y0 - 0.1, 0.62, OUTER_Z + 0.02);
  fenceBox(W - 0.62, y0 - 0.1, W - 0.4, OUTER_Z + 0.02);
  fenceBox(0.4, y1 - 0.22, ENTR_X - 2.0, y1);            // 남쪽 펜스 (교문 개구부 x 31~35 비움)
  fenceBox(ENTR_X + 2.0, y1 - 0.22, W - 0.4, y1);
  fenceBox(0.4, OUTER_Z - 0.22, W - 0.4, OUTER_Z);       // 교문 건너편 남쪽 경계 펜스
  flushFences();

  // ---- 학교 교문(정중앙 x 33): 기둥 2개 · 활짝 열린 철문 · 현판 ----
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x3c3a36, roughness: 0.9 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1c2126, roughness: 0.55, metalness: 0.55 });
  (function buildGatePillars() {
    const gxs = [ENTR_X - 2.0, ENTR_X + 2.0];
    const pillarIM = new THREE.InstancedMesh(ub, pillarMat, gxs.length), capIM = new THREE.InstancedMesh(ub, fenceTopMat, gxs.length);
    const pv = new THREE.Vector3(), ps = new THREE.Vector3(), pm = new THREE.Matrix4(), pq = new THREE.Quaternion();
    gxs.forEach(function (gx, i) {
      pv.set(gx, 1.55, y1 - 0.15); ps.set(0.55, 3.1, 0.55); pm.compose(pv, pq, ps); pillarIM.setMatrixAt(i, pm);
      pv.set(gx, 3.17, y1 - 0.15); ps.set(0.68, 0.14, 0.68); pm.compose(pv, pq, ps); capIM.setMatrixAt(i, pm);
      addCol(gx - 0.3, y1 - 0.45, gx + 0.3, y1 + 0.15, 3.1, 'gate');
    });
    pillarIM.instanceMatrix.needsUpdate = true; capIM.instanceMatrix.needsUpdate = true;
    scene.add(pillarIM); scene.add(capIM);
  })();
  function gateLeaf(hx, dir) {
    const g = new THREE.Group(); g.position.set(hx, 0, y1 - 0.15); scene.add(g);
    const W2 = 1.85, H2 = 1.9;
    const specs = [[dir * W2 / 2, 1.55, 0, W2, 0.07, 0.06], [dir * W2 / 2, 0.22, 0, W2, 0.07, 0.06]];
    for (let i = 0; i <= 6; i++) specs.push([dir * (0.06 + i * (W2 - 0.1) / 6), 0.9, 0, 0.045, H2, 0.045]);
    const im = new THREE.InstancedMesh(ub, ironMat, specs.length);
    const lv = new THREE.Vector3(), ls = new THREE.Vector3(), lm = new THREE.Matrix4(), lq = new THREE.Quaternion();
    specs.forEach(function (sp, i) { lv.set(sp[0], sp[1], sp[2]); ls.set(sp[3], sp[4], sp[5]); lm.compose(lv, lq, ls); im.setMatrixAt(i, lm); });
    im.instanceMatrix.needsUpdate = true; g.add(im);
    return g;
  }
  const gl = gateLeaf(ENTR_X - 1.68, 1); gl.rotation.y = 1.35;
  const gr = gateLeaf(ENTR_X + 1.68, -1); gr.rotation.y = -1.35;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.62, 0.1), new THREE.MeshStandardMaterial({ map: gateSignTex, roughness: 0.7, emissive: 0x1c1a14, emissiveIntensity: 0.5 }));
  sign.position.set(ENTR_X, 3.42, y1 - 0.15); scene.add(sign);
  (function buildGateSignPosts() {
    const sxs = [ENTR_X - 1.5, ENTR_X + 1.5];
    const im = new THREE.InstancedMesh(ub, ironMat, sxs.length);
    const pv = new THREE.Vector3(), ps = new THREE.Vector3(0.08, 0.5, 0.08), pm = new THREE.Matrix4(), pq = new THREE.Quaternion();
    sxs.forEach(function (sx, i) { pv.set(sx, 3.05, y1 - 0.15); pm.compose(pv, pq, ps); im.setMatrixAt(i, pm); });
    im.instanceMatrix.needsUpdate = true; scene.add(im);
  })();

  // ---- 진입로 가로등 4개 기둥 + 중앙 광원 1개 ----
  (function buildLampPosts() {
    const posts = [[ENTR_X - 3.2, 52], [ENTR_X + 3.2, 52], [ENTR_X - 3.2, 78], [ENTR_X + 3.2, 78]];
    const postMat = new THREE.MeshStandardMaterial({ color: 0x2b3238, roughness: 0.6, metalness: 0.5 });
    const headMat = new THREE.MeshBasicMaterial({ color: 0xcfe0f6, fog: false });
    const poleIM = new THREE.InstancedMesh(ub, postMat, posts.length);
    const headIM = new THREE.InstancedMesh(ub, headMat, posts.length);
    const armIM = new THREE.InstancedMesh(ub, postMat, posts.length);
    posts.forEach(function (p, i) {
      const side = p[0] < ENTR_X ? 1 : -1;
      v3.set(p[0], 2.3, p[1]); s3.set(0.14, 4.6, 0.14); m4.compose(v3, q0, s3); poleIM.setMatrixAt(i, m4);
      v3.set(p[0] + side * 0.42, 4.55, p[1]); s3.set(0.9, 0.07, 0.07); m4.compose(v3, q0, s3); armIM.setMatrixAt(i, m4);
      v3.set(p[0] + side * 0.8, 4.46, p[1]); s3.set(0.5, 0.12, 0.28); m4.compose(v3, q0, s3); headIM.setMatrixAt(i, m4);
      addCol(p[0] - 0.14, p[1] - 0.14, p[0] + 0.14, p[1] + 0.14, 4.6, 'pole');
    });
    [poleIM, armIM, headIM].forEach(function (m) { m.instanceMatrix.needsUpdate = true; scene.add(m); });
  })();
  const lampL = new THREE.PointLight(0xbcd2f6, 9.0, 60, 1.35);
  lampL.position.set(ENTR_X, 4.4, 63.0); scene.add(lampL);
  yardLampLight = lampL;

  // ---- 운동장 라인 (트랙·축구장·농구장) — 흰 선 1드로우콜 (InstancedMesh) ----
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xd6dee8, roughness: 0.55, metalness: 0.05, emissive: 0x596573, emissiveIntensity: 0.9 });
  const lineStrips = [];
  function lineX(x0, x1, z, w) { lineStrips.push({ x: (x0 + x1) / 2, z: z, w: x1 - x0, d: w || 0.12 }); }
  function lineZ(z0, z1, x, w) { lineStrips.push({ x: x, z: (z0 + z1) / 2, w: w || 0.12, d: z1 - z0 }); }
  function rectLine(x0, z0, x1, z1, w) { lineX(x0, x1, z0, w); lineX(x0, x1, z1, w); lineZ(z0, z1, x0, w); lineZ(z0, z1, x1, w); }
  // 트랙: x 11~55 · z 43~87 — 5레인 (안쪽에서 1.15m 간격)
  const TRK = { x0: 11, x1: 55, z0: 43, z1: 87 };
  for (let i = 0; i <= 5; i++) { const o = i * 1.15; rectLine(TRK.x0 + o, TRK.z0 + o, TRK.x1 - o, TRK.z1 - o, i === 0 ? 0.16 : 0.1); }
  // 트랙 스타트/피니시 라인 (진입로 양옆)
  lineZ(47.8, 81.2, 29.6, 0.24); lineZ(47.8, 81.2, 36.4, 0.24);
  // 축구장: x 17.2~48.8 · z 48.8~81.2 (트랙 안쪽) — 골대는 동·서 양 끝, 중앙 진입로가 골대 사이로 지난다
  const FLD = { x0: 17.2, x1: 48.8, z0: 48.8, z1: 81.2 };
  rectLine(FLD.x0, FLD.z0, FLD.x1, FLD.z1, 0.14);
  lineZ(FLD.z0, FLD.z1, 33.0, 0.14);                       // 하프라인(중앙선)
  rectLine(17.2, 58.0, 23.0, 72.0, 0.12);                  // 서쪽 페널티 박스
  rectLine(43.0, 58.0, 48.8, 72.0, 0.12);                  // 동쪽 페널티 박스
  // 농구 코트 2개 (서쪽 x 1.5~9.5 · 동쪽 x 56.5~64.5, z 46~68) — 외곽선·센터라인·자유투 라인
  const BALL_CX = [5.5, 60.5];
  BALL_CX.forEach(function (cx) {
    rectLine(cx - 4.0, 46.0, cx + 4.0, 68.0, 0.13);
    lineX(cx - 4.0, cx + 4.0, 57.0, 0.13);
    lineX(cx - 1.4, cx + 1.4, 47.6, 0.1); lineX(cx - 1.4, cx + 1.4, 66.4, 0.1);
    lineZ(47.6, 49.4, cx, 0.1); lineZ(64.6, 66.4, cx, 0.1);
  });
  const lineIM = new THREE.InstancedMesh(ub, lineMat, lineStrips.length);
  lineStrips.forEach(function (p, i) { v3.set(p.x, 0.018, p.z); s3.set(p.w, 0.02, p.d); m4.compose(v3, q0, s3); lineIM.setMatrixAt(i, m4); });
  lineIM.instanceMatrix.needsUpdate = true; scene.add(lineIM);
  // 중앙원 3개 (축구장·농구장 2) — RingGeometry 인스턴스 1드로우콜
  (function buildRings() {
    const ringGeo = new THREE.RingGeometry(0.93, 1.0, 30);
    const rings = [[ENTR_X, 65.0, 2.6, 0], [5.5, 57.0, 1.45, 0], [60.5, 57.0, 1.45, 0]];
    const im = new THREE.InstancedMesh(ringGeo, lineMat, rings.length);
    rings.forEach(function (r, i) { v3.set(r[0], 0.021, r[1]); qTmp.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); s3.set(r[2], r[2], 1); m4.compose(v3, qTmp, s3); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true; scene.add(im);
  })();

  // ---- 축구 골대 2개 (서·동 양 끝, 중앙 진입로가 골대 사이) — 기둥·크로스바 1드로우콜 + 그물 1드로우콜 ----
  (function buildGoals() {
    const goalMat = new THREE.MeshStandardMaterial({ color: 0xc8d0d8, roughness: 0.5, metalness: 0.35, emissive: 0x2a323c, emissiveIntensity: 0.8 });
    const gw = 4.4, gh = 1.65;
    const specs = [];
    [[17.4, -1], [48.6, 1]].forEach(function (g) {   // [골 라인 x, 뒤쪽 지지대 방향(sign)]
      const gx = g[0], dir = g[1];
      specs.push([gx, gh / 2, 65.0 - gw / 2, 0.11, gh, 0.11]);
      specs.push([gx, gh / 2, 65.0 + gw / 2, 0.11, gh, 0.11]);
      specs.push([gx, gh, 65.0, 0.11, 0.11, gw + 0.11]);
      specs.push([gx + dir * 1.2, gh / 2, 65.0 - gw / 2, 0.07, gh, 0.07]);
      specs.push([gx + dir * 1.2, gh / 2, 65.0 + gw / 2, 0.07, gh, 0.07]);
      specs.push([gx + dir * 1.2, 0.05, 65.0, 0.08, 0.08, gw]);
      addCol(gx - 0.1, 65.0 - gw / 2 - 0.1, gx + 0.1, 65.0 - gw / 2 + 0.1, gh, 'goal');
      addCol(gx - 0.1, 65.0 + gw / 2 - 0.1, gx + 0.1, 65.0 + gw / 2 + 0.1, gh, 'goal');
    });
    const im = new THREE.InstancedMesh(ub, goalMat, specs.length);
    specs.forEach(function (p, i) { v3.set(p[0], p[1], p[2]); s3.set(p[3], p[4], p[5]); m4.compose(v3, q0, s3); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true; scene.add(im);
    const netMat = new THREE.MeshBasicMaterial({ color: 0xaebccc, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false });
    const nets = new THREE.InstancedMesh(up, netMat, 2);
    [[17.4, -1], [48.6, 1]].forEach(function (g, i) {
      v3.set(g[0] + g[1] * 0.6, gh * 0.5, 65.0);
      qTmp.setFromEuler(new THREE.Euler(0, Math.PI / 2, g[1] * -0.72));
      s3.set(gw, 1.9, 1); m4.compose(v3, qTmp, s3); nets.setMatrixAt(i, m4);
    });
    nets.instanceMatrix.needsUpdate = true; nets.renderOrder = 1; scene.add(nets);
  })();

  // ---- 농구대 4개 (코트 양 끝) — 철제 기둥·팔 1 + 백보드 1 + 림 1 = 3드로우콜 ----
  (function buildHoops() {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a3138, roughness: 0.6, metalness: 0.45 });
    const boardMat = new THREE.MeshStandardMaterial({ color: 0x9aa4ad, roughness: 0.7, emissive: 0x1c232b, emissiveIntensity: 0.7 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xa0442c, roughness: 0.5, metalness: 0.4, emissive: 0x351208, emissiveIntensity: 0.9 });
    const steelSpecs = [], boardSpecs = [], rimSpecs = [];
    BALL_CX.forEach(function (cx) {
      [[46.05, 1], [67.95, -1]].forEach(function (h) {
        const hz = h[0], dir = h[1];
        steelSpecs.push([cx, 1.55, hz, 0.14, 3.1, 0.14]);
        steelSpecs.push([cx, 3.02, hz + dir * 0.32, 0.1, 0.1, 0.72]);
        addCol(cx - 0.15, hz - 0.15, cx + 0.15, hz + 0.15, 3.1, 'pole');
        boardSpecs.push([cx, 3.12, hz + dir * 0.68]);
        rimSpecs.push([cx, 2.62, hz + dir * 1.08]);
      });
    });
    const sIM = new THREE.InstancedMesh(ub, poleMat, steelSpecs.length);
    steelSpecs.forEach(function (p, i) { v3.set(p[0], p[1], p[2]); s3.set(p[3], p[4], p[5]); m4.compose(v3, q0, s3); sIM.setMatrixAt(i, m4); });
    sIM.instanceMatrix.needsUpdate = true; scene.add(sIM);
    const bIM = new THREE.InstancedMesh(ub, boardMat, boardSpecs.length);
    boardSpecs.forEach(function (p, i) { v3.set(p[0], p[1], p[2]); s3.set(1.4, 0.92, 0.05); m4.compose(v3, q0, s3); bIM.setMatrixAt(i, m4); });
    bIM.instanceMatrix.needsUpdate = true; scene.add(bIM);
    const rimGeo = new THREE.TorusGeometry(0.24, 0.025, 6, 14);
    const rIM = new THREE.InstancedMesh(rimGeo, rimMat, rimSpecs.length);
    rimSpecs.forEach(function (p, i) { qTmp.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)); v3.set(p[0], p[1], p[2]); s3.set(1, 1, 1); m4.compose(v3, qTmp, s3); rIM.setMatrixAt(i, m4); });
    rIM.instanceMatrix.needsUpdate = true; scene.add(rIM);
  })();

  // ---- 관중석(스탠드) 2개 — 교문 좌우(입장길 양옆) · 계단식 4단, 1드로우콜 ----
  (function buildBleachers() {
    const standMat = new THREE.MeshStandardMaterial({ color: 0x5d6773, roughness: 0.85, emissive: 0x131922, emissiveIntensity: 0.7 });
    const specs = [];
    [[18.0, 30.2], [35.8, 48.0]].forEach(function (bx) {
      const x0 = bx[0], x1 = bx[1], w = x1 - x0, cx = (x0 + x1) / 2;
      for (let r = 0; r < 4; r++) {
        const h = 0.42 * (r + 1);
        specs.push([cx, h / 2, 88.75 + r * 0.78, w, h, 0.8]);
      }
      specs.push([cx, 1.02, 88.75 + 4 * 0.78, w, 0.08, 0.1]);
      addCol(x0, 88.35, x1, 88.75 + 3 * 0.78 + 0.4, 1.75, 'bleacher');
    });
    const im = new THREE.InstancedMesh(ub, standMat, specs.length);
    specs.forEach(function (p, i) { v3.set(p[0], p[1], p[2]); s3.set(p[3], p[4], p[5]); m4.compose(v3, q0, s3); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true; scene.add(im);
  })();

  // ---- v1.2.0: 빗물 웅덩이 — 반사되는 물 표면 (InstancedMesh 1드로우콜) + 밟으면 첨벙 ----
  const PUDDLE_DEFS = [
    [ENTR_X, 37.6, 2.2, 1.0, 0.1], [ENTR_X - 0.5, 44.6, 1.7, 0.9, -0.3], [ENTR_X + 0.7, 52.5, 1.5, 0.8, 0.4],
    [ENTR_X - 0.4, 60.8, 2.0, 1.0, 0.2], [ENTR_X + 0.5, 69.5, 1.6, 0.9, -0.2], [ENTR_X - 0.6, 77.5, 1.8, 0.9, 0.35],
    [ENTR_X + 0.3, 85.6, 1.9, 1.0, -0.1], [ENTR_X - 0.2, 93.0, 1.6, 0.9, 0.25],
    [22.0, 61.5, 2.1, 1.1, 0.5], [25.5, 74.0, 1.6, 0.9, -0.4], [20.0, 50.5, 1.5, 0.8, 0.2], [43.0, 58.0, 1.9, 1.0, -0.5],
    [39.5, 70.5, 2.2, 1.1, 0.3], [45.0, 82.0, 1.6, 0.85, 0.15], [30.0, 47.5, 1.3, 0.75, -0.25], [37.0, 54.0, 1.4, 0.8, 0.6],
    [27.8, 66.5, 1.7, 0.95, 0.05], [38.4, 63.0, 1.5, 0.85, -0.35], [14.5, 47.0, 1.2, 0.7, 0.4], [51.5, 76.0, 1.4, 0.8, -0.2],
    [5.5, 53.0, 1.8, 1.1, 0.1], [5.8, 62.0, 1.5, 0.9, -0.3], [60.4, 54.5, 1.7, 1.0, 0.3], [60.0, 63.5, 1.6, 0.9, -0.15],
    [10.5, 79.5, 1.3, 0.75, 0.2], [55.5, 45.5, 1.4, 0.8, -0.4], [ENTR_X - 1.1, 40.2, 1.3, 0.7, 0.3], [ENTR_X + 1.0, 56.0, 1.2, 0.65, -0.2]
  ];
  const puddleMat = new THREE.MeshStandardMaterial({
    map: puddleTex, color: 0xc4d8f2, transparent: true, opacity: 0.88, roughness: 0.06, metalness: 0.88,
    emissive: 0x1a2c46, emissiveIntensity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  });
  puddles = PUDDLE_DEFS.map(function (d) { return { x: d[0], z: d[1], rx: d[2], rz: d[3], rot: d[4] }; });
  puddleMesh = new THREE.InstancedMesh(up, puddleMat, puddles.length);
  puddles.forEach(function (p, i) {
    const qy = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.rot, 0));
    qTmp.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    qy.multiply(qTmp);
    v3.set(p.x, 0.03, p.z); s3.set(p.rx * 2, p.rz * 2, 1); m4.compose(v3, qy, s3); puddleMesh.setMatrixAt(i, m4);
  });
  puddleMesh.instanceMatrix.needsUpdate = true; puddleMesh.renderOrder = 1; scene.add(puddleMesh);

  // ---- v1.2.1: 학교 남쪽 외벽 — 창 개구부를 실제로 뚫어 만든 4층 파사드(yardFacadeGroup — 야외에서만 보임) ----
  // 평면 가짜 창 → 벽을 뚫은 창 개구부(벽 두께 0.28m) + 안쪽으로 들어간 알루미늄 창틀·미서기 창살·창턱·비 오는 밤 유리
  const STORY_H = 3.15, N_FLOORS = 4;
  const FACADE_TOP = STORY_H * N_FLOORS + 0.15;
  yardFacadeGroup = new THREE.Group(); yardFacadeGroup.name = 'yardFacade'; scene.add(yardFacadeGroup);
  const _yardRoot = scene; scene = yardFacadeGroup;
  const FACADE_Z0 = D, FACADE_Z1 = D + 0.28;      // 외벽 앞면 34.28 — 1층·2~4층 같은 평면
  const WIN_COLS = [[2.0, 6.0], [7.8, 11.8], [15.0, 19.0], [21.0, 25.5], [28.2, 31.4], [34.6, 37.8], [41.0, 45.0], [46.8, 50.8], [54.5, 58.5], [60.5, 64.5]];
  const ENT_OPEN_X0 = ENTR_X - ENTR_HX - 0.02, ENT_OPEN_X1 = ENTR_X + ENTR_HX + 0.02;
  // 층별 벽 띠(y 구간) — 1층 0~3.16 · 2층 3.16~6.35 · 3층 6.35~9.5 · 4층 9.5~12.73
  const FLOOR_BANDS = [[0, 3.16], [3.16, STORY_H * 2 + 0.05], [STORY_H * 2 + 0.05, STORY_H * 3 + 0.05], [STORY_H * 3 + 0.05, FACADE_TOP - 0.02]];
  const WIN_1F = { y0: 1.15, y1: 2.85 };
  function floorWinY(f) { return f === 0 ? WIN_1F : { y0: STORY_H * f + 1.02, y1: STORY_H * f + 2.62 }; }
  // 사각 구멍이 뚫린 벽면을 상자 조각으로 쪼개는 범용 헬퍼(InstancedMesh 1드로우콜로 쌓는다)
  function wallWithHoles(xMin, xMax, yBase, yTop, openings, out) {
    const xs = [xMin, xMax];
    openings.forEach(function (o) { xs.push(o.x0, o.x1); });
    xs.sort(function (a, b) { return a - b; });
    const ux = [];
    xs.forEach(function (x) { if (!ux.length || x - ux[ux.length - 1] > 0.001) ux.push(x); });
    for (let i = 0; i < ux.length - 1; i++) {
      const a = ux[i], b = ux[i + 1];
      if (b - a < 0.001) continue;
      const ops = openings.filter(function (o) { return o.x0 < b - 0.001 && o.x1 > a + 0.001; }).sort(function (p, q) { return p.y0 - q.y0; });
      if (!ops.length) { out.push({ x0: a, x1: b, y0: yBase, y1: yTop }); continue; }
      let cur = yBase;
      ops.forEach(function (o) {
        if (o.y0 > cur + 0.001) out.push({ x0: a, x1: b, y0: cur, y1: Math.min(o.y0, yTop) });
        cur = Math.max(cur, o.y1);
      });
      if (cur < yTop - 0.001) out.push({ x0: a, x1: b, y0: cur, y1: yTop });
    }
  }
  const facadeBoxes = [];
  for (let f = 0; f < N_FLOORS; f++) {
    const band = FLOOR_BANDS[f], wy = floorWinY(f);
    const ops = WIN_COLS.map(function (c) { return { x0: c[0], x1: c[1], y0: wy.y0, y1: wy.y1 }; });
    if (f === 0) ops.push({ x0: ENT_OPEN_X0, x1: ENT_OPEN_X1, y0: 0, y1: 2.79 });   // 정문 개구부(상인방·현판까지 보이게 벽을 진짜로 비운다)
    wallWithHoles(0, W, band[0], band[1], ops, facadeBoxes);
  }
  // 2~4층 동·서·북 외벽 — 옆에서 봐도 건물이 종잇장처럼 보이지 않게(같은 재질·같은 인스턴스)
  facadeBoxes.push({ x0: 0, x1: 0.45, y0: FLOOR_BANDS[1][0], y1: FACADE_TOP, z0: 0.2, z1: FACADE_Z0 });
  facadeBoxes.push({ x0: W - 0.45, x1: W, y0: FLOOR_BANDS[1][0], y1: FACADE_TOP, z0: 0.2, z1: FACADE_Z0 });
  facadeBoxes.push({ x0: 0.45, x1: W - 0.45, y0: FLOOR_BANDS[1][0], y1: FACADE_TOP, z0: 0, z1: 0.45 });
  const facadeMat = new THREE.MeshStandardMaterial({ color: 0x505a67, roughness: 0.9, emissive: 0x10161f, emissiveIntensity: 0.6 });
  {
    const wallIM = new THREE.InstancedMesh(ub, facadeMat, facadeBoxes.length);
    const fv = new THREE.Vector3(), fs = new THREE.Vector3(), fq = new THREE.Quaternion(), fm = new THREE.Matrix4();
    facadeBoxes.forEach(function (b, i) {
      const z0 = b.z0 != null ? b.z0 : FACADE_Z0, z1 = b.z1 != null ? b.z1 : FACADE_Z1;
      fv.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (z0 + z1) / 2); fs.set(b.x1 - b.x0, b.y1 - b.y0, z1 - z0);
      fm.compose(fv, fq, fs); wallIM.setMatrixAt(i, fm);
    });
    wallIM.instanceMatrix.needsUpdate = true; wallIM.frustumCulled = false; wallIM.name = 'facadeWall';
    scene.add(wallIM);
  }
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x76818e, roughness: 0.85, emissive: 0x161d26, emissiveIntensity: 0.5 });
  (function buildFacadeTrim() {
    const fq0 = new THREE.Quaternion(), fv = new THREE.Vector3(), fs = new THREE.Vector3(), fm = new THREE.Matrix4();
    const bandYs = [3.16, STORY_H * 2 + 0.05, STORY_H * 3 + 0.05, FACADE_TOP - 0.02];
    const bandIM = new THREE.InstancedMesh(ub, bandMat, bandYs.length);
    bandYs.forEach(function (by, i) { fv.set(W / 2, by, D + 0.12); fs.set(W + 0.08, 0.24, 0.38); fm.compose(fv, fq0, fs); bandIM.setMatrixAt(i, fm); });
    bandIM.instanceMatrix.needsUpdate = true; bandIM.name = 'facadeBands'; scene.add(bandIM);
    const pilMat = new THREE.MeshStandardMaterial({ color: 0x525c68, roughness: 0.9, emissive: 0x10161d, emissiveIntensity: 0.5 });
    const pilXs = [0.95, 33.0, 65.05];   // v1.2.1: 창 줄과 겹치지 않게 좌우 끄트머리 + 정문 위 중앙 기둥만
    const pilIM = new THREE.InstancedMesh(ub, pilMat, pilXs.length);
    pilXs.forEach(function (px, i) { fv.set(px, (3.1 + FACADE_TOP) / 2, D + 0.17); fs.set(0.55, FACADE_TOP - 3.1, 0.34); fm.compose(fv, fq0, fs); pilIM.setMatrixAt(i, fm); });
    pilIM.instanceMatrix.needsUpdate = true; pilIM.name = 'facadePilasters'; scene.add(pilIM);
  })();
  // 옥상 난간 (가로대 + 기둥 한 번에)
  {
    const rp = [{ x: W / 2, y: FACADE_TOP + 0.62, z: D + 0.22, w: W, h: 0.07, d: 0.07 }];
    for (let rx = 1.0; rx <= W - 1.0; rx += 4.5) rp.push({ x: rx, y: FACADE_TOP + 0.32, z: D + 0.22, w: 0.07, h: 0.64, d: 0.07 });
    const roofRail = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bandMat, rp.length);
    const rm = new THREE.Matrix4(), rq = new THREE.Quaternion(), rv = new THREE.Vector3(), rs = new THREE.Vector3();
    rp.forEach(function (p, i) { rv.set(p.x, p.y, p.z); rs.set(p.w, p.h, p.d); rm.compose(rv, rq, rs); roofRail.setMatrixAt(i, rm); });
    roofRail.instanceMatrix.needsUpdate = true; roofRail.frustumCulled = false; roofRail.name = 'facadeRoofRail'; scene.add(roofRail);
  }
  // ---- v1.2.1: 외벽 창문 — 어두운 알루미늄 창틀·미서기 창살(Instanced 1) + 돌 창턱(1) + 2~4층 유리 변형 5종(5) + 1층 반투명 반사 유리(1) ----
  (function buildFacadeWindows() {
    const aluMat = new THREE.MeshStandardMaterial({ color: 0x1d252d, roughness: 0.42, metalness: 0.62, emissive: 0x0a1016, emissiveIntensity: 0.9 });
    const sillMat = new THREE.MeshStandardMaterial({ color: 0x717c88, roughness: 0.46, metalness: 0.16, emissive: 0x151d27, emissiveIntensity: 0.8 });
    const bars = [], sills = [];
    function bar(x, y, z, w, h, d) { bars.push({ x: x, y: y, z: z, w: w, h: h, d: d }); }
    // 창 개구부 안에 앉는 외부 창틀(사각 테) — 개구부보다 2.5cm 작게
    function frameRect(x0, x1, y0, y1, zc, t, d) {
      bar((x0 + x1) / 2, y1 - t / 2, zc, x1 - x0, t, d);
      bar((x0 + x1) / 2, y0 + t / 2, zc, x1 - x0, t, d);
      bar(x0 + t / 2, (y0 + y1) / 2, zc, t, y1 - y0, d);
      bar(x1 - t / 2, (y0 + y1) / 2, zc, t, y1 - y0, d);
    }
    // 미서기(슬라이딩) 창살: 세로 중간살 nPanes칸 + 위쪽 짧은 가로살(트랜섬) + 가운데 겹침살
    function sashBars(x0, x1, y0, y1, zc, t, d, nPanes, transomY) {
      const innerH = (y1 - y0) - t * 2;
      for (let i = 1; i < nPanes; i++) bar(x0 + (x1 - x0) * i / nPanes, (y0 + y1) / 2, zc, 0.07, innerH, d * 0.82);
      if (transomY) bar((x0 + x1) / 2, transomY, zc, (x1 - x0) - t * 2, 0.05, d * 0.72);
      const midX = (x0 + x1) / 2;
      bar(midX - 0.055, (y0 + y1) / 2, zc + 0.02, 0.035, innerH, d * 0.5);
      bar(midX + 0.055, (y0 + y1) / 2, zc + 0.02, 0.035, innerH, d * 0.5);
    }
    function addSill(x0, x1, y0) { sills.push({ x: (x0 + x1) / 2, y: y0 - 0.045, z: FACADE_Z1 + 0.05, w: (x1 - x0) + 0.30, h: 0.09, d: 0.30 }); }
    const UPPER_ASSIGN = [
      [0, 2, 1, 3, 2, 0, 1, 4, 2, 0],   // 2층
      [3, 0, 2, 1, 0, 1, 3, 2, 0, 1],   // 3층
      [1, 3, 0, 2, 1, 2, 0, 3, 1, 2]    // 4층
    ];
    const upper = [[], [], [], [], []];
    const GLASS_UP_Z = D + 0.05;        // 벽 앞면(34.28)에서 0.23m 들어간 유리
    const FRAME_UP_Z = D + 0.10;        // 창틀·창살 중심(앞면에서 0.12~0.18m 들어감)
    const FRAME_1F_Z = D + 0.10;
    // 2~4층: 10칸 × 3개 층 = 30개 창 (1층 실제 창과 세로줄 정렬)
    for (let f = 1; f < N_FLOORS; f++) {
      const wy = floorWinY(f);
      for (let c = 0; c < WIN_COLS.length; c++) {
        const x0 = WIN_COLS[c][0] + 0.025, x1 = WIN_COLS[c][1] - 0.025;
        const y0 = wy.y0 + 0.025, y1 = wy.y1 - 0.025;
        const w = x1 - x0, h = y1 - y0;
        frameRect(x0, x1, y0, y1, FRAME_UP_Z, 0.085, 0.12);
        const nPanes = Math.max(3, Math.min(4, Math.round(w / 1.05)));
        sashBars(x0, x1, y0, y1, FRAME_UP_Z, 0.085, 0.10, nPanes, y1 - 0.34);
        addSill(WIN_COLS[c][0], WIN_COLS[c][1], wy.y0 + 0.02);
        upper[UPPER_ASSIGN[f - 1][c]].push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: w + 0.05, h: h + 0.05 });
      }
    }
    // 1층: 실제로 뚫린 10개 창 — 바깥쪽 미서기 창틀·창살·창턱 + 반투명 반사 시트(뒤로 진짜 로비·교실이 보인다)
    const sheen = [];
    for (let c = 0; c < WIN_COLS.length; c++) {
      const x0 = WIN_COLS[c][0] + 0.025, x1 = WIN_COLS[c][1] - 0.025;
      const y0 = WIN_1F.y0 + 0.025, y1 = WIN_1F.y1 - 0.025;
      const w = x1 - x0, h = y1 - y0;
      frameRect(x0, x1, y0, y1, FRAME_1F_Z, 0.09, 0.13);
      const nPanes = Math.max(3, Math.min(4, Math.round(w / 1.05)));
      sashBars(x0, x1, y0, y1, FRAME_1F_Z, 0.09, 0.11, nPanes, y1 - 0.36);
      addSill(WIN_COLS[c][0], WIN_COLS[c][1], WIN_1F.y0 + 0.02);
      sheen.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: D + 0.20, w: w - 0.02, h: h - 0.02 });
    }
    const fv = new THREE.Vector3(), fs = new THREE.Vector3(), fq = new THREE.Quaternion(), fm = new THREE.Matrix4();
    const barIM = new THREE.InstancedMesh(ub, aluMat, bars.length);
    bars.forEach(function (b, i) { fv.set(b.x, b.y, b.z); fs.set(b.w, b.h, b.d); fm.compose(fv, fq, fs); barIM.setMatrixAt(i, fm); });
    barIM.instanceMatrix.needsUpdate = true; barIM.frustumCulled = false; barIM.name = 'facadeFrames'; scene.add(barIM);
    const sillIM = new THREE.InstancedMesh(ub, sillMat, sills.length);
    sills.forEach(function (b, i) { fv.set(b.x, b.y, b.z); fs.set(b.w, b.h, b.d); fm.compose(fv, fq, fs); sillIM.setMatrixAt(i, fm); });
    sillIM.instanceMatrix.needsUpdate = true; sillIM.frustumCulled = false; sillIM.name = 'facadeSills'; scene.add(sillIM);
    for (let v = 0; v < upper.length; v++) {
      if (!upper[v].length || !facadeGlassTex[v]) continue;
      const gm = new THREE.InstancedMesh(up, new THREE.MeshBasicMaterial({ map: facadeGlassTex[v] }), upper[v].length);
      upper[v].forEach(function (g, i) { fv.set(g.x, g.y, GLASS_UP_Z); fs.set(g.w, g.h, 1); fm.compose(fv, fq, fs); gm.setMatrixAt(i, fm); });
      gm.instanceMatrix.needsUpdate = true; gm.frustumCulled = false; gm.name = 'facadeGlass' + v; scene.add(gm);
    }
    if (sheen.length && glassSheenTex) {
      const sm = new THREE.InstancedMesh(up, new THREE.MeshBasicMaterial({ map: glassSheenTex, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide }), sheen.length);
      sheen.forEach(function (g, i) { fv.set(g.x, g.y, g.z); fs.set(i % 2 ? -g.w : g.w, g.h, 1); fm.compose(fv, fq, fs); sm.setMatrixAt(i, fm); });
      sm.instanceMatrix.needsUpdate = true; sm.frustumCulled = false; sm.renderOrder = 3; sm.name = 'facadeSheen'; scene.add(sm);
    }
    facadeWinStats = { wallBoxes: facadeBoxes.length, frameBars: bars.length, sills: sills.length, upperGlass: upper.map(function (a) { return a.length; }), sheen: sheen.length, cols: WIN_COLS.length, floors: N_FLOORS };
  })();
  scene = _yardRoot;
  const doorFrameMat = new THREE.MeshStandardMaterial({ color: 0x4b443a, roughness: 0.8 });
  (function buildEntranceJambs() {
    const pxs = [ENTR_X - ENTR_HX - 0.08, ENTR_X + ENTR_HX + 0.08];
    const im = new THREE.InstancedMesh(ub, doorFrameMat, pxs.length);
    const pv = new THREE.Vector3(), ps = new THREE.Vector3(0.18, 2.3, 0.46), pm = new THREE.Matrix4(), pq = new THREE.Quaternion();
    pxs.forEach(function (px, i) { pv.set(px, 1.15, 33.82); pm.compose(pv, pq, ps); im.setMatrixAt(i, pm); });
    im.instanceMatrix.needsUpdate = true; scene.add(im);
  })();
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(ENTR_HX * 2 + 0.45, 0.65, 0.46), doorFrameMat);
  lintel.position.set(ENTR_X, 2.45, 33.82); scene.add(lintel);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(ENTR_HX * 2 + 1.1, 0.12, 1.5), doorFrameMat);
  canopy.position.set(ENTR_X, 2.95, 34.6); scene.add(canopy);
  const exSign2 = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.36), new THREE.MeshBasicMaterial({ map: entranceSignTex, fog: false }));
  exSign2.position.set(ENTR_X, 2.45, 34.06); scene.add(exSign2);
  [ENTR_X - 1.48, ENTR_X + 1.48].forEach(function (px) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 0.04), new THREE.MeshBasicMaterial({ color: 0xbfa878, fog: false }));
    st.position.set(px, 1.3, 34.03); scene.add(st);
  });
  const exitSignOut = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.37), new THREE.MeshBasicMaterial({ map: exitSignTex, fog: false }));
  exitSignOut.position.set(ENTR_X, 2.86, 35.36); scene.add(exitSignOut);
  entranceLight = new THREE.PointLight(0xffdcae, 1.35, 12.5, 1.65);
  entranceLight.position.set(ENTR_X, 2.5, 35.4); scene.add(entranceLight);

  // ---- v1.2.0: 정중앙 현관 출입문 (쾅 닫히면 등 뒤에서 철컥 잠긴다 · 열쇠 3개로 다시 연다) ----
  function makeEntranceLeaf(hx, dir) {
    const g = new THREE.Group(); g.position.set(hx, 0, 33.82); scene.add(g);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.28, 0.07), new THREE.MeshStandardMaterial({ color: 0x33424b, roughness: 0.5, metalness: 0.5 }));
    leaf.position.set(dir * 0.585, 1.14, 0); g.add(leaf);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.05), new THREE.MeshStandardMaterial({ color: 0xaab4ba, metalness: 0.7, roughness: 0.3 }));
    hd.position.set(dir * 1.03, 1.08, -0.05 * dir); g.add(hd);
    return g;
  }
  entranceDoorL = makeEntranceLeaf(ENTR_X - ENTR_HX, 1); entranceDoorL.rotation.y = -1.5;
  entranceDoorR = makeEntranceLeaf(ENTR_X + ENTR_HX, -1); entranceDoorR.rotation.y = 1.5;

  // ---- 비 오는 밤: 빗줄기 LineSegments ----
  buildRainFX();
  scene = _yardRoot;
}

/* ---------------- v1.2.0: 웅덩이 판정 · 첨벙 파티클 풀 ---------------- */
function puddleAt(x, z) {
  for (let i = 0; i < puddles.length; i++) {
    const p = puddles[i];
    const dx = x - p.x, dz = z - p.z;
    if (Math.abs(dx) > 2.6 || Math.abs(dz) > 2.6) continue;
    const c = Math.cos(p.rot), sn = Math.sin(p.rot);
    const lx = dx * c + dz * sn, lz = -dx * sn + dz * c;
    const q = (lx * lx) / (p.rx * p.rx) + (lz * lz) / (p.rz * p.rz);
    if (q < 1) return p;
  }
  return null;
}
function buildSplashes() {
  const N = 22;
  for (let k = 0; k < 4; k++) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const mat = new THREE.PointsMaterial({ color: 0xd6e8ff, size: 0.09, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false; scene.add(pts);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xbcd8ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 20), ringMat);
    ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
    splashPool.push({ pts: pts, mat: mat, ring: ring, ringMat: ringMat, vel: new Float32Array(N * 3), t: 0, dur: 0.55, active: false, x: 0, z: 0, spread: 1 });
  }
}
function triggerPuddleSplash(x, z, run, spread) {
  if (!splashPool.length) return;
  let sp = null;
  for (let i = 0; i < splashPool.length; i++) { if (!splashPool[i].active) { sp = splashPool[i]; break; } }
  if (!sp) sp = splashPool[0];
  sp.active = true; sp.t = 0; sp.x = x; sp.z = z; sp.spread = spread || 1;
  const arr = sp.pts.geometry.attributes.position.array, n = arr.length / 3;
  for (let i = 0; i < n; i++) {
    arr[i * 3] = 0; arr[i * 3 + 1] = 0.02; arr[i * 3 + 2] = 0;
    const a = Math.random() * Math.PI * 2, r = (0.3 + Math.random() * 1.1) * (run ? 1.35 : 1);
    sp.vel[i * 3] = Math.cos(a) * r;
    sp.vel[i * 3 + 1] = 1.5 + Math.random() * (run ? 2.3 : 1.6);
    sp.vel[i * 3 + 2] = Math.sin(a) * r;
  }
  sp.pts.geometry.attributes.position.needsUpdate = true;
  sp.pts.position.set(x, 0.04, z); sp.pts.visible = true; sp.mat.opacity = 0.95;
  sp.ring.position.set(x, 0.035, z); sp.ring.visible = true; sp.ringMat.opacity = 0.62; sp.ring.scale.setScalar(0.25);
  S.splashCount++;
  S.lastSplash = { x: +x.toFixed(2), z: +z.toFixed(2), t: +S.time.toFixed(2), run: !!run, count: S.splashCount };
  A.splash(!!run);
  emitSound(x, z, run ? 8.0 : NOISE.SPLASH, '물 첨벙');
}
function updateSplashes(dt) {
  for (let k = 0; k < splashPool.length; k++) {
    const sp = splashPool[k];
    if (!sp.active) continue;
    sp.t += dt;
    const tt = sp.t, arr = sp.pts.geometry.attributes.position.array, n = arr.length / 3;
    for (let i = 0; i < n; i++) {
      arr[i * 3] = sp.vel[i * 3] * tt;
      arr[i * 3 + 1] = Math.max(0.01, sp.vel[i * 3 + 1] * tt - 4.6 * tt * tt);
      arr[i * 3 + 2] = sp.vel[i * 3 + 2] * tt;
    }
    sp.pts.geometry.attributes.position.needsUpdate = true;
    sp.mat.opacity = Math.max(0, 0.95 * (1 - tt / sp.dur));
    const rk = Math.min(1, tt / (sp.dur * 0.85));
    sp.ring.scale.setScalar(0.25 + rk * 1.5 * sp.spread);
    sp.ringMat.opacity = Math.max(0, 0.62 * (1 - rk));
    if (sp.t >= sp.dur) { sp.active = false; sp.pts.visible = false; sp.ring.visible = false; }
  }
}
function resetSplashes() {
  for (let k = 0; k < splashPool.length; k++) {
    const sp = splashPool[k]; sp.active = false; sp.t = 0; sp.pts.visible = false; sp.ring.visible = false;
  }
}

// v1.1.5: 비는 학교 건물(0..W × 0..D) 밖 — 운동장·교문 앞 도로 위에만 내린다. 실내(천장·복도·교실·창틀 안)로는 절대 들어오지 않는다
// v1.2.0: 운동장이 62m 깊이로 넓어져 빗줄기 수 560 → 760(저사양 380) 유지
const RAIN_X0 = 0.45, RAIN_X1 = W - 0.45, RAIN_Z0 = D + 0.45, RAIN_Z1 = OUTER_Z - 0.15, RAIN_H = 12.4;
const RAIN_N = 760;
function buildRainFX() {
  const N = RAIN_N;
  const pos = new Float32Array(N * 2 * 3);
  rainVel = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const x = RAIN_X0 + Math.random() * (RAIN_X1 - RAIN_X0), z = RAIN_Z0 + Math.random() * (RAIN_Z1 - RAIN_Z0), y = Math.random() * RAIN_H;
    rainVel[i] = 9 + Math.random() * 5;
    pos[i * 6] = x; pos[i * 6 + 1] = y; pos[i * 6 + 2] = z;
    pos[i * 6 + 3] = x + 0.06; pos[i * 6 + 4] = y - 0.42; pos[i * 6 + 5] = z + 0.02;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0xa6bcdc, transparent: true, opacity: 0.4, fog: false });
  rainLines = new THREE.LineSegments(geo, mat);
  rainLines.name = 'rain';
  rainLines.frustumCulled = false;
  rainLines.visible = false;
  rainLines.position.set(0, 0, 0);   // 월드 좌표 고정 — 플레이어를 따라 움직이지 않으므로 건물 안으로 밀려들지 않는다
  scene.add(rainLines);
}

function updateRain(dt) {
  const playing = (S.screen === 'playing' || S.screen === 'jump');
  const indoorsNow = isIndoors();
  const outdoors = playing && !indoorsNow;   // v1.2.0: 페이즈가 아니라 실제 위치로 판정 — 들어갔다 나와도 양방향으로 정확
  if (rainLines) {
    rainLines.visible = playing;   // 실내에서도 창·현관 밖으로만 보인다 — 빗줄기 좌표는 전부 건물 밖(운동장·도로) 고정
    if (playing) {
      const arr = rainLines.geometry.attributes.position.array;
      const pairs = S.lowSpec ? 380 : RAIN_N;      // 저사양 모드: 빗줄기 절반
      if (rainPairs !== pairs) { rainPairs = pairs; rainLines.geometry.setDrawRange(0, pairs * 2); }
      for (let i = 0; i < pairs; i++) {
        const i6 = i * 6;
        let y = arr[i6 + 1] - rainVel[i] * dt;
        if (y < -0.3) y += RAIN_H;
        arr[i6 + 1] = y; arr[i6 + 4] = y - 0.42;
      }
      rainLines.geometry.attributes.position.needsUpdate = true;
    }
  }
  // 먼 번개: 야외(실제 건물 밖)에서만 8~15초 간격으로 아주 잠깐 어둡게 번쩍
  if (outdoors) {
    if (S.boltOn > 0) {
      S.boltOn -= dt;
      const f = Math.max(0, S.boltOn / 0.16);
      hemi.intensity = S.hemiBase + 0.6 * f; dirLight.intensity = S.dirBase + 1.1 * f;
      if (S.boltOn <= 0) { hemi.intensity = S.hemiBase; dirLight.intensity = S.dirBase; }
    } else {
      S.boltT -= dt;
      if (S.boltT <= 0) { S.boltT = 8 + Math.random() * 7; S.boltOn = 0.16; A.thunder(); }
    }
  }
  // 빗소리(v1.2.0 수정): 실제로 건물 밖이면 또렷(18000Hz) — 안이면 먹먹(620Hz). 들어갔다 나와도 즉시 복원
  A.setRain(S.screen === 'playing' ? (indoorsNow ? 2 : 1) : 0);
}

/* ---------------- 3단계 진행: yard(비 오는 운동장) → lit(불 켜진 학교·경비 아저씨) → horror(정전·맹인 괴물) ---------------- */
function setLighting(mode) {
  if (mode === 'lit') {
    // 불 켜진 학교: 밝고 평온한 형광등 복도
    S.hemiBase = 1.5; S.dirBase = 1.2;
    hemi.color.setHex(0xbfd0ee); hemi.groundColor.setHex(0x3a4048); dirLight.color.setHex(0xd6e2ff);
    scene.fog.density = S.lowSpec ? 0.013 : 0.010; scene.fog.color.setHex(0x0a0e16); scene.background.setHex(0x070a11);
  } else if (mode === 'yard') {
    // 비 오는 밤 운동장: 은은한 달빛
    S.hemiBase = 0.78; S.dirBase = 0.5;
    hemi.color.setHex(0x8fa3c4); hemi.groundColor.setHex(0x14181f); dirLight.color.setHex(0x9db2d8);
    scene.fog.density = S.lowSpec ? 0.016 : 0.012; scene.fog.color.setHex(0x060a12); scene.background.setHex(0x03050a);
  } else {
    S.hemiBase = HEMI_I; S.dirBase = DIR_I;
    hemi.color.setHex(0x26334d); hemi.groundColor.setHex(0x040508); dirLight.color.setHex(0x8ea4cc);
    scene.fog.density = S.lowSpec ? 0.058 : 0.048; scene.fog.color.setHex(0x020308); scene.background.setHex(0x010203);
  }
  hemi.intensity = S.hemiBase; dirLight.intensity = S.dirBase;
}

function enterSchool() {
  if (S.phase !== 'yard') return;
  S.phase = 'lit'; S.enteredSchool = true;
  setLighting('lit');
  S.guard = makeGuardState();
  S.guardListenT = S.stepEvent;   // 입장 전 운동장 발소리는 듣지 않는다 — 입장 후 '학교 안' 발소리부터
  if (guardRoot) {
    guardRoot.visible = true; guardRoot.position.set(S.guard.x, 0, S.guard.z); guardRoot.rotation.set(0, S.guard.yaw, 0);
    if (guardTorch) guardTorch.rotation.x = -1.05 - 0.38;
  }
  A.click();
  showToast('중앙 현관 로비 — 복도에서 발소리가 들린다', 2.2);
}

function openGuardDialog() {
  if (S.dialogOpen || !dom.dialog) return;
  S.dialogOpen = true;
  S.dlgStep = 0;
  S.guard.talk = true;
  S.guard.approach = false;
  S.guard.dirBeforeTalk = S.guard.dir;
  if (dom.dlgWho) dom.dlgWho.textContent = '경비 아저씨';
  dom.dlgLine.textContent = '어이 학생, 이 비 오는 밤에 왜 왔어?';
  dom.dlgChoices.classList.remove('hidden');
  dom.dlgOk.classList.add('hidden');
  dom.dialog.classList.remove('hidden');
  A.click();
}
// v1.1.5: [숙제 챙기러 왔어요] 선택 → 하단 검은 대화창에 학생(나)의 대답을 먼저 보여 준다
function chooseGuardDialog() {
  if (!S.dialogOpen) return;
  A.click();
  S.dlgStep = 1;
  if (dom.dlgWho) dom.dlgWho.textContent = '나 · 학생';
  dom.dlgLine.textContent = '숙제 챙기러 왔어요.';
  dom.dlgChoices.classList.add('hidden');
  dom.dlgOk.textContent = '계속';
  dom.dlgOk.classList.remove('hidden');
}
// v1.1.5: 학생의 대답 다음 → 경비 아저씨의 응답
function guardDialogReply() {
  S.dlgStep = 2;
  if (dom.dlgWho) dom.dlgWho.textContent = '경비 아저씨';
  dom.dlgLine.textContent = '알겠다. 어두우니까 같이 가 줄게, 이쪽으로 와.';
  dom.dlgOk.textContent = '알겠어요';
}
function guardDialogAdvance() {
  if (!S.dialogOpen) return;
  if (S.dlgStep === 1) { A.click(); guardDialogReply(); }
  else closeGuardDialog();
}
function closeGuardDialog() {
  if (!S.dialogOpen) return;
  A.click();
  S.dialogOpen = false;
  S.dlgStep = 0;
  dom.dialog.classList.add('hidden');
  const G = S.guard;
  if (!G.talked) {
    G.talked = true; G.talk = false;
    // v1.2.0: 아저씨는 중앙 현관에서 먼 쪽 — 서쪽 복도 끝 벽을 향해 먼저 걸어가고 학생이 뒤따라간다
    G.dir = -1; G.dirBeforeTalk = null; G.reachedStop = false; G.path = []; G.repathT = 0;
    S.blackoutT = 0.45;
  }
}
// v1.2.0: 정전 충격 — 하단 대화창에 놀란 한마디 (플레이어 이동은 막지 않는다: S.dialogOpen 아님)
function showGuardShockLine() {
  if (!dom.dialog) return;
  S.guardShock = true;
  if (dom.dlgWho) dom.dlgWho.textContent = '경비 아저씨';
  dom.dlgLine.textContent = '어…? 뭐야, 불이 왜 갑자기…';
  dom.dlgChoices.classList.add('hidden');
  dom.dlgOk.classList.add('hidden');
  dom.dialog.classList.remove('hidden');
}
function startBlackout() {
  if (S.phase !== 'lit') return;
  S.phase = 'blackout'; S.blackoutT2 = 1.15; S.blackoutFlick = 0.9;
  A.breaker(); vibrate([30, 20, 50]);
  if (S.dialogOpen) { S.dialogOpen = false; dom.dialog.classList.add('hidden'); }
  // 정전 순간: 얼어붙어 멈추고 손전등을 천장으로 들어 올려 살핀다 (animGuard blackout 분기)
  S.guard.talk = true; S.guard.dirBeforeTalk = null; S.guard.approach = false; S.guard.walking = false; S.guard.shock = true;
  showGuardShockLine();
  S.cutX0 = guardRoot ? guardRoot.position.x : S.guard.x;
  S.cutZ0 = S.guard.z;
  // 경비 아저씨가 바라보는(걸어가던) 방향(복도 끝) — 이쪽이 어둠이 가라앉고 괴물 팔이 뻗어 나온다
  S.cutDir = S.guard.dir >= 0 ? 1 : -1;
  S.guard.dir = S.cutDir;
}
// 정전 직후: 바라보는 앞쪽이 칠흑이 되고, 그 어둠 속에서 괴물의 긴 팔+갈고리 손이 뻗어 나와 아저씨를 잡아끈다
function startCut() {
  S.phase = 'blackout_cut'; S.cutT = 0; S.cutGrabbed = false; S.cutPause = false;
  S.guard.shock = false; S.guardShock = false;
  if (dom.dialog) dom.dialog.classList.add('hidden');
  A.grabRoar();   // v1.2.0: 긴 갈고리 팔이 뻗어 나올 때 괴물 포효 (monster_grab_roar.mp3)
  setLighting('dark');
  hemi.intensity = 0.02; dirLight.intensity = 0.012;
  scene.fog.density = S.lowSpec ? 0.10 : 0.082; scene.fog.color.setHex(0x000000); scene.background.setHex(0x000000);
  if (guardBeam) guardBeam.intensity = 0;
  if (guardRoot) { guardRoot.visible = true; guardRoot.rotation.set(0, S.guard.yaw, 0); guardRoot.position.set(S.cutX0, 0, S.cutZ0); }
  if (cutArmRoot) cutArmRoot.visible = true;
  if (cutVoid) cutVoid.visible = true;
  if (cutGlow) { cutGlow.visible = true; cutGlow.intensity = 3.2; }
  if (dropTorch) dropTorch.visible = false;
  S.torchPickPos = null;
  if (dropTorchLight) { dropTorchLight.distance = 4.8; if (dropTorchLight.target) dropTorchLight.target.position.set(0, -1.15, -4.2); }
  const st = stalker;
  st.frozen = true; st.model.visible = false; st.state = 'chase'; st.phase = 0; st.moving = false;
  st.x = S.cutX0 + S.cutDir * CUT_VOID_D; st.z = S.cutZ0; st.yaw = S.cutDir > 0 ? Math.PI / 2 : -Math.PI / 2;
}
function finishBlackout() {
  S.phase = 'horror'; S.blackoutFlick = 1; S.cutPause = false; S.guardShock = false;
  setLighting('dark');
  if (guardRoot) { guardRoot.visible = false; guardRoot.rotation.set(0, 0, 0); }
  if (guardBeam) { guardBeam.intensity = 0; guardBeam.visible = false; }
  if (cutArmRoot) cutArmRoot.visible = false;
  if (cutVoid) cutVoid.visible = false;
  if (cutGlow) { cutGlow.intensity = 0; cutGlow.visible = false; }
  if (dropTorchLight) { dropTorchLight.distance = 10; if (dropTorchLight.target) dropTorchLight.target.position.set(0, -0.12, -4.2); }
  showToast('정전이다… 정문이 잠겼다. 열쇠 3개를 찾아 정문으로 나가자', 3.8);
  S.pendingToast = { t: 4.4, text: '…복도 끝에서 무언가 긁는다. 저것은 앞을 보지 못한다. 소리만 듣는다.', dur: 4.0 };
  resetStalker();   // 이제부터 맹인 괴물이 복도에서 활성화된다
}

function updatePhase(dt) {
  if (S.screen !== 'playing') return;
  if (S.pendingToast) {
    S.pendingToast.t -= dt;
    if (S.pendingToast.t <= 0) { showToast(S.pendingToast.text, S.pendingToast.dur); S.pendingToast = null; }
  }
  const G = S.guard;
  if (S.phase === 'lit') {
    S.blackoutFlick = 1;
    animGuard(dt);
    // v1.2.0: 불 켜진 복도를 순찰하던 경비 아저씨는 '학교 안 학생의 발소리'를 듣고 몸을 돌려 다가온다
    // (학생이 밖으로 나가 있으면 부르지 않는다 — 실내로 돌아와 다시 걸으면 이어서 다가온다)
    if (!S.dialogOpen && !G.talked && S.levelY < 0.5 && guardRoot && guardRoot.visible) {
      const gpD = Math.hypot(G.x - player.x, G.z - player.z);
      if (isIndoors()) {
        if (!G.approach && S.stepEvent > S.guardListenT) {
          S.guardListenT = S.stepEvent;
          if (gpD < 26) { G.approach = true; G.path = []; G.repathT = 0; G.talk = false; }
        }
        if (G.approach && gpD <= GUARD_TALK_DIST + 0.1) { G.approach = false; openGuardDialog(); }
      }
    }
    if (G.talked) {
      if (S.blackoutT > 0) S.blackoutT -= dt;
      // v1.2.0: 아저씨가 서쪽 복도 끝 벽 앞(GUARD_STOP_X)에 거의 다다르면 정전·피습
      if (S.blackoutT <= 0 && (G.reachedStop || (G.x <= GUARD_STOP_X + 0.08 && Math.abs(G.z - GUARD_Z) < 0.7))) startBlackout();
    }
  } else if (S.phase === 'blackout') {
    S.blackoutT2 -= dt;
    animGuard(dt);   // 얼어붙어 손전등을 천장으로 들어 올린 채 살핀다 (shock)
    // 형광등이 지지직 2~3번 불규칙하게 깜빡이다가 탁 꺼진다
    const kk = Math.max(0, S.blackoutT2 / 1.15);
    const on = Math.sin(S.time * 39) * Math.sin(S.time * 17) > -0.15 + kk * 0.9;
    S.blackoutFlick = on ? 0.55 + Math.random() * 0.45 : 0.02;
    const k = kk * S.blackoutFlick;
    hemi.intensity = HEMI_I + (1.5 - HEMI_I) * k;
    dirLight.intensity = DIR_I + (1.2 - DIR_I) * k;
    if (S.blackoutT2 <= 0) startCut();
  } else if (S.phase === 'blackout_cut') {
    if (!S.cutPause) S.cutT += dt;
    updateCutScene(dt);
    if (S.cutT >= S.cutDur) finishBlackout();
  } else if (S.phase === 'horror') {
    S.blackoutFlick = 1;
  }
}

/* ---------------- 정전 피습 컷신: 어둠 속에서 뻗어 나오는 괴물의 팔 ---------------- */
function updateCutScene(dt) {
  const t = S.cutT, dir = S.cutDir, x0 = S.cutX0, z0 = S.cutZ0;
  const L = CUT_ARM_L;
  const grabReach = L + 0.14;                       // 손목이 아저씨 몸 앞에 닿는 거리
  const farReach = grabReach + CUT_VOID_D + 1.1;    // 손이 어둠 장막 뒤에 완전히 숨는 거리
  const grabbed = t >= CUT_GRAB_T;

  // --- 뻗고 → 잡고 → 휙 끌어당기는 팔 거리 ---
  let armReach;
  if (t < CUT_REACH_T0) armReach = farReach;
  else if (t < CUT_GRAB_T) {
    const k = clamp((t - CUT_REACH_T0) / (CUT_GRAB_T - CUT_REACH_T0), 0, 1);
    const e = 1 - Math.pow(1 - k, 3);               // 쑥 뻗어 나오는 가속
    armReach = farReach + (grabReach - farReach) * e;
  } else if (t < CUT_PULL_END) {
    const k = clamp((t - CUT_GRAB_T) / (CUT_PULL_END - CUT_GRAB_T), 0, 1);
    const e = k * k * (3 - 2 * k);                  // 휙 잡아끈다
    armReach = grabReach + (farReach - grabReach) * e;
  } else {
    armReach = farReach;
  }
  const pulled = Math.max(0, armReach - grabReach);

  // --- 아저씨가 바라보는 앞쪽(복도 끝)의 칠흑 장막 ---
  if (cutVoid) {
    cutVoid.visible = true;
    cutVoid.position.set(x0 + dir * CUT_VOID_D, 2.0, z0);
    cutVoid.rotation.y = Math.PI / 2;
  }
  // --- 어둠 속에서 뻗어 나오는 긴 팔 + 갈고리 손 ---
  if (cutArmRoot) {
    cutArmRoot.visible = true;
    cutArmRoot.position.set(x0 + dir * armReach, 1.36 + Math.sin(t * 9.0) * 0.015, z0);
    cutArmRoot.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
  }
  if (cutClawWrap) {
    // 뻗는 동안 손을 벌렸다가, 잡는 순간 오므린다
    const clampK = clamp((t - (CUT_GRAB_T - 0.10)) / 0.16, 0, 1);
    cutClawWrap.rotation.x = -Math.PI / 2 + 0.24 * (1 - clampK) - 0.10 * clampK;
  }
  // --- 아저씨 주변과 어둠에서 나오는 팔을 은은하게 비추는 잔광 (장막은 칠흑 그대로) ---
  if (cutGlow) {
    cutGlow.visible = true;
    cutGlow.position.set(x0 + dir * 1.35, 1.5, z0 + 0.35);
    const fade = grabbed ? clamp(1 - (t - CUT_GRAB_T) / 2.4, 0.62, 1) : 1;
    cutGlow.intensity = 5.6 * fade;
  }
  // 전역광은 바닥까지 — 앞쪽은 칠흑
  if (hemi) { hemi.intensity = 0.02; hemi.color.setHex(0x2a3245); hemi.groundColor.setHex(0x030406); }
  if (dirLight) { dirLight.intensity = 0.012; dirLight.color.setHex(0x5b6a86); }
  if (scene && scene.fog) { scene.fog.density = S.lowSpec ? 0.10 : 0.082; scene.fog.color.setHex(0x000000); scene.background.setHex(0x000000); }

  // --- 잡히는 순간: 비명·문 잠김·손전등 추적 ---
  const tx = x0 + dir * 0.46, tz = z0 - 0.56;
  if (!S.cutGrabbed && grabbed) {
    S.cutGrabbed = true;
    S.entranceSlamAt = S.time;
    A.guardScream(); A.doorSlam(); A.drag(); vibrate([60, 30, 90]);   // v1.2.0: 경비 비명 MP3(2.35s) + 중앙 정문 쾅·철컥
    // 중앙 정문이 쾅 닫히며 철컥 잠긴다
    if (!entranceCol) { entranceCol = { x1: ENTR_X - ENTR_HX - 0.02, z1: 33.62, x2: ENTR_X + ENTR_HX + 0.02, z2: 34.02, h: 2.3, kind: 'door', y0: 0, y1: 2.3 }; COL.push(entranceCol); buildGrid(); }
    S.torchPickPos = { x: tx, z: tz };
  }
  // 손전등이 손에서 빠져 바닥에 떨어져 튕기며 굴러간다
  if (dropTorch) {
    if (!grabbed) { dropTorch.visible = false; }
    else {
      dropTorch.visible = true;
      const fk = clamp((t - CUT_GRAB_T) / 0.55, 0, 1);
      const sx0 = x0 - dir * 0.18, sz0 = z0 - 0.30;
      const px = sx0 + (tx - sx0) * fk;
      const pz = sz0 + (tz - sz0) * fk;
      const fallY = 1.0 + (0.075 - 1.0) * (fk * fk);
      const bounce = (fk > 0.72) ? Math.sin((fk - 0.72) / 0.28 * Math.PI) * 0.075 * (1 - (fk - 0.72) / 0.28) : 0;
      dropTorch.position.set(px, fallY + bounce, pz);
      const finalYaw = dir > 0 ? Math.PI / 2 : -Math.PI / 2;   // 빛은 아저씨/플레이어 쪽 바닥으로
      dropTorch.rotation.set(0.12 * Math.sin(fk * Math.PI), finalYaw + (1 - fk) * dir * 1.3, dir * (1 - fk) * fk * Math.PI * 2.2);
    }
  }
  // --- 경비 아저씨: 잡히기 전엔 앞을 주시, 잡히면 손에 이끌려 어둠 속으로 ---
  if (guardRoot) {
    if (!grabbed) {
      guardRoot.visible = true;
      guardRoot.position.set(x0, 0, z0);
      guardRoot.rotation.z = Math.sin(t * 46) * 0.007;
      guardRoot.rotation.x = 0;
      if (guardHead) guardHead.rotation.y = Math.sin(S.time * 8.5) * 0.05;
    } else {
      const gk = t - CUT_GRAB_T;
      // 갈고리 손에 가슴이 붙잡힌 채 — 몸이 어둠 쪽으로 기울며 바닥에서 끌려 들어간다
      const yank = clamp(gk / 0.16, 0, 1);
      guardRoot.position.set(x0 + dir * pulled, 0.02 + 0.24 * Math.min(1, pulled / 2.4) + Math.sin(gk * 23) * 0.02, z0);
      guardRoot.rotation.z = (-dir) * (0.24 * yank + 0.36 * clamp(pulled / 1.5, 0, 1)) + Math.sin(gk * 19) * 0.045;
      guardRoot.rotation.x = 0.13 * Math.sin(gk * 13);
      guardRoot.visible = pulled < CUT_VOID_D + 0.12;   // 장막 뒤로 완전히 사라짐
    }
  }
  if (guardBeam) guardBeam.intensity = 0;
}

/* ---------------- 경비 아저씨 (불 켜진 학교에서만) ---------------- */
function buildGuard() {
  guardRoot = new THREE.Group();
  const navy = new THREE.MeshStandardMaterial({ color: 0x27314a, roughness: 0.88 });
  const grey = new THREE.MeshStandardMaterial({ color: 0x49525f, roughness: 0.88 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xbb947a, roughness: 0.8 });
  const black = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.7 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8c27a, metalness: 0.7, roughness: 0.3 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.4, 4, 10), navy); torso.position.y = 1.16; torso.scale.set(1.05, 1, 0.78); guardRoot.add(torso);
  const hips = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.1, 4, 8), navy); hips.position.y = 0.88; hips.scale.set(1.05, 1, 0.8); guardRoot.add(hips);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.07, 12), black); belt.position.y = 0.95; belt.scale.set(1.05, 1, 0.82); guardRoot.add(belt);
  // 목·고개 (고개 피벗 — 걷기 정지 시 앞쪽을 두리번거리거나 대화 시 플레이어를 보도록 회전)
  guardHead = new THREE.Group(); guardHead.position.set(0, 1.5, 0); guardRoot.add(guardHead);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.1, 8), skin); neck.position.y = 0; guardHead.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), skin); head.position.y = 0.14; head.scale.set(0.95, 1.08, 1); guardHead.add(head);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.145, 0.1, 12), navy); cap.position.y = 0.25; guardHead.add(cap);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.022, 0.14), black); visor.position.set(0, 0.205, -0.14); visor.rotation.x = 0.12; guardHead.add(visor);
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.055, 0.02), gold); badge.position.set(-0.1, 1.3, -0.165); guardRoot.add(badge);
  function makeArm(sx) {
    const pv = new THREE.Group(); pv.position.set(sx * 0.27, 1.42, 0); guardRoot.add(pv);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.42, 4, 8), navy); arm.position.y = -0.3; pv.add(arm);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 6), black); glove.position.y = -0.58; pv.add(glove);
    return pv;
  }
  guardArmL = makeArm(-1); guardArmR = makeArm(1);
  function makeLeg(sx) {
    const pv = new THREE.Group(); pv.position.set(sx * 0.11, 0.86, 0); guardRoot.add(pv);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.58, 4, 8), grey); leg.position.y = -0.38; pv.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.25), black); shoe.position.set(0, -0.79, -0.04); pv.add(shoe);
    return pv;
  }
  guardLegL = makeLeg(-1); guardLegR = makeLeg(1);
  // 오른손 손전등: 앞을 비춘다
  guardTorch = new THREE.Group(); guardTorch.position.set(0, -0.6, -0.03); guardArmR.add(guardTorch);
  const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.22, 8), black); tb.rotation.x = Math.PI / 2; tb.position.z = -0.08; guardTorch.add(tb);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.043, 10), new THREE.MeshBasicMaterial({ color: 0xfff2c8, fog: false })); lens.position.z = -0.195; lens.rotation.y = Math.PI; guardTorch.add(lens);
  guardBeam = new THREE.SpotLight(0xffe9b8, 16, 16, 0.5, 0.55, 1.5); guardBeam.position.set(0, 0, -0.2); guardTorch.add(guardBeam);
  const tgt = new THREE.Object3D(); tgt.position.set(0, 0, -5); guardTorch.add(tgt); guardBeam.target = tgt;
  // v1.1.3 최적화: 정적 조각 병합 (몸통·머리 조각 → 재질별 3+3드로우콜)
  compactGroup(guardRoot); mergeStaticSubtree(guardHead);
  guardRoot.visible = false;
  scene.add(guardRoot);

  // 경비 아저씨가 떨어뜨릴 손전등 (평소엔 숨겨 둠 — 정전 중 복도 바닥에 떨어져 앞을 희미하게 비춘다)
  dropTorch = new THREE.Group();
  const dtBody = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.28, 10), black);
  dtBody.rotation.x = Math.PI / 2; dropTorch.add(dtBody);
  const dtHead = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.05, 0.1, 10), black);
  dtHead.rotation.x = Math.PI / 2; dtHead.position.z = -0.17; dropTorch.add(dtHead);
  const dtLens = new THREE.Mesh(new THREE.CircleGeometry(0.068, 12), new THREE.MeshBasicMaterial({ color: 0xfff0c8, fog: false }));
  dtLens.position.z = -0.222; dtLens.rotation.y = Math.PI; dropTorch.add(dtLens);
  const dtHalo = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffdca0, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  dtHalo.position.z = -0.2; dropTorch.add(dtHalo); dropTorchHalo = dtHalo;
  dropTorchLight = new THREE.SpotLight(0xffe6bc, 11, 10, 0.5, 0.7, 1.6);
  dropTorchLight.position.set(0, 0.02, -0.22); dropTorch.add(dropTorchLight);
  const dtTgt = new THREE.Object3D(); dtTgt.position.set(0, -0.12, -4.2); dropTorch.add(dtTgt); dropTorchLight.target = dtTgt;
  compactGroup(dropTorch);
  dropTorch.visible = false;
  scene.add(dropTorch);
}

// v1.2.0: 경비 아저씨를 A* 경로를 따라 목표 지점까지 걷게 한다 (접근·동행 공용)
function moveGuardAlong(dt, tx, tz, spd, stopDist) {
  const G = S.guard;
  const dTarget = Math.hypot(tx - G.x, tz - G.z);
  if (dTarget <= stopDist) return false;
  G.repathT -= dt;
  if (!G.path || !G.path.length || G.repathT <= 0) { G.path = findPath(G.x, G.z, tx, tz); G.repathT = 0.5; }
  while (G.path.length && Math.hypot(G.path[0][0] - G.x, G.path[0][1] - G.z) < 0.28) G.path.shift();
  if (!G.path.length) return false;
  const tgt = G.path[0];
  let dx = tgt[0] - G.x, dz = tgt[1] - G.z;
  const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  const step = Math.min(spd * dt, Math.max(0, dTarget - stopDist + 0.02));
  if (step <= 0) return false;
  G.x += dx * step; G.z += dz * step;
  G.moveYaw = Math.atan2(-dx, -dz);
  G.phase += dt * (spd > 2 ? 9.4 : 6.4);
  G.walking = true;
  return true;
}

function animGuard(dt) {
  if (!guardRoot || !guardRoot.visible) return;
  const G = S.guard;
  const blackout = S.phase === 'blackout';
  const dialog = S.dialogOpen;
  G.walking = false;
  if (blackout) {
    // v1.2.0 정전 충격: 얼어붙은 채 오른손 손전등을 천장으로 들어 올려 살핀다
    guardRoot.position.set(G.x, 0, G.z);
    if (guardLegL) { guardLegL.rotation.x = damp(guardLegL.rotation.x, 0, 18, dt); guardLegR.rotation.x = damp(guardLegR.rotation.x, 0, 18, dt); }
    if (guardArmL) guardArmL.rotation.x = damp(guardArmL.rotation.x, -0.55, 8, dt);
    if (guardArmR) guardArmR.rotation.x = damp(guardArmR.rotation.x, 2.35, 8, dt);
    // 빛줄기 각도 A = arm + torchRot = 1.42rad(거의 수직 위 — 천장/형광등을 비춘다)
    if (guardTorch) guardTorch.rotation.x = -(guardArmR ? guardArmR.rotation.x : 2.35) + 1.42;
    if (guardBeam) guardBeam.intensity = 16;
    if (guardHead) {
      const t = S.time;
      guardHead.rotation.y = Math.sin(t * 6.3) * 0.08 + Math.sin(t * 17.0) * 0.015;
      guardHead.rotation.x = damp(guardHead.rotation.x, 0.36 + Math.sin(t * 9.1) * 0.03, 8, dt);
    }
    G.yaw = turnToward(G.yaw, G.dir >= 0 ? -Math.PI / 2 : Math.PI / 2, dt * 6);
    guardRoot.rotation.y = G.yaw;
    return;
  }
  if (!dialog) {
    if (G.approach && !G.talked && isIndoors()) {
      moveGuardAlong(dt, player.x, player.z, 1.95, GUARD_TALK_DIST);
    } else if (G.talked && !G.reachedStop) {
      // 동행: 중앙 현관에서 먼 서쪽 복도 끝 벽 앞(GUARD_STOP_X)까지
      moveGuardAlong(dt, GUARD_STOP_X, GUARD_Z, GUARD_WALK_SPD, 0.45);
      if (Math.hypot(GUARD_STOP_X - G.x, GUARD_Z - G.z) <= 0.5) G.reachedStop = true;
    } else if (!G.talked) {
      // v1.2.0: 불 켜진 동쪽 복도를 천천히 순찰 (1.05m/s)
      G.z = GUARD_Z;
      if (G.dir < 0) { G.x -= 1.05 * dt; if (G.x <= GUARD_PATROL_X0) G.dir = 1; }
      else { G.x += 1.05 * dt; if (G.x >= GUARD_PATROL_X1) G.dir = -1; }
      G.moveYaw = G.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      G.phase += dt * 4.6; G.walking = true;
    }
  }
  // 시선: 대화·접근 중엔 플레이어를, 걸을 땐 진행 방향을, 서 있으면 순찰 방향을 본다
  let tgtYaw;
  if ((dialog || G.approach) && cam) {
    const dx = cam.position.x - G.x, dz = cam.position.z - G.z;
    tgtYaw = (Math.abs(dx) + Math.abs(dz) > 0.001) ? Math.atan2(-dx, -dz) : G.yaw;
  } else if (G.walking) {
    tgtYaw = G.moveYaw;
  } else {
    tgtYaw = G.dir >= 0 ? -Math.PI / 2 : Math.PI / 2;
  }
  G.yaw = turnToward(G.yaw, tgtYaw, dt * (dialog ? 6.5 : (G.approach ? 5.5 : 5)));
  guardRoot.rotation.y = G.yaw;

  G.swing = damp(G.swing || 0, (G.talk || !G.walking) ? 0 : Math.sin(G.phase) * 0.45, 18, dt);
  guardRoot.position.set(G.x, (G.walking && !G.talk) ? Math.abs(Math.sin(G.phase)) * 0.025 : 0, G.z);
  if (guardLegL) { guardLegL.rotation.x = G.swing; guardLegR.rotation.x = -G.swing; }
  if (guardArmL) guardArmL.rotation.x = -G.swing * 0.7;
  if (guardArmR) guardArmR.rotation.x = 1.05 + Math.sin(G.phase * 2) * 0.04;
  // v1.2.0 기본(순찰·대화·동행) 손전등 각도 수정: 빛줄기 각도 = arm + torchRot = -0.38rad → 앞·약간 아래(복도 바닥 쪽)
  // (v1.1.5까지는 손전등이 팔에 붙어 위(+Y)를 향하던 버그가 있었다)
  if (guardTorch) guardTorch.rotation.x = (guardArmR ? -guardArmR.rotation.x : -1.05) - 0.38;
  if (guardBeam) guardBeam.intensity = 16;
  if (guardHead) {
    guardHead.rotation.y = damp(guardHead.rotation.y, dialog ? Math.sin(S.time * 5.2) * 0.04 : 0, 8, dt);
    guardHead.rotation.x = damp(guardHead.rotation.x, dialog ? 0.03 : 0, 8, dt);
  }
}

/* ---------------- 정전 피습 컷신 오브젝트: 어둠 장막 · 잔광 · 긴 팔 + 갈고리 손 ---------------- */
function buildCutCinematic() {
  const M = makeMonsterMats();
  M.body.color.setHex(0x2c2a33); M.ridge.color.setHex(0x403b36); M.bone.color.setHex(0x6c635a);
  M.claw.color.setHex(0xd8ccbd); M.claw.roughness = 0.5; M.claw.emissive = new THREE.Color(0x1b1714); M.claw.emissiveIntensity = 0.7;
  M.body.emissive = new THREE.Color(0x08080b); M.body.emissiveIntensity = 0.8;
  // 아저씨가 바라보는 앞쪽 복도를 가로막는 칠흑 장막 — 이 뒤는 완전히 검게 가려진다
  cutVoid = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), new THREE.MeshBasicMaterial({ color: 0x000000, fog: false, side: THREE.DoubleSide }));
  cutVoid.visible = false; scene.add(cutVoid);
  // 아저씨 주변과 어둠에서 나오는 팔을 은은하게 비추는 잔광 (앞쪽 어둠으로는 거의 새지 않는다)
  cutGlow = new THREE.PointLight(0xffdfc0, 0, 5.6, 1.55);
  cutGlow.visible = false; scene.add(cutGlow);

  cutArmRoot = new THREE.Group(); cutArmRoot.visible = false; scene.add(cutArmRoot);
  const L = CUT_ARM_L;
  const sh = _vec(0, 0, 0);
  const elb = _vec(0.10, 0.20, -L * 0.48);
  const wr = _vec(-0.03, 0.02, -L);
  cutArmRoot.add(jointBall(sh, 0.10, M.body));
  cutArmRoot.add(limbSeg(sh, elb, 0.095, 0.068, M.body, 8));
  cutArmRoot.add(jointBall(elb, 0.075, M.body));
  cutArmRoot.add(limbSeg(elb, wr, 0.066, 0.046, M.body, 7));
  cutArmRoot.add(jointBall(wr, 0.052, M.body));
  // 손목에 기존 괴물과 같은 갈고리 손 — 로컬 -Z(아저씨 쪽)로 뻗으며 손톱이 아래로 말려 잡는다
  cutClawWrap = new THREE.Group(); cutClawWrap.position.copy(wr); cutArmRoot.add(cutClawWrap);
  cutClawWrap.rotation.x = -Math.PI / 2;
  cutClawInner = new THREE.Group(); cutClawInner.rotation.z = Math.PI; cutClawWrap.add(cutClawInner);
  cutClaw = makeClawHand(M.body, M); cutClaw.scale.setScalar(1.75); cutClawInner.add(cutClaw);
  compactGroup(cutArmRoot);   // v1.1.3: 팔 조각 5 → 1드로우콜
}

function updateEntranceDoor(dt) {
  if (!entranceDoorL) return;
  const slam = S.phase === 'blackout_cut' && S.cutT >= CUT_GRAB_T;   // 아저씨가 잡히는 순간 쾅
  const clearOpen = S.screen === 'clear';                            // 탈출(클리어) 시 같은 정문이 활짝 열린다
  const closing = !clearOpen && (S.phase === 'horror' || slam);
  const target = closing ? 0 : 1.5;
  if (Math.abs(S.entranceAngle - target) > 0.002) {
    S.entranceAngle = damp(S.entranceAngle, target, slam ? 26 : (closing ? 16 : (clearOpen ? 2.6 : 6)), dt);
    if (S.entranceAngle < 0.0015) S.entranceAngle = 0;
    entranceDoorL.rotation.y = -S.entranceAngle;
    entranceDoorR.rotation.y = S.entranceAngle;
  }
}

/* ---------------- 추격자 모델: 맹목의 웅크린 괴물 (순수 3D 메시) ---------------- */
function _vec(x, y, z) { return new THREE.Vector3(x, y, z); }

// 두 점을 잇는 원뿔대(뼈·근육·팔다리) 메시
function limbSeg(a, b, r1, r2, mat, radial) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length() || 0.001;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, len, radial || 7, 1, false), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}
function jointBall(p, r, mat) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat);
  m.position.copy(p); return m;
}
// 곡선 꼬리·촉수용 가변 반경 튜브 (한 메시, 끝으로 갈수록 가늘게)
// 프레임은 평행이송(parallel transport)으로 직접 계산해 끝단에서도 NaN이 나지 않는다.
function taperedTube(points, radiusFn, tubular, radial, mat) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5);
  const pos = [], nrm = [], uv = [], idx = [];
  const P = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), Bv = new THREE.Vector3(), V = new THREE.Vector3();
  const prevN = new THREE.Vector3(), prevT = new THREE.Vector3(), axis = new THREE.Vector3();
  let havePrev = false;
  for (let i = 0; i <= tubular; i++) {
    const t = i / tubular;
    const tt = Math.min(1, Math.max(0, t));
    curve.getPointAt(tt, P);
    const ts = Math.min(0.9995, Math.max(0.0005, tt));
    curve.getTangentAt(ts, T);
    if (T.lengthSq() < 1e-10) T.set(0, 1, 0);
    T.normalize();
    if (!havePrev) {
      const up = Math.abs(T.y) < 0.9 ? _vec(0, 1, 0) : _vec(1, 0, 0);
      prevN.crossVectors(T, up);
      if (prevN.lengthSq() < 1e-8) prevN.set(1, 0, 0);
      prevN.normalize();
      prevT.copy(T); havePrev = true;
    } else {
      axis.crossVectors(prevT, T);
      if (axis.lengthSq() > 1e-10) {
        axis.normalize();
        const ang = Math.acos(Math.min(1, Math.max(-1, prevT.dot(T))));
        prevN.applyAxisAngle(axis, ang);
      }
      prevN.addScaledVector(T, -prevN.dot(T));
      if (prevN.lengthSq() < 1e-8) {
        const up = Math.abs(T.y) < 0.9 ? _vec(0, 1, 0) : _vec(1, 0, 0);
        prevN.crossVectors(T, up);
      }
      prevN.normalize();
      prevT.copy(T);
    }
    Bv.crossVectors(T, prevN).normalize();
    const r = radiusFn(t);
    for (let j = 0; j <= radial; j++) {
      const v = j / radial * Math.PI * 2;
      const sin = Math.sin(v), cos = -Math.cos(v);
      N.copy(prevN).multiplyScalar(cos).addScaledVector(Bv, sin);
      V.copy(P).addScaledVector(N, r);
      pos.push(V.x, V.y, V.z); nrm.push(N.x, N.y, N.z); uv.push(t, j / radial);
    }
  }
  for (let i = 1; i <= tubular; i++) {
    for (let j = 1; j <= radial; j++) {
      const a = (radial + 1) * (i - 1) + (j - 1);
      const b = (radial + 1) * i + (j - 1);
      const c = (radial + 1) * i + j;
      const d = (radial + 1) * (i - 1) + j;
      idx.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return { mesh: new THREE.Mesh(geo, mat), curve: curve };
}
// 굽은 갈고리 발톱 (아래로 내려가 앞쪽으로 말림)
function makeClaw(len, r, mat) {
  const g = new THREE.Group();
  const p0 = _vec(0, 0, 0);
  const p1 = _vec(0, -len * 0.46, -len * 0.10);
  const p2 = _vec(0, -len * 0.80, -len * 0.42);
  const p3 = _vec(0, -len * 0.97, -len * 0.80);
  g.add(limbSeg(p0, p1, r, r * 0.62, mat, 5));
  g.add(limbSeg(p1, p2, r * 0.62, r * 0.34, mat, 5));
  g.add(limbSeg(p2, p3, r * 0.34, 0.004, mat, 5));
  mergeStaticSubtree(g);   // v1.1.3: 발톱 3조각 → 1드로우콜
  return g;
}
// 갈고리 손톱 달린 큰 손 (원점이 손목, 손끝은 -Z/아래)
function makeClawHand(mat, M) {
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.082, 9, 7), mat);
  palm.scale.set(0.86, 0.62, 1.12); palm.position.set(0, -0.02, -0.065); hand.add(palm);
  const cxs = [-0.06, -0.021, 0.021, 0.06];
  const lens = [0.19, 0.235, 0.24, 0.2];
  for (let i = 0; i < 4; i++) {
    const c = makeClaw(lens[i], 0.019, M.claw);
    c.position.set(cxs[i], -0.035, -0.135);
    c.rotation.set(-0.22 - (i === 1 || i === 2 ? 0.12 : 0), 0, cxs[i] * -1.6);
    hand.add(c);
  }
  const th = makeClaw(0.15, 0.017, M.claw);
  th.position.set(-0.075, -0.02, -0.035); th.rotation.set(-0.4, 0.7, 0.5);
  hand.add(th);
  mergeStaticSubtree(hand);   // v1.1.3: 손바닥+발톱 5개 → 재질별 2드로우콜
  return hand;
}
function makeMonsterMats() {
  return {
    body: new THREE.MeshStandardMaterial({ color: 0x211e23, roughness: 0.93, metalness: 0.02 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x0a090c, roughness: 1.0, metalness: 0.0 }),
    bone: new THREE.MeshStandardMaterial({ color: 0x5d554d, roughness: 0.86, metalness: 0.03 }),
    ridge: new THREE.MeshStandardMaterial({ color: 0x3c3631, roughness: 0.9, metalness: 0.02 }),
    claw: new THREE.MeshStandardMaterial({ color: 0xa2988d, roughness: 0.55, metalness: 0.06 }),
    eye: new THREE.MeshBasicMaterial({ color: 0xe9c3b4, fog: false }),
    eyeHalo: new THREE.MeshBasicMaterial({ color: 0xb4685a, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
  };
}
// 머리 + 턱 + 촉수 다발 + 흐릿한 창백한 안광 (원점이 머리 중심, 얼굴은 -Z)
function makeMonsterHead(M, opts) {
  opts = opts || {};
  const headG = new THREE.Group();
  // 둥근 갑각 두개골 (등 높이 아래로 낮게 파묻힘)
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 11), M.body);
  skull.scale.set(1.06, 0.95, 1.14); skull.position.set(0, 0.03, 0.01); headG.add(skull);
  // 이마·정수리 갑각 판
  const brow = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), M.ridge);
  brow.scale.set(1.1, 0.52, 0.9); brow.position.set(0, 0.135, -0.055); brow.rotation.x = 0.42; headG.add(brow);
  // 움푹 들어간 어두운 얼굴
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.148, 12, 9), M.dark);
  face.scale.set(0.88, 0.92, 0.58); face.position.set(0, -0.01, -0.15); headG.add(face);
  // 아래 갑각·턱
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 8), M.ridge);
  jaw.scale.set(0.86, 0.52, 0.9); jaw.position.set(0, -0.135, -0.07); headG.add(jaw);
  // 정수리 짧은 가시
  [-0.085, 0, 0.085].forEach(function (sx, i) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.026, i === 1 ? 0.13 : 0.1, 5), M.bone);
    sp.position.set(sx, 0.2, 0.05 + (i === 1 ? -0.03 : 0.02)); sp.rotation.x = -0.75; headG.add(sp);
  });
  // 흐릿한 창백한 안광 (맹목 — 과한 붉은 레이저 대신 작고 희미한 점)
  const eyeR = opts.eyeR || 0.021;
  const eyX = 0.066, eyY = 0.012, eyZ = -0.24;
  const esx = opts.slit ? 1.7 : 1.25, esy = opts.slit ? 0.5 : 0.8;
  [-eyX, eyX].forEach(function (ex) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 8, 7), M.eye);
    e.position.set(ex, eyY, eyZ); e.scale.set(esx, esy, 0.7); e.rotation.z = (ex < 0 ? -1 : 1) * (opts.slit ? 0.28 : 0); headG.add(e);
    const h = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 2.5, 8, 6), M.eyeHalo);
    h.position.set(ex, eyY, eyZ + 0.006); h.scale.set(esx * 0.8, esy * 0.9, 1); headG.add(h);
  });
  // 얼굴·턱 밑으로 길게 늘어지는 얇은 힘줄/촉수 다발 (8가닥)
  const tentacles = [];
  const roots = [
    [-0.13, -0.10, -0.075], [-0.095, -0.13, -0.14], [-0.06, -0.15, -0.12], [-0.02, -0.165, -0.17],
    [0.025, -0.16, -0.16], [0.065, -0.15, -0.115], [0.10, -0.125, -0.14], [0.135, -0.095, -0.07]
  ];
  const tLen = [0.82, 1.05, 0.95, 1.1, 0.9, 1.02, 0.88, 0.78];
  for (let i = 0; i < roots.length; i++) {
    const r = roots[i], len = tLen[i] * (opts.tentScale || 1);
    const g = new THREE.Group(); g.position.set(r[0], r[1], r[2]); headG.add(g);
    const sw = (i - 3.5) * 0.02, ph = i * 1.37;
    const pts = [
      _vec(0, 0, 0),
      _vec(sw * 0.6, -len * 0.3, -0.025 + Math.sin(ph) * 0.02),
      _vec(sw * 1.4 + Math.sin(ph) * 0.035, -len * 0.62, -0.05 + Math.cos(ph) * 0.035),
      _vec(sw * 2.0 + Math.sin(ph + 1) * 0.05, -len * 0.86, -0.03 + Math.cos(ph + 1) * 0.04),
      _vec(sw * 2.2 + Math.sin(ph + 2) * 0.04, -len, -0.08 + Math.cos(ph + 2) * 0.04)
    ];
    const tb = taperedTube(pts, function (t) { return 0.019 * Math.pow(Math.max(0, 1 - t), 0.85) + 0.0038; }, 10, 5, M.body);
    g.add(tb.mesh);
    tentacles.push({ g: g, ph: ph, rx: (i % 2 ? 0.05 : -0.04) });
  }
  return { group: headG, tentacles: tentacles };
}

function buildStalker() {
  const M = makeMonsterMats();
  stalkerRoot = new THREE.Group();
  const body = new THREE.Group(); stalkerRoot.add(body); stalker.body = body;

  // 상체(골반 1.02m 피벗) — 웅크린 몸통 흔들림 담당
  const upper = new THREE.Group(); upper.position.set(0, 1.02, 0.38); body.add(upper); stalker.upper = upper;
  const inner = new THREE.Group(); inner.position.set(0, -1.02, -0.38); upper.add(inner);

  // ---- 몸통·골반·흉곽 (앞으로 깊게 굽은 자세, 등 꼭대기 ~1.9m) ----
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 9), M.body);
  pelvis.scale.set(1.0, 1.05, 1.15); pelvis.position.set(0, 1.04, 0.42); inner.add(pelvis);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 9), M.body);
  belly.scale.set(1.0, 1.32, 1.25); belly.position.set(0, 1.27, 0.16); inner.add(belly);
  const ribcage = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 10), M.body);
  ribcage.scale.set(1.0, 1.06, 1.36); ribcage.position.set(0, 1.57, -0.18); ribcage.rotation.x = -0.38; inner.add(ribcage);
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 9), M.body);
  hump.scale.set(1.0, 0.74, 1.26); hump.position.set(0, 1.80, -0.08); inner.add(hump);
  [-1, 1].forEach(function (sx) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), M.body);
    sh.scale.set(1.0, 0.92, 1.15); sh.position.set(sx * 0.27, 1.60, -0.34); inner.add(sh);
  });
  // 목 (어깨에서 낮게 파묻힌 머리로 이어짐)
  inner.add(limbSeg(_vec(0, 1.64, -0.42), _vec(0, 1.47, -0.62), 0.125, 0.105, M.body, 8));
  inner.add(jointBall(_vec(0, 1.50, -0.58), 0.115, M.body));

  // ---- 갈비뼈·뼈마디 질감 ----
  const ribZ = [-0.42, -0.30, -0.18, -0.06, 0.06];
  const ribYT = [1.62, 1.70, 1.72, 1.68, 1.58];
  const ribYB = [1.37, 1.37, 1.36, 1.35, 1.32];
  for (let i = 0; i < ribZ.length; i++) {
    [-1, 1].forEach(function (sx) {
      inner.add(limbSeg(
        _vec(sx * 0.075, ribYT[i], ribZ[i] - 0.02),
        _vec(sx * 0.302, ribYB[i], ribZ[i] + 0.05),
        0.016, 0.011, i % 2 ? M.bone : M.ridge, 5
      ));
    });
  }
  // 흉골(가슴 중앙) 능선
  inner.add(limbSeg(_vec(0, 1.74, -0.42), _vec(0, 1.77, 0.02), 0.028, 0.02, M.bone, 6));

  // ---- 굽은 등줄기 가시·강모 줄 ----
  const spineCurve = new THREE.CatmullRomCurve3([
    _vec(0, 1.63, -0.50), _vec(0, 1.84, -0.28), _vec(0, 1.96, 0.02),
    _vec(0, 1.86, 0.24), _vec(0, 1.52, 0.42), _vec(0, 1.16, 0.50)
  ], false, 'catmullrom', 0.5);
  const centerPt = _vec(0, 1.22, 0.02);
  for (let i = 0; i < 13; i++) {
    const t = 0.04 + (i / 12) * 0.92;
    const P = spineCurve.getPointAt(t), T = spineCurve.getTangentAt(t);
    const out = new THREE.Vector3().subVectors(P, centerPt).normalize();
    out.addScaledVector(T, -0.25).normalize();
    const h = 0.2 + 0.075 * Math.sin(i * 1.9 + 0.5) + (i % 3 === 0 ? 0.03 : 0);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.034, h, 5), i % 2 ? M.bone : M.ridge);
    sp.position.copy(P).addScaledVector(out, h * 0.38);
    sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), out);
    inner.add(sp);
  }
  for (let i = 0; i < 14; i++) {
    const t = 0.05 + (i / 13) * 0.9;
    const P = spineCurve.getPointAt(t);
    const out = new THREE.Vector3().subVectors(P, centerPt).normalize();
    out.x += (i % 2 ? 0.35 : -0.35); out.z += 0.55; out.normalize();
    const h = 0.16 + 0.1 * Math.abs(Math.sin(i * 2.3));
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.011, h, 4), M.ridge);
    b.position.copy(P).addScaledVector(out, h * 0.45);
    b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), out);
    inner.add(b);
  }

  // ---- 머리 (등 아래 낮게 파묻힌 둥근 갑각 + 촉수 + 흐릿한 안광) ----
  const hd = makeMonsterHead(M, { tentScale: 1.0 });
  const headG = hd.group; headG.position.set(0, 1.42, -0.72); inner.add(headG);
  stalker.head = headG; stalker.tentacles = hd.tentacles;
  stalker.eyeHaloMat = M.eyeHalo;
  stalker.mats = M;

  // ---- 아주 길고 가느다란 양팔 (바닥 가까이까지 늘어짐) ----
  function makeArm(sx) {
    const pv = new THREE.Group(); pv.position.set(sx * 0.27, 1.60, -0.34); inner.add(pv);
    const elbow = _vec(sx * 0.06, -0.72, -0.20);
    const wrist = _vec(sx * 0.02, -1.44, -0.44);
    pv.add(jointBall(_vec(0, 0, 0), 0.09, M.body));
    pv.add(limbSeg(_vec(0, 0, 0), elbow, 0.072, 0.05, M.body, 7));
    pv.add(jointBall(elbow, 0.058, M.body));
    pv.add(limbSeg(elbow, wrist, 0.048, 0.034, M.body, 6));
    pv.add(jointBall(wrist, 0.04, M.body));
    const hand = makeClawHand(M.body, M); hand.position.copy(wrist); pv.add(hand);
    return pv;
  }
  stalker.armL = makeArm(-1); stalker.armR = makeArm(1);

  // ---- 역관절(디지티그레이드) 뒷다리 ----
  function makeLeg(sx) {
    const pv = new THREE.Group(); pv.position.set(sx * 0.17, 1.06, 0.40); body.add(pv);
    const kneeL = _vec(sx * 0.02, -0.46, -0.34);
    const hockL = _vec(sx * 0.02, -0.76, 0.06);
    const footL = _vec(sx * 0.02, -1.005, -0.12);
    pv.add(jointBall(_vec(0, 0, 0), 0.105, M.body));
    pv.add(limbSeg(_vec(0, 0, 0), kneeL, 0.098, 0.06, M.body, 7));
    const kneeG = new THREE.Group(); kneeG.position.copy(kneeL); pv.add(kneeG);
    kneeG.add(jointBall(_vec(0, 0, 0), 0.064, M.body));
    kneeG.add(limbSeg(_vec(0, 0, 0), hockL, 0.056, 0.037, M.body, 6));
    kneeG.add(jointBall(hockL, 0.045, M.body));
    kneeG.add(limbSeg(hockL, footL, 0.04, 0.033, M.body, 6));
    const footG = new THREE.Group(); footG.position.copy(footL); kneeG.add(footG);
    footG.add(jointBall(_vec(0, 0, 0), 0.044, M.body));
    [-0.045, 0, 0.045].forEach(function (tx, i) {
      const toe = makeClaw(i === 1 ? 0.15 : 0.125, 0.016, M.claw);
      toe.position.set(tx, 0.0, -0.015); toe.rotation.x = 1.28; footG.add(toe);
    });
    pv.userData.kneeG = kneeG; pv.userData.footG = footG;
    return pv;
  }
  stalker.legL = makeLeg(-1); stalker.legR = makeLeg(1);
  stalker.kneeL = stalker.legL.userData.kneeG; stalker.kneeR = stalker.legR.userData.kneeG;
  // v1.1.3 최적화: 같은 재질의 정적 조각 병합 — 팔 2메시 · 다리 3메시(허벅지 1 + 무릎·발 2) · 꼬리 3메시
  mergeStaticSubtree(stalker.kneeL); mergeStaticSubtree(stalker.kneeR);
  compactGroup(stalker.legL); compactGroup(stalker.legR);
  mergeStaticSubtree(stalker.armL); mergeStaticSubtree(stalker.armR);

  // ---- 거대한 채찍 꼬리: 엉덩이 → 바닥 → 뒤로 큰 C자 → 등·머리 위로 휘어 뻗음 (꼭대기 ~2.72m < 천장 3.1m) ----
  const tailG = new THREE.Group(); tailG.position.set(0, 1.02, 0.48); body.add(tailG); stalker.tailG = tailG;
  const tailPts = [
    _vec(0, 0.03, 0.0), _vec(0, -0.24, 0.34), _vec(0, -0.62, 0.58), _vec(0, -0.86, 0.78),
    _vec(0.02, -0.58, 1.05), _vec(0.03, 0.02, 1.17), _vec(0.02, 0.82, 1.06), _vec(0.0, 1.42, 0.70),
    _vec(0.0, 1.70, 0.18), _vec(0.0, 1.65, -0.34), _vec(-0.02, 1.39, -0.84), _vec(-0.05, 1.17, -1.16)
  ];
  const tailR = function (t) {
    if (t < 0.12) return 0.096 - t * 0.16;
    if (t < 0.7) return 0.077 - (t - 0.12) * 0.036;
    return 0.056 * Math.pow(Math.max(0, 1 - (t - 0.7) / 0.3), 1.15) + 0.006;
  };
  const tail = taperedTube(tailPts, tailR, 56, 8, M.body);
  tailG.add(tail.mesh);
  // 꼬리 마디 고리 + 등가시
  const tailCurve = tail.curve;
  const xAxis = _vec(1, 0, 0);
  [0.055, 0.13, 0.22, 0.33, 0.44, 0.55, 0.66, 0.76].forEach(function (t, i) {
    const P = tailCurve.getPointAt(t), T = tailCurve.getTangentAt(t).normalize();
    const rr = tailR(t) * 1.04 + 0.004;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.012, 5, 10), i % 2 ? M.bone : M.ridge);
    ring.position.copy(P);
    ring.quaternion.setFromUnitVectors(_vec(0, 0, 1), T);
    tailG.add(ring);
  });
  [0.09, 0.17, 0.27, 0.38, 0.49, 0.60, 0.71, 0.81, 0.89].forEach(function (t, i) {
    const P = tailCurve.getPointAt(t), T = tailCurve.getTangentAt(t).normalize();
    const out = new THREE.Vector3().crossVectors(xAxis, T).normalize();
    out.addScaledVector(T, 0.35).normalize();
    const h = 0.075 + 0.045 * Math.abs(Math.sin(i * 1.7));
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.022, h, 5), i % 2 ? M.bone : M.ridge);
    sp.position.copy(P).addScaledVector(out, tailR(t) * 0.85 + h * 0.3);
    sp.quaternion.setFromUnitVectors(_vec(0, 1, 0), out);
    tailG.add(sp);
  });

  // 몸통(직계 조각만 — 머리·다리 피벗은 유지) · 머리(촉수 제외) · 꼬리 병합
  compactGroup(inner); compactGroup(headG);
  mergeStaticSubtree(tailG);
  scene.add(stalkerRoot);
  stalker.model = stalkerRoot;
  stalkerRoot.position.set(stalker.x, 0, stalker.z);
  stalkerRoot.rotation.y = stalker.yaw;
}

function animStalker() {
  const st = stalker;
  if (!stalkerRoot || !stalkerRoot.visible) return;
  stalkerRoot.position.set(st.x, 0, st.z);
  stalkerRoot.rotation.y = st.yaw;
  const t = S.time;
  const chase = st.state === 'chase' || st.state === 'noticed';
  const moving = st.moving;
  const sp = st.phase;
  const sw = moving ? Math.sin(sp) : 0;
  const amp = chase ? 0.8 : 0.5;
  // 역관절 다리 보폭 + 무릎 굽힘
  if (st.legL) {
    st.legL.rotation.x = sw * amp;
    st.legR.rotation.x = -sw * amp;
    if (st.kneeL) st.kneeL.rotation.x = -Math.max(0, Math.cos(sp)) * (chase ? 0.55 : 0.32) * (moving ? 1 : 0);
    if (st.kneeR) st.kneeR.rotation.x = -Math.max(0, -Math.cos(sp)) * (chase ? 0.55 : 0.32) * (moving ? 1 : 0);
  }
  // 웅크린 몸통 상하 흔들림
  const bob = moving ? Math.abs(Math.sin(sp)) * (chase ? 0.075 : 0.04) : Math.sin(t * 1.25) * 0.014;
  if (st.upper) {
    st.upper.position.y = 1.02 + bob;
    st.upper.rotation.x = (chase ? -0.11 : -0.025) + (moving ? Math.sin(sp * 2) * 0.03 : Math.sin(t * 1.1) * 0.012);
    st.upper.rotation.y = moving ? Math.sin(sp) * (chase ? 0.1 : 0.06) : Math.sin(t * 0.6) * 0.03;
    st.upper.rotation.z = moving ? Math.sin(sp) * 0.035 : Math.sin(t * 0.9) * 0.015;
  }
  // 머리
  if (st.head) {
    if (chase) {
      st.head.rotation.x = -0.16 + Math.sin(sp * 2) * 0.06;
      st.head.rotation.y = Math.sin(t * 2.2) * 0.1;
      st.head.rotation.z = Math.sin(sp * 3) * 0.08;
    } else {
      st.head.rotation.x = 0.06 + Math.sin(t * 1.3) * 0.05;
      st.head.rotation.y = (st.waitT > 0 ? Math.sin(t * 0.9) * 0.45 : Math.sin(t * 0.5) * 0.2);
      st.head.rotation.z = Math.sin(t * 0.8) * 0.06;
    }
  }
  // 긴 팔: 순찰 시 축 늘어져 흔들리고, 추격 시 앞으로 뻗어 할퀴듯
  if (st.armL) {
    if (chase) {
      const swipe = Math.sin(sp * 2);
      st.armL.rotation.x = 0.95 + swipe * 0.28;
      st.armR.rotation.x = 0.95 - swipe * 0.28;
      st.armL.rotation.z = -0.26 + swipe * 0.12;
      st.armR.rotation.z = 0.26 - swipe * 0.12;
      st.armL.rotation.y = -0.12; st.armR.rotation.y = 0.12;
    } else {
      st.armL.rotation.x = sw * 0.4 + 0.04;
      st.armR.rotation.x = -sw * 0.4 + 0.04;
      st.armL.rotation.z = -0.04 + Math.sin(t * 1.4) * 0.03;
      st.armR.rotation.z = 0.04 - Math.sin(t * 1.4) * 0.03;
      st.armL.rotation.y = 0; st.armR.rotation.y = 0;
    }
  }
  // 거대한 꼬리: 꿈틀거림 / 추격 시 채찍질하듯 격하게
  if (st.tailG) {
    if (chase) {
      st.tailG.rotation.z = Math.sin(sp * 1.7) * 0.14 + Math.sin(t * 8.5) * 0.05;
      st.tailG.rotation.y = Math.sin(sp * 1.3 + 0.6) * 0.12;
      st.tailG.rotation.x = Math.sin(t * 6.0) * 0.04;
    } else {
      st.tailG.rotation.z = Math.sin(t * 1.15) * 0.055;
      st.tailG.rotation.y = Math.sin(t * 0.85 + 0.5) * 0.05;
      st.tailG.rotation.x = Math.sin(t * 1.6) * 0.02;
    }
  }
  // 촉수 흔들림
  for (let i = 0; i < st.tentacles.length; i++) {
    const tn = st.tentacles[i];
    const k = chase ? 2.6 : 1.0;
    tn.g.rotation.x = tn.rx + Math.sin(t * (1.8 + i * 0.13) * k + tn.ph) * (chase ? 0.17 : 0.07);
    tn.g.rotation.z = Math.sin(t * (1.5 + i * 0.11) * k + tn.ph * 1.7) * (chase ? 0.15 : 0.06);
  }
  // 흐릿한 안광 미세한 명멸
  if (st.eyeHaloMat) st.eyeHaloMat.opacity = 0.2 + 0.08 * Math.sin(t * 2.3);
  st.moving = false;
}

/* ---------------- 손전등 · 점프스케어(3D 머리·촉수·갈고리 손) ---------------- */
function buildTorch() {
  // v1.1.5: 넓고 부드러운 빔 — 각도 0.50→0.80rad, penumbra 0.42→0.87, decay 1.75→1.05, 거리 24→30m, 세기 78→14
  torch = new THREE.SpotLight(0xfff0d2, TORCH_I, TORCH_DIST, TORCH_ANGLE, TORCH_PENUMBRA, TORCH_DECAY);
  torch.position.set(0.26, -0.2, -0.05);
  torchTarget = new THREE.Object3D(); torchTarget.position.set(0.06, -0.12, -6);
  cam.add(torchTarget);
  torch.target = torchTarget;
  cam.add(torch);
  spill = new THREE.PointLight(0xffe9c8, SPILL_I, 2.8, 2.0);
  spill.position.set(0.1, -0.15, 0.1);
  cam.add(spill);
  torch.visible = false; spill.visible = false;
}

function buildJumpFace() {
  jumpMats = makeMonsterMats();
  jumpMats.body.color.setHex(0x19171c); jumpMats.bone.color.setHex(0x3e3833); jumpMats.ridge.color.setHex(0x2a2622); jumpMats.claw.color.setHex(0x7d746a);
  jumpMats.eye.color.setHex(0xcf9f8e);
  jumpMats.eyeHalo.opacity = 0.28;
  jumpFace = new THREE.Group();
  jumpFace.position.set(0, -0.42, -1.30);
  jumpFace.visible = false;
  cam.add(jumpFace);
  // 웅크린 머리 (카메라 쪽을 향하도록 180° 회전)
  const hd = makeMonsterHead(jumpMats, { tentScale: 1.05, eyeR: 0.0145, slit: true });
  jumpHead = hd.group;
  jumpHead.rotation.y = Math.PI;
  jumpHead.position.set(0, 0.02, 0);
  jumpFace.add(jumpHead);
  jumpTentacles = hd.tentacles;
  // 목·어깨 실루엣 (머리 뒤쪽)
  const neck = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), jumpMats.body);
  neck.scale.set(1.6, 1.0, 0.9); neck.position.set(0, -0.34, -0.34); jumpFace.add(neck);
  // 양옆에서 덮쳐 오는 갈고리 손
  function makeJumpHand(sx) {
    const g = new THREE.Group();
    g.add(limbSeg(_vec(sx * 0.95, -0.95, -0.55), _vec(sx * 0.45, -0.42, -0.02), 0.085, 0.055, jumpMats.body, 7));
    const hand = makeClawHand(jumpMats.body, jumpMats);
    hand.position.set(sx * 0.45, -0.42, -0.02);
    hand.rotation.set(-1.35, 0, sx * 0.35);
    hand.scale.setScalar(1.5);
    g.add(hand);
    mergeStaticSubtree(g);
    return g;
  }
  jumpHandL = makeJumpHand(-1); jumpHandR = makeJumpHand(1);
  jumpFace.add(jumpHandL); jumpFace.add(jumpHandR);
  // 점프스케어 전용 조명 (카메라에서 괴물 얼굴을 비춤)
  jumpLight = new THREE.PointLight(0xd8e2ff, 0, 4.5, 1.5);
  jumpLight.position.set(0, 0.2, 0.08);
  jumpLight.visible = false;   // v1.1.3: 점프스케어 중에만 켠다(평소 셰이더 라이트 수 절감)
  cam.add(jumpLight);
}

/* =====================================================
   충돌 · 시야 · A*
   ===================================================== */
function resolveCollision(x, z, r, footY) {
  footY = footY || 0;
  const bodyLo = footY + 0.15, bodyHi = footY + 1.75;   // 2층 층고 무시: 현재 발높이와 겹치는 콜라이더만 막는다
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < COL.length; i++) {
      const c = COL[i];
      if (c.off) continue;   // v1.2.0: 열려 있는 교실 문 충돌체는 비활성
      if ((c.y1 != null ? c.y1 : c.h) <= bodyLo || (c.y0 || 0) >= bodyHi) continue;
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
  z = clamp(z, 0.45 + r - 0.36, OUTER_Z - 0.45 - r + 0.36);
  _colOut.x = x; _colOut.z = z;
  return _colOut;
}
const _colOut = { x: 0, z: 0 };

function spotFree(x, z, pad) {
  if (x < 0.5 + pad || z < 0.5 + pad || x > W - 0.5 - pad || z > D - 0.5 - pad) return false;
  for (let i = 0; i < COL.length; i++) {
    const c = COL[i];
    if ((c.y0 || 0) > 0.5) continue;   // 2층 전용 콜라이더는 1층 배치와 무관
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
          if (c.off) continue;   // v1.2.0: 열려 있는 교실 문 충돌체는 그리드에서 제외
          if ((c.y0 || 0) > 0.5) continue;   // 2층 전용 콜라이더는 1층 A* 그리드와 무관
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
let keyGeo = null, keyMat = null, batBodyGeo = null, batBandGeo = null, batBodyMat = null, batBandMat = null, noteMat = null, glowSpriteMat = {};

function buildItemAssets() {
  keyMat = new THREE.MeshStandardMaterial({ color: 0xe9b855, emissive: 0xffa424, emissiveIntensity: 1.15, metalness: 0.75, roughness: 0.3 });
  batBodyMat = new THREE.MeshStandardMaterial({ color: 0x20352a, roughness: 0.5, metalness: 0.4, emissive: 0x0a2014, emissiveIntensity: 0.7 });
  batBandMat = new THREE.MeshStandardMaterial({ color: 0x8dffb8, emissive: 0x54ff96, emissiveIntensity: 1.6, roughness: 0.4 });
  glowSpriteMat.key = new THREE.SpriteMaterial({ map: glowTex, color: 0xffbe50, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.52 });
  glowSpriteMat.battery = new THREE.SpriteMaterial({ map: glowTex, color: 0x62ffa4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.42 });
  // v1.2.0: 단서 쪽지 (종이 + 은은한 푸른빛)
  noteMat = new THREE.MeshStandardMaterial({ color: 0xf2efe2, roughness: 0.85, emissive: 0x6a6a58, emissiveIntensity: 0.6 });
  glowSpriteMat.note = new THREE.SpriteMaterial({ map: glowTex, color: 0xdfe8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.42 });
}

function makeItem(type, x, z, noteIdx) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const inner = new THREE.Group();
  group.add(inner);
  if (type === 'note') {
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.014, 0.22), noteMat); paper.rotation.y = 0.35; paper.rotation.x = 0.12; inner.add(paper);
    const fold = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.018, 0.03), noteMat); fold.position.set(0, 0.002, 0.05); fold.rotation.y = 0.35; inner.add(fold);
    inner.position.y = 0.72;
    const sp = new THREE.Sprite(glowSpriteMat.note); sp.scale.set(0.8, 0.8, 1); sp.position.y = 0.72; group.add(sp);
    return { type: type, x: x, z: z, group: group, inner: inner, taken: false, phase: Math.random() * 6.28, baseY: inner.position.y, noteIdx: noteIdx || 1 };
  }
  if (type === 'key') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.024, 8, 16), keyMat); ring.position.x = -0.15; inner.add(ring);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.04), keyMat); shaft.position.x = 0.1; inner.add(shaft);
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.095, 0.035), keyMat); t1.position.set(0.19, -0.06, 0); inner.add(t1);
    const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.035), keyMat); t2.position.set(0.11, -0.05, 0); inner.add(t2);
    inner.scale.setScalar(1.55);
    inner.position.y = 0.74;
    const sp = new THREE.Sprite(glowSpriteMat.key); sp.scale.set(1.1, 1.1, 1); sp.position.y = 0.74; group.add(sp);
  } else {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.19, 12), batBodyMat); inner.add(body);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.053, 0.06, 12), batBandMat); band.position.y = 0.02; inner.add(band);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.025, 8), batBodyMat); cap.position.y = 0.105; inner.add(cap);
    inner.scale.setScalar(1.65);
    inner.position.y = 0.56;
    const sp = new THREE.Sprite(glowSpriteMat.battery); sp.scale.set(0.85, 0.85, 1); sp.position.y = 0.56; group.add(sp);
  }
  return { type: type, x: x, z: z, group: group, inner: inner, taken: false, phase: Math.random() * 6.28, baseY: inner.position.y };
}

function removeItems() {
  for (let i = 0; i < items.length; i++) detachObj(items[i].group);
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
  // v1.2.0: 단서 쪽지 3장 (쪽지 1·2·3) — 고정 위치, 공간이 막혀 있으면 가까운 빈 자리로
  for (let ni = 0; ni < NOTE_SPOTS.length; ni++) {
    let ns = NOTE_SPOTS[ni];
    if (!spotFree(ns[0], ns[1], 0.42)) {
      const alt = [[33.0, 24.0], [30.5, 28.0], [35.5, 28.0], [25.0, 17.0], [41.0, 17.0]];
      for (let a = 0; a < alt.length; a++) if (spotFree(alt[a][0], alt[a][1], 0.42)) { ns = alt[a]; break; }
    }
    items.push(makeItem('note', ns[0], ns[1], ni + 1));
  }
  for (let i = 0; i < items.length; i++) (indoorGroup || scene).add(items[i].group);
}

/* =====================================================
   게임 루프: 플레이어 · 추격자
   ===================================================== */
function toggleFlash() {
  if (S.screen !== 'playing') return;
  if (!S.hasFlashlight) return;   // 아저씨의 손전등을 주워야 쓸 수 있다
  if (!S.flashlight && S.battery <= 0.5) { A.click(); showToast('배터리가 없다 — 바닥의 배터리를 찾자', 1.8); return; }
  S.flashlight = !S.flashlight;
  if (S.flashlight) { S.flick.mode = 0; S.flick.t = 0; S.flick.chain = 0; S.flick.next = 1.2 + Math.random() * 1.5; }
  A.flashlight();
  // 딸깍 소리 — 괴물은 소리를 듣는다
  const sx = S.hideSpot ? S.hideSpot.ox : player.x, sz = S.hideSpot ? S.hideSpot.oz : player.z;
  emitSound(sx, sz, NOISE.FLASH, '손전등 딸깍');
}

// 모바일 달리기 버튼: 토글 (탭 1회 ON, 다시 탭 OFF) — 켜짐/꺼짐은 웅크리기와 상호 배타
function toggleRun() {
  if (S.screen !== 'playing' || S.hideId != null || S.dialogOpen) return;
  if (S.runToggle) { S.runToggle = false; A.click(); return; }
  if (S.stamina < 5) { A.click(); showToast('스태미나가 부족하다', 1.2); return; }
  S.runToggle = true;
  if (S.crouch) S.crouch = false;
  A.click();
}
// 웅크리기 토글 (모바일 버튼 / PC C·Ctrl) — 켜면 달리기 해제
function toggleCrouch() {
  if (S.screen !== 'playing' || S.hideId != null || S.dialogOpen) return;
  S.crouch = !S.crouch;
  if (S.crouch) { S.runToggle = false; S.running = false; }
  A.click(); vibrate(8);
}

function applyLook(dx, dy) {
  const k = 0.0031 * S.sens;
  if (S.hideId != null) {
    // 숨을 곳 안: 이동 없이 시점 회전만 (좌우 ±68°, 상하 ±30°)
    player.hideOffYaw = clamp(player.hideOffYaw - dx * k, -1.2, 1.2);
    player.hideOffPitch = clamp(player.hideOffPitch - dy * k * 0.9, -0.55, 0.55);
  } else {
    player.yaw -= dx * k;
    player.pitch = clamp(player.pitch - dy * k * 0.9, -1.15, 1.15);
  }
}

function updatePlayer(dt) {
  const p = player;
  // v1.2.0: 계단 상호작용 — 자동으로 계단을 오르/내린다
  if (S.stairWalk) {
    const sw = S.stairWalk;
    sw.t += dt;
    const k = clamp(sw.t / sw.dur, 0, 1);
    const e = k * k * (3 - 2 * k);
    p.x = sw.fromX + (sw.toX - sw.fromX) * e;
    p.z = damp(p.z, sw.z, 8, dt);
    p.yaw = sw.dir > 0 ? (sw.st.tx > sw.st.bx ? -Math.PI / 2 : Math.PI / 2) : (sw.st.tx > sw.st.bx ? Math.PI / 2 : -Math.PI / 2);
    S.levelY = floorLevelY(p.x, p.z, S.levelY);
    S.moving = true; S.running = false;
    S.camH = damp(S.camH, EYE_H, 10, dt);
    sw.stepT -= dt;
    if (sw.stepT <= 0) { sw.stepT = 0.3; A.footstep(false, false); }
    if (k >= 1) {
      S.levelY = sw.dir > 0 ? FLOOR_H : 0;
      p.x = sw.toX;
      S.stairWalk = null;
    }
    return;
  }
  let mx = input.moveX, my = input.moveY;
  if (KB.KeyW || KB.ArrowUp) my += 1;
  if (KB.KeyS || KB.ArrowDown) my -= 1;
  if (KB.KeyD || KB.ArrowRight) mx += 1;
  if (KB.KeyA || KB.ArrowLeft) mx -= 1;
  // 경비 아저씨 대화 중에는 플레이어를 완전히 고정(미동) — 조이스틱·WASD·달리기 입력 무시
  if (S.dialogOpen) { mx = 0; my = 0; S.runToggle = false; S.crouch = false; }
  const mlen = Math.hypot(mx, my);
  if (mlen > 1) { mx /= mlen; my /= mlen; }
  const moving = mlen > 0.08;

  const shift = !!(KB.ShiftLeft || KB.ShiftRight);
  // 웅크린 상태에서 달리기(토글·Shift)를 누르면 자동으로 일어서 달린다
  if (S.crouch && moving && (S.runToggle || shift) && S.stamina > 0.5) S.crouch = false;
  const wantRun = (S.runToggle || shift) && moving && S.stamina > 0.5 && !S.crouch;
  S.running = wantRun;
  if (S.running) {
    S.stamina = Math.max(0, S.stamina - STAM_DRAIN * dt);
    S.regenDelay = 0.85;
    if (S.stamina <= 0) { S.running = false; S.runToggle = false; }
  } else {
    S.regenDelay -= dt;
    if (S.regenDelay <= 0) S.stamina = Math.min(STAM_MAX, S.stamina + STAM_REGEN * dt);
  }
  if (S.dev.inf) S.stamina = STAM_MAX;                        // 개발자 모드: 무한 스태미나
  if (S.runToggle && S.stamina <= 0.5) S.runToggle = false;   // 스태미나 소진 시 달리기 토글 자동 해제
  // 시점 높이 부드럽게 (서기 1.58m ↔ 웅크리기 0.95m)
  S.camH = damp(S.camH, S.crouch ? EYE_CROUCH : EYE_H, 10, dt);

  const speed = S.running ? RUN : (S.crouch ? CROUCH_SPD : WALK);
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
  const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
  let vx = fx * my + rx * mx, vz = fz * my + rz * mx;
  const vlen = Math.hypot(vx, vz);
  if (vlen > 1) { vx /= vlen; vz /= vlen; }
  const nx = p.x + vx * speed * dt, nz = p.z + vz * speed * dt;
  const res = resolveCollision(nx, nz, PLAYER_R, S.levelY);
  const moved = Math.hypot(res.x - p.x, res.z - p.z);
  p.x = res.x; p.z = res.z;
  S.levelY = floorLevelY(p.x, p.z, S.levelY);

  if (moved > 0.0004) {
    p.bobT += moved * (S.running ? 2.35 : S.crouch ? 3.0 : 2.8);
    p.stepAcc += moved;
    const stepLen = S.running ? 1.95 : (S.crouch ? 1.05 : 1.42);
    if (p.stepAcc >= stepLen) {
      p.stepAcc = 0;
      A.footstep(S.running, S.crouch);
      const rad = S.running ? NOISE.RUN : (S.crouch ? NOISE.CROUCH : NOISE.WALK);
      emitSound(p.x, p.z, rad, S.running ? '달리기' : (S.crouch ? '웅크리기' : '걷기'));
      S.stepEvent = S.time;   // v1.2.0: 불 켜진 학교 안에서 경비 아저씨가 듣는 발소리
      // v1.2.0: 운동장 웅덩이를 밟으면 물 첨벙 파티클 + 소리 (+ 공포 구간 야외에선 작은 소음 이벤트)
      if (S.levelY < 0.5 && p.z > D) {
        const pd = puddleAt(p.x, p.z);
        if (pd) triggerPuddleSplash(p.x, p.z, S.running, Math.min(1.5, (pd.rx + pd.rz) * 0.5));
      }
    }
    S.moving = true;
  } else {
    p.bobT += dt * 0.6;
    S.moving = false;
  }
}

// v1.1.4: 숨었을 때 눈 위치 — 복도 사물함은 문쪽으로 6.5cm 다가가 통풍구 가로 줄 틈새가 최대한 넓게 보이게 한다
function hideEyePos(hs) {
  const d = hs.kind === 'locker' ? 0.065 : 0;
  return { x: hs.x - Math.sin(hs.yaw) * d, z: hs.z - Math.cos(hs.yaw) * d };
}

function updateHidden(dt) {
  const p = player, hs = S.hideSpot;
  const ep = hideEyePos(hs);
  S.running = false; S.runToggle = false; S.crouch = false; S.moving = false;
  S.stamina = Math.min(STAM_MAX, S.stamina + STAM_REGEN * 1.5 * dt);
  const seq = S.hideSeq;
  if (seq && seq.phase === 'enter') {
    seq.t += dt;
    if (seq.t > 0.30) {
      const k = clamp((seq.t - 0.30) / 0.28, 0, 1);
      const e = k * k * (3 - 2 * k);
      p.x = seq.from.x + (ep.x - seq.from.x) * e;
      p.z = seq.from.z + (ep.z - seq.from.z) * e;
      p.yaw = lerpAngle(seq.from.yaw, hs.yaw, e);
      p.pitch = seq.from.pitch * (1 - e);
      S.camH = seq.from.y + (EYE_HIDE - seq.from.y) * e;
    } else {
      p.yaw = seq.from.yaw; p.pitch = seq.from.pitch;
    }
    if (seq.t >= 0.58) {
      seq.phase = 'peek'; seq.t = 0;
      p.x = ep.x; p.z = ep.z; p.yaw = hs.yaw; p.pitch = 0; S.camH = EYE_HIDE;
      if (hs.door) { hs.door.target = 0; hs.door.k = 14; }   // 문을 완전히 닫고, 가로 통풍구 틈새로 복도를 엿본다
      A.locker(true);
      emitSound(hs.ox, hs.oz, NOISE.LOCKER, '사물함 닫힘');
    }
    return;
  }
  if (seq && seq.phase === 'exit') {
    seq.t += dt;
    const k = clamp(seq.t / 0.5, 0, 1);
    p.yaw = hs.yaw + p.hideOffYaw * (1 - k);
    p.pitch = p.hideOffPitch * (1 - k);
    p.x = ep.x; p.z = ep.z;
    if (seq.t >= 0.5) finishExit();
    return;
  }
  // peek: 이동 없이 시점 회전만 (실제 3D 사물함 내부에서 바깥을 살핀다)
  p.yaw = hs.yaw + p.hideOffYaw;
  p.pitch = p.hideOffPitch;
  p.x = ep.x; p.z = ep.z;
  S.camH = EYE_HIDE;
}

function updateFlashlight(dt) {
  if (!S.hasFlashlight) { S.flickActive = false; torch.visible = false; spill.visible = false; return; }
  if (S.flashlight && S.battery > 0) {
    S.battery = Math.max(0, S.battery - BATTERY_DRAIN * dt);
    if (S.dev.inf) S.battery = BATTERY_MAX;                  // 개발자 모드: 무한 배터리
    if (S.battery <= 0) {
      S.flashlight = false;
      A.flashlight();
      showToast('배터리 방전! 희미한 달빛만으로 비상구를 찾아야 한다', 2.8);
      emitSound(player.x, player.z, NOISE.FLASH, '손전등 방전');
    }
  }
  const on = S.flashlight && S.battery > 0;
  const F = S.flick, bat = S.battery;
  let k = 0;
  if (on) {
    k = 1;
    if (bat <= 30) {
      // 단계별 깜빡임: 30~18% 가끔 툭 / 18~8% 불규칙하게 / 8% 미만 자주·길게 암전 + 밝기 저하
      const stage = bat <= 8 ? 3 : (bat <= 18 ? 2 : 1);
      if (stage === 3) k = 0.84 + 0.07 * Math.sin(S.time * 37) * Math.sin(S.time * 23 + 1.1);
      else if (stage === 2) k = 0.95 + 0.03 * Math.sin(S.time * 29);
      if (F.t > 0) {
        F.t -= dt;
        k = F.mode === 'off' ? 0 : F.k;
        if (F.t <= 0) {
          if (F.chain > 0) { F.chain--; F.mode = 'off'; F.t = 0.035 + Math.random() * 0.035; k = 0; }
          else {
            F.mode = 0;
            F.next = stage === 3 ? 0.28 + Math.random() * 0.55 : stage === 2 ? 0.7 + Math.random() * 1.3 : 1.9 + Math.random() * 2.4;
          }
        }
      } else {
        F.next -= dt;
        if (F.next <= 0) {
          const r = Math.random();
          if (stage === 1) {
            if (r < 0.5) { F.mode = 'dim'; F.t = 0.05 + Math.random() * 0.09; F.k = 0.4 + Math.random() * 0.25; F.chain = 0; }
            else { F.mode = 'off'; F.t = 0.03 + Math.random() * 0.045; F.chain = r > 0.78 ? 1 : 0; }
          } else if (stage === 2) {
            if (r < 0.42) { F.mode = 'dim'; F.t = 0.06 + Math.random() * 0.11; F.k = 0.22 + Math.random() * 0.28; F.chain = 0; }
            else { F.mode = 'off'; F.t = 0.045 + Math.random() * 0.075; F.chain = r > 0.72 ? 1 : 0; }
          } else {
            if (r < 0.32) { F.mode = 'dim'; F.t = 0.07 + Math.random() * 0.13; F.k = 0.18 + Math.random() * 0.25; F.chain = 0; }
            else if (r < 0.58) { F.mode = 'off'; F.t = 0.28 + Math.random() * 0.22; F.chain = 1; }
            else { F.mode = 'off'; F.t = 0.05 + Math.random() * 0.14; F.chain = r > 0.8 ? 1 : 0; }
          }
          k = F.mode === 'off' ? 0 : F.k;
        }
      }
    } else {
      F.mode = 0; F.t = 0; F.chain = 0;
      if (F.next > 3) F.next = 2.0 + Math.random() * 2.0;
    }
  } else {
    F.mode = 0; F.t = 0; F.chain = 0;
  }
  S.flickActive = on && F.mode !== 0;
  torch.intensity = TORCH_I * k; torch.visible = on;
  spill.intensity = SPILL_I * k; spill.visible = on;
}

function updateCamera(dt) {
  const hs = S.hideSpot;
  if (S.hideId != null && hs) {
    const seq = S.hideSeq;
    if (seq && seq.phase === 'enter' && seq.t < 0.58) {
      cam.position.set(player.x, S.camH + Math.sin(S.time * 1.6) * 0.004, player.z);
      cam.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
      return;
    }
    if (seq && seq.phase === 'exit') {
      const k = clamp(seq.t / 0.5, 0, 1);
      const e = k * k * (3 - 2 * k);
      const ep = hideEyePos(hs);
      cam.position.set(ep.x + (hs.ox - ep.x) * e, EYE_HIDE + (EYE_H - EYE_HIDE) * e + Math.sin(S.time * 1.6) * 0.004, ep.z + (hs.oz - ep.z) * e);
      cam.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
      return;
    }
    const ep = hideEyePos(hs);
    cam.position.set(ep.x, EYE_HIDE + Math.sin(S.time * 1.5) * 0.004, ep.z);
    cam.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
    return;
  }
  const p = player;
  const amp = S.running ? 0.06 : (S.crouch ? 0.024 : 0.032);
  const bobY = Math.sin(p.bobT * 2) * amp + Math.sin(S.time * 1.6) * 0.008;
  const roll = Math.sin(p.bobT) * (S.running ? 0.009 : 0.005);
  let sx = 0, sy = 0, sz = 0;
  if (S.shake > 0.0004 && S.effects) {
    const t = S.time;
    sx = Math.sin(t * 37.3) * S.shake * 0.9;
    sy = Math.sin(t * 29.1 + 1.3) * S.shake * 0.7;
    sz = Math.sin(t * 23.7 + 0.7) * S.shake * 1.2;
  }
  cam.position.set(p.x, S.camH + S.levelY + bobY, p.z);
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
  st.scanBase = st.yaw; st.repathT = 0; st.lostT = 0; st.alertT = 0; st.heardT = -99; st.heardLabel = ''; st.frozen = false;
  st.lastKnown = { x: st.x, z: st.z };
  st.soundPos = { x: st.x, z: st.z };
  st.knowsHidden = false; st.phase = 0; st.moving = false; st.stepAcc = 0; st.searchPhase = 'go'; st.searchT = 0; st.scanDur = 3;
  st.model.visible = true;
  if (S.dev.frozen) st.frozen = true;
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
  st.searchPhase = 'go'; st.searchT = 0; st.lostT = 0;
  st.path = findPath(st.x, st.z, st.lastKnown.x, st.lastKnown.z);
}

/* ---------------- 청각 시스템: 괴물은 눈이 없다. 소리만 듣는다 ---------------- */
function emitSound(x, z, radius, label) {
  S.noise.last = { x: x, z: z, radius: radius, label: label || '', t: S.time, dist: null };
  S.noise.heard = false;
  if (S.screen !== 'playing' || S.phase !== 'horror') return;
  if (S.levelY > 0.5) return;   // 2층(빈 위층)의 발소리는 1층 괴물에게 들리지 않는다
  const st = stalker;
  const d = Math.hypot(st.x - x, st.z - z);
  S.noise.last.dist = d;
  if (d > radius) return;
  S.noise.heard = true;
  st.soundPos.x = x; st.soundPos.z = z;
  st.lastKnown.x = x; st.lastKnown.z = z;
  st.lostT = 0; st.heardT = S.time; st.heardLabel = label || '';
  if (st.state === 'chase') {
    st.repathT = 0;
  } else if (st.state === 'noticed') {
    st.alertT = Math.max(st.alertT, 0.16); st.repathT = 0;
  } else {
    const wasSearch = st.state === 'search';
    st.state = 'noticed'; st.alertT = wasSearch ? 0.14 : 0.3;
    st.path = []; st.waitT = 0; st.repathT = 0;
    A.sting(); vibrate(30);
  }
}

function updateStalker(dt) {
  const st = stalker, p = player;
  if (S.phase !== 'horror') { st.moving = false; return; }   // 정전(horror) 전에는 괴물이 움직이지 않는다
  if (st.frozen) { st.moving = false; return; }
  const dx = p.x - st.x, dz = p.z - st.z;
  const dist = Math.hypot(dx, dz);

  // ---- 시야 감지 없음(맹목). 몸이 닿을 만큼 초근접하면 부딪혀 잡힌다 (같은 층일 때만) ----
  if (S.hideId == null && S.levelY < 0.5) {
    if (dist < CONTACT_CATCH) { if (!S.dev.god) { triggerJumpscare(); return; } }
    if (dist < CONTACT_NOTICE && st.state !== 'chase' && st.state !== 'noticed') {
      st.soundPos.x = p.x; st.soundPos.z = p.z;
      st.lastKnown.x = p.x; st.lastKnown.z = p.z;
      st.state = 'noticed'; st.alertT = 0.18; st.path = []; st.waitT = 0; st.lostT = 0; st.repathT = 0;
      st.heardT = S.time; st.heardLabel = '접촉';
      A.sting(); vibrate(35);
    }
  }

  if (st.alertT > 0) {
    st.alertT -= dt;
    if (st.alertT <= 0 && st.state === 'noticed') { st.state = 'chase'; st.lostT = 0; st.repathT = 0; }
  }

  if (st.state === 'noticed') {
    // 소리 위치 쪽으로 고개를 돌린다
    const tx = st.soundPos.x - st.x, tz = st.soundPos.z - st.z;
    st.yaw = turnToward(st.yaw, Math.atan2(-tx, -tz), dt * 7);
  } else if (st.state === 'chase') {
    st.lostT += dt;
    const dT = Math.hypot(st.lastKnown.x - st.x, st.lastKnown.z - st.z);
    if (st.lostT > 4.2 || (st.path.length === 0 && dT < 0.95 && st.lostT > 0.55)) {
      enterSearch(st);
    } else {
      st.repathT -= dt;
      if (st.repathT <= 0) {
        st.path = findPath(st.x, st.z, st.lastKnown.x, st.lastKnown.z);
        st.repathT = 0.42;
      }
    }
  } else if (st.state === 'search') {
    if (st.searchPhase === 'go') {
      st.lostT += dt;
      if (!st.path.length || st.lostT > 4.0) {
        st.searchPhase = 'look'; st.searchDur = 3.0 + Math.random() * 0.5; st.searchT = st.searchDur; st.scanBase = st.yaw;
      }
    } else {
      st.searchT -= dt;
      st.yaw = st.scanBase + Math.sin((st.searchDur - st.searchT) * 2.2) * 1.2;
      if (st.searchT <= 0) { st.state = 'patrol'; st.waitT = 0; st.path = []; st.lostT = 0; }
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

/* ---------------- 스토리: 오프닝 3컷 · 열쇠 단서 쪽지 · 엔딩 ---------------- */
function setIntroLine(i) {
  dom.introLine.textContent = INTRO_LINES[i];
  dom.introLine.classList.remove('fade'); void dom.introLine.offsetWidth; dom.introLine.classList.add('fade');
  dom.introCount.textContent = (i + 1) + ' / ' + INTRO_LINES.length;
}
function showIntro() {
  if (S.introOn) return;
  S.introOn = true; S.introIdx = 0; S.introT = 0;
  dom.intro.classList.remove('hidden');
  setIntroLine(0);
}
function advanceIntro() {
  if (!S.introOn) return;
  S.introIdx++;
  if (S.introIdx >= INTRO_LINES.length) { endIntro(); return; }
  S.introT = 0;
  setIntroLine(S.introIdx);
}
function endIntro() {
  if (!S.introOn) return;
  S.introOn = false;
  dom.intro.classList.add('hidden');
  startGame();
}
function showKeyNote(n) {
  const note = KEY_NOTES[n - 1];
  if (!note || !dom.note) return;
  dom.noteTitle.textContent = note.t;
  dom.noteBody.textContent = note.b;
  dom.note.classList.remove('off');
  S.noteT = 7.0;
}
function hideKeyNote() {
  S.noteT = 0;
  if (dom.note) dom.note.classList.add('off');
}

/* ---------------- 상호작용 ---------------- */
const ACT_LEAVE = { type: 'leave', label: '', act: '나가기', ic: '🚪' };
function setStaticInteract(c) { if (S.interact !== c) S.interact = c; }
function setAct(next) {
  const cur = S.interact;
  if (cur && next && cur.type === next.type && cur.label === next.label && cur.act === next.act && cur.ic === next.ic && cur.it === next.it && cur.hs === next.hs && cur.door === next.door && cur.stair === next.stair && cur.dir === next.dir && cur.ready === next.ready) return;
  S.interact = next;
}
function nearestPickup(type, range) {
  let best = null, bestD = range;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.taken || it.type !== type) continue;
    const d = Math.hypot(it.x - player.x, it.z - player.z);
    if (d < bestD) { bestD = d; best = it; }
  }
  return best;
}
// v1.2.0: 계단 상호작용 지점 — 1층 바닥 끝(올라가기) / 2층 꼭대기(내려가기)
function stairInteractInfo(p) {
  for (let i = 0; i < STAIRS.length; i++) {
    const st = STAIRS[i];
    const upOut = st.tx > st.bx ? -1 : 1;         // 1층 입구는 계단 바닥(bx) 바깥쪽
    const bxOut = st.bx + upOut * 0.55;
    const topOut = st.tx - upOut * 0.55;          // 2층 꼭대기(tx) 에서 슬래브 쪽
    if (S.levelY < 0.5 && Math.hypot(p.x - bxOut, p.z - 19.05) < 0.95) return { st: st, dir: 1, label: '2층 계단 오르기', act: '오르기' };
    if (S.levelY > 0.5 && Math.hypot(p.x - topOut, p.z - 19.05) < 0.95) return { st: st, dir: -1, label: '1층 계단 내리기', act: '내리기' };
  }
  return null;
}
/* v1.2.0 상호작용 우선순위(문서화):
   1) 픽업 — 떨어진 손전등 > 열쇠 > 배터리 > 쪽지
   2) 숨을 곳(사물함·캐비닛)
   3) 내부 문(교실·방) / 계단
   4) 메인 정문(중앙 현관) 잠금 확인·열기 */
function updateInteract() {
  const p = player;
  if (S.hideId != null) { setStaticInteract(ACT_LEAVE); return; }
  if (S.stairWalk) { if (S.interact) S.interact = null; return; }
  if (S.levelY > 0.5) {
    const si = stairInteractInfo(p);
    if (si) setAct({ type: 'stairs', label: si.label, act: si.act, ic: '🪜', stair: si.st, dir: si.dir });
    else if (S.interact) S.interact = null;
    return;
  }
  // 1) 픽업: 떨어진 손전등(최우선) → 열쇠 → 배터리 → 쪽지
  if (!S.hasFlashlight && S.torchPickPos && dropTorch && dropTorch.visible) {
    if (Math.hypot(S.torchPickPos.x - p.x, S.torchPickPos.z - p.z) < 1.9) { setAct({ type: 'torch', label: '손전등 줍기', act: '줍기', ic: '🔦' }); return; }
  }
  let it = nearestPickup('key', 1.5);
  if (it) { setAct({ type: 'item', label: '열쇠 줍기', act: '줍기', ic: '🔑', it: it }); return; }
  it = nearestPickup('battery', 1.5);
  if (it) { setAct({ type: 'item', label: '배터리 줍기', act: '줍기', ic: '🔋', it: it }); return; }
  it = nearestPickup('note', 1.5);
  if (it) { setAct({ type: 'item', label: '쪽지 줍기', act: '줍기', ic: '📄', it: it }); return; }
  // 2) 숨을 곳
  let bestHs = null, bestD = 1.4;
  for (let i = 0; i < hideSpots.length; i++) {
    const hs = hideSpots[i];
    const d = Math.hypot(hs.ox - p.x, hs.oz - p.z);
    if (d < bestD) { bestD = d; bestHs = hs; }
  }
  if (bestHs) { setAct({ type: 'hide', label: bestHs.label, act: '숨기', ic: '🚪', hs: bestHs }); return; }
  // 3) 내부 문 → 계단
  let bestDoor = null; bestD = 1.5;
  for (let i = 0; i < DOORS.length; i++) {
    const d = DOORS[i];
    const mid = (d.x1 + d.x2) / 2;
    if (Math.abs(p.x - mid) > 1.3) continue;
    const dist = Math.hypot(p.x - mid, p.z - d.zc);
    if (dist < bestD) { bestD = dist; bestDoor = d; }
  }
  if (bestDoor) {
    setAct({ type: 'door', label: bestDoor.label + (bestDoor.closed ? ' 문 열기' : ' 문 닫기'), act: bestDoor.closed ? '열기' : '닫기', ic: '🚪', door: bestDoor });
    return;
  }
  const si = stairInteractInfo(p);
  if (si) { setAct({ type: 'stairs', label: si.label, act: si.act, ic: '🪜', stair: si.st, dir: si.dir }); return; }
  // 4) 메인 정문 (중앙 현관 안쪽 · 우선순위 최하)
  if (isIndoors() && p.z > 30.9 && Math.abs(p.x - ENTR_X) < 2.3) {
    if (S.phase === 'horror') {
      const ready = S.keys >= S.keysTotal;
      setAct({ type: 'maindoor', label: ready ? '정문 열기 (열쇠 3/3)' : '정문 — 잠김 (열쇠 ' + S.keys + '/3)', act: ready ? '열기' : '잠김', ic: '🚪', ready: ready });
    } else {
      setAct({ type: 'maindoor', label: '정문 — 열려 있음', act: '확인', ic: '🚪', ready: false });
    }
    return;
  }
  if (S.interact) S.interact = null;
}
function useDoor(d) {
  d.closed = !d.closed;
  d.target = d.closed ? 0 : d.openAngle;
  if (d.col) d.col.off = !d.closed;
  A.locker(true);
  emitSound(player.x, player.z, NOISE.DOOR, '문 여닫기');
}
function updateDoors(dt) {
  if (!doorLeafIM || !_dQ) return;
  let changed = false;
  for (let i = 0; i < DOORS.length; i++) {
    const d = DOORS[i];
    if (Math.abs(d.angle - d.target) < 0.0015) continue;
    d.angle = damp(d.angle, d.target, 9, dt);
    if (Math.abs(d.angle - d.target) < 0.0015) d.angle = d.target;
    _dE.set(0, d.angle, 0); _dQ.setFromEuler(_dE);
    _dV.set(d.hx, 0, d.hz); _dS.set(1, 1, 1); _dM.compose(_dV, _dQ, _dS); doorLeafIM.setMatrixAt(i, _dM);
    _dP.set(-1.74, 1.02, 0.05).applyQuaternion(_dQ);
    _dV.set(d.hx + _dP.x, _dP.y, d.hz + _dP.z); _dS.set(0.03, 0.03, 0.13); _dM.compose(_dV, _dQ, _dS); doorHandleIM.setMatrixAt(i, _dM);
    changed = true;
  }
  if (changed) { doorLeafIM.instanceMatrix.needsUpdate = true; doorHandleIM.instanceMatrix.needsUpdate = true; }
}
function resetDoors() {
  for (let i = 0; i < DOORS.length; i++) {
    const d = DOORS[i];
    d.angle = d.openAngle; d.target = d.openAngle; d.closed = false;
    if (d.col) d.col.off = true;
    if (doorLeafIM && _dQ) {
      _dE.set(0, d.angle, 0); _dQ.setFromEuler(_dE);
      _dV.set(d.hx, 0, d.hz); _dS.set(1, 1, 1); _dM.compose(_dV, _dQ, _dS); doorLeafIM.setMatrixAt(i, _dM);
      _dP.set(-1.74, 1.02, 0.05).applyQuaternion(_dQ);
      _dV.set(d.hx + _dP.x, _dP.y, d.hz + _dP.z); _dS.set(0.03, 0.03, 0.13); _dM.compose(_dV, _dQ, _dS); doorHandleIM.setMatrixAt(i, _dM);
    }
  }
  if (doorLeafIM && _dQ) { doorLeafIM.instanceMatrix.needsUpdate = true; doorHandleIM.instanceMatrix.needsUpdate = true; }
}
function startStairWalk(st, dir) {
  const upOut = st.tx > st.bx ? -1 : 1;
  const fromX = dir > 0 ? st.bx : st.tx;
  const toX = dir > 0 ? st.tx - upOut * 0.55 : st.bx + upOut * 0.55;
  S.stairWalk = { t: 0, dur: 1.75, fromX: fromX, toX: toX, z: 19.05, dir: dir, st: st, stepT: 0 };
  A.click();
  input.moveX = 0; input.moveY = 0; resetJoy();
  S.crouch = false; S.runToggle = false; S.running = false;
}

function showToast(text, dur) { /* v1.1.5: 안내 토스트 제거 — 화면에 뜨는 상태·힌트 팝업 없음 */ S.toast = ''; S.toastT = 0; }

function enterLocker(hs) {
  if (!hs || S.rhythmFailPending) return;
  const st = stalker;
  S.hideId = hs.id; S.hideSpot = hs;
  S.hideSeq = { phase: 'enter', t: 0, from: { x: player.x, y: S.camH, z: player.z, yaw: player.yaw, pitch: player.pitch } };
  player.hideOffYaw = 0; player.hideOffPitch = 0;
  S.crouch = false; S.running = false; S.runToggle = false; S.moving = false;
  A.locker(false); vibrate(16);
  input.moveX = 0; input.moveY = 0; resetJoy();
  // v1.1.5: 상단 '숨는 중' 배너·안내 토스트 표시 안 함 (화면에 뜨는 팝업 없이 몰입 유지)
  if (hideInterior) { hideInterior.position.set(hs.x, 0, hs.z); hideInterior.rotation.y = hs.yaw; hideInterior.visible = true; }
  if (hs.door) { hs.door.target = DOOR_OPEN; hs.door.k = 10; }   // 끼익 — 문이 열린다
  // 문 여닫는 소리만 낸다: 맹목의 괴물은 이 소리를 듣고 문 앞까지 올 뿐 안의 나를 보지 못한다
  st.knowsHidden = false;
  emitSound(hs.ox, hs.oz, NOISE.LOCKER, '사물함 여닫기');
  player.x = hs.x; player.z = hs.z;
}

function exitLocker() {
  const hs = S.hideSpot;
  if (!hs) return;
  if (S.rhythm.active || S.rhythmFailPending) return;   // 숨 참기 중에는 나갈 수 없다
  if (S.hideSeq && S.hideSeq.phase === 'exit') return;
  S.hideSeq = { phase: 'exit', t: 0 };
  if (hs.door) { hs.door.target = DOOR_OPEN; hs.door.k = 12; }
  A.locker(false); vibrate(10);
  emitSound(hs.ox, hs.oz, NOISE.LOCKER, '사물함 여닫기');
}

function finishExit() {
  const hs = S.hideSpot;
  S.hideId = null; S.hideSpot = null; S.hideSeq = null;
  if (hs) {
    player.x = hs.ox; player.z = hs.oz; player.yaw = hs.yaw; player.pitch = 0;
    player.hideOffYaw = 0; player.hideOffPitch = 0;
    if (hs.door) { hs.door.target = 0; hs.door.k = 6; }
    A.locker(true);
    emitSound(hs.ox, hs.oz, NOISE.LOCKER, '사물함 닫힘');
  }
  S.camH = EYE_H; S.moving = false;
  if (hideInterior) hideInterior.visible = false;
  dom.hideHint.classList.add('off');
}

/* ---------------- 숨을 곳 문짝 애니메이션 · 숨 참기 리듬 미니게임 ---------------- */
function updateHideDoors(dt) {
  for (let i = 0; i < hideSpots.length; i++) {
    const d = hideSpots[i].door;
    if (!d) continue;
    d.angle = damp(d.angle, d.target, d.k || 8, dt);
    d.pivot.rotation.y = d.angle;
    if (d.k > 12 && Math.abs(d.angle - d.target) < 0.06) d.k = 8;
  }
}
function resetHideDoors() {
  for (let i = 0; i < hideSpots.length; i++) {
    const d = hideSpots[i].door;
    if (!d) continue;
    d.angle = 0; d.target = 0; d.k = 8; d.pivot.rotation.y = 0;
  }
}
function buildRhythmDots() {
  if (!dom.rhDots) return;
  dom.rhDots.innerHTML = '';
  for (let i = 0; i < RHYTHM_ROUNDS; i++) dom.rhDots.appendChild(document.createElement('i'));
}
function updateRhythmUI() {
  const R = S.rhythm;
  dom.rhythmRound.textContent = '숨 참기 ' + Math.min(R.round + 1, RHYTHM_ROUNDS) + ' / ' + RHYTHM_ROUNDS;
  dom.rhSweet.style.left = (R.sa * 100).toFixed(1) + '%';
  dom.rhSweet.style.width = ((R.sb - R.sa) * 100).toFixed(1) + '%';
  if (dom.rhDots) {
    const dots = dom.rhDots.children;
    for (let i = 0; i < dots.length; i++) dots[i].className = i < R.round ? 'on' : '';
  }
}
function startRhythm() {
  const R = S.rhythm, st = stalker, hs = S.hideSpot;
  if (!hs) return;
  R.active = true; R.round = 0; R.t = 0; R.dur = 0.95; R.cur = 0; R.msgT = 0;
  R.sa = 0.30 + Math.random() * 0.24; R.sb = R.sa + 0.28;
  // 괴물이 사물함 바로 앞으로 와서 멈춰 선다
  const fx = -Math.sin(hs.yaw), fz = -Math.cos(hs.yaw);
  st.x = hs.x + fx * 1.62; st.z = hs.z + fz * 1.62;
  st.snapYaw = Math.atan2(-(hs.x - st.x), -(hs.z - st.z));
  st.yaw = st.snapYaw;
  st.frozen = true; st.moving = false; st.path = []; st.lostT = 0; st.alertT = 0; st.repathT = 0;
  dom.rhythm.classList.remove('off', 'ok', 'bad');
  updateRhythmUI();
  dom.rhCursor.style.left = '0%';
  A.sting(); vibrate(25);
}
function cancelRhythm() {
  const R = S.rhythm;
  if (!R.active) return;
  R.active = false; R.cool = S.time + 3;
  dom.rhythm.classList.add('off');
  if (stalker.snapYaw != null) { stalker.frozen = false; stalker.yaw = stalker.snapYaw; stalker.snapYaw = null; }
}
function rhythmTap() {
  const R = S.rhythm;
  if (!R.active || S.screen !== 'playing' || S.rhythmFailPending) return;
  const k = R.cur;
  if (k >= R.sa && k <= R.sb) {
    R.round++;
    A.battery(); vibrate(12);
    dom.rhythm.classList.add('ok'); dom.rhythm.classList.remove('bad');
    R.msgT = 0.2;
    if (R.round >= RHYTHM_ROUNDS) { rhythmSuccess(); return; }
    R.t = 0; R.dur = Math.max(0.78, 0.96 - R.round * 0.018);
    R.sa = 0.28 + Math.random() * 0.26; R.sb = R.sa + 0.28;
    updateRhythmUI();
  } else {
    rhythmFail('숨이 샜다');
  }
}
function rhythmSuccess() {
  const R = S.rhythm, st = stalker;
  R.active = false; R.cool = S.time + RHYTHM_COOL; R.round = RHYTHM_ROUNDS;
  updateRhythmUI();
  dom.rhythm.classList.add('off');
  showToast('숨을 참아냈다 — 괴물이 돌아선다', 2.2);
  A.battery();
  st.frozen = false; st.snapYaw = null;
  st.state = 'patrol'; st.waitT = 0.4; st.waitMax = 0.4; st.scanBase = st.yaw; st.path = []; st.lostT = 0; st.alertT = 0; st.repathT = 0;
  st.lastKnown.x = st.x; st.lastKnown.z = st.z;
  stalkerPickWaypoint();
  vibrate(12);
}
function rhythmFail(reason) {
  const R = S.rhythm, hs = S.hideSpot, st = stalker;
  if (!R.active || S.rhythmFailPending) return;
  if (S.dev.god) {   // 개발자 모드 무적: 실패해도 문이 열리지 않고 타이밍만 다시 시작
    R.t = 0; R.dur = 0.95; R.sa = 0.28 + Math.random() * 0.26; R.sb = R.sa + 0.28;
    updateRhythmUI();
    return;
  }
  R.active = false; R.cool = S.time + RHYTHM_COOL;
  dom.rhythm.classList.add('off');
  S.rhythmFailPending = true; S.rhythmFailT = 0.44;
  A.locked(); A.sting(); vibrate([80, 50, 140]);
  dom.fxFlash.classList.remove('on'); void dom.fxFlash.offsetWidth; dom.fxFlash.classList.add('on');
  // 괴물이 사물함 문을 쾅 하고 활짝 열어젖힌다 (그 앞에 서 있는 괴물이 시야에 들어온 뒤 점프스케어)
  if (hs && hs.door) { hs.door.target = DOOR_OPEN; hs.door.k = 26; }
  if (st) { st.frozen = true; }
}
function updateRhythm(dt) {
  const R = S.rhythm, st = stalker, hs = S.hideSpot;
  if (S.rhythmFailPending) {
    S.rhythmFailT -= dt;
    if (S.rhythmFailT <= 0) { S.rhythmFailPending = false; triggerJumpscare(); }
    return;
  }
  if (!R.active) {
    if (S.screen === 'playing' && S.phase === 'horror' && S.hideId != null && hs && S.hideSeq && S.hideSeq.phase === 'peek' && S.time >= R.cool) {
      if (Math.hypot(st.x - hs.x, st.z - hs.z) < RHYTHM_RANGE) startRhythm();
    }
    return;
  }
  if (S.screen !== 'playing' || S.hideId == null) { cancelRhythm(); return; }
  if (R.msgT > 0) { R.msgT -= dt; if (R.msgT <= 0) dom.rhythm.classList.remove('ok'); }
  R.t += dt;
  const k = R.t / R.dur;
  if (k >= 1) { rhythmFail('놓침'); return; }
  R.cur = k;
  if (st.snapYaw != null) st.yaw = st.snapYaw + Math.sin(S.time * 2.3) * 0.32 + Math.sin(S.time * 5.1) * 0.06;
  dom.rhCursor.style.left = (k * 100).toFixed(1) + '%';
}

function doInteract() {
  if (S.screen !== 'playing') return;
  const it = S.interact;
  if (!it) return;
  if (it.type === 'leave') { exitLocker(); S.interact = null; return; }
  if (it.type === 'item') {
    if (it.it.taken) return;
    it.it.taken = true;
    detachObj(it.it.group);
    if (it.it.type === 'key') {
      S.keys++;
      A.key();
      if (S.keys >= S.keysTotal) showToast('열쇠 3개를 모두 모았다! 정문으로 가자', 3.0);
      else showToast('열쇠를 얻었다 (' + S.keys + '/3)', 1.8);
      showKeyNote(S.keys);
    } else if (it.it.type === 'battery') {
      S.battery = Math.min(BATTERY_MAX, S.battery + BATTERY_GAIN);
      A.battery();
      showToast('배터리 충전 (+' + BATTERY_GAIN + '%)', 1.6);
    } else {
      // v1.2.0: 바닥에 떨어진 단서 쪽지
      A.click();
      showKeyNote(it.it.noteIdx || 1);
    }
    emitSound(player.x, player.z, NOISE.PICKUP, it.it.type === 'key' ? '열쇠 줍기' : (it.it.type === 'battery' ? '배터리 줍기' : '쪽지 줍기'));
    vibrate(14);
    S.interact = null;
    return;
  }
  if (it.type === 'torch') {
    S.hasFlashlight = true; S.flashlight = true; S.battery = BATTERY_MAX;
    S.flick.mode = 0; S.flick.t = 0; S.flick.next = 1.4;
    if (dropTorch) dropTorch.visible = false;
    A.flashlight(); A.battery(); vibrate(16);
    showToast('아저씨의 손전등이다… 저것은 앞을 못 보고 소리만 듣는다.', 3.6);
    emitSound(player.x, player.z, NOISE.PICKUP, '손전등 줍기');
    S.interact = null;
    return;
  }
  if (it.type === 'hide') { enterLocker(it.hs); S.interact = null; return; }
  if (it.type === 'door') { useDoor(it.door); S.interact = null; return; }
  if (it.type === 'stairs') { startStairWalk(it.stair, it.dir); S.interact = null; return; }
  if (it.type === 'maindoor') {
    if (S.phase === 'horror') {
      if (S.keys >= S.keysTotal) clearGame();   // v1.2.0: 열쇠 3개로 잠긴 중앙 정문을 열고 탈출
      else { A.locked(); vibrate(35); showToast('정문이 잠겨 있다 — 열쇠가 ' + (3 - S.keys) + '개 부족하다', 2.4); emitSound(player.x, player.z, NOISE.EXIT, '잠긴 정문'); }
    } else {
      A.click();   // 불 켜진 구간: 정문은 열려 있다
    }
    return;
  }
}

/* ---------------- 위험도 · 효과 ---------------- */
const fxCache = { dOp: -1, dOn: false, nOp: -1 };
function setDangerFx(op, on) {
  if (fxCache.dOp !== op) { fxCache.dOp = op; dom.fxDanger.style.opacity = op === 0 ? '0' : op.toFixed(2); }
  if (fxCache.dOn !== on) { fxCache.dOn = on; dom.fxDanger.classList.toggle('on', on); }
}
function updateDanger(dt) {
  if (S.phase !== 'horror') {
    S.danger = damp(S.danger, 0, 4.5, dt);
    if (S.danger < 0.02) S.danger = 0;
    A.setDrone(0);
    if (S.effects) { setDangerFx(0, false); S.shake = 0; }
    if (S.danger === 0) { S.hbT = 0; }
    return;
  }
  const st = stalker;
  if (S.levelY > 0.5) {   // 2층(빈 위층)에서는 1층 괴물의 위험도·심장박동이 멎는다
    S.danger = damp(S.danger, 0, 4.5, dt);
    if (S.danger < 0.02) S.danger = 0;
    S.hbT = 0; A.setDrone(0);
    if (S.effects) { setDangerFx(0, false); S.shake = 0; }
    return;
  }
  const dist = Math.hypot(st.x - player.x, st.z - player.z);
  const chasing = st.state === 'chase' || st.state === 'noticed';
  let d = clamp((13 - dist) / 11.5, 0, 1);
  if (chasing) d = Math.max(d, 0.38 + 0.62 * clamp((9 - dist) / 9, 0, 1));
  if (S.hideId != null) d *= 0.75;
  if (S.rhythm.active) d = Math.max(d, 0.88);           // 숨 참기 중엔 심장이 쿵쾅거린다
  S.danger = damp(S.danger, d, 4.5, dt);

  if (S.danger > 0.07) {
    S.hbT -= dt;
    if (S.hbT <= 0) {
      A.heartbeat(S.danger * (chasing ? 1 : 0.78));
      S.hbT = 60 / (56 + 98 * S.danger);
    }
  } else S.hbT = 0;

  A.setDrone((chasing || S.rhythm.active) ? 1 : (st.state === 'search' ? 0.4 : 0));

  if (S.effects) {
    // 값이 바뀔 때만 DOM style/class 갱신 (매 프레임 문자열 할당·리플로우 방지)
    setDangerFx(Math.round(S.danger * 0.84 * 100) / 100, S.danger > 0.55);
    if (!S.lowSpec) {
      const nop = Math.round((0.045 + S.danger * 0.11) * 1000);
      if (fxCache.nOp !== nop) { fxCache.nOp = nop; dom.fxNoise.style.opacity = (nop / 1000).toFixed(3); }
    }
    S.shake = S.danger * 0.011 + (chasing ? 0.006 : 0);
  } else {
    setDangerFx(0, false);
    S.shake = 0;
  }
}

/* ---------------- HUD ---------------- */
const hudCache = { keys: '', bat: -1, sta: -1, fl: null, dead: null, run: null, crouch: null, noise: -1, batFlick: null, hasFl: null, prompt: null, actShow: null, actLabel: '', actCls: '' };
const NOISE_META = [['🔇', '정지'], ['🤫', '숨죽임'], ['🔈', '걷기'], ['🔊', '달리기']];

function updateHUD() {
  const kt = S.keys + '/' + S.keysTotal;
  if (hudCache.keys !== kt) {
    hudCache.keys = kt;
    dom.keyVal.textContent = kt;
    dom.keyVal.parentElement.classList.toggle('full', S.keys >= S.keysTotal);
  }
  const bw = Math.max(0, Math.min(100, S.battery));
  const batBar = dom.batFill.parentElement.parentElement;
  if (hudCache.hasFl !== S.hasFlashlight) {
    hudCache.hasFl = S.hasFlashlight;
    batBar.classList.toggle('off', !S.hasFlashlight);
    dom.btnFlash.classList.toggle('off', !S.hasFlashlight);
  }
  if (hudCache.bat !== Math.round(bw)) {
    hudCache.bat = Math.round(bw);
    dom.batFill.style.width = bw.toFixed(0) + '%';
    batBar.classList.toggle('warn', bw <= 30 && bw > 18);
    batBar.classList.toggle('low', bw <= 18 && bw > 8);
    batBar.classList.toggle('crit', bw <= 8);
  }
  const flk = !!S.flickActive;
  if (hudCache.batFlick !== flk) { hudCache.batFlick = flk; batBar.classList.toggle('flick', flk); }
  const sw = Math.round(S.stamina);
  if (hudCache.sta !== sw) {
    hudCache.sta = sw;
    dom.staFill.style.width = sw + '%';
    dom.staFill.parentElement.parentElement.classList.toggle('tired', sw < 15);
  }
  const fl = S.hasFlashlight && S.flashlight && S.battery > 0;
  const dead = S.hasFlashlight && S.battery <= 0;
  if (hudCache.fl !== fl || hudCache.dead !== dead) {
    hudCache.fl = fl; hudCache.dead = dead;
    dom.btnFlash.classList.toggle('on', fl);
    dom.btnFlash.classList.toggle('dead', dead);
  }
  const runOn = S.runToggle || S.running;
  if (hudCache.run !== runOn) { hudCache.run = runOn; dom.btnRun.classList.toggle('on', runOn); }
  const crOn = S.crouch;
  if (hudCache.crouch !== crOn) { hudCache.crouch = crOn; dom.btnCrouch.classList.toggle('on', crOn); }
  // 소음 상태 표시: 정지(0) / 웅크리기 숨죽임(1) / 걷기(2) / 달리기(3)
  const lv = (S.hideId == null && S.moving) ? (S.running ? 3 : (S.crouch ? 1 : 2)) : 0;
  if (hudCache.noise !== lv) {
    hudCache.noise = lv;
    dom.noiseStat.className = 'stat noise lv' + lv;
    dom.noiseStat.setAttribute('data-lv', String(lv));
    dom.noiseIc.textContent = NOISE_META[lv][0];
    dom.noiseLab.textContent = NOISE_META[lv][1];
  }

  // v1.2.0: 모든 상호작용은 S.interact 의 label(안내 문구)·act(버튼 동작)·ic 만 그대로 표시 — 유형별 하드코딩 제거 (손전등이 '정문 확인'으로 뜨던 버그 수정)
  let ptext = '', actShow = false, actLabel = '', actIc = '', actCls = 'abtn act';
  if (S.hideId != null) {
    actShow = true; actLabel = '나가기'; actIc = '🚪'; actCls = 'abtn act leave';
    ptext = '';   // v1.1.5: '숨는 중 — …' 상태 배너 제거
  }
  else if (S.interact) {
    actShow = true;
    const it = S.interact;
    actLabel = it.act || '확인'; actIc = it.ic || '🚪'; ptext = it.label || '';
    if (it.type === 'maindoor' && it.ready) actCls = 'abtn act exit';
  }
  if (S.rhythm.active || S.rhythmFailPending) ptext = '';   // 숨 참기 중엔 리듬 패널만
  // v1.1.5: 토스트 팝업 제거 — ptext 는 상호작용 안내(숨기·줍기·열기)에만 쓴다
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
  S.hasFlashlight = false; S.torchPickPos = null; S.flashlight = false; S.running = false; S.runToggle = false; S.crouch = false; S.camH = EYE_H; S.moving = false;
  S.hideId = null; S.hideSpot = null; S.hideSeq = null; S.danger = 0; S.shake = 0;
  S.toast = ''; S.toastT = 0; S.interact = null; S.regenDelay = 0; S.hbT = 0;
  S.jumpT = 0; S.jumpDur = JUMP_FALLBACK_DUR; S.exitOpen = 0; S.levelY = 0;
  S.flick.mode = 0; S.flick.t = 0; S.flick.chain = 0; S.flick.next = 1.4; S.flickActive = false;
  S.noise.last = null; S.noise.heard = false;
  S.rhythm = { active: false, round: 0, t: 0, dur: 0.95, cur: 0, sa: 0.4, sb: 0.68, cool: 0, msgT: 0 };
  S.rhythmFailPending = false; S.rhythmFailT = 0;
  resetHideDoors();
  resetDoors(); resetSplashes();
  S.stairWalk = null; S.guardShock = false; S.guardListenT = 0; S.stepEvent = 0; S.entranceSlamAt = 0;
  S.splashCount = 0; S.lastSplash = null;
  S.dev.frozen = false; S.dev.hudT = 0;
  fxCache.dOp = -1; fxCache.dOn = false; fxCache.nOp = -1; fxCache.noiseOp = -1;
  for (let hi = 0; hi < hideSpots.length; hi++) { const hd0 = hideSpots[hi]; if (hd0.door && hd0.door.pivot && hd0.door.pivot.parent) hd0.door.pivot.parent.visible = true; }
  S.enteredSchool = false; S.entranceAngle = 1.5; S.boltT = 6 + Math.random() * 6; S.boltOn = 0;
  S.phase = 'yard'; S.blackoutFlick = 1; S.blackoutT = 8; S.blackoutT2 = 0; S.dialogOpen = false; S.pendingToast = null;
  if (dropTorch) dropTorch.visible = false;
  S.guard = makeGuardState();
  if (guardRoot) { guardRoot.visible = false; guardRoot.rotation.set(0, 0, 0); }
  if (cutArmRoot) cutArmRoot.visible = false;
  if (cutVoid) cutVoid.visible = false;
  if (cutGlow) { cutGlow.visible = false; cutGlow.intensity = 0; }
  if (dropTorchLight) { dropTorchLight.distance = 10; if (dropTorchLight.target) dropTorchLight.target.position.set(0, -0.12, -4.2); }
  if (dom.dialog) dom.dialog.classList.add('hidden');
  if (entranceCol) { const ei = COL.indexOf(entranceCol); if (ei >= 0) COL.splice(ei, 1); entranceCol = null; }
  if (entranceDoorL) { entranceDoorL.rotation.y = -1.5; entranceDoorR.rotation.y = 1.5; }
  setLighting('yard');
  buildGrid();
  // v1.2.0: 교문 바깥 도로 위 시작 — 정중앙 교문(33, 96) 너머 ~62m 긴 운동장과 불 켜진 중앙 정문을 바라본다
  player.x = ENTR_X; player.z = OUTER_Z - 3.4; player.yaw = 0; player.pitch = 0;
  player.bobT = 0; player.stepAcc = 0; player.hideOffYaw = 0; player.hideOffPitch = 0;
  [dom.titleScreen, dom.overScreen, dom.clearScreen, dom.pauseModal, dom.settingsModal, dom.logModal].forEach(function (e) { e.classList.add('hidden'); });
  dom.hud.classList.remove('off');
  dom.hideHint.classList.add('off'); dom.rhythm.classList.add('off');
  dom.fxFlash.classList.remove('on');
  setDangerFx(0, false);
  jumpFace.visible = false; jumpLight.intensity = 0;
  if (hideInterior) hideInterior.visible = false;
  spawnItems();
  const st0 = stalker;
  st0.frozen = true; st0.model.visible = false; st0.state = 'patrol'; st0.path = []; st0.waitT = 0; st0.moving = false;
  st0.snapYaw = null; st0.x = 52.95; st0.z = 8.1; st0.yaw = 0; st0.alertT = 0; st0.lostT = 0;
  resetJoy();
  A.setPlaying(true); A.setPaused(false); A.setDrone(0);
  hudCache.keys = ''; hudCache.bat = -1; hudCache.sta = -1; hudCache.fl = null; hudCache.dead = null; hudCache.run = null; hudCache.crouch = null; hudCache.noise = -1; hudCache.batFlick = null; hudCache.hasFl = null; hudCache.prompt = null; hudCache.actShow = null; hudCache.actCls = '';
}

function pauseGame() {
  if (S.screen !== 'playing') return;
  S.screen = 'paused';
  S.runToggle = false; S.running = false; input.moveX = 0; input.moveY = 0; resetJoy();
  cancelRhythm();
  dom.pauseInfo.textContent = '열쇠 ' + S.keys + '/3 · ' + fmtTime(S.elapsed);
  dom.settingsModal.classList.add('hidden');
  dom.pauseModal.classList.remove('hidden');
  A.setPaused(true); A.setDrone(0);
  S.danger = 0; S.shake = 0;
  if (S.effects) setDangerFx(0, false);
}

function resumeGame() {
  if (S.screen !== 'paused') return;
  dom.pauseModal.classList.add('hidden');
  dom.settingsModal.classList.add('hidden');
  S.screen = 'playing';
  A.setPaused(false);
}

function toTitle() {
  S.screen = 'title'; S.hideId = null; S.hideSpot = null; S.hideSeq = null; S.jumpT = 0; S.levelY = 0;
  S.crouch = false; S.runToggle = false; S.camH = EYE_H; S.moving = false;
  S.rhythm.active = false; S.rhythmFailPending = false;
  S.dialogOpen = false; if (dom.dialog) dom.dialog.classList.add('hidden');
  if (guardRoot) { guardRoot.visible = false; guardRoot.rotation.set(0, 0, 0); }
  if (cutArmRoot) cutArmRoot.visible = false;
  if (cutVoid) cutVoid.visible = false;
  if (cutGlow) { cutGlow.visible = false; cutGlow.intensity = 0; }
  jumpFace.visible = false; jumpLight.intensity = 0;
  if (hideInterior) hideInterior.visible = false;
  resetHideDoors(); resetDoors(); resetSplashes();
  S.stairWalk = null; S.guardShock = false;
  for (let hi = 0; hi < hideSpots.length; hi++) { const hd0 = hideSpots[hi]; if (hd0.door && hd0.door.pivot && hd0.door.pivot.parent) hd0.door.pivot.parent.visible = true; }
  S.toast = ''; S.toastT = 0; S.interact = null;
  [dom.overScreen, dom.clearScreen, dom.pauseModal, dom.settingsModal, dom.logModal].forEach(function (e) { e.classList.add('hidden'); });
  dom.hud.classList.add('off'); dom.hideHint.classList.add('off'); dom.rhythm.classList.add('off');
  dom.titleScreen.classList.remove('hidden');
  dom.fxFlash.classList.remove('on');
  setDangerFx(0, false); fxCache.nOp = -1; dom.fxNoise.style.opacity = '';
  removeItems();
  resetTitleStalker();
  A.setPlaying(false); A.setPaused(false); A.setDrone(0);
  torch.visible = false; spill.visible = false;
  S.danger = 0; S.shake = 0;
}

function resetTitleStalker() {
  const st = stalker;
  st.model.visible = true;
  st.state = 'patrol'; st.path = []; st.waitT = 0; st.phase = 0; st.moving = false;
  st.alertT = 0; st.lostT = 0; st.knowsHidden = false; st.frozen = false; st.snapYaw = null;
  st.x = 27.5; st.z = 17.05; st.yaw = Math.PI / 2;
}

function triggerJumpscare() {
  if (S.screen !== 'playing') return;
  S.screen = 'jump'; S.jumpT = 0;
  S.running = false; S.runToggle = false; S.crouch = false; S.rhythm.active = false; S.rhythmFailPending = false;
  if (S.hideSpot && S.hideSpot.door && S.hideSpot.door.pivot && S.hideSpot.door.pivot.parent) S.hideSpot.door.pivot.parent.visible = false;
  S.hideId = null; S.hideSpot = null; S.hideSeq = null;
  if (hideInterior) hideInterior.visible = false;
  if (stalkerRoot) stalkerRoot.visible = false;
  dom.hud.classList.add('off'); dom.hideHint.classList.add('off'); dom.rhythm.classList.add('off');
  dom.fxFlash.classList.remove('on'); void dom.fxFlash.offsetWidth; dom.fxFlash.classList.add('on');
  jumpFace.visible = true;
  jumpFace.position.set(0, -0.42, -1.30);
  jumpFace.scale.setScalar(0.72);
  jumpFace.rotation.set(0, 0, 0);
  jumpLight.intensity = 0;
  torch.visible = false; spill.visible = false;   // 손전등 과노출 방지 — 점프스케어 전용 조명만
  A.jumpscare(); A.setDrone(0); A.setPlaying(false);
  const jd = A.jumpDuration ? A.jumpDuration() : JUMP_FALLBACK_DUR;
  S.jumpDur = (typeof jd === 'number' && isFinite(jd) && jd > 0.5) ? jd : JUMP_FALLBACK_DUR;
  vibrate([90, 60, 160]);
}

function updateJump(dt) {
  S.jumpT += dt;
  const t = S.jumpT;
  const dur = (S.jumpDur && S.jumpDur > 0.5) ? S.jumpDur : JUMP_FALLBACK_DUR;
  const k = Math.min(1, t / 0.30);
  const ease = 1 - Math.pow(1 - k, 3);
  // 덮친 뒤에도 비명이 끝나는 2.60초까지 서서히 더 파고들며 흔들림이 거세진다
  const creep = clamp((t - 0.30) / Math.max(0.2, dur - 0.30), 0, 1);
  const vibr = 1 + 0.9 * creep;
  // 웅크린 머리·촉수·갈고리 손이 화면 앞으로 훅 덮친다
  jumpFace.position.set(Math.sin(t * 43) * 0.02 * vibr, -0.42 + 0.44 * ease + 0.05 * creep + Math.sin(t * 35) * 0.02 * vibr, -1.30 + 0.64 * ease + 0.09 * creep);
  jumpFace.scale.setScalar(0.72 + 0.40 * ease + 0.10 * creep);
  jumpFace.rotation.z = Math.sin(t * 39) * 0.045 * vibr;
  jumpLight.intensity = (5.6 + 1.1 * creep) * ease * (0.88 + 0.12 * Math.abs(Math.sin(t * 31)));
  jumpMats.eyeHalo.opacity = 0.26 + 0.16 * Math.abs(Math.sin(t * 47));
  if (jumpHead) {
    jumpHead.rotation.x = -0.05 + Math.sin(t * 55) * 0.05 * vibr + 0.12 * ease + 0.06 * creep;
    jumpHead.rotation.z = Math.sin(t * 47) * 0.07 * vibr;
  }
  for (let i = 0; i < jumpTentacles.length; i++) {
    const tn = jumpTentacles[i];
    tn.g.rotation.x = tn.rx + Math.sin(t * 21 + tn.ph) * 0.3 * vibr - 0.3 * ease;
    tn.g.rotation.z = Math.sin(t * 25 + tn.ph * 1.4) * 0.24 * vibr;
  }
  // 손톱이 양옆에서 조여든다
  const hx = 0.9 - 0.36 * ease - 0.10 * creep;
  if (jumpHandL) { jumpHandL.position.x = -hx * 0.14; jumpHandL.rotation.z = -0.15 * ease; jumpHandL.position.y = Math.sin(t * 41) * 0.02 * vibr; }
  if (jumpHandR) { jumpHandR.position.x = hx * 0.14; jumpHandR.rotation.z = 0.15 * ease; jumpHandR.position.y = Math.cos(t * 37) * 0.02 * vibr; }
  cam.position.set(player.x, S.camH + S.levelY + Math.sin(t * 55) * 0.03 * vibr, player.z);
  cam.rotation.set(player.pitch + Math.sin(t * 47) * 0.07 * vibr, player.yaw + Math.sin(t * 41) * 0.09 * vibr, Math.sin(t * 39) * 0.12 * (0.8 + 0.5 * creep), 'YXZ');
  if (t >= dur) showGameOver();
}

function showGameOver() {
  S.screen = 'gameover';
  jumpFace.visible = false; jumpLight.intensity = 0;
  dom.fxFlash.classList.remove('on');
  dom.overSub.textContent = S.keys >= S.keysTotal ? '비상구까지 한 걸음 남았었다.' : '어둠 속에서 붙잡혔다.';
  dom.overStats.innerHTML = statHtml([['버틴 시간', fmtTime(S.elapsed)], ['모은 열쇠', S.keys + '/3'], ['남은 배터리', Math.round(S.battery) + '%']]);
  dom.overScreen.classList.remove('hidden');
}

function clearGame() {
  if (S.screen !== 'playing') return;
  S.screen = 'clear'; S.exitOpen = 0;
  S.hideId = null; S.hideSpot = null; S.hideSeq = null; S.runToggle = false; S.crouch = false; S.running = false; S.moving = false;
  S.rhythm.active = false; dom.rhythm.classList.add('off');
  if (hideInterior) hideInterior.visible = false;
  A.exitOpen(); setTimeout(function () { A.chime(); }, 620);
  A.setDrone(0); A.setPlaying(false);
  dom.hud.classList.add('off'); dom.hideHint.classList.add('off');
  setDangerFx(0, false);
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
  const indoorOn = indoorGroup ? indoorGroup.visible : true;
  const extOn = extInteriorGroup ? extInteriorGroup.visible : false;
  const cutDark = (S.phase === 'blackout_cut');
  const lit = S.screen === 'playing' ? (S.phase !== 'horror' && !cutDark) : false;
  const fl = S.blackoutFlick;
  // v1.2.1: 형광등 10개는 InstancedMesh 1개 — 실내·실외(1층 내부 뷰) 어느 쪽이 보이든 인스턴스 색을 갱신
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
    const c = (lit ? (0.55 * f + 0.12) : (0.42 * f + 0.055)) * (lit ? fl : 1);
    lampStripIM.setColorAt(i, _lampC.setRGB(c * 1.05, c * 1.02, c * 0.82));
    if (L.light && L.light.visible) L.light.intensity = cutDark ? 0 : L.lightBase * (lit ? 12 : 1) * (f / Math.max(0.01, L.base)) * (L.base ? 1 : 0) * (lit ? fl : 1);
  }
  if (lampStripIM && lampStripIM.instanceColor) lampStripIM.instanceColor.needsUpdate = true;
  // 바닥에 떨어진 손전등의 희미한 빛 (미세하게 흔들림)
  if (dropTorch && dropTorch.visible && dropTorchLight) {
    if (S.phase === 'blackout_cut') dropTorchLight.intensity = 6.4 + Math.sin(t * 21) * 0.8 + Math.sin(t * 7.3) * 0.55;
    else dropTorchLight.intensity = 10.5 + Math.sin(t * 21) * 1.2 + Math.sin(t * 7.3) * 0.8;
    if (dropTorchHalo) dropTorchHalo.material.opacity = 0.18 + 0.06 * Math.sin(t * 5.1);
  }
  // 비상구등 미세 깜빡임 (보일 때만)
  const litE = S.screen === 'playing' && S.phase !== 'horror' && S.phase !== 'blackout_cut';
  if (exitLight.visible) exitLight.intensity = (litE ? 3.3 : 1.45) + Math.sin(t * 3.1) * (litE ? 0.25 : 0.12);

  // 아이템 부유·회전 (실내일 때만)
  for (let i = 0; indoorOn && i < items.length; i++) {
    const it = items[i];
    if (it.taken) continue;
    it.inner.rotation.y += dt * 1.7;
    it.inner.position.y = it.baseY + Math.sin(t * 2.2 + it.phase) * 0.07;
  }
}

/* ---------------- v1.2.0: 실내/실외 구역 판정(양방향) · 가시성 컬링 · 동적 라이트 최소화 ---------------- */
// 학교 건물 footprint 안(0.4~65.6 × 0.4~33.98) = 실내. 정중앙 정문(z 33.6~34)을 지나면 실외.
// v1.2.0 재진입 버그 수정: 페이즈(phase)가 아니라 '현재 플레이어 위치'로 매 프레임 판정 — 들어갔다 나와도 정확
function isIndoors() {
  if (S.screen === 'title' || S.screen === 'boot') return true;   // 타이틀 배경 카메라는 항상 교실 복도 안
  return player.z < D - 0.02 && player.x > 0.4 && player.x < W - 0.4;
}
function isInYardZone() { return !isIndoors(); }   // 디버그 호환
function updateZoneCulling() {
  const indoors = isIndoors();
  const inPlay = S.screen === 'playing' || S.screen === 'jump' || S.screen === 'paused';
  // 실내 1층 남쪽(복도·로비·남쪽 교실)에서는 창밖 야외(운동장·교문·빗줄기) 유지 / 그 외 실내(북쪽 교실·2층)에선 야외 그룹 끔
  const yardNeeded = !indoors || (inPlay && S.levelY < 0.5 && player.z > 13.0);
  if (yardGroup) yardGroup.visible = yardNeeded;
  if (indoorGroup) indoorGroup.visible = indoors;
  // v1.2.0: 외벽(1~4층 파사드·창문 줄·1층 셸)은 실외에 있을 때 항상 표시 — 다시 나와도 회색·컬링 상태로 굳지 않는다
  if (yardFacadeGroup) yardFacadeGroup.visible = !indoors;
  // v1.2.1: 실외에 있을 때는 경량 1층 내부 뷰(로비·복도·교실 복제본)를 켠다 — 정문·1층 창문 너머로 진짜 실내가 보인다
  // 가구·문·게시판 세부는 건물에서 40m 안쪽일 때만(먼 교문에선 바닥·천장·벽·사물함·형광등만 → 드로우콜·삼각형 절감)
  const extDistZ = player.z - D;
  if (extInteriorGroup) extInteriorGroup.visible = !indoors;
  if (extDetailGroup) extDetailGroup.visible = !indoors && extDistZ < 40;
  // 불 켜진 구간(lit)에서 실외로 나가면 밤 운동장 안개로, 실내면 실내 안개로 (즉시)
  if (scene && scene.fog && S.screen === 'playing' && S.phase === 'lit') {
    scene.fog.density = indoors ? (S.lowSpec ? 0.013 : 0.010) : (S.lowSpec ? 0.016 : 0.012);
  }
}
function updateLightZones() {
  const inYard = isInYardZone();
  const darkPhase = S.phase === 'horror' || S.phase === 'blackout_cut';
  // 방향광: 공포 구간(정전 이후)에서는 끈다 — 헤미스피어만 남겨 셰이더 라이트 루프 절감
  if (dirLight) dirLight.visible = !darkPhase;
  // 중앙 정문 초록 유도등: 로비(정문 근처)일 때만
  if (exitLight) exitLight.visible = !inYard && S.levelY < 0.5 && Math.abs(player.x - ENTR_X) < 10 && player.z > 23;
  // 야외 라이트 2개(운동장 가로등·현관등)는 실외에 있을 때만 — 실내에서 운동장이 보여도 라이트 수는 늘리지 않는다
  if (yardLampLight) yardLampLight.visible = inYard;
  if (entranceLight) entranceLight.visible = inYard || (!inYard && S.screen === 'playing' && S.levelY < 0.5 && player.z > 20.35 && Math.abs(player.x - ENTR_X) < 12 && S.phase === 'lit');
  // v1.2.1: 실외 1층 내부 뷰 라이트 2개 — 불 켜진 구간(yard·lit)엔 로비·복도가 환하게, 공포 구간엔 어둑한 실루엣만(정전 깜빡임엔 같이 깜빡인다)
  // 먼 교문(건물에서 48m 밖)에선 꺼서 라이트 수를 아끼고, 36~48m 구간에서는 거리에 따라 부드럽게 들어온다
  const extDistZ = player.z - D;
  const extFade = clamp((48 - extDistZ) / 12, 0, 1);
  if (extLobbyLight) {
    const extBright = S.screen === 'playing' && (S.phase === 'yard' || S.phase === 'lit' || S.phase === 'blackout');
    extLobbyLight.visible = inYard && extFade > 0.001;
    extLobbyLight.intensity = !extBright ? 0.22 * extFade : 7.4 * extFade * (S.phase === 'blackout' ? Math.max(0.15, S.blackoutFlick) : 1);
  }
  if (extCorridorLight) {
    const extBright2 = S.screen === 'playing' && (S.phase === 'yard' || S.phase === 'lit' || S.phase === 'blackout');
    extCorridorLight.visible = inYard && extFade > 0.001;
    extCorridorLight.intensity = !extBright2 ? 0.16 * extFade : 5.8 * extFade * (S.phase === 'blackout' ? Math.max(0.15, S.blackoutFlick) : 1);
  }
  // 천장등 라이트: 불 켜진/깜빡이는 구간에서 가장 가까운 1개만 (실제 2D 거리)
  if (lampLights.length) {
    let best = null, bestD = 1e9;
    for (let i = 0; i < lampLights.length; i++) {
      const d = Math.hypot(lampLights[i].position.x - player.x, lampLights[i].position.z - player.z);
      if (d < bestD) { bestD = d; best = lampLights[i]; }
    }
    const litPhase = S.screen === 'title' || (!inYard && S.levelY < 0.5 && (S.phase === 'lit' || S.phase === 'blackout'));
    for (let i = 0; i < lampLights.length; i++) lampLights[i].visible = false;
    if (litPhase && best && bestD < 11.5) best.visible = true;
  }
  // 2층 푸른 달빛 3개: 빈 2층에 올라갔을 때만
  if (floor2Lights.length) {
    const on2 = !inYard && S.levelY > 0.5;
    for (let i = 0; i < floor2Lights.length; i++) floor2Lights[i].visible = on2;
  }
  // 경비 아저씨 손전등 빔: 불 켜진 구간(대화 중 제외)·정전 충격 순간에 그가 보이고 가까울 때만
  if (guardBeam) guardBeam.visible = S.screen === 'playing' && ((S.phase === 'lit' && !S.guard.talk) || S.phase === 'blackout') && !!(guardRoot && guardRoot.visible) && Math.hypot(S.guard.x - player.x, S.guard.z - player.z) < 26;
  // 점프스케어 전용 라이트: 점프 중에만
  if (jumpLight) jumpLight.visible = S.screen === 'jump';
}

/* ---------------- 개발자 모드 (v1.1.3) ---------------- */
function syncDevButtons() {
  const D = S.dev;
  function setT(el, on, txt) { if (!el) return; el.classList.toggle('on', !!on); el.setAttribute('aria-pressed', String(!!on)); if (txt) el.textContent = txt; }
  setT(dom.setDev, D.on);
  setT(dom.devGod, D.god, D.god ? '무적 ON' : '무적');
  setT(dom.devBright, D.bright, D.bright ? '밝게 ON' : '밝게 보기');
  setT(dom.devInf, D.inf, D.inf ? '무한 ON' : '무한 자원');
  setT(dom.devFreeze, D.frozen, D.frozen ? '괴물 정지됨' : '괴물 정지');
  if (dom.devFloor) dom.devFloor.textContent = S.levelY > 0.5 ? '1층으로' : '2층으로';
  if (dom.devHud) dom.devHud.classList.toggle('hidden', !D.on);
}
function devGiveFlashlight() {
  S.hasFlashlight = true; S.flashlight = true; S.battery = BATTERY_MAX;
  S.flick.mode = 0; S.flick.t = 0; S.flick.next = 1.4;
  if (dropTorch) dropTorch.visible = false;
  S.torchPickPos = null;
}
function devStartBlackout() {
  if (S.screen !== 'playing') return;
  if (S.phase === 'yard') enterSchool();
  if (S.phase !== 'lit') return;
  if (S.dialogOpen) { S.dialogOpen = false; dom.dialog.classList.add('hidden'); }
  S.guard.talked = true; S.guard.talk = false; S.guard.approach = false; S.guard.dir = -1; S.guard.reachedStop = true; S.guard.path = [];
  S.guard.x = GUARD_STOP_X; S.guard.z = GUARD_Z; S.guard.yaw = Math.PI / 2;
  if (guardRoot) { guardRoot.position.set(GUARD_STOP_X, 0, S.guard.z); guardRoot.rotation.y = Math.PI / 2; }
  if (player.z > 21 || Math.abs(player.x - GUARD_STOP_X) > 14 || S.levelY > 0.5) { player.x = 12; player.z = 17; player.yaw = Math.PI / 2; player.pitch = 0; S.levelY = 0; }
  S.blackoutT = 0;
  startBlackout();
}
function devStartHorror() {
  if (S.screen !== 'playing') return;
  if (S.phase === 'yard') enterSchool();
  if (S.phase === 'lit') {
    S.guard.x = GUARD_STOP_X; S.guard.z = GUARD_Z; S.guard.yaw = Math.PI / 2; S.guard.dir = -1;
    S.cutX0 = GUARD_STOP_X; S.cutZ0 = GUARD_Z; S.cutDir = -1;
  }
  if (S.phase !== 'horror') { S.phase = 'blackout_cut'; finishBlackout(); }
  if (player.z > 21 || player.z < 1 || S.levelY > 0.5) { player.x = 30; player.z = 17; player.yaw = -Math.PI / 2; player.pitch = 0; S.levelY = 0; }
  resetStalker();
}
function devToggleFloor() {
  if (S.screen !== 'playing') return;
  if (S.hideId != null) { S.hideId = null; S.hideSpot = null; S.hideSeq = null; if (hideInterior) hideInterior.visible = false; }
  if (S.levelY > 0.5) {
    S.levelY = 0; player.x = 12; player.z = 17; player.yaw = Math.PI / 2; player.pitch = 0;
  } else {
    S.levelY = FLOOR_H; player.x = 20; player.z = 8; player.yaw = Math.PI; player.pitch = 0;
  }
  S.camH = EYE_H;
}
function updateDevHud(dt) {
  S.dev.hudT -= dt;
  if (S.dev.hudT > 0) return;
  S.dev.hudT = 0.35;
  if (!dom.devStat || !renderer) return;
  let lights = 0;
  scene.traverseVisible(function (o) { if (o.isLight) lights++; });
  const info = renderer.info;
  const fps = perfFrameEma > 0 ? Math.round(1000 / perfFrameEma) : 0;
  dom.devStat.textContent = 'FPS ' + fps + ' · DC ' + info.render.calls + ' · ' + (info.render.triangles / 1000).toFixed(1) + 'k△ · ' + lights + 'L';
  if (dom.devFloor) dom.devFloor.textContent = S.levelY > 0.5 ? '1층으로' : '2층으로';
  if (dom.devFreeze) { dom.devFreeze.classList.toggle('on', !!S.dev.frozen); dom.devFreeze.textContent = S.dev.frozen ? '괴물 정지됨' : '괴물 정지'; }
}

/* ---------------- 메인 루프 ---------------- */
let lastT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const rawMs = now - lastT;
  let dt = rawMs / 1000;
  lastT = now;
  if (rawMs > 0 && rawMs < 1000) perfFrameEma += (rawMs - perfFrameEma) * 0.06;
  if (!isFinite(dt) || dt < 0) dt = 0.016;
  if (dt > 0.05) dt = 0.05;
  S.time += dt;

  if (S.introOn) {
    S.introT += dt;
    if (S.introT > 3.3) advanceIntro();
  }
  if (S.screen === 'title') {
    updateTitle(dt);
  } else if (S.screen === 'playing') {
    S.elapsed += dt;
    if (S.toastT > 0) S.toastT -= dt;
    if (S.noteT > 0) { S.noteT -= dt; if (S.noteT <= 0) dom.note.classList.add('off'); }
    if (S.hideId != null) updateHidden(dt); else updatePlayer(dt);
    if (!S.enteredSchool && S.levelY < 0.5 && player.z < 33.3 && Math.abs(player.x - ENTR_X) < ENTR_HX + 0.2) enterSchool();
    updatePhase(dt);
    updateFlashlight(dt);
    updateStalker(dt);
    updateRhythm(dt);
    if (S.screen === 'playing') {
      updateDanger(dt);
      updateInteract();
      updateCamera(dt);
      updateHUD();
    }
  } else if (S.screen === 'jump') {
    updateJump(dt);
  } else if (S.screen === 'paused') {
    setDangerFx(0, false);
  }

  updateWorldFx(dt);
  updateHideDoors(dt);
  updateDoors(dt);
  updateSplashes(dt);
  updateEntranceDoor(dt);
  updateRain(dt);
  animStalker();
  updateZoneCulling();
  updateLightZones();
  if (S.dev.on && S.dev.bright) {   // 개발자 모드: 밝게 보기 — 임시 환경광 UP(어두운 괴물·창문·2층 확인용)
    hemi.intensity = Math.max(hemi.intensity, 1.15);
    if (dirLight) { dirLight.intensity = Math.max(dirLight.intensity, 0.45); dirLight.visible = true; }
  }
  if (S.dev.on) updateDevHud(dt);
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
      S.fullscreen = j.fullscreen !== false;
    }
  } catch (e) {}
  dom.setSens.value = String(S.sens);
}
function saveSettings() {
  try {
    localStorage.setItem('lsh.v1.settings', JSON.stringify({ sens: S.sens, muted: S.muted, lowSpec: S.lowSpec, effects: S.effects, vibrate: S.vibrate, fullscreen: S.fullscreen }));
  } catch (e) {}
}
function syncFullscreenToggle() {
  const el = dom.setFullscreen;
  if (!el) return;
  el.classList.toggle('on', !!S.fullscreen);
  el.textContent = S.fullscreen ? '켜짐' : '꺼짐';
  el.setAttribute('aria-pressed', String(!!S.fullscreen));
}
function applySettings(save) {
  S.sens = clamp(parseFloat(dom.setSens.value) || 1.0, 0.4, 2.2);
  dom.sensVal.textContent = S.sens.toFixed(1) + '×';
  function setTgl(el, on, txt) { el.classList.toggle('on', on); el.textContent = txt || (on ? '켜짐' : '꺼짐'); el.setAttribute('aria-pressed', String(on)); }
  setTgl(dom.setMute, !S.muted); setTgl(dom.setLowSpec, S.lowSpec); setTgl(dom.setEffects, S.effects); setTgl(dom.setVibrate, S.vibrate);
  setTgl(dom.setDev, S.dev.on);
  syncFullscreenToggle();
  syncDevButtons();
  dom.btnMute.textContent = S.muted ? '🔇' : '🔊';
  dom.btnMute.classList.toggle('off2', S.muted);
  A.setMuted(S.muted);
  if (renderer) {
    renderer.setPixelRatio(targetPixelRatio());
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (scene && scene.fog) scene.fog.density = S.phase === 'horror' ? (S.lowSpec ? 0.058 : 0.048) : (S.phase === 'lit' ? (S.lowSpec ? 0.013 : 0.010) : (S.lowSpec ? 0.026 : 0.020));
  }
  dom.fxNoise.style.display = (S.effects && !S.lowSpec) ? '' : 'none';
  dom.fxDark.style.display = S.effects ? '' : 'none';
  if (!S.effects) setDangerFx(0, false);
  fxCache.nOp = -1;
  if (save !== false) saveSettings();
}

function openSettings() {
  S.settingsReturn = (S.screen === 'playing');
  if (S.settingsReturn) {
    S.screen = 'paused';
    S.runToggle = false; input.moveX = 0; input.moveY = 0; resetJoy();
    A.setPaused(true); A.setDrone(0);
    S.danger = 0; S.shake = 0;
    setDangerFx(0, false);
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

/* =====================================================
   전체화면 (화면 탭/클릭 시 자동 진입 · 설정 토글)
   ===================================================== */
function fsElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement || null;
}
function isFullscreen() { return !!fsElement(); }
let fsPending = false, fsReqAt = 0;
function enterFullscreen(force) {
  if (!S.fullscreen || isFullscreen()) return;
  const now = (window.performance && performance.now) ? performance.now() : Date.now();
  if (!force && (fsPending || now - fsReqAt < 600)) return;
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
  if (!req) return;
  fsPending = true; fsReqAt = now;
  try {
    const p = req.call(el);
    if (p && typeof p.then === 'function') {
      p.then(function () { fsPending = false; }, function () { fsPending = false; });
    } else {
      setTimeout(function () { fsPending = false; }, 300);
    }
  } catch (e) { fsPending = false; }
}
function exitFullscreen() {
  if (!isFullscreen()) return;
  const ex = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
  if (!ex) return;
  try {
    const p = ex.call(document);
    if (p && typeof p.then === 'function') p.then(function () { fsPending = false; }, function () { fsPending = false; });
  } catch (e) {}
}
function bindFullscreen() {
  // 사용자 제스처(탭/클릭)에서 전체화면으로 — 버튼·조이스틱 조작을 가로채지 않도록 전파/기본동작을 건드리지 않는다
  function auto(e) {
    if (!S.fullscreen || isFullscreen()) return;
    const t = e && e.target;
    if (t && t.closest && (t.closest('#settingsModal') || t.closest('#logModal') || t.closest('#devHud'))) return;   // 설정/로그/개발자 패널 안의 토글이 직접 처리
    enterFullscreen();
  }
  document.addEventListener('pointerup', auto, { passive: true });
  document.addEventListener('click', auto, { passive: true });
  ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(function (evName) {
    document.addEventListener(evName, function () {
      fsPending = false; fsReqAt = 0;
      // 전체화면 전환으로 모바일 주소창/뷰포트가 바뀌므로 3D 캔버스·HUD 레이아웃을 다시 맞춘다
      try { onResize(); } catch (e) {}
      setTimeout(onResize, 120);
      setTimeout(onResize, 400);
    });
  });
}

function bindInput() {
  const canvas = dom.game;

  // ---- 시점 드래그 (마우스·터치 공용) ----
  canvas.addEventListener('pointerdown', function (e) {
    if (S.screen !== 'playing') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (S.rhythm.active) { rhythmTap(); return; }   // 숨 참기 타이밍: 화면 탭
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
    if (S.screen !== 'playing' || S.hideId != null) return;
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
  bindPress(dom.btnRun, function () { toggleRun(); });                 // 달리기: 토글 (탭 1회 ON / 다시 탭 OFF)
  bindPress(dom.btnCrouch, function () { toggleCrouch(); });           // 웅크리기: 토글 (달리기와 상호 배타)
  bindPress(dom.btnAct, function () { doInteract(); });
  if (dom.btnHold) dom.btnHold.addEventListener('click', function (e) { e.preventDefault(); rhythmTap(); });

  // ---- 상단 HUD 버튼 ----
  dom.btnMute.addEventListener('click', function () { S.muted = !S.muted; applySettings(); if (!S.muted) A.unlock && A.unlock(); });
  dom.btnGear.addEventListener('click', function () { unlockAudio(); openSettings(); });
  dom.btnPause.addEventListener('click', function () { pauseGame(); });

  // ---- 타이틀 ----
  dom.btnStart.addEventListener('click', function () { A.click(); showIntro(); });
  // 오프닝 인트로: 탭/클릭으로 넘기기, 건너뛰기 버튼
  dom.intro.addEventListener('pointerdown', function () { A.click(); advanceIntro(); });
  dom.btnIntroSkip.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
  dom.btnIntroSkip.addEventListener('click', function (e) { e.stopPropagation(); A.click(); endIntro(); });
  // 경비 아저씨 대화창
  if (dom.dialog) {
    dom.dlgChoice1.addEventListener('click', function (e) { e.stopPropagation(); chooseGuardDialog(); });
    dom.dlgChoice2.addEventListener('click', function (e) { e.stopPropagation(); chooseGuardDialog(); });
    dom.dlgOk.addEventListener('click', function (e) { e.stopPropagation(); guardDialogAdvance(); });
  }
  // 단서 쪽지: 탭/클릭으로 닫기
  if (dom.note) {
    dom.note.addEventListener('pointerdown', function (e) { e.stopPropagation(); hideKeyNote(); });
    if (dom.btnNoteClose) dom.btnNoteClose.addEventListener('click', function (e) { e.stopPropagation(); hideKeyNote(); });
  }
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
  if (dom.setFullscreen) dom.setFullscreen.addEventListener('click', function () {
    S.fullscreen = !S.fullscreen; A.click(); applySettings();
    if (S.fullscreen) enterFullscreen(true); else exitFullscreen();
  });

  // ---- 개발자 모드 (v1.1.3) ----
  if (dom.setDev) dom.setDev.addEventListener('click', function (e) { e.stopPropagation(); A.click(); S.dev.on = !S.dev.on; saveSettings(); applySettings(false); });
  if (dom.devToggle) dom.devToggle.addEventListener('click', function (e) {
    e.preventDefault(); e.stopPropagation();
    if (!dom.devPanel) return;
    const open = dom.devPanel.classList.toggle('hidden') === false;
    dom.devToggle.setAttribute('aria-expanded', String(open));
  });
  function bindDevBtn(id, fn) {
    const el = dom[id];
    if (!el) return;
    el.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); A.click(); fn(); syncDevButtons(); });
  }
  bindDevBtn('devGod', function () { S.dev.god = !S.dev.god; });
  bindDevBtn('devBright', function () { S.dev.bright = !S.dev.bright; });
  bindDevBtn('devInf', function () { S.dev.inf = !S.dev.inf; if (S.dev.inf) { S.battery = BATTERY_MAX; S.stamina = STAM_MAX; } });
  bindDevBtn('devFlash', devGiveFlashlight);
  bindDevBtn('devKeys', function () { S.keys = S.keysTotal; });
  bindDevBtn('devBlackout', devStartBlackout);
  bindDevBtn('devHorror', devStartHorror);
  bindDevBtn('devFreeze', function () { S.dev.frozen = !S.dev.frozen; stalker.frozen = S.dev.frozen; if (S.dev.frozen) stalker.path = []; });
  bindDevBtn('devJump', function () { if (S.screen === 'playing') triggerJumpscare(); });
  bindDevBtn('devFloor', devToggleFloor);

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
    if (S.introOn) {
      if (code === 'Enter' || code === 'Space') advanceIntro();
      else if (code === 'Escape') endIntro();
      return;
    }
    if (S.screen === 'playing') {
      if (S.rhythm.active && code === 'Space') { rhythmTap(); return; }
      if (code === 'KeyF') toggleFlash();
      else if (code === 'KeyC' || code === 'ControlLeft' || code === 'ControlRight') toggleCrouch();
      else if (code === 'KeyE' || code === 'Space') doInteract();
      else if (code === 'KeyP' || code === 'Escape') pauseGame();
    } else if (S.screen === 'paused') {
      if (code === 'KeyP' || code === 'Escape' || code === 'Enter') resumeGame();
    } else if (S.screen === 'title') {
      if (code === 'Enter') showIntro();
    } else if (S.screen === 'gameover' || S.screen === 'clear') {
      if (code === 'Enter') startGame();
    }
  });
  window.addEventListener('keyup', function (e) { KB[e.code] = false; });
  window.addEventListener('blur', function () {
    for (const k in KB) KB[k] = false;
    S.runToggle = false; resetJoy(); look.id = null;
    if (S.screen === 'playing') pauseGame();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && S.screen === 'playing') pauseGame();
  });
}

// v1.1.3: 픽셀 비율 상한 — 모바일 고해상도 패널(DPR 2~3)에서도 기본 1.15 · 저사양 0.85로 GPU 픽셀 부하 절감
function targetPixelRatio() { return S.lowSpec ? PIXEL_RATIO_LOW : Math.min(window.devicePixelRatio || 1, PIXEL_RATIO_MAX); }
function onResize() {
  if (!renderer) return;
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(targetPixelRatio());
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
  renderer.setPixelRatio(targetPixelRatio());
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010203);
  scene.fog = new THREE.FogExp2(0x020308, S.lowSpec ? 0.058 : 0.048);

  cam = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.06, 150);
  cam.rotation.order = 'YXZ';
  scene.add(cam);

  // v1.1.3: 야외/실내 구역 그룹 — 안 보이는 쪽은 통째로 그리지 않는다
  yardGroup = new THREE.Group(); yardGroup.name = 'yard';
  indoorGroup = new THREE.Group(); indoorGroup.name = 'indoor';
  extInteriorGroup = new THREE.Group(); extInteriorGroup.name = 'extInterior';   // v1.2.1: 실외에서 보이는 1층 내부 뷰
  extInteriorGroup.add(extDetailGroup = new THREE.Group()); extDetailGroup.name = 'extDetail';
  scene.add(indoorGroup); scene.add(extInteriorGroup); scene.add(yardGroup);

  _dQ = new THREE.Quaternion(); _dE = new THREE.Euler(); _dV = new THREE.Vector3(); _dS = new THREE.Vector3(); _dM = new THREE.Matrix4(); _dP = new THREE.Vector3(); _lampC = new THREE.Color();
  buildTextures();
  buildWorld();
  buildGrid();
  buildStalker();
  buildGuard();
  buildSplashes();
  if (guardTorch) guardTorch.rotation.x = -1.05 - 0.38;
  buildCutCinematic();
  buildTorch();
  buildJumpFace();
  buildItemAssets();
  bindInput();
  bindUIHelpers();
  applySettings(false);
  resetTitleStalker();

  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', function () { setTimeout(onResize, 150); });
  bindFullscreen();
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
  buildRhythmDots();
  // 화면 밖 클릭으로 설정 닫기
  dom.settingsModal.addEventListener('click', function (e) { if (e.target === dom.settingsModal) closeSettings(); });
  // 타이틀 첫 터치에서 오디오 잠금 해제 시도
  dom.titleScreen.addEventListener('pointerdown', function () { unlockAudio(); }, { passive: true });
}

/* =====================================================
   공개 API
   ===================================================== */
// v1.1.3: 성능 계측 — 현재 프레임의 드로우콜/삼각형/프로그램/지오메트리/보이는 라이트 수
function perfInfo() {
  const r = renderer, info = r.info;
  let lights = 0, meshes = 0, instanced = 0;
  scene.traverseVisible(function (o) {
    if (o.isLight) lights++;
    else if (o.isMesh) { meshes++; if (o.isInstancedMesh) instanced++; }
  });
  return {
    version: VERSION,
    drawCalls: info.render.calls, triangles: info.render.triangles,
    lines: info.render.lines, points: info.render.points,
    programs: info.programs ? info.programs.length : 0,
    geometries: info.memory.geometries, textures: info.memory.textures,
    lights: lights, meshes: meshes, instancedMeshes: instanced,
    pixelRatio: +r.getPixelRatio().toFixed(2), buffer: [r.domElement.width, r.domElement.height],
    yardVisible: !!(yardGroup && yardGroup.visible), indoorVisible: !!(indoorGroup && indoorGroup.visible),
    yardFacadeVisible: !!(yardFacadeGroup && yardFacadeGroup.visible),
    extInteriorVisible: !!(extInteriorGroup && extInteriorGroup.visible),
    rainVisible: !!(rainLines && rainLines.visible),
    frameMs: +perfFrameEma.toFixed(2), fps: perfFrameEma > 0 ? +(1000 / perfFrameEma).toFixed(1) : null
  };
}
window.__LSH = {
  perf: perfInfo,
  version: VERSION,
  init: init,
  ready: false,
  debug: {
    state: S, player: player, stalker: stalker, hideSpots: hideSpots, waypoints: WAYPOINTS,
    keys: function () { return items.filter(function (i) { return i.type === 'key'; }).map(function (i) { return { x: i.x, z: i.z, taken: i.taken }; }); },
    batteries: function () { return items.filter(function (i) { return i.type === 'battery'; }).map(function (i) { return { x: i.x, z: i.z, taken: i.taken }; }); },
    notes: function () { return items.filter(function (i) { return i.type === 'note'; }).map(function (i) { return { x: i.x, z: i.z, taken: i.taken, noteIdx: i.noteIdx }; }); },
    puddles: function () { return puddles.map(function (p) { return { x: p.x, z: p.z, rx: p.rx, rz: p.rz, rot: p.rot }; }); },
    puddleAt: puddleAt,
    splashInfo: function () { return { count: S.splashCount, last: S.lastSplash, active: splashPool.filter(function (sp) { return sp.active; }).length, audio: A.splashInfo ? A.splashInfo() : null, noise: S.noise.last }; },
    triggerSplash: function (x, z, run) { triggerPuddleSplash(x, z, !!run, 1.2); },
    clipInfo: function () { return { guard: A.guardScreamInfo ? A.guardScreamInfo() : null, roar: A.roarInfo ? A.roarInfo() : null, slam: A.slamInfo ? A.slamInfo() : null, splash: A.splashInfo ? A.splashInfo() : null }; },
    interactInfo: function () { const it = S.interact; return it ? { type: it.type, label: it.label, act: it.act, ic: it.ic, door: it.door ? it.door.label : null, ready: !!it.ready } : null; },
    doorsInfo: function () { return DOORS.map(function (d) { return { label: d.label, side: d.side, x1: d.x1, x2: d.x2, zc: d.zc, closed: d.closed, angle: +d.angle.toFixed(2), target: +d.target.toFixed(2), off: d.col ? !!d.col.off : null }; }); },
    stairsInfo: function () { return STAIRS.map(function (st) { return { id: st.id, bx: st.bx, tx: st.tx, holeX0: st.holeX0, holeX1: st.holeX1 }; }); },
    isIndoors: isIndoors,
    entryInfo: function () { return { entranceAngle: +S.entranceAngle.toFixed(3), entranceLocked: !!entranceCol, slamAt: +S.entranceSlamAt.toFixed(2), phase: S.phase, doorX: ENTR_X, doorZ: 33.82 }; },
    layout: function () { return { W: W, D: D, YARD_Z: YARD_Z, OUTER_Z: OUTER_Z, ENTR_X: ENTR_X, LOBBY_IN0: LOBBY_IN0, LOBBY_IN1: LOBBY_IN1, gateZ: YARD_Z }; },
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
    freezeStalker: function (on) { stalker.frozen = !!on; stalker.path = []; },
    emitSound: emitSound,
    enterSchool: enterSchool,
    forceHorror: function () {
      if (S.phase === 'yard') enterSchool();
      if (S.phase === 'lit') {
        S.guard.x = GUARD_STOP_X; S.guard.z = GUARD_Z; S.guard.dir = -1; S.guard.talked = true; S.guard.talk = true;
        S.cutX0 = GUARD_STOP_X; S.cutZ0 = GUARD_Z; S.cutDir = -1;
      }
      if (S.phase !== 'horror') { S.phase = 'blackout_cut'; finishBlackout(); }
    },
    guardInfo: function () {
      let beamDir = null;
      if (guardTorch) {
        guardTorch.updateWorldMatrix(true, false);
        const q = new THREE.Quaternion(); guardTorch.getWorldQuaternion(q);
        const v = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
        beamDir = { x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3) };
      }
      return {
        visible: !!(guardRoot && guardRoot.visible), x: +S.guard.x.toFixed(2), z: +S.guard.z.toFixed(2), dir: S.guard.dir,
        yaw: +S.guard.yaw.toFixed(3), talk: !!S.guard.talk, talked: !!S.guard.talked, approach: !!S.guard.approach, dlgStep: S.dlgStep || 0,
        legSwing: guardLegL ? +guardLegL.rotation.x.toFixed(3) : 0,
        headYaw: guardHead ? +guardHead.rotation.y.toFixed(3) : 0,
        rootX: guardRoot ? +guardRoot.position.x.toFixed(2) : null,
        rootZ: guardRoot ? +guardRoot.position.z.toFixed(2) : null,
        rotationZ: guardRoot ? +guardRoot.rotation.z.toFixed(3) : null,
        facing: guardRoot ? { x: +(-Math.sin(guardRoot.rotation.y)).toFixed(3), z: +(-Math.cos(guardRoot.rotation.y)).toFixed(3) } : null,
        armRPitch: guardArmR ? +guardArmR.rotation.x.toFixed(3) : null,
        torchPitch: guardTorch ? +guardTorch.rotation.x.toFixed(3) : null,
        beamDir: beamDir,
        beamVisible: guardBeam ? !!guardBeam.visible : null,
        shock: !!S.guard.shock, reachedStop: !!S.guard.reachedStop, pathLen: S.guard.path ? S.guard.path.length : 0, walking: !!S.guard.walking,
        beamI: guardBeam ? +guardBeam.intensity.toFixed(2) : null
      };
    },
    cutInfo: function () {
      return {
        phase: S.phase, cutT: +S.cutT.toFixed(3), cutDir: S.cutDir, cutX0: +S.cutX0.toFixed(2), cutZ0: +S.cutZ0.toFixed(2),
        grabbed: !!S.cutGrabbed, paused: !!S.cutPause,
        armVisible: !!(cutArmRoot && cutArmRoot.visible),
        armPos: cutArmRoot ? { x: +cutArmRoot.position.x.toFixed(2), y: +cutArmRoot.position.y.toFixed(2), z: +cutArmRoot.position.z.toFixed(2) } : null,
        clawPos: (cutClawWrap && cutArmRoot) ? (function () { cutArmRoot.updateMatrixWorld(true); const v = new THREE.Vector3(); cutClawWrap.getWorldPosition(v); return { x: +v.x.toFixed(2), y: +v.y.toFixed(2), z: +v.z.toFixed(2) }; })() : null,
        clawRotX: cutClawWrap ? +cutClawWrap.rotation.x.toFixed(3) : null,
        voidVisible: !!(cutVoid && cutVoid.visible),
        voidPos: cutVoid ? { x: +cutVoid.position.x.toFixed(2), y: +cutVoid.position.y.toFixed(2), z: +cutVoid.position.z.toFixed(2) } : null,
        glowI: cutGlow ? +cutGlow.intensity.toFixed(2) : 0,
        torchVisible: !!(dropTorch && dropTorch.visible),
        torchPos: dropTorch ? { x: +dropTorch.position.x.toFixed(2), y: +dropTorch.position.y.toFixed(2), z: +dropTorch.position.z.toFixed(2) } : null,
        torchPick: S.torchPickPos,
        guardVisible: !!(guardRoot && guardRoot.visible),
        guardRootX: guardRoot ? +guardRoot.position.x.toFixed(2) : null,
        guardRootY: guardRoot ? +guardRoot.position.y.toFixed(2) : null,
        guardRotZ: guardRoot ? +guardRoot.rotation.z.toFixed(3) : null,
        entranceAngle: +S.entranceAngle.toFixed(2), entranceLocked: !!entranceCol,
        hemiI: hemi ? +hemi.intensity.toFixed(3) : null, dirI: dirLight ? +dirLight.intensity.toFixed(3) : null,
        fog: scene && scene.fog ? +scene.fog.density.toFixed(3) : null, bg: scene ? scene.background.getHexString() : null,
        stalkerVisible: stalker && stalker.model ? stalker.model.visible : null
      };
    },
    setCutPause: function (on) { S.cutPause = !!on; },
    setCutT: function (t) { S.cutT = t; },
    openGuardDialog: openGuardDialog,
    rhythmTap: rhythmTap,
    hideLook: function (yaw, pitch) { player.hideOffYaw = yaw; if (pitch != null) player.hideOffPitch = pitch; },
    setStamina: function (v) { S.stamina = v; },
    giveFlashlight: function () { S.hasFlashlight = true; S.flashlight = true; if (dropTorch) dropTorch.visible = false; },
    sceneRef: function () { return scene; },
    cameraRef: function () { return cam; },
    setFog: function (d) { if (scene && scene.fog) scene.fog.density = d; },
    setBg: function (hex) { scene.background = new THREE.Color(hex); },
    setFogColor: function (hex) { if (scene && scene.fog) scene.fog.color = new THREE.Color(hex); },
    addTestLight: function (x, y, z, i, dist) { const l = new THREE.PointLight(0xffffff, i || 60, dist || 20, 1.2); l.position.set(x, y, z); scene.add(l); return true; },
    forceChase: function () {
      const st = stalker; st.state = 'chase'; st.alertT = 0; st.lostT = 0; st.repathT = 0;
      st.lastKnown = { x: player.x, z: player.z };
    },
    enterHide: function (i) { enterLocker(hideSpots[i || 0]); },
    exitHide: exitLocker,
    forceClear: function () { S.keys = 3; clearGame(); },
    forceGameOver: triggerJumpscare,
    rainInfo: function () {
      if (!rainLines) return null;
      const arr = rainLines.geometry.attributes.position.array;
      const pairs = rainPairs > 0 ? rainPairs : 0;
      let inside = 0, outside = 0, minZ = 1e9, maxZ = -1e9, minX = 1e9, maxX = -1e9;
      for (let i = 0; i < pairs; i++) {
        const x = arr[i * 6] + rainLines.position.x, z = arr[i * 6 + 2] + rainLines.position.z;
        if (x > 0.02 && x < W - 0.02 && z > 0.02 && z < D + 0.02) inside++;   // 건물 안(0..W × 0..D) 빗줄기 수 — 0이어야 함
        if (z >= D + 0.02) outside++;
        if (z < minZ) minZ = z; if (z > maxZ) maxZ = z; if (x < minX) minX = x; if (x > maxX) maxX = x;
      }
      return { visible: rainLines.visible, pairs: pairs, inside: inside, outside: outside, minZ: +minZ.toFixed(2), maxZ: +maxZ.toFixed(2), minX: +minX.toFixed(2), maxX: +maxX.toFixed(2),
        pos: [rainLines.position.x, rainLines.position.y, rainLines.position.z], drawRange: rainLines.geometry.drawRange.count };
    },
    torchInfo: function () {
      const sp = cam.children.find(function (o) { return o.isSpotLight; });
      const pl = cam.children.find(function (o) { return o.isPointLight; });
      return sp ? { intensity: +sp.intensity.toFixed(2), distance: sp.distance, angle: +sp.angle.toFixed(3), penumbra: +sp.penumbra.toFixed(3), decay: +sp.decay.toFixed(3), visible: sp.visible, color: sp.color.getHexString(),
        spill: pl ? { intensity: +pl.intensity.toFixed(2), distance: pl.distance, decay: pl.decay, visible: pl.visible } : null } : null;
    },
    setTorchI: function (v) { TORCH_I = v; },
    setLights: function (h, d) { if (h != null) hemi.intensity = h; if (d != null) dirLight.intensity = d; },
    spotFree: spotFree,
    floorInfo: function () { return { levelY: +S.levelY.toFixed(3), x: +player.x.toFixed(2), z: +player.z.toFixed(2), camY: cam ? +cam.position.y.toFixed(2) : null, floorH: FLOOR_H, stairs: STAIRS, stairWalk: S.stairWalk ? { t: +S.stairWalk.t.toFixed(2), dir: S.stairWalk.dir } : null }; },
    setFloorY: function (y) { S.levelY = y || 0; },
    jumpInfo: function () {
      return {
        screen: S.screen, jumpT: +S.jumpT.toFixed(3), jumpDur: +S.jumpDur.toFixed(3),
        faceVisible: !!(jumpFace && jumpFace.visible), faceZ: jumpFace ? +jumpFace.position.z.toFixed(3) : null,
        faceY: jumpFace ? +jumpFace.position.y.toFixed(3) : null, scale: jumpFace ? +jumpFace.scale.x.toFixed(3) : null,
        lightI: jumpLight ? +jumpLight.intensity.toFixed(2) : 0,
        overHidden: dom.overScreen ? dom.overScreen.classList.contains('hidden') : null
      };
    },
    findPath: findPath,
    segBlockedWall: segBlockedWall,
    viewInfo: function () { return { w: window.innerWidth, h: window.innerHeight, fov: cam.fov, aspect: cam.aspect, dpr: renderer.getPixelRatio() }; },
    zoneInfo: function () {
      return {
        indoors: isIndoors(), outdoor: !isIndoors(), playerZ: +player.z.toFixed(2),
        inYard: yardGroup ? yardGroup.visible : null, yardVisible: yardGroup ? yardGroup.visible : null, indoorVisible: indoorGroup ? indoorGroup.visible : null, yardFacadeVisible: yardFacadeGroup ? yardFacadeGroup.visible : null,
        extInteriorVisible: extInteriorGroup ? extInteriorGroup.visible : null,
        extLobbyLightI: extLobbyLight && extLobbyLight.visible ? +extLobbyLight.intensity.toFixed(2) : 0, extCorridorLightI: extCorridorLight && extCorridorLight.visible ? +extCorridorLight.intensity.toFixed(2) : 0,
        lampLightsOn: lampLights.filter(function (l) { return l.visible; }).length,
        floor2LightsOn: floor2Lights.filter(function (l) { return l.visible; }).length,
        dirVisible: dirLight ? dirLight.visible : null, exitVisible: exitLight ? exitLight.visible : null,
        guardBeamVisible: guardBeam ? guardBeam.visible : null, jumpLightVisible: jumpLight ? jumpLight.visible : null,
        guardStopX: GUARD_STOP_X, guardWalkSpd: GUARD_WALK_SPD, fog: scene && scene.fog ? +scene.fog.density.toFixed(4) : null
      };
    },
    extViewInfo: function () {
      let meshes = 0, inst = 0, dMeshes = 0, dInst = 0;
      if (extInteriorGroup) extInteriorGroup.traverseVisible(function (o) { if (o.isMesh) { meshes++; if (o.isInstancedMesh) inst++; } });
      if (extDetailGroup) extDetailGroup.traverseVisible(function (o) { if (o.isMesh) { dMeshes++; if (o.isInstancedMesh) dInst++; } });
      return {
        visible: extInteriorGroup ? extInteriorGroup.visible : null, detailVisible: extDetailGroup ? extDetailGroup.visible : null,
        meshes: meshes, instanced: inst, detailMeshes: dMeshes, detailInstanced: dInst,
        lobbyLight: extLobbyLight ? +extLobbyLight.intensity.toFixed(2) : null, lobbyLightVisible: extLobbyLight ? extLobbyLight.visible : null,
        corridorLight: extCorridorLight ? +extCorridorLight.intensity.toFixed(2) : null, corridorLightVisible: extCorridorLight ? extCorridorLight.visible : null,
        lampStrip: !!lampStripIM, facadeWin: facadeWinStats
      };
    },
    facadeNodes: function () {
      const names = ['facadeWall', 'facadeFrames', 'facadeSills', 'facadeGlass0', 'facadeGlass1', 'facadeGlass2', 'facadeGlass3', 'facadeGlass4', 'facadeSheen', 'facadeBands', 'facadePilasters', 'facadeRoofRail', 'windowFrames', 'windowGlass', 'lampStrips'];
      const out = {};
      names.forEach(function (nm) {
        const o = scene.getObjectByName(nm);
        if (!o) { out[nm] = null; return; }
        let vis = o.visible; let p = o.parent; while (p) { if (!p.visible) vis = false; p = p.parent; }
        out[nm] = { count: o.isInstancedMesh ? o.count : 1, visible: vis, isInst: !!o.isInstancedMesh };
      });
      return out;
    },
    devStartBlackout: devStartBlackout, devStartHorror: devStartHorror, devToggleFloor: devToggleFloor, devGiveFlashlight: devGiveFlashlight
  }
};

})();
