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
  const ctx = () => { if (!C || C.state === "closed") C = new (window.AudioContext || window.webkitAudioContext)(); if (C.state === "suspended" || C.state === "interrupted") C.resume().catch(()=>{}); return C; };
  const busy = () => !!(RUN && !RUN.done);
  let det = null;
  async function detector(){
    if (det) return det;
    const m = await import(PITCHY);
    const D = m.PitchDetector.forFloat32Array(VCA.LIM.win); D.minVolumeDecibels = -60;
    const L = m.PitchDetector.forFloat32Array(2048); L.minVolumeDecibels = -58;
    det = { batch: (f, sr) => D.findPitch(f, sr), live: (f, sr) => L.findPitch(f, sr) };
    return det;
  }
  function releaseMic(){
    if (MIC) MIC.getTracks().forEach(t => t.stop());
    MIC = null; audioMode("playback");
  }
  window.addEventListener("pagehide", () => stopAll());
  async function mic(){
    if (MIC && MIC.getAudioTracks().some(t => t.readyState === "live")) return MIC;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("이 브라우저는 마이크를 못 써요");
    audioMode("auto");
    try { MIC = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }); }
    catch (e) { throw new Error(e && e.name === "NotAllowedError" ? "마이크 허락이 꺼져 있어요 — 브라우저 주소창 왼쪽에서 마이크를 허락해 주세요" : "마이크를 못 열었어요 (" + (e && e.name || e) + ")"); }
    return MIC;
  }
  /* 녹음기 — 덩어리마다 {t 시계 시각, d 샘플} */
  // 일부 기기의 첫 블록 시각이 녹음기를 연결하기 전으로 튄다.
  // 반주와 같은 시계에 있는 블록은 보존하고 불가능한 시각만 배달 시각으로 추정한다.
  function captureStart(stamp, earliest, now, block){
    if (Number.isFinite(stamp) && stamp >= earliest - .015 && stamp <= now + .1) return stamp;
    return Math.max(earliest, now - block);
  }
  async function recorder(src, onChunk, fallback=false){
    const c = ctx();
    if (!fallback && c.audioWorklet && window.AudioWorkletNode) {
      if (!WORKLET) WORKLET = c.audioWorklet.addModule(URL.createObjectURL(new Blob(["class VcRec extends AudioWorkletProcessor{process(i){const c=i[0]&&i[0][0];if(c)this.port.postMessage({t:currentTime,d:c.slice(0)});return true}}registerProcessor('vc-rec',VcRec)"], { type: "text/javascript" })));
      try { await bounded(WORKLET,1800); const n = new AudioWorkletNode(c, "vc-rec"); n.port.onmessage = e => onChunk(e.data.t, e.data.d); const z=c.createGain(); z.gain.value=0;
        src.connect(n); n.connect(z); z.connect(c.destination);
        return () => { try { src.disconnect(n); n.disconnect(); z.disconnect(); n.port.onmessage = null; } catch (e) {} }; }
      catch (e) { WORKLET = null; }
    }
    const n = c.createScriptProcessor(2048, 1, 1), z = c.createGain(); z.gain.value = 0;
    n.onaudioprocess = e => onChunk(e.playbackTime, new Float32Array(e.inputBuffer.getChannelData(0)));
    src.connect(n); n.connect(z); z.connect(c.destination);
    return () => { try { src.disconnect(n); n.disconnect(); } catch (e) {} };
  }
  /* 긴 녹음에서 오디오 블록이 잠깐 빠져도 블록 시각(c.t)이 정상 진행 중이면 20ms 넘게 빈 틈을 0으로 채워 악보 시각 밀림을 막는다. */
  const join = (chunks, sr) => {
    if (!chunks.length) return new Float32Array(0);
    const gaps = new Array(chunks.length).fill(0);
    let total = chunks[0].d.length, prevEnd = sr && Number.isFinite(chunks[0].t) ? chunks[0].t + chunks[0].d.length / sr : NaN;
    for (let i = 1; i < chunks.length; i++) {
      const ch = chunks[i];
      if (sr && Number.isFinite(prevEnd) && Number.isFinite(ch.t)) {
        const dt = ch.t - prevEnd;
        if (dt > 0.02 && dt < 10) gaps[i] = Math.round(dt * sr);
        prevEnd = ch.t >= prevEnd - 0.02 ? ch.t + ch.d.length / sr : NaN;
      }
      total += gaps[i] + ch.d.length;
    }
    const x = new Float32Array(total);
    let o = 0;
    for (let i = 0; i < chunks.length; i++) { o += gaps[i]; x.set(chunks[i].d, o); o += chunks[i].d.length; }
    return x;
  };
  async function buffer(key){
    if (BUF.has(key)) return BUF.get(key);
    const blob = await VDB.get(key); if (!blob) return null;
    const ab = await blob.arrayBuffer(), b = await ctx().decodeAudioData(ab);
    BUF.set(key, b); return b;
  }
  const forget = key => { BUF.delete(key); files.delete(key); };
  /* 딸깍 · 악보 음 — 짧은 소리 하나 */
  function blip(at, hz, dur, vol, type, out){
    const c = ctx(), o = c.createOscillator(), g = c.createGain();
    o.type = type || "square"; o.frequency.value = hz; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.005); g.gain.setValueAtTime(vol, at + Math.max(0.006, dur - 0.03)); g.gain.linearRampToValueAtTime(0, at + dur);
    o.connect(g); g.connect(out || c.destination); o.start(at); o.stop(at + dur + 0.02); return o;
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  /* 메트로놈 — 곡 시각 박 목록을 이 시계에 예약해 스피커로만 낸다(녹음기 · 마이크 길과 연결하지 않음).
     박 소리는 음 높이 찾기 범위(최대 1400Hz) 위의 짧은 사인파 — 첫 박 2200Hz · 나머지 1700Hz.
     o = {beats:[{ms, down}], map() → null(끝) | {songMs 지금 곡 시각, rate, end 이 시각부터는 안 냄, toCtx(ms) 그 박이 들릴 시계 시각}, ahead 초(Infinity = 한 번에 모두), run 녹음 차례}
     곡 시각이 뒤로 가거나(반복 · 탐색) 배속이 바뀌면 아직 안 난 박을 지우고 지금 자리부터 다시 예약한다.
     map() 이 {sync 곡 시각, syncId} 를 주면 syncId 가 바뀐 첫 틱에 그 시각(재생 시작 · 반복 A)에서 다시 맞춘다 — 틱이 늦게 와 곡 시각이 이미 지나 있어도
     그 자리 박은 SYNC_LATE 초까지 늦게라도 내고, 그 앞 박(박 중간에서 시작)은 내지 않는다. o.syncId = 처음부터 맞춰져 있는 번호(켜기 · 끄기 — 다시 맞추지 않음). */
  let METRO = null;
  const SYNC_LATE = 0.15;
  function metroClick(at, down, out){
    const c = ctx(), o = c.createOscillator(), g = c.createGain(), v = down ? 0.5 : 0.28;
    o.type = "sine"; o.frequency.value = down ? 2200 : 1700;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.002); g.gain.exponentialRampToValueAtTime(0.001, at + 0.045);
    o.connect(g); g.connect(out); o.start(at); o.stop(at + 0.05); o.at = at; return o;
  }
  function metroOff(run){
    const M = METRO; if (!M || (run !== undefined && M.run !== run)) return;
    METRO = null; clearInterval(M.timer);
    M.nodes.forEach(n => { try { n.stop(); n.disconnect(); } catch (e) {} });
    try { M.g.disconnect(); } catch (e) {}
  }
  /* 지금 예약된 박(시험 · 점검용) — 없으면 null */
  const metroInfo = () => METRO ? { run: !!METRO.run, pending: METRO.nodes.filter(n => n.at > ctx().currentTime).length } : null;
  function metroFollow(o){
    metroOff();
    const c = ctx(), g = c.createGain(); g.gain.value = 1; g.connect(o.out || c.destination);
    const M = METRO = { g, nodes: [], i: 0, last: -Infinity, rate: NaN, timer: 0, run: o.run || null, syncId: o.syncId, grace: -1 };
    const reset = (w, from) => {
      const now = c.currentTime, at = from != null ? from : w.songMs;
      M.nodes = M.nodes.filter(n => { if (n.at > now + 0.003) { try { n.stop(); n.disconnect(); } catch (e) {} return false; } return true; });
      M.i = o.beats.findIndex(b => b.ms >= at - 2); if (M.i < 0) M.i = o.beats.length;
      M.grace = from != null ? M.i : -1;
    };
    const tick = () => {
      if (METRO !== M) return;
      const w = o.map(); if (!w) { metroOff(); return; }
      const running = c.state === "running";
      /* 시계가 멈춘 동안(iOS 잠금 · 끊김)엔 예약하지 않는다 — 다시 돌 때 박이 몰려 나지 않게 */
      if (running && w.syncId !== undefined && w.syncId !== M.syncId && w.sync != null) { M.syncId = w.syncId; reset(w, w.sync); }
      else if (!running || w.songMs < M.last - 30 || w.rate !== M.rate) reset(w);
      M.rate = w.rate; M.last = w.songMs;
      if (!running) return;
      const now = c.currentTime, horizon = now + (o.ahead || 0.2);
      while (M.i < o.beats.length) {
        const b = o.beats[M.i]; if (b.ms >= w.end) break;
        const at = w.toCtx(b.ms); if (at > horizon) break;
        const late = M.i === M.grace ? SYNC_LATE : 0.06;
        M.i++;
        if (at < now - late) continue;   /* 이미 지나간 박은 건너뛴다(조금 늦은 박 · 맞춘 자리 박은 바로 낸다) */
        M.nodes.push(metroClick(Math.max(at, now), b.down, g));
        window.dispatchEvent(new CustomEvent("vc:metro", { detail: { at: Math.max(at, now), ms: b.ms, down: b.down, run: !!M.run } }));
      }
      M.nodes = M.nodes.filter(n => n.at + 0.06 > now);
    };
    M.tick = tick; tick();
    if (METRO === M && o.ahead !== Infinity) M.timer = setInterval(tick, 25);
  }
  /* 재생 위치를 옮긴 바로 그 자리에서 한 번 더 맞춘다(25ms 틱을 기다리지 않게) */
  const metroTick = () => { if (METRO && METRO.tick) METRO.tick(); };

  /* 한 번 부르기. o = {song, tl, span(VCSONG.span), mode "mr"|"guide"|"none", guide 악보 음 같이, latencyMs, onFrame(state), measure 딸깍 박 수}
     → {samples, sr, rec0, songToRec(ms), stopMs(곡 시각 — 끝까지면 span.endMs), stopped} */
  // 출력 장치가 실제로 재생한 표본 시각을 이번 화면 시각까지 보간한다.
  // 지원하지 않는 브라우저에선 출력 지연 추정값 또는 재생 시계를 쓴다.
  function outputTime(c,now=performance.now()){
    const current=c.currentTime;
    let stamp;
    try { stamp=c.getOutputTimestamp?.(); } catch {}
    const age=now-stamp?.performanceTime;
    if (stamp?.contextTime>0 && age>=-20 && age<250) {
      const at=stamp.contextTime+age/1000;
      if (at>=current-1 && at<=current+.02) return Math.min(current,at);
    }
    const delay=c.outputLatency>0 ? c.outputLatency : c.baseLatency;
    return Math.max(0,current-(delay>0 && delay<1 ? delay : 0));
  }
  const stalled=()=>Object.assign(Error("마이크나 반주가 멈췄어요. 다시 녹음해 주세요."),{stalled:true});
  async function bounded(job,ms){
    let timer;
    try { return await Promise.race([job,new Promise((_,reject)=>{timer=setTimeout(()=>reject(stalled()),ms);})]); }
    finally { clearTimeout(timer); }
  }
  async function run(o){
    const hash=location.hash;
    let want=!!o.metro;   /* 준비 중(마이크 연결 · 반주 불러오기)에 켜고 끈 것도 이어 받는다 */
    for (let attempt=0;attempt<2;attempt++){
      const run=RUN={done:false,metroWant:want};
      const cancel=()=>{ run.cancelled=true;run.done=true; };
      run.stop=run.kill=cancel;
      try {
        const out=await runAttempt(o,run,attempt);
        if (!out.interrupted || out.stopMs>o.span.anchorMs+200) return out;
        throw stalled();
      } catch (err) {
        run.done=true; metroOff(run); want=run.metroWant;
        if (run.cancelled || location.hash!==hash) return {samples:[],stopped:true,stopMs:o.span.startMs};
        if (!err.stalled || attempt) throw err;
        // iOS에서 마이크 허용 직후 구형 시계가 멎으면 같은 스트림을 새 시계에 한 번만 연결한다.
        o.onRetry?.();
        const prev=C; C=null; WORKLET=null;
        prev?.close().catch(()=>{});
      }
    }
  }
  async function runAttempt(o,R,attempt){
    const c=ctx();
    if (c.state!=="running") await bounded(c.resume(),2200);
    const stream=await mic(), src=c.createMediaStreamSource(stream);
    const s = o.song, tl = o.tl, sp = o.span, S0 = sp.startMs, END = sp.endMs;
    const occ0 = tl.occ.find(x => x.startMs <= S0 && S0 < x.startMs + x.lenMs) || tl.occ[0];
    const q = 60000 / (occ0 ? occ0.bpm : s.bpm || 80), beats = occ0 ? Math.round(occ0.beats) : 4;
    const mr = o.mode === "mr" ? await bounded(buffer("mr:" + s.id),12000) : null;
    if (R.done) throw stalled();
    const countMs = mr ? 0 : (sp.anchorMs - S0 >= q * beats - 1 ? 0 : beats * q);   /* 반주 없을 때만 — 앞 여유가 1마디 넘으면 그 박이 딸깍 */
    // 마이크가 실제로 첫 블록을 보낸 다음 반주와 표시를 같은 시계로 예약한다.
    const nodes = [], chunks = [];
    let started;
    const ready=new Promise(resolve=>{ started=resolve; });
    R.kill=R.stop=()=>{R.cancelled=true;R.done=true;started(false);};
    let rec0 = null, last = new Float32Array(2048), lastN = 0;
    const earliest = c.currentTime;
    const stopRec = await recorder(src, (t, d) => { if (R.done) return; if (rec0 == null) rec0 = captureStart(t, earliest, c.currentTime, d.length / c.sampleRate); chunks.push({ t, d }); if (chunks.length>=2 && c.currentTime>earliest) started(true); const n = d.length; if (n >= 2048) last = d.slice(n - 2048); else { last.copyWithin(0, n); last.set(d, 2048 - n); } lastN += n; },attempt>0);
    const timer=setTimeout(()=>started(false),3000);
    const received=await ready;
    clearTimeout(timer);
    if (!received || R.done) {
      R.done=true; stopRec(); src.disconnect();
      throw stalled();
    }
    const T = c.currentTime + 0.4 + countMs / 1000, songToCtx = ms => T + (ms - S0) / 1000;
    const out = c.createGain(); out.gain.value = 1; nodes.push(out);
    /* 반주 음량을 100% 넘게 키워도 소리가 찢어지지 않게 부드러운 리미터를 거친다 */
    if (c.createDynamicsCompressor) {
      const lim = c.createDynamicsCompressor();
      lim.threshold.value = -3; lim.knee.value = 8; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.1;
      out.connect(lim); lim.connect(c.destination); nodes.push(lim);
    } else out.connect(c.destination);
    const mix = typeof prefOf === "function" ? prefOf() : { mrVol: 1.5, guideVol: 1 };
    if (mr) {
      const b = c.createBufferSource(), g = c.createGain(); b.buffer = mr; g.gain.value = mix.mrVol; b.connect(g); g.connect(out);
      R.mrGain = g;
      const p0 = (tl.occ.find(x => Math.abs(x.startMs - sp.fromMs) < 1) || {}).pos;
      const off = VCSONG.sourceClock(s, tl, "mr", p0).fileMs(S0);
      if (off >= 0) b.start(T, off / 1000); else b.start(T - off / 1000, 0);
      b.stop(songToCtx(END) + 0.05); nodes.push(b, g);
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
    if (o.mode === "guide" || o.guide) {
      const guideBase = o.mode === "guide" ? 0.24 : 0.14, gg = c.createGain();
      gg.gain.value = guideBase * mix.guideVol; gg.connect(out); nodes.push(gg);
      R.guideGain = gg; R.guideBase = guideBase;
      sung.forEach(x => nodes.push(blip(songToCtx(x.startMs), hz(x.midi), Math.min(x.durMs, 4000) / 1000 * 0.95, 1, "triangle", gg)));
    }
    /* 메트로놈 — 녹음의 반주 시간표 박을 처음에 모두 예약한다. 반주가 없을 때 카운트인 · 앞 여유는 위 딸깍이 맡으므로 첫 음 자리부터. */
    const metroBeats = VCSONG.beatGrid(s, tl, mr ? S0 : Math.max(S0, sp.anchorMs - 1), END);
    R.metro = on => on ? metroFollow({ beats: metroBeats, run: R, ahead: Infinity,
      map: () => R.done ? null : { songMs: (c.currentTime - T) * 1000 + S0, rate: 1, end: END, toCtx: songToCtx } }) : metroOff(R);
    if (R.metroWant) R.metro(true);
    window.dispatchEvent(new CustomEvent("vc:schedule", { detail: { T, S0, END, sr: c.sampleRate, notes: sung.map(x => ({ midi: x.midi, at: songToCtx(x.startMs), dur: x.durMs / 1000, marks: x.marks, pos: x.pos })) } }));
    const D = await detector().catch(() => null);
    let lastDisplay=S0-countMs, loudUntil = 0, goodUntil = 0, quietSince = null, checkAt = 0, micHint = "";
    return new Promise(res => {
      let lastCheck=c.currentTime, blocks=chunks.length, resumed=false, quietTicks=0;
      const watch=setInterval(()=>{
        if (R.done) return;
        const advancing=c.currentTime>lastCheck && chunks.length>blocks;
        if (!advancing) {
          if (!resumed) { c.resume().catch(()=>{}); resumed=true; }
          if (++quietTicks>=3) finish(true,true);
        } else { resumed=false;quietTicks=0; }
        lastCheck=c.currentTime; blocks=chunks.length;
      },500);
      const finish = (stopped,interrupted=false) => {
        if (R.done) return; R.done = true; cancelAnimationFrame(R.raf); clearTimeout(R.to); clearInterval(watch); metroOff(R);
        nodes.forEach(n => { try { if (n.stop) n.stop(); n.disconnect(); } catch (e) {} });
        stopRec(); try { src.disconnect(); } catch (e) {}
        const samples = join(chunks, c.sampleRate);
        const recordedEnd=rec0+samples.length/c.sampleRate;
        const stopMs = stopped ? Math.min(END, ((interrupted?Math.min(recordedEnd,c.currentTime):c.currentTime) - T) * 1000 + S0) : END;
        const L = o.latencyMs || 0;
        res({ samples, sr: c.sampleRate, rec0, interrupted, stopped: !!stopped, stopMs, songToRec: ms => ((songToCtx(ms) - (rec0 == null ? T : rec0)) * 1000) + L });
      };
      R.stop = () => finish(true); R.kill = () => finish(true);
      R.to = setTimeout(() => finish(false), (songToCtx(END) - c.currentTime) * 1000 + 250);
      const frame = () => {
        if (R.done) return;
        const songMs = Math.max(lastDisplay,(outputTime(c)-T)*1000+S0);
        lastDisplay=songMs;
        let midi = null;
        if (D && lastN >= 2048) { const r = D.live(last, c.sampleRate); if (r[1] > 0.80 && r[0] > 60 && r[0] < 1400) midi = 69 + 12 * Math.log2(r[0] / 440); }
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
  /* 녹음 · 미리 듣기 중에도 반주 · 악보 음 음량을 바로 바꾼다 */
  function setMix(o = {}){
    const c = C;
    if (RUN && !RUN.done && c) {
      const now = c.currentTime;
      if (o.mrVol != null && RUN.mrGain) RUN.mrGain.gain.setTargetAtTime(Math.max(0, Math.min(3, o.mrVol)), now, 0.015);
      if (o.guideVol != null && RUN.guideGain) RUN.guideGain.gain.setTargetAtTime(Math.max(0, Math.min(2, o.guideVol)) * (RUN.guideBase || 0.2), now, 0.015);
    }
    if (CLIP && CLIP.guideGain && o.guideVol != null && c) {
      CLIP.guideGain.gain.setTargetAtTime(0.2 * Math.max(0, Math.min(2, o.guideVol)), c.currentTime, 0.015);
    }
    if (media && o.mrVol != null && typeof CMP !== "undefined" && CMP.on && CMP.k === "mr") {
      media.volume = Math.max(0, Math.min(1, o.mrVol));
    }
  }
  /* 녹음 중 켜고 끄기 — 이번 녹음의 남은 박만 더하거나 지운다 */
  function setMetro(on){
    if (RUN && !RUN.done) { RUN.metroWant = !!on; if (RUN.metro) RUN.metro(!!on); else if (!on) metroOff(); }
    else if (!on) metroOff();
  }
  function stopAll(msg){ if (RUN && !RUN.done) { RUN.kill?.(); if (msg) toast(msg); } releaseMic(); stopClip(); }
  const stopNow = () => { if (RUN && !RUN.done) RUN.stop(); };

  /* 지연 맞추기 — 딸깍 8번을 내고 마이크로 들은 시각과 견준다. 스피커면 마이크가 딸깍을 바로 듣고, 헤드폰이면 딸깍에 맞춰 손뼉. 중앙값 ms */
  async function calibrate(onTick){
    const c = ctx(); if (c.state !== "running") await c.resume();
    const stream = await mic(), src = c.createMediaStreamSource(stream), chunks = [];
    let rec0 = null; const R = RUN = { done: false };
    const earliest = c.currentTime;
    const stopRec = await recorder(src, (t, d) => { if (R.done) return; if (rec0 == null) rec0 = captureStart(t, earliest, c.currentTime, d.length / c.sampleRate); chunks.push({ t, d }); });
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
  /* 파일 듣기는 녹음용 AudioContext와 분리한다. 마이크를 닫은 뒤에도
     브라우저의 음악 플레이어로 출력하고 실제 재생 시각을 읽는다. */
  const files = new Map();
  let media = null, mediaUrl = "", clipTicket = 0;
  function audioMode(type){
    try { if (navigator.audioSession) navigator.audioSession.type = type; } catch {}
  }
  function warm(key){
    if (!files.has(key)) {
      const job = VDB.get(key).then(async blob => {
        if (!blob?.size) throw Error("이 브라우저에서 소리 파일을 찾지 못했어요.");
        if (!key.startsWith("rec:")) {
          const mime = blob.type === "application/octet-stream" ? "" : blob.type;
          return {blob:mime ? blob : blob.slice(0,blob.size,"audio/mp4")};
        }
        /* 앱이 만든 모노 16비트 WAV만 임시 사본으로 보정한다. */
        const data = await blob.arrayBuffer(), h = new DataView(data);
        if (data.byteLength <= 44 || h.getUint32(0) !== 0x52494646 || h.getUint32(36) !== 0x64617461 ||
            h.getUint16(22,true) !== 1 || h.getUint16(34,true) !== 16) return {blob};
        const x = new Int16Array(data,44), sr = h.getUint32(24,true);
        if (!sr) return {blob};
        const samples = Float32Array.from(x,v=>v/32768);
        return {blob,samples,sr,gain:level(samples,sr).gain};
      });
      files.set(key,job);
      job.catch(()=>{ if (files.get(key)===job) files.delete(key); });
      if (files.size > 4) files.delete(files.keys().next().value);
    }
    return files.get(key);
  }
  function listeningCopy(file,percent){
    if (!file.samples) return file.blob;
    const amp = file.gain*Math.min(2,Math.max(0,percent/100));
    if (amp===1) return file.blob;
    const copy = file.samples.map(v=>{
      const y=v*amp;
      return Math.abs(y)<=.7 ? y : Math.sign(y)*(.7+.25*Math.tanh((Math.abs(y)-.7)/.25));
    });
    return wav(copy,file.sr);
  }
  let CLIP = null;
  function stopClip(){
    clipTicket++;
    if (media) {
      media.pause(); media.removeAttribute("src"); media.load();
      URL.revokeObjectURL(mediaUrl); mediaUrl = ""; media = null;
    }
    if (CLIP) { CLIP.forEach(n => { try { n.stop(); n.disconnect(); } catch (e) {} }); CLIP = null; }
    if (METRO && !METRO.run) metroOff();
  }
  async function playFile(key, start, end, volume, percent, rate=1){
    stopClip(); const ticket=clipTicket;
    audioMode("playback");
    const file=await warm(key);
    if (ticket!==clipTicket) return null;
    const a=media=new Audio();
    const data=key.startsWith("rec:") ? listeningCopy(file,percent) : file.blob;
    a.preload="auto"; a.playsInline=true; a.muted=false;
    a.volume=Math.max(0,Math.min(1,volume));
    a.preservesPitch=true;
    if ("webkitPreservesPitch" in a) a.webkitPreservesPitch=true;
    a.defaultPlaybackRate=rate;
    a.playbackRate=rate;
    a.src=mediaUrl=URL.createObjectURL(data);
    const seek=()=>{ if (a===media && start>0) a.currentTime=start/1000; };
    a.addEventListener("loadedmetadata",seek,{once:true});
    const finish=()=>{ if (a===media && a.currentTime*1000>=end) a.pause(); };
    a.addEventListener("timeupdate",finish);
    let timeout;
    try {
      await Promise.race([a.play(), new Promise((_,reject)=>{
        timeout=setTimeout(()=>reject(Error("소리 파일을 열지 못했어요. 다시 눌러 주세요.")),7000);
      })]);
      if (ticket!==clipTicket) return null;
      if (start>=a.duration*1000) throw Error("이 위치에는 소리가 없어요. 앞쪽으로 옮겨 주세요.");
      return a;
    } catch (err) {
      if (ticket!==clipTicket) return null;
      stopClip();
      if (err.name==="NotAllowedError") throw Error("재생을 허용하려면 듣기 버튼을 다시 눌러 주세요.");
      if (err.name==="NotSupportedError") throw Error("이 브라우저가 소리 파일을 열지 못했어요.");
      throw err;
    } finally { clearTimeout(timeout); }
  }
  async function playBuf(b, fromSec, durSec, vol){
    stopClip(); const c = ctx(); if (c.state !== "running") await c.resume();
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.connect(g);
    g.gain.value = vol == null ? 1 : vol; g.connect(c.destination);

    const at = c.currentTime + 0.05; if (fromSec >= 0) s.start(at, fromSec, durSec); else if (durSec + fromSec > 0) s.start(at - fromSec, 0, durSec + fromSec);
    CLIP = [s]; return durSec;
  }
  async function playNotes(notes, fromMs, rate=1, lead=.08){
    stopClip(); audioMode("playback");
    const ticket=clipTicket, c=ctx();
    if (c.state!=="running") await c.resume();
    if (ticket!==clipTicket) return null;
    const at = c.currentTime + lead, g = c.createGain(), gv = typeof prefOf === "function" ? prefOf().guideVol : 1;
    g.gain.value = 0.2 * Math.max(0, Math.min(2, gv)); g.connect(c.destination);
    CLIP = notes.map(x => blip(at + (x.startMs - fromMs) / 1000 / rate, hz(x.midi), x.durMs / 1000 / rate * 0.98, 1, "triangle", g));
    CLIP.push(g); CLIP.guideGain = g;
    return at;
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
  return { ctx, busy, outputTime, captureStart, detector, level, warm, playFile, mic, releaseMic, run, setMix, setMetro, metroFollow, metroOff, metroInfo, metroTick, stopAll, stopNow, calibrate, buffer, forget, playBuf, playNotes, stopClip, recBuf, wav, guessStart, hz };
})();
