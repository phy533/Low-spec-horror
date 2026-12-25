/* =====================================================
   저사양 호러 — Web Audio 프로시저럴 사운드 + 전용 MP3 (점프스케어·빗소리·경비 비명·괴물 포효)
   ===================================================== */
window.LSHAudio = (function () {
  let ctx = null, master = null, comp = null;
  let noiseBuf = null;
  let ambientGain = null, droneGain = null;
  let rainGain = null, rainLP = null, rainSrc = null, rainMode = 0;
  let rainMp3Src = null, rainMp3Gain = null, rainMp3LP = null;
  let rainBuf = null, rainLoading = false, rainFailed = false, rainLastUsedMp3 = null, rainPlays = 0;
  const RAIN_URL = 'assets/rain_forest_night.mp3';
  let muted = false, paused = false, playing = false;
  let creepTimer = null;
  let jumpBuf = null, jumpLoading = false, jumpFailed = false, jumpLastUsedMp3 = null, jumpPlays = 0;
  const JUMP_URL = 'assets/monster_jumpscare.mp3';
  const JUMP_FALLBACK_DUR = 2.6;   // MP3 미로드·음소거·디코딩 전 폴백 — 비명 길이(2.60초)와 동일
  /* v1.2.0: 경비 아저씨 비명(2.35초) · 괴물 낚아채기 포효(2.45초) MP3 */
  let guardBuf = null, guardLoading = false, guardFailed = false, guardPlays = 0, guardLastMp3 = null;
  let roarBuf = null, roarLoading = false, roarFailed = false, roarPlays = 0, roarLastMp3 = null;
  const GUARD_URL = 'assets/guard_scream.mp3';
  const ROAR_URL = 'assets/monster_grab_roar.mp3';
  const GUARD_FALLBACK_DUR = 1.55, ROAR_FALLBACK_DUR = 1.45;
  let slamPlays = 0, splashPlays = 0;

  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; return null; }
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 12; comp.ratio.value = 8; comp.attack.value = 0.003; comp.release.value = 0.22;
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.85;
    master.connect(comp); comp.connect(ctx.destination);

    // 흰소음 버퍼 1.6초
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.6), ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    buildAmbient();
    buildDrone();
    buildRain();
    creepLoop();
    preloadJumpscare();
    preloadRain();
    preloadGuard();
    preloadRoar();
    return ctx;
  }

  /* ---------- v1.2.0: 공용 MP3 클립 프리로드(디코딩) ---------- */
  function preloadBuf(url, setBuf, setLoad, setFail) {
    setLoad(true);
    try {
      fetch(url).then(function (res) {
        if (!res || !res.ok) throw new Error('clip fetch ' + (res && res.status) + ' ' + url);
        return res.arrayBuffer();
      }).then(function (ab) {
        return new Promise(function (resolve, reject) {
          let settled = false;
          const ok = function (b) { if (!settled) { settled = true; setBuf(b); } resolve(b); };
          const bad = function (e) { if (!settled) { settled = true; setFail(true); reject(e); } };
          let ret;
          try { ret = ctx.decodeAudioData(ab.slice(0), ok, bad); } catch (e) { bad(e); return; }
          if (ret && typeof ret.then === 'function') ret.then(ok, bad);
        });
      }).catch(function () { setFail(true); }).then(function () { setLoad(false); });
    } catch (e) { setLoad(false); setFail(true); }
  }
  function preloadGuard() {
    if (!ctx || guardBuf || guardLoading) return;
    preloadBuf(GUARD_URL, function (b) { guardBuf = b; }, function (v) { guardLoading = v; }, function (v) { guardFailed = v; });
  }
  function preloadRoar() {
    if (!ctx || roarBuf || roarLoading) return;
    preloadBuf(ROAR_URL, function (b) { roarBuf = b; }, function (v) { roarLoading = v; }, function (v) { roarFailed = v; });
  }
  function clipInfo(buf, loading, failed, plays, lastMp3, url, fallbackDur) {
    return {
      ready: !!buf, loading: loading, failed: failed, plays: plays, lastUsedMp3: lastMp3, src: url,
      duration: (buf && isFinite(buf.duration) && buf.duration > 0) ? +buf.duration.toFixed(2) : fallbackDur
    };
  }
  function guardScreamInfo() { return clipInfo(guardBuf, guardLoading, guardFailed, guardPlays, guardLastMp3, GUARD_URL, GUARD_FALLBACK_DUR); }
  function roarInfo() { return clipInfo(roarBuf, roarLoading, roarFailed, roarPlays, roarLastMp3, ROAR_URL, ROAR_FALLBACK_DUR); }
  function slamInfo() { return { plays: slamPlays }; }
  function splashInfo() { return { plays: splashPlays }; }
  function playClip(buf, gain) {
    const src = ctx.createBufferSource(); src.buffer = buf;
    const g = ctx.createGain(); g.gain.value = gain;
    src.connect(g); g.connect(master); src.start(0);
  }
  /* 경비 아저씨 비명 MP3 — 미로드·음소거·디코딩 전엔 프로시저럴 폴백 */
  function guardScream() {
    const dur = (guardBuf && isFinite(guardBuf.duration) && guardBuf.duration > 0) ? guardBuf.duration : GUARD_FALLBACK_DUR;
    if (!ctx || muted) return dur;
    if (guardBuf) {
      try { playClip(guardBuf, 1.15); guardLastMp3 = true; guardPlays++; return dur; } catch (e) {}
    }
    guardLastMp3 = false;
    scream(); drag();
    return dur;
  }
  /* 괴물 낚아채기 포효 MP3 — 갈고리 팔이 뻗어 나올 때 */
  function grabRoar() {
    const dur = (roarBuf && isFinite(roarBuf.duration) && roarBuf.duration > 0) ? roarBuf.duration : ROAR_FALLBACK_DUR;
    if (!ctx || muted) return dur;
    if (roarBuf) {
      try { playClip(roarBuf, 1.2); roarLastMp3 = true; roarPlays++; return dur; } catch (e) {}
    }
    roarLastMp3 = false;
    noise({ dur: 0.8, gain: 0.55, f0: 260, f1: 90, Q: 0.8, type: 'lowpass', attack: 0.02 });
    tone({ type: 'sawtooth', f0: 120, f1: 42, dur: 1.0, gain: 0.42, lp: 520, q: 2 });
    noise({ dur: 0.5, gain: 0.2, f0: 1500, f1: 420, Q: 1.4, type: 'bandpass', t: 0.05 });
    return dur;
  }
  /* v1.2.0: 중앙 정문 철문 쾅 닫힘 + 철컥 잠김 (금속성) */
  function doorSlam() {
    slamPlays++;
    if (!ctx || muted) return;
    noise({ dur: 0.26, gain: 0.8, f0: 240, f1: 60, Q: 0.7, type: 'lowpass', attack: 0.002 });
    noise({ dur: 0.14, gain: 0.5, f0: 2400, f1: 900, Q: 1.1, type: 'bandpass', attack: 0.002 });
    tone({ type: 'square', f0: 170, f1: 36, dur: 0.45, gain: 0.5 });
    tone({ type: 'triangle', f0: 92, f1: 40, dur: 0.75, gain: 0.52, t: 0.02 });
    tone({ type: 'sine', f0: 58, f1: 30, dur: 0.85, gain: 0.5, t: 0.06 });
    noise({ dur: 0.09, gain: 0.24, f0: 3200, Q: 2.4, t: 0.2 });
    tone({ type: 'square', f0: 1450, f1: 880, dur: 0.035, gain: 0.12, t: 0.21 });
    noise({ dur: 0.12, gain: 0.18, f0: 1800, Q: 1.6, t: 0.34 });
  }
  /* v1.2.0: 운동장 웅덩이 첨벙 — 절차 합성 (걷기 0.62배 / 달리기 1.0배) */
  function splash(run) {
    splashPlays++;
    if (!ctx || muted) return;
    const s = run ? 1.0 : 0.62;
    noise({ dur: 0.2, gain: 0.3 * s, f0: 760, f1: 2800, Q: 0.85, type: 'bandpass', attack: 0.004 });
    noise({ dur: 0.34, gain: 0.14 * s, f0: 2200, f1: 520, Q: 1.1, type: 'bandpass', t: 0.02 });
    noise({ dur: 0.4, gain: 0.12 * s, f0: 520, f1: 150, Q: 0.8, type: 'lowpass', t: 0.03 });
    tone({ type: 'sine', f0: 420 + Math.random() * 120, f1: 980, dur: 0.07, gain: 0.07 * s, t: 0.02 });
    tone({ type: 'sine', f0: 560 + Math.random() * 160, f1: 1250, dur: 0.06, gain: 0.055 * s, t: 0.1 });
    tone({ type: 'sine', f0: 500 + Math.random() * 140, f1: 1100, dur: 0.05, gain: 0.045 * s, t: 0.17 });
  }

  /* ---------- 전용 괴물 점프스케어 비명 MP3 프리로드(디코딩) ---------- */
  function preloadJumpscare() {
    if (!ctx || jumpBuf || jumpLoading) return;
    jumpLoading = true;
    try {
      fetch(JUMP_URL).then(function (res) {
        if (!res || !res.ok) throw new Error('jumpscare fetch ' + (res && res.status));
        return res.arrayBuffer();
      }).then(function (ab) {
        return new Promise(function (resolve, reject) {
          let settled = false;
          const ok = function (b) { if (!settled) { settled = true; jumpBuf = b; } resolve(b); };
          const bad = function (e) { if (!settled) { settled = true; jumpFailed = true; reject(e); } };
          let ret;
          try { ret = ctx.decodeAudioData(ab.slice(0), ok, bad); } catch (e) { bad(e); return; }
          if (ret && typeof ret.then === 'function') ret.then(ok, bad);
        });
      }).catch(function () { jumpFailed = true; }).then(function () { jumpLoading = false; });
    } catch (e) { jumpLoading = false; jumpFailed = true; }
  }
  function jumpDuration() {
    return (jumpBuf && isFinite(jumpBuf.duration) && jumpBuf.duration > 0) ? jumpBuf.duration : JUMP_FALLBACK_DUR;
  }
  function jumpscareInfo() {
    return { ready: !!jumpBuf, loading: jumpLoading, failed: jumpFailed, lastUsedMp3: jumpLastUsedMp3, plays: jumpPlays, src: JUMP_URL, duration: jumpDuration() };
  }

  /* ---------- 밤 숲 스테레오 빗소리 MP3 프리로드(디코딩) — 프로시저럴 빗소리 대체 ---------- */
  function preloadRain() {
    if (!ctx || rainBuf || rainLoading) return;
    rainLoading = true;
    try {
      fetch(RAIN_URL).then(function (res) {
        if (!res || !res.ok) throw new Error('rain fetch ' + (res && res.status));
        return res.arrayBuffer();
      }).then(function (ab) {
        return new Promise(function (resolve, reject) {
          let settled = false;
          const ok = function (b) { if (!settled) { settled = true; rainBuf = b; } resolve(b); };
          const bad = function (e) { if (!settled) { settled = true; rainFailed = true; reject(e); } };
          let ret;
          try { ret = ctx.decodeAudioData(ab.slice(0), ok, bad); } catch (e) { bad(e); return; }
          if (ret && typeof ret.then === 'function') ret.then(ok, bad);
        });
      }).then(function () { applyRain(); }).catch(function () { rainFailed = true; }).then(function () { rainLoading = false; });
    } catch (e) { rainLoading = false; rainFailed = true; }
  }
  function rainInfo() {
    return {
      ready: !!rainBuf, loading: rainLoading, failed: rainFailed, src: RAIN_URL, mode: rainMode,
      usingMp3: !!rainMp3Src && !muted, lastUsedMp3: rainLastUsedMp3, plays: rainPlays,
      duration: rainBuf ? +rainBuf.duration.toFixed(2) : null,
      gain: rainMp3Gain ? +rainMp3Gain.gain.value.toFixed(3) : null,
      lp: rainMp3LP ? Math.round(rainMp3LP.frequency.value) : null
    };
  }

  /* ---------- 비 소리 (야외 또렷 / 실내 먹먹) — MP3 루프 우선, 미로드 시 프로시저럴 폴백 ---------- */
  function buildRain() {
    rainGain = ctx.createGain(); rainGain.gain.value = 0.0001;
    rainGain.connect(master);
    rainLP = ctx.createBiquadFilter(); rainLP.type = 'lowpass'; rainLP.frequency.value = 2200; rainLP.Q.value = 0.5;
    rainLP.connect(rainGain);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 520; hp.Q.value = 0.4;
    hp.connect(rainLP);
    rainSrc = ctx.createBufferSource(); rainSrc.buffer = noiseBuf; rainSrc.loop = true; rainSrc.playbackRate.value = 0.85;
    rainSrc.connect(hp); rainSrc.start();
    // 빗방울이 세차게 쏟아지는 듯한 아주 느린 맥동
    const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.21;
    const lg = ctx.createGain(); lg.gain.value = 0.018;
    lfo.connect(lg); lg.connect(rainGain.gain); lfo.start();
    // 밤 숲 스테레오 빗소리 MP3 전용 버스 (준비되면 프로시저럴 빗소리를 대체)
    rainMp3Gain = ctx.createGain(); rainMp3Gain.gain.value = 0.0001; rainMp3Gain.connect(master);
    rainMp3LP = ctx.createBiquadFilter(); rainMp3LP.type = 'lowpass'; rainMp3LP.frequency.value = 18000; rainMp3LP.Q.value = 0.4;
    rainMp3LP.connect(rainMp3Gain);
  }
  function startRainMp3() {
    if (!ctx || !rainBuf || rainMp3Src || muted || rainMode === 0) return false;
    try {
      rainMp3Src = ctx.createBufferSource();
      rainMp3Src.buffer = rainBuf; rainMp3Src.loop = true;
      rainMp3Src.connect(rainMp3LP);
      rainMp3Src.start(0);
      rainLastUsedMp3 = true; rainPlays++;
      return true;
    } catch (e) { rainMp3Src = null; return false; }
  }
  function stopRainMp3() {
    if (!rainMp3Src) return;
    try { rainMp3Src.stop(); } catch (e) {}
    try { rainMp3Src.disconnect(); } catch (e) {}
    rainMp3Src = null;
  }
  function applyRain() {
    if (!ctx || !rainGain) return;
    const t = nw();
    if (muted) {   // 음소거 시 빗소리 무재생
      stopRainMp3();
      rainGain.gain.setTargetAtTime(0.0001, t, 0.1);
      if (rainMp3Gain) rainMp3Gain.gain.setTargetAtTime(0.0001, t, 0.1);
      return;
    }
    if (rainBuf) {
      // MP3 빗소리 루프: 야외(1)는 또렷하게, 실내(2)는 로우패스 + 볼륨 다운
      rainGain.gain.setTargetAtTime(0.0001, t, 0.2);
      if (rainMode === 0) stopRainMp3(); else startRainMp3();
      const g = rainMode === 1 ? 0.62 : rainMode === 2 ? 0.24 : 0.0001;
      const f = rainMode === 1 ? 18000 : rainMode === 2 ? 620 : 900;
      rainMp3Gain.gain.setTargetAtTime(g, t, rainMode === 0 ? 0.25 : 0.55);
      rainMp3LP.frequency.setTargetAtTime(f, t, 0.45);
      return;
    }
    // MP3 미로드 폴백: 기존 프로시저럴 빗소리
    stopRainMp3();
    const g = rainMode === 1 ? 0.17 : rainMode === 2 ? 0.055 : 0.0001;
    const f = rainMode === 1 ? 2300 : 400;
    rainGain.gain.setTargetAtTime(g, t, rainMode === 0 ? 0.25 : 0.7);
    rainLP.frequency.setTargetAtTime(f, t, 0.55);
  }
  function setRain(mode) {
    if (mode === rainMode) return;
    rainMode = mode;
    applyRain();
  }
  function thunder() {
    if (!ctx || muted) return;
    noise({ dur: 1.9, gain: 0.2, f0: 120, f1: 44, Q: 0.7, type: 'lowpass', attack: 0.06, rate: 0.5 });
    noise({ dur: 0.5, gain: 0.05, f0: 340, Q: 0.5, type: 'lowpass', attack: 0.02 });
  }
  // 차단기 떨어지는 소리: 뚝—
  function breaker() {
    if (!ctx || muted) return;
    noise({ dur: 0.08, gain: 0.5, f0: 1900, Q: 0.8, type: 'highpass', attack: 0.002 });
    tone({ type: 'square', f0: 150, f1: 46, dur: 0.18, gain: 0.45 });
    noise({ dur: 0.5, gain: 0.16, f0: 320, f1: 85, Q: 0.8, type: 'lowpass', t: 0.02 });
    tone({ type: 'sine', f0: 60, f1: 30, dur: 0.7, gain: 0.55, t: 0.03 });
  }
  // 경비 아저씨의 짧은 비명
  function scream() {
    if (!ctx || muted) return;
    tone({ type: 'sawtooth', f0: 540, f1: 280, dur: 0.36, gain: 0.2, lp: 1800, q: 2, attack: 0.02 });
    tone({ type: 'sawtooth', f0: 700, f1: 340, dur: 0.3, gain: 0.12, lp: 2000, q: 2, t: 0.02, attack: 0.02 });
    noise({ dur: 0.3, gain: 0.12, f0: 1400, f1: 650, Q: 1.6, type: 'bandpass', attack: 0.02 });
  }
  // 바닥을 긁으며 질질 끌려가는 소리
  function drag() {
    if (!ctx || muted) return;
    noise({ dur: 0.75, gain: 0.16, f0: 240, f1: 130, Q: 1.1, type: 'bandpass', attack: 0.05 });
    noise({ dur: 0.6, gain: 0.13, f0: 200, f1: 120, Q: 1.2, type: 'bandpass', t: 0.85, attack: 0.05 });
    noise({ dur: 0.5, gain: 0.08, f0: 160, f1: 95, Q: 1.0, type: 'lowpass', t: 1.55, attack: 0.08 });
    tone({ type: 'sine', f0: 62, f1: 40, dur: 0.5, gain: 0.18, t: 0.1 });
    tone({ type: 'sine', f0: 58, f1: 38, dur: 0.45, gain: 0.14, t: 1.0 });
  }

  function nw() { return ctx.currentTime; }

  function buildAmbient() {
    ambientGain = ctx.createGain();
    ambientGain.gain.value = 0.55;
    ambientGain.connect(master);

    // 낮게 깔리는 복도 공기 소리
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 96; lp.Q.value = 0.6;
    const g = ctx.createGain(); g.gain.value = 0.22;
    src.connect(lp); lp.connect(g); g.connect(ambientGain);
    src.start();

    // 아주 낮은 배음 두 개 (미세한 맥동)
    [48.5, 52.3].forEach(function (f, i) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const og = ctx.createGain(); og.gain.value = i === 0 ? 0.055 : 0.04;
      o.connect(og); og.connect(ambientGain); o.start();
    });

    // 아주 느린 숨쉬는 듯한 LFO
    const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.07;
    const lg = ctx.createGain(); lg.gain.value = 0.12;
    lfo.connect(lg); lg.connect(ambientGain.gain); lfo.start();
  }

  function buildDrone() {
    droneGain = ctx.createGain();
    droneGain.gain.value = 0.0001;
    droneGain.connect(master);

    const sum = ctx.createGain(); sum.gain.value = 0.5;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 330; lp.Q.value = 1.2;
    sum.connect(lp); lp.connect(droneGain);

    [[55.0, 'sawtooth', 0.24], [58.6, 'sawtooth', 0.2], [110.4, 'triangle', 0.16], [164.8, 'sawtooth', 0.06]].forEach(function (a) {
      const o = ctx.createOscillator(); o.type = a[1]; o.frequency.value = a[0];
      const g = ctx.createGain(); g.gain.value = a[2];
      o.connect(g); g.connect(sum); o.start();
    });

    // 불규칙한 떨림
    const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 5.1;
    const lg = ctx.createGain(); lg.gain.value = 0.16;
    const trem = ctx.createGain(); trem.gain.value = 0.84;
    lfo.connect(lg); lg.connect(trem.gain); lfo.start();

    droneGain.disconnect();
    droneGain.connect(master);
    // 경로: lp -> trem -> droneGain 으로 재연결
    lp.disconnect();
    lp.connect(trem);
    trem.connect(droneGain);
  }

  /* ---------- 기본 합성 헬퍼 ---------- */
  function tone(o) {
    if (!ctx || muted) return;
    const t0 = nw() + (o.t || 0);
    const dur = o.dur || 0.2;
    const osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(1, o.f0), t0);
    if (o.f1 != null && o.f1 !== o.f0) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f1), t0 + dur);
    const g = ctx.createGain();
    const peak = Math.max(0.0002, o.gain == null ? 0.2 : o.gain);
    const atk = o.attack == null ? 0.006 : o.attack;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + Math.min(atk, dur * 0.5));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = osc;
    if (o.lp) {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || 0.7;
      osc.connect(f); node = f;
    }
    node.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.04);
  }

  function noise(o) {
    if (!ctx || muted) return;
    const t0 = nw() + (o.t || 0);
    const dur = o.dur || 0.1;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    src.playbackRate.value = o.rate || 1;
    const f = ctx.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.f0 || 1000, t0);
    if (o.f1 != null) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t0 + dur);
    f.Q.value = o.Q == null ? 1 : o.Q;
    const g = ctx.createGain();
    const peak = Math.max(0.0002, o.gain == null ? 0.2 : o.gain);
    const atk = o.attack == null ? 0.003 : o.attack;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + Math.min(atk, dur * 0.5));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0, Math.random() * 1.2); src.stop(t0 + dur + 0.04);
  }

  /* ---------- 공개 사운드 ---------- */
  function resume() { if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} } }
  function setMuted(m) {
    muted = !!m;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.85, nw(), 0.04);
    if (ctx && rainGain) applyRain();
  }
  function isMuted() { return muted; }
  function setPaused(p) {
    paused = !!p;
    if (!ctx) return;
    if (ambientGain) ambientGain.gain.setTargetAtTime(paused ? 0.06 : 0.55, nw(), 0.12);
    if (paused) setDrone(0);
  }
  function setPlaying(p) { playing = !!p; if (!p) setDrone(0); }

  function setDrone(level) {
    if (!ctx || !droneGain) return;
    const v = Math.max(0.0001, level * 0.30);
    droneGain.gain.setTargetAtTime(v, nw(), 0.25);
  }

  function click() { tone({ type: 'square', f0: 1250, f1: 880, dur: 0.022, gain: 0.10 }); noise({ dur: 0.018, gain: 0.16, f0: 2400, Q: 0.8 }); }

  function footstep(run, quiet) {
    if (!ctx || muted) return;
    const r = 0.9 + Math.random() * 0.25;
    // 웅크려 걷기(quiet): 거의 들리지 않을 만큼 아주 작은 발소리
    noise({ dur: 0.07, gain: quiet ? 0.03 : (run ? 0.26 : 0.11), f0: (run ? 900 : quiet ? 470 : 640) * r, Q: 0.9 });
    tone({ type: 'sine', f0: (quiet ? 68 : 86) * r, f1: 52, dur: 0.055, gain: quiet ? 0.024 : (run ? 0.26 : 0.11) });
  }

  function heartbeat(strength) {
    if (!ctx || muted || strength <= 0.03) return;
    const s = Math.min(1, strength);
    tone({ type: 'sine', f0: 56, f1: 40, dur: 0.15, gain: 0.55 * s, attack: 0.01 });
    tone({ type: 'sine', f0: 48, f1: 34, dur: 0.14, gain: 0.4 * s, attack: 0.01, t: 0.17 });
  }

  function stalkerStep(strength) {
    if (!ctx || muted) return;
    const s = Math.min(1, strength);
    tone({ type: 'sine', f0: 64, f1: 40, dur: 0.11, gain: 0.34 * s });
    noise({ dur: 0.07, gain: 0.16 * s, f0: 180, Q: 0.6, type: 'lowpass' });
  }

  function flashlight() {
    tone({ type: 'square', f0: 1400, f1: 900, dur: 0.02, gain: 0.09 });
    noise({ dur: 0.016, gain: 0.2, f0: 2600, Q: 0.7, type: 'highpass' });
  }

  function key() {
    tone({ type: 'sine', f0: 880, dur: 0.24, gain: 0.16 });
    tone({ type: 'sine', f0: 1174.7, dur: 0.24, gain: 0.15, t: 0.075 });
    tone({ type: 'sine', f0: 1568, dur: 0.32, gain: 0.14, t: 0.15 });
    tone({ type: 'triangle', f0: 2349.3, dur: 0.28, gain: 0.05, t: 0.2 });
  }

  function battery() {
    tone({ type: 'triangle', f0: 470, f1: 780, dur: 0.14, gain: 0.16 });
    tone({ type: 'sine', f0: 950, dur: 0.09, gain: 0.09, t: 0.13 });
  }

  function locker(soft) {
    const s = soft ? 0.4 : 1;   // soft: 조용히 닫힐 때
    noise({ dur: 0.14, gain: 0.16 * s, f0: 320, Q: 2.4 });
    tone({ type: 'sawtooth', f0: soft ? 165 : 215, f1: 118, dur: 0.4, gain: 0.09 * s, lp: 900, q: 3 });
    noise({ dur: 0.22, gain: 0.07 * s, f0: 780, f1: 520, Q: 4, t: 0.06 });
  }

  function locked() {
    tone({ type: 'triangle', f0: 125, f1: 66, dur: 0.17, gain: 0.3 });
    noise({ dur: 0.09, gain: 0.24, f0: 230, Q: 1.4 });
    tone({ type: 'triangle', f0: 110, f1: 60, dur: 0.15, gain: 0.2, t: 0.13 });
    noise({ dur: 0.07, gain: 0.16, f0: 190, Q: 1.2, t: 0.12 });
  }

  function exitOpen() {
    tone({ type: 'sawtooth', f0: 190, f1: 82, dur: 0.75, gain: 0.11, lp: 800, q: 3 });
    noise({ dur: 0.6, gain: 0.13, f0: 520, f1: 260, Q: 2 });
    tone({ type: 'triangle', f0: 66, f1: 40, dur: 0.5, gain: 0.3, t: 0.55 });
  }

  function chime() {
    [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
      tone({ type: 'sine', f0: f, dur: 0.55, gain: 0.15, t: i * 0.11 });
    });
    tone({ type: 'triangle', f0: 261.6, dur: 1.3, gain: 0.07, attack: 0.08 });
    tone({ type: 'triangle', f0: 392, dur: 1.2, gain: 0.05, attack: 0.1, t: 0.05 });
  }

  function sting() {
    noise({ dur: 0.45, gain: 0.22, f0: 280, f1: 2600, Q: 1.6, type: 'bandpass' });
    tone({ type: 'sawtooth', f0: 72, f1: 48, dur: 0.9, gain: 0.32, lp: 420, q: 1.4 });
    tone({ type: 'sine', f0: 1500, f1: 430, dur: 0.42, gain: 0.09 });
    tone({ type: 'sine', f0: 46, f1: 34, dur: 0.85, gain: 0.4, attack: 0.02 });
  }

  function jumpscare() {
    const dur = jumpDuration();
    if (!ctx || muted) return dur;
    // 전용 괴물 비명 MP3가 준비됐으면 최대 임팩트 볼륨으로 재생
    if (jumpBuf) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = jumpBuf;
        const g = ctx.createGain();
        g.gain.value = 1.25;          // 최대 임팩트 볼륨
        src.connect(g); g.connect(master);
        src.start(0);
        jumpLastUsedMp3 = true;
        jumpPlays++;
        return dur;
      } catch (e) {}
    }
    // 폴백: 아직 디코딩 전이거나 재생 실패 시 프로시저럴 비명
    jumpLastUsedMp3 = false;
    noise({ dur: 0.7, gain: 0.7, f0: 3400, Q: 0.7, type: 'lowpass', attack: 0.004 });
    noise({ dur: 0.4, gain: 0.35, f0: 1600, f1: 300, Q: 1.5, type: 'bandpass' });
    tone({ type: 'sawtooth', f0: 1300, f1: 62, dur: 0.62, gain: 0.42 });
    tone({ type: 'sawtooth', f0: 1372, f1: 68, dur: 0.62, gain: 0.34 });
    tone({ type: 'square', f0: 320, f1: 180, dur: 0.35, gain: 0.14 });
    tone({ type: 'sine', f0: 52, f1: 30, dur: 0.95, gain: 0.75, attack: 0.008 });
    return dur;
  }

  /* ---------- 먼 곳의 불규칙한 소리 ---------- */
  function playCreep() {
    if (!ctx || muted) return;
    const r = Math.random();
    if (r < 0.36) {
      // 멀리서 문 끼익
      tone({ type: 'sawtooth', f0: 128 + Math.random() * 26, f1: 88, dur: 0.8, gain: 0.045, lp: 520, q: 5, attack: 0.12 });
      noise({ dur: 0.7, gain: 0.025, f0: 430, Q: 6, attack: 0.15 });
    } else if (r < 0.7) {
      // 어딘가의 발소리/노크
      tone({ type: 'triangle', f0: 96, f1: 58, dur: 0.13, gain: 0.11 });
      tone({ type: 'triangle', f0: 90, f1: 54, dur: 0.12, gain: 0.07, t: 0.24 });
    } else {
      // 속삭이는 듯한 바람
      noise({ dur: 1.1, gain: 0.045, f0: 1500, f1: 820, Q: 3.2, attack: 0.35 });
    }
  }

  function creepLoop() {
    if (creepTimer) clearTimeout(creepTimer);
    creepTimer = setTimeout(function () {
      if (ctx && !muted && !paused && ctx.state === 'running') playCreep();
      creepLoop();
    }, 6500 + Math.random() * 11000);
  }

  return {
    init: init, resume: resume, setMuted: setMuted, isMuted: isMuted,
    setPaused: setPaused, setPlaying: setPlaying, setDrone: setDrone,
    click: click, footstep: footstep, heartbeat: heartbeat, stalkerStep: stalkerStep,
    flashlight: flashlight, key: key, battery: battery, locker: locker, locked: locked,
    exitOpen: exitOpen, chime: chime, sting: sting, jumpscare: jumpscare,
    preloadJumpscare: preloadJumpscare, jumpscareInfo: jumpscareInfo, jumpDuration: jumpDuration,
    preloadRain: preloadRain, rainInfo: rainInfo,
    setRain: setRain, thunder: thunder, breaker: breaker, scream: scream, drag: drag,
    preloadGuard: preloadGuard, preloadRoar: preloadRoar, guardScream: guardScream, grabRoar: grabRoar,
    guardScreamInfo: guardScreamInfo, roarInfo: roarInfo, doorSlam: doorSlam, splash: splash,
    slamInfo: slamInfo, splashInfo: splashInfo
  };
})();
