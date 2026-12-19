/* ── 보컬 코치: 소리 — 마이크 · 반주(MR) · 악보 음 · 딸깍 · 지연 맞추기 · 녹음 ──
   · 소리 시각은 모두 AudioContext 시계 하나로 잡는다(반주 시작 · 딸깍 · 녹음 첫 샘플). 곡 시각(ms, 1마디 첫 박 = 0) ↔ 시계: songToCtx.
   · 마이크는 가공 없이(echoCancellation · noiseSuppression · autoGainControl 끔) — 음 높이 · 크기를 그대로 재려고. 그래서 헤드폰을 권한다.
   · 녹음은 AudioWorklet(안 되면 ScriptProcessor)로 원음을 모은다. 녹음 안 시각 = (그 소리가 난 시계 − 첫 샘플 시계) + 지연(pref.latencyMs — 한 번 맞춤).
   · 부를 때마다 window 에 「vc:schedule」(부를 음의 시계 시각)을 낸다 — 시험(tests/vc)의 가짜 마이크가 이것을 듣고 노래한다. 지연 맞추기는 「vc:calib」.
   · 음 높이 찾기 pitchy 4.1.0 — jsDelivr 고정판(설계의 「버전 고정」). */
window.VA = (() => {
  const PITCHY = "https://cdn.jsdelivr.net/npm/pitchy@4.1.0/+esm";
  let C = null, MIC = null, RUN = null, WORKLET = null;
  const BUF = new Map();
  const ctx = () => { if (!C) C = new (window.AudioContext || window.webkitAudioContext)(); if (C.state === "suspended") C.resume(); return C; };
  const busy = () => !!(RUN && !RUN.done);
  let det = null;
  async function detector(){
    if (det) return det;
    const m = await import(PITCHY);
    const D = m.PitchDetector.forFloat32Array(VCA.LIM.win); D.minVolumeDecibels = -60;
    const L = m.PitchDetector.forFloat32Array(2048); L.minVolumeDecibels = -55;
    det = { batch: (f, sr) => D.findPitch(f, sr), live: (f, sr) => L.findPitch(f, sr) };
    return det;
  }
  function releaseMic(){
    if (MIC) MIC.getTracks().forEach(t => t.stop());
    MIC = null;
  }
  window.addEventListener("pagehide", () => stopAll());
  async function mic(){
    if (MIC && MIC.getAudioTracks().some(t => t.readyState === "live")) return MIC;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("이 브라우저는 마이크를 못 써요");
    try { MIC = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }); }
    catch (e) { throw new Error(e && e.name === "NotAllowedError" ? "마이크 허락이 꺼져 있어요 — 브라우저 주소창 왼쪽에서 마이크를 허락해 주세요" : "마이크를 못 열었어요 (" + (e && e.name || e) + ")"); }
    return MIC;
  }
  /* 녹음기 — 덩어리마다 {t 시계 시각, d 샘플} */
  async function recorder(src, onChunk){
    const c = ctx();
    if (c.audioWorklet && window.AudioWorkletNode) {
      if (!WORKLET) WORKLET = c.audioWorklet.addModule(URL.createObjectURL(new Blob(["class VcRec extends AudioWorkletProcessor{process(i){const c=i[0]&&i[0][0];if(c)this.port.postMessage({t:currentTime,d:c.slice(0)});return true}}registerProcessor('vc-rec',VcRec)"], { type: "text/javascript" })));
      try { await WORKLET; const n = new AudioWorkletNode(c, "vc-rec"); n.port.onmessage = e => onChunk(e.data.t, e.data.d); src.connect(n); return () => { try { src.disconnect(n); n.port.onmessage = null; } catch (e) {} }; }
      catch (e) { WORKLET = null; }
    }
    const n = c.createScriptProcessor(2048, 1, 1), z = c.createGain(); z.gain.value = 0;
    n.onaudioprocess = e => onChunk(e.playbackTime, new Float32Array(e.inputBuffer.getChannelData(0)));
    src.connect(n); n.connect(z); z.connect(c.destination);
    return () => { try { src.disconnect(n); n.disconnect(); } catch (e) {} };
  }
  const join = chunks => { const n = chunks.reduce((s, c) => s + c.d.length, 0), x = new Float32Array(n); let o = 0; chunks.forEach(c => { x.set(c.d, o); o += c.d.length; }); return x; };
  async function buffer(key){
    if (BUF.has(key)) return BUF.get(key);
    const blob = await VDB.get(key); if (!blob) return null;
    const ab = await blob.arrayBuffer(), b = await ctx().decodeAudioData(ab);
    BUF.set(key, b); return b;
  }
  const forget = key => BUF.delete(key);
  /* 딸깍 · 악보 음 — 짧은 소리 하나 */
  function blip(at, hz, dur, vol, type, out){
    const c = ctx(), o = c.createOscillator(), g = c.createGain();
    o.type = type || "square"; o.frequency.value = hz; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.005); g.gain.setValueAtTime(vol, at + Math.max(0.006, dur - 0.03)); g.gain.linearRampToValueAtTime(0, at + dur);
    o.connect(g); g.connect(out || c.destination); o.start(at); o.stop(at + dur + 0.02); return o;
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  /* 한 번 부르기. o = {song, tl, span(VCSONG.span), mode "mr"|"guide"|"none", guide 악보 음 같이, latencyMs, onFrame(state), measure 딸깍 박 수}
     → {samples, sr, rec0, songToRec(ms), stopMs(곡 시각 — 끝까지면 span.endMs), stopped} */
  async function run(o){
    const c = ctx(); if (c.state !== "running") await c.resume();
    const stream = await mic(), src = c.createMediaStreamSource(stream);
    const s = o.song, tl = o.tl, sp = o.span, S0 = sp.startMs, END = sp.endMs;
    const occ0 = tl.occ.find(x => x.startMs <= S0 && S0 < x.startMs + x.lenMs) || tl.occ[0];
    const q = 60000 / (occ0 ? occ0.bpm : s.bpm || 80), beats = occ0 ? Math.round(occ0.beats) : 4;
    const mr = o.mode === "mr" ? await buffer("mr:" + s.id) : null;
    const countMs = mr ? 0 : (sp.anchorMs - S0 >= q * beats - 1 ? 0 : beats * q);   /* 반주 없을 때만 — 앞 여유가 1마디 넘으면 그 박이 딸깍 */
    const T = c.currentTime + 0.4 + countMs / 1000, songToCtx = ms => T + (ms - S0) / 1000;
    const nodes = [], chunks = [], R = RUN = { done: false, stopped: false };
    const out = c.createGain(); out.gain.value = 1; out.connect(c.destination); nodes.push(out);
    if (mr) {
      const b = c.createBufferSource(), g = c.createGain(); b.buffer = mr; g.gain.value = prefOf().mrVol; b.connect(g); g.connect(out);
      const p0 = (tl.occ.find(x => Math.abs(x.startMs - sp.fromMs) < 1) || {}).pos;
      const off = VCSONG.sourceClock(s, tl, "mr", p0).fileMs(S0);
      if (off >= 0) b.start(T, off / 1000); else b.start(T - off / 1000, 0);
      b.stop(songToCtx(END) + 0.05); nodes.push(b);
    } else {
      /* 반주 없음 — 딸깍: 카운트인 + 앞 여유 동안 매 박 */
      const tick = (t, down) => nodes.push(blip(songToCtx(t), down ? 1500 : 1000, 0.04, 0.25, "square", out));
      for (let k = 0; k < beats && countMs; k++) tick(S0 - countMs + k * q, k === 0);
      for (const o of tl.occ) {
        if (o.startMs >= sp.anchorMs) break;
        for (let k = 0; k < o.beats; k++) {
          const t = o.startMs + k * o.lenMs / o.beats;
          if (t >= S0 && t < sp.anchorMs - 1) tick(t, k === 0);
        }
      }
    }
    const sung = tl.notes.filter(x => x.sing && !x.tiedInto && x.startMs + 5 >= S0 && x.startMs < END);
    if (o.mode === "guide" || o.guide) sung.forEach(x => nodes.push(blip(songToCtx(x.startMs), hz(x.midi), Math.min(x.durMs, 4000) / 1000 * 0.95, o.mode === "guide" ? 0.18 : prefOf().guideVol * 0.3, "triangle", out)));
    let rec0 = null, last = new Float32Array(2048), lastN = 0;
    const stopRec = await recorder(src, (t, d) => { if (R.done) return; if (rec0 == null) rec0 = t; chunks.push({ t, d }); const n = d.length; if (n >= 2048) last = d.slice(n - 2048); else { last.copyWithin(0, n); last.set(d, 2048 - n); } lastN += n; });
    window.dispatchEvent(new CustomEvent("vc:schedule", { detail: { T, S0, END, sr: c.sampleRate, notes: sung.map(x => ({ midi: x.midi, at: songToCtx(x.startMs), dur: x.durMs / 1000, marks: x.marks, pos: x.pos })) } }));
    const D = await detector().catch(() => null);
    let loudUntil = 0, goodUntil = 0, quietSince = null, checkAt = 0, micHint = "";
    return new Promise(res => {
      const finish = stopped => {
        if (R.done) return; R.done = true; cancelAnimationFrame(R.raf); clearTimeout(R.to);
        nodes.forEach(n => { try { if (n.stop) n.stop(); n.disconnect(); } catch (e) {} });
        stopRec(); try { src.disconnect(); } catch (e) {}
        const stopMs = stopped ? Math.min(END, (c.currentTime - T) * 1000 + S0) : END;
        const L = o.latencyMs || 0;
        res({ samples: join(chunks), sr: c.sampleRate, rec0, stopped: !!stopped, stopMs, songToRec: ms => ((songToCtx(ms) - (rec0 == null ? T : rec0)) * 1000) + L });
      };
      R.stop = () => finish(true); R.kill = () => finish(true);
      R.to = setTimeout(() => finish(false), (songToCtx(END) - c.currentTime) * 1000 + 250);
      const frame = () => {
        if (R.done) return;
        const songMs = (c.currentTime - T) * 1000 + S0 - (o.latencyMs || 0) / 2;
        let midi = null;
        if (D && lastN >= 2048) { const r = D.live(last, c.sampleRate); if (r[1] > 0.88 && r[0] > 60 && r[0] < 1400) midi = 69 + 12 * Math.log2(r[0] / 440); }
        if (lastN >= 2048 && c.currentTime >= checkAt) {
          checkAt = c.currentTime + .04;
          const l = level(last, c.sampleRate);
          const target = sung.some(n => n.startMs >= sp.anchorMs - 5 && songMs >= n.startMs && songMs < n.startMs + n.durMs);
          if (l.clipped) loudUntil = c.currentTime + 1.3;
          if (!l.quiet) goodUntil = c.currentTime + .45;
          if (!target || c.currentTime < goodUntil) quietSince = null;
          else if (quietSince == null) quietSince = c.currentTime;
          micHint = c.currentTime < loudUntil ? "입력 과다 · 조금 멀리" :
            quietSince != null && c.currentTime - quietSince > .45 ? "입력 작음 · 조금 가까이" : "";
        }
        if (o.onFrame) try { o.onFrame({ songMs, midi, micHint, T, now: c.currentTime }); } catch (e) { console.error(e); }
        R.raf = requestAnimationFrame(frame);
      };
      R.raf = requestAnimationFrame(frame);
    });
  }
  function stopAll(msg){ if (RUN && !RUN.done) { RUN.kill?.(); if (msg) toast(msg); } releaseMic(); stopClip(); }
  const stopNow = () => { if (RUN && !RUN.done) RUN.stop(); };

  /* 지연 맞추기 — 딸깍 8번을 내고 마이크로 들은 시각과 견준다. 스피커면 마이크가 딸깍을 바로 듣고, 헤드폰이면 딸깍에 맞춰 손뼉. 중앙값 ms */
  async function calibrate(onTick){
    const c = ctx(); if (c.state !== "running") await c.resume();
    const stream = await mic(), src = c.createMediaStreamSource(stream), chunks = [];
    let rec0 = null; const R = RUN = { done: false };
    const stopRec = await recorder(src, (t, d) => { if (R.done) return; if (rec0 == null) rec0 = t; chunks.push({ t, d }); });
    const t0 = c.currentTime + 0.8, gap = 0.6, clicks = [];
    for (let i = 0; i < 8; i++) { const at = t0 + i * gap; clicks.push(at); blip(at, 1500, 0.03, 0.5, "square"); }
    window.dispatchEvent(new CustomEvent("vc:calib", { detail: { clicks } }));
    const tick = setInterval(() => { const k = clicks.filter(a => a <= c.currentTime).length; if (onTick) onTick(k); }, 100);
    await new Promise(r => setTimeout(r, (t0 + 8 * gap + 0.5 - c.currentTime) * 1000));
    clearInterval(tick); R.done = true; stopRec(); try { src.disconnect(); } catch (e) {}
    const x = join(chunks), sr = c.sampleRate, w = Math.round(sr * 0.002), env = [];
    for (let i = 0; i + w <= x.length; i += w) { let m = 0; for (let k = 0; k < w; k++) m = Math.max(m, Math.abs(x[i + k])); env.push(m); }
    const peak = Math.max(...env, 0), floor = VCA.median(env.slice()) || 0;
    if (peak < 0.02 || peak < floor * 4) return { ms: null, hits: 0, why: "소리를 거의 못 들었어요" };
    const th = floor + (peak - floor) * 0.3, ds = [];
    clicks.forEach(at => { const a = Math.max(0, Math.floor(((at - rec0) * 1000) / 2)), b = Math.min(env.length, a + 200); for (let j = a; j < b; j++) if (env[j] >= th) { ds.push(j * 2 - (at - rec0) * 1000); break; } });
    if (ds.length < 4) return { ms: null, hits: ds.length, why: `딸깍 8번 중 ${ds.length}번만 들렸어요` };
    const ms = Math.round(VCA.median(ds)), spread = Math.round(Math.max(...ds) - Math.min(...ds));
    return { ms, hits: ds.length, spread };
  }

  /* 무음 여백에 끌려가지 않게 50ms 단위로 잰 크기 중 위쪽 15% 지점을 쓴다.
     입력은 그대로 보관하고 듣기에서만 약 -17dBFS로 올린다. 무음이나 바닥 잡음은 키우지 않는다. */
  function level(samples, sr = 16000){
    const hop = Math.max(1, Math.round(sr / 20)), levels = [];
    let hits = 0;
    for (let a = 0; a < samples.length; a += hop) {
      let e = 0; const end = Math.min(a + hop, samples.length);
      for (let i = a; i < end; i++) { const v = samples[i]; e += v * v; if (Math.abs(v) >= 0.995) hits++; }
      const db = 10 * Math.log10(e / (end - a) + 1e-12);
      if (db > -60) levels.push(db);
    }
    levels.sort((a, b) => a - b);
    const db = Math.round(levels[Math.floor(levels.length * .85)] ?? -120);
    return { db, quiet: db < -32, clipped: hits >= 3,
      gain: db < -54 ? 1 : Math.round(Math.min(12, Math.max(1, 10 ** ((-17 - db) / 20))) * 100) / 100 };
  }
  /* 내 녹음에만 적용. 순간 큰 소리는 부드럽게 눌러서 0.95 아래로 제한한다.
     WaveShaper의 입력 범위가 ±1이라 최대 증폭 배수로 미리 나누고 곡선 안에서 복원한다. */
  const recLevels = new WeakMap(), ceiling = new Float32Array(32769), maxBoost = 24;
  for (let i = 0; i < ceiling.length; i++) {
    const x = (i / (ceiling.length - 1) * 2 - 1) * maxBoost;
    ceiling[i] = Math.abs(x) <= .7 ? x : Math.sign(x) * (.7 + .25 * Math.tanh((Math.abs(x) - .7) / .25));
  }
  let voiceGain = null;
  function recVolume(percent){
    if (!voiceGain) return;
    const { g, gain } = voiceGain;
    g.gain.setTargetAtTime(gain * Math.min(2, Math.max(0, percent / 100)) / maxBoost, ctx().currentTime, .012);
  }
  /* 짧게 듣기 — 내 녹음 · 악보 음 · 원곡 · MR 의 한 구간. 하나만 소리 난다 */
  let CLIP = null;
  function stopClip(){ voiceGain = null; if (CLIP) { CLIP.forEach(n => { try { n.stop(); n.disconnect(); } catch (e) {} }); CLIP = null; } }
  async function playBuf(b, fromSec, durSec, vol, recPercent, recordedLevel){
    stopClip(); const c = ctx(); if (c.state !== "running") await c.resume();
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.connect(g);
    if (recPercent != null) {
      if (Number.isFinite(recordedLevel?.gain) && recordedLevel.gain >= 1 && recordedLevel.gain <= 12) recLevels.set(b, recordedLevel);
      if (!recLevels.has(b)) recLevels.set(b, level(b.getChannelData(0), b.sampleRate));
      const { gain } = recLevels.get(b);
      voiceGain = { g, gain };
      g.gain.value = gain * Math.min(2, Math.max(0, recPercent / 100)) / maxBoost;
      const limit = c.createWaveShaper(); limit.curve = ceiling; g.connect(limit); limit.connect(c.destination);
    } else { g.gain.value = vol == null ? 1 : vol; g.connect(c.destination); }
    const at = c.currentTime + 0.05; if (fromSec >= 0) s.start(at, fromSec, durSec); else if (durSec + fromSec > 0) s.start(at - fromSec, 0, durSec + fromSec);
    CLIP = [s]; return durSec;
  }
  async function playNotes(notes, fromMs){
    stopClip(); const c = ctx(); if (c.state !== "running") await c.resume();
    const at = c.currentTime + 0.08; CLIP = notes.map(x => blip(at + (x.startMs - fromMs) / 1000, hz(x.midi), Math.min(x.durMs, 3000) / 1000 * 0.95, 0.2, "triangle"));
  }
  async function recBuf(tid){ const k = "rec:" + tid; return buffer(k); }

  /* WAV 16kHz 16bit — 기록용(이 기기 저장소) */
  function wav(x, sr){
    const n = x.length, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) { const s = Math.max(-1, Math.min(1, x[i])); v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true); }
    return new Blob([b], { type: "audio/wav" });
  }
  /* 반주 · 원곡 파일에서 처음 소리가 나는 곳과 빠르기 짐작 — 「1마디 시작 지점」 맞추기의 첫 값(자동 짐작 · 확인은 귀로) */
  function guessStart(b, bpmHint){
    const x = b.getChannelData(0), sr = b.sampleRate, hop = Math.round(sr * 0.01), N = Math.floor(x.length / hop), e = new Float32Array(N);
    for (let j = 0; j < N; j++) { let s = 0; for (let k = 0; k < hop; k++) { const v = x[j * hop + k]; s += v * v; } e[j] = Math.sqrt(s / hop); }
    /* 음악 시작 = 피크 8%를 넘고, 그 뒤 6초 안에 2.5초 넘는 조용한 틈이 없는 첫 곳. 노래방 반주 앞의 짧은 채널 소리(2초 남짓 뒤 한참 조용)는 건너뛴다
       (2026-12-19 실제 노래방 MR: 0.4~2.8초 짧은 소리 → 17초 조용 → 19.6초 반주. 예전 「첫 소리」는 0.44초를 골랐다). */
    let pk = 0; for (let j = 0; j < N; j++) if (e[j] > pk) pk = e[j];
    let first = 0, any = -1;
    for (let j = 0; j < N; j++) { if (e[j] <= pk * 0.08) continue; if (any < 0) any = j;
      const z = Math.min(N, j + 600); let gap = 0, run = 0; for (let q = j; q < z; q++) { run = e[q] > pk * 0.02 ? 0 : run + 1; if (run > gap) gap = run; }
      if (gap < 250) { first = j; break; } }
    if (any < 0) any = first;
    /* 빠르기 — 소리 세기가 오르는 곳(onset)들의 자기상관을 악보 빠르기 ±20% 안에서 */
    const on = new Float32Array(N); for (let j = 1; j < N; j++) on[j] = Math.max(0, e[j] - e[j - 1]);
    let best = null;
    if (bpmHint) { const a = Math.min(N - 1, first), z = Math.min(N, a + 6000); let bs = -1;
      for (let bpm = Math.round(bpmHint * 0.8); bpm <= Math.round(bpmHint * 1.2); bpm++) { const lag = 6000 / bpm; let s = 0; for (let j = a; j + lag * 2 < z; j++) s += on[j] * (on[Math.round(j + lag)] + on[Math.round(j + lag * 2)]); if (s > bs) { bs = s; best = bpm; } } }
    return { startMs: first * 10, bpm: best, skipMs: first - any > 50 ? any * 10 : null };
  }
  return { ctx, busy, detector, level, recVolume, mic, releaseMic, run, stopAll, stopNow, calibrate, buffer, forget, playBuf, playNotes, stopClip, recBuf, wav, guessStart, hz };
})();
