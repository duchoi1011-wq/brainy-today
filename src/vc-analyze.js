/* 보컬 코치 — 녹음 재기(브라우저 안). 화면 없이 숫자만 → 브라우저(vocal.html)와 node 시험(tests/vc)이 같이 쓴다.
   1) track(): 녹음 원음을 약 16kHz 로 줄여 10ms 마다 음 높이(pitchy — 앱이 detect 로 넘김 · 이어지는 음은 holdPitch 가 묶어 봄) · 또렷함 · 소리 크기(dB)
   2) judge(): 악보 시간표(vc-song timeline, 녹음 안 시각으로 옮긴 것)와 견줘 음마다
        · 소리 시작(onset): 악보 시각 ±250ms(앞뒤 음 중간까지) 안에서 목소리가 시작되거나 세기가 다시 커진 곳 · 이어 부르면 실제 음 높이가 변한 곳. 목표 높이는 보지 않는다
        · 음정(cents): 소리 난 구간 가운데 20~80% 의 중앙값(시작 · 끝 미끄러짐 뺌) · 처음 끌어올림(scoop)
        · 길이 비율(ratio) = 소리 난 길이 ÷ 다음 음까지 간격 · 다음 음 전 쉼(gapMs) — 스타카토
        · 크기(dbRel) = 그 음 중앙값 − 이 녹음 목소리 중앙값(폰 마이크라 절대값은 안 씀)
        · 내 피드백 기준(vc-habit.js)이 쓰는 값 — 짧은 창(20ms) 세기 edb 로: 첫머리 튐(headDb) · 끝 세기 변화(fadeDb) ·
          음 끝 음정 처짐(tailCents) · 다음 음까지 이음 곡선(joinCurve — 두 음 가운데 세기 기준 dB, 10ms 마다)
      마디마다 점수(음정 55% · 박자 45%) · 연습 포인트 판정 · 「힘 들어감」 단서(추정 — 점수에 안 넣음).
   소리가 거의 없으면 점수를 만들지 않고 silent:true 만 돌려준다(「소리 없음」).
   기준 숫자는 참고 「기술 조사.md」 실용값 — 동욱 녹음으로 맞춰 갈 값이라 한 곳(LIM)에 둔다. */
(function (G) {
  "use strict";
  const LIM = {
    hopMs: 10, win: 1024, clarity: 0.86, claritySoft: 0.6, clarityMid: 0.74, minHz: 60, maxHz: 1400,
    search: 250,
    pitchOk: 30, pitchWarn: 50, timeOk: 80, timeWarn: 150,
    staccOk: 0.6, staccWarn: 0.7, breathGap: 150, highCents: 35, highScoop: 80,
    dynStep: 3, sharpHigh: 50, spikeDb: 10, hardMs: 15,
    silentMs: 400, silentFrac: 0.12
  };
  const median = a => { if (!a.length) return NaN; const b = Float64Array.from(a).sort(); const h = b.length >> 1; return b.length % 2 ? b[h] : (b[h - 1] + b[h]) / 2; };
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
  const hz2midi = hz => 69 + 12 * Math.log2(hz / 440);

  /* 2차 버터워스 고역통과(70Hz) — 마이크 저역 웅웅거림·MR 베이스만 걷어 내 pitchy 또렷함을 지킨다. 저장 WAV(T.down)는 건드리지 않는다 */
  function highpass(x, sr, fc) {
    const w0 = 2 * Math.PI * fc / sr, c = Math.cos(w0), s = Math.sin(w0), alpha = s / Math.SQRT2;
    const a0 = 1 + alpha, nb0 = (1 + c) / 2 / a0, nb1 = -(1 + c) / a0, nb2 = nb0, na1 = -2 * c / a0, na2 = (1 - alpha) / a0;
    const y = new Float32Array(x.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const x0 = x[i], y0 = nb0 * x0 + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2;
      x2 = x1; x1 = x0; y2 = y1; y1 = y0; y[i] = y0;
    }
    return y;
  }

  /* 제자리 2진 FFT (MR 섞임 상쇄용) */
  function makeFft(M) {
    const rev = new Uint32Array(M), bits = Math.round(Math.log2(M));
    for (let i = 0; i < M; i++) { let r = 0; for (let b = 0; b < bits; b++) r = (r << 1) | ((i >> b) & 1); rev[i] = r; }
    const cos = new Float32Array(M >> 1), sin = new Float32Array(M >> 1);
    for (let i = 0; i < (M >> 1); i++) { const a = -2 * Math.PI * i / M; cos[i] = Math.cos(a); sin[i] = Math.sin(a); }
    return (re, im, inv) => {
      for (let i = 0; i < M; i++) { const j = rev[i]; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      const sign = inv ? -1 : 1;
      for (let len = 2; len <= M; len <<= 1) {
        const half = len >> 1, step = M / len;
        for (let i = 0; i < M; i += len) {
          for (let k = 0, tw = 0; k < half; k++, tw += step) {
            const wr = cos[tw], wi = sign * sin[tw], u = i + k, v = u + half;
            const tr = wr * re[v] - wi * im[v], ti = wr * im[v] + wi * re[v];
            re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti;
          }
        }
      }
      if (inv) { const invM = 1 / M; for (let i = 0; i < M; i++) { re[i] *= invM; im[i] *= invM; } }
    };
  }

  /* 녹음 전체를 2초씩 나눠 위상만 맞춘 교차상관(PHAT)을 더한다. 음색 · 크기와 상관없이 같은 소리가 늦게 들어왔을 때만 한 점에 모인다.
     → {lag 샘플, peak 봉우리 ÷ 배경} */
  function mrDelay(rec, sr, refAt) {
    const ds = 2, srD = sr / ds, M = 32768, seg = Math.min(M >> 1, Math.floor(2 * srD)), total = Math.floor(rec.length / ds / seg);
    if (!total) return { lag: 0, peak: 0 };
    const fft = makeFft(M), sumR = new Float32Array(M), sumI = new Float32Array(M), step = Math.max(1, total / 30);
    const aR = new Float32Array(M), aI = new Float32Array(M), bR = new Float32Array(M), bI = new Float32Array(M);
    for (let w = 0; w < total; w += step) {
      const base = Math.floor(w) * seg * ds;
      aR.fill(0); aI.fill(0); bR.fill(0); bI.fill(0);
      let ea = 0, eb = 0;
      for (let i = 0; i < seg; i++) {
        const k = base + i * ds, win = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / seg);
        aR[i] = (rec[k] + rec[k + 1]) * win; bR[i] = (refAt(k) + refAt(k + 1)) * win;
        ea += aR[i] * aR[i]; eb += bR[i] * bR[i];
      }
      if (ea < 1e-7 || eb < 1e-7) continue;
      fft(aR, aI, false); fft(bR, bI, false);
      /* 폰 스피커가 내는 200Hz~3.4kHz 만 */
      const lo = Math.ceil(200 / srD * M), hi = Math.floor(3400 / srD * M);
      for (let i = lo; i <= hi; i++) {
        const re = aR[i] * bR[i] + aI[i] * bI[i], im = aI[i] * bR[i] - aR[i] * bI[i], m = Math.hypot(re, im);
        if (m > 0) { sumR[i] += re / m; sumI[i] += im / m; }
      }
    }
    fft(sumR, sumI, true);
    const lo = -Math.floor(0.08 * srD), hi = Math.floor(0.5 * srD), excl = Math.ceil(0.05 * srD);
    let best = 0, lag = 0, sq = 0, n = 0;
    for (let l = lo; l <= hi; l++) { const v = Math.hypot(sumR[(l + M) & (M - 1)], sumI[(l + M) & (M - 1)]); if (v > best) { best = v; lag = l; } }
    for (let l = lo; l <= hi; l++) { if (Math.abs(l - lag) <= excl) continue; const k = (l + M) & (M - 1); sq += sumR[k] * sumR[k] + sumI[k] * sumI[k]; n++; }
    return { lag: lag * ds, peak: best && n ? best / Math.sqrt(sq / n + 1e-18) : 0 };
  }

  /* 스피커로 나온 MR 이 마이크에 섞였을 때만 반주 성분을 줄인다(헤드폰 녹음은 상관도가 낮아 건드리지 않는다).
     mrOpt = { samples: Float32Array, sr: number, offsetMs: number(녹음 0ms 때 MR 파일 시각) } */
  function cancelMr(rec, sr, mrOpt) {
    const N = rec.length;
    if (!mrOpt || !mrOpt.samples || !mrOpt.samples.length || !mrOpt.sr || N < Math.round(sr * 0.8)) {
      return { y: rec, applied: false, corr: 0, snr: 0, lagMs: 0 };
    }
    const mr = mrOpt.samples, mrSr = mrOpt.sr, mLen = mr.length;
    const ratio = mrSr / sr, baseOff = (mrOpt.offsetMs || 0) / 1000 * mrSr;
    const refAt = i => {
      const p = i * ratio + baseOff;
      if (p < 0 || p >= mLen - 1) return 0;
      const k = p | 0, f = p - k;
      return mr[k] + (mr[k + 1] - mr[k]) * f;
    };
    /* 1) MR 소리가 가장 잘 살아 있는 구간(최대 4초)을 골라 4kHz 고역 차분 교차상관으로 음향 지연 찾기 */
    const ds = 4, srD = sr / ds;
    const scanLen = Math.min(Math.floor(4 * sr), N), scanStep = Math.max(1, Math.floor(2 * sr));
    let bestE = 0, winStart = Math.min(Math.floor(0.4 * sr), Math.max(0, N - scanLen));
    for (let pos = Math.min(Math.floor(0.4 * sr), Math.max(0, N - scanLen)); pos + scanLen <= N; pos += scanStep) {
      let e = 0;
      for (let i = 0; i < scanLen; i += 16) { const v = refAt(pos + i); e += v * v; }
      if (e > bestE) { bestE = e; winStart = pos; if (pos > 45 * sr) break; }
    }
    if (bestE < 1e-8) return { y: rec, applied: false, corr: 0, snr: 0, lagMs: 0 };
    const Mc = 16384, fftC = makeFft(Mc);
    const aR = new Float32Array(Mc), aI = new Float32Array(Mc), bR = new Float32Array(Mc), bI = new Float32Array(Mc);
    const segD = Math.min(Mc >> 1, Math.floor((N - winStart) / ds));
    if (segD < 256) return { y: rec, applied: false, corr: 0, snr: 0, lagMs: 0 };
    let pRec = 1e-12, pRef = 1e-12, prevA = 0, prevB = 0;
    for (let i = 0; i < segD; i++) {
      const idx = winStart + i * ds;
      let s1 = 0, s2 = 0;
      for (let k = 0; k < ds; k++) { s1 += rec[idx + k] || 0; s2 += refAt(idx + k); }
      const va = s1 / ds, vb = s2 / ds;
      const da = i ? va - prevA : 0, db0 = i ? vb - prevB : 0;
      prevA = va; prevB = vb;
      aR[i] = da; bR[i] = db0;
      pRec += da * da; pRef += db0 * db0;
    }
    fftC(aR, aI, false); fftC(bR, bI, false);
    for (let i = 0; i < Mc; i++) {
      const ar = aR[i], ai = aI[i], br = bR[i], bi = bI[i];
      aR[i] = ar * br + ai * bi; aI[i] = ai * br - ar * bi;
    }
    fftC(aR, aI, true);
    const minLagD = -Math.floor(0.08 * srD), maxLagD = Math.floor(0.5 * srD);
    const denom = Math.sqrt(pRec * pRef);
    let bestLagD = 0, bestCorr = 0;
    for (let lag = minLagD; lag <= maxLagD; lag++) {
      const v = Math.abs(aR[(lag + Mc) & (Mc - 1)]) / denom;
      if (v > bestCorr) { bestCorr = v; bestLagD = lag; }
    }
    /* 잔향 반사(±50ms)를 제외한 배경 상관 바닥 대비 봉우리 비율로 헤드폰 녹음 오작동을 막는다 */
    let sumSq = 0, lagCnt = 0;
    const excl = Math.ceil(0.05 * srD);
    for (let lag = minLagD; lag <= maxLagD; lag++) {
      if (Math.abs(lag - bestLagD) <= excl) continue;
      const v = Math.abs(aR[(lag + Mc) & (Mc - 1)]) / denom;
      sumSq += v * v; lagCnt++;
    }
    const rmsC = Math.sqrt(sumSq / Math.max(1, lagCnt) + 1e-12), snr = bestCorr / rmsC;
    let lagMs = Math.round(bestLagD / srD * 1000 * 10) / 10;
    /* 한 구간만 보면 큰 목소리에 묻히는 약한 새어 들어옴은 녹음 전체에서 모은 봉우리로 다시 찾는다 */
    const wide = mrDelay(rec, sr, refAt);
    if (wide.peak >= 8) bestLagD = wide.lag / ds;
    lagMs = Math.round(bestLagD * ds / sr * 1000 * 10) / 10;
    /* 헤드폰 녹음처럼 뚜렷한 MR 상관 봉우리가 없으면 원본을 그대로 돌려준다 */
    if (!(wide.peak >= 8 || (bestCorr >= 0.3 && snr >= 3.5) || (bestCorr >= 0.16 && snr >= 4.8))) {
      return { y: rec, applied: false, corr: Math.round(bestCorr * 1000) / 1000, snr: Math.round(snr * 10) / 10, lagMs, peak: Math.round(wide.peak * 10) / 10 };
    }

    /* 2) Overlap-Save 주파수 영역 적응 필터(M=2048 · 64ms 잔향) + 동시 발성(목소리) 보호 */
    const M = 2048, B = 1024, pre = 96, baseLag = Math.round(bestLagD * ds) - pre;
    const refBuf = new Float32Array(N + M);
    for (let i = 0; i < refBuf.length; i++) refBuf[i] = refAt(i - B - baseLag);
    const fft = makeFft(M);
    const Wr = new Float32Array(M), Wi = new Float32Array(M);
    const Xr = new Float32Array(M), Xi = new Float32Array(M);
    const Yr = new Float32Array(M), Yi = new Float32Array(M);
    const Er = new Float32Array(M), Ei = new Float32Array(M);
    const Gr = new Float32Array(M), Gi = new Float32Array(M);
    const Pwr = new Float32Array(M).fill(1e-4);
    const y = new Float32Array(N);
    const smooth = 0.85, eps = 1e-6, totalBlocks = Math.ceil(N / B);
    const runBlocks = (startBlk, endBlk, writeOut, muBase) => {
      for (let blk = startBlk; blk < endBlk; blk++) {
        const start = blk * B;
        let refBlkE = 0;
        for (let i = 0; i < M; i++) {
          const rv = start + i < refBuf.length ? refBuf[start + i] : 0;
          Xr[i] = rv; Xi[i] = 0;
          if (i >= B) refBlkE += rv * rv;
        }
        fft(Xr, Xi, false);
        for (let k = 0; k < M; k++) { Yr[k] = Wr[k] * Xr[k] - Wi[k] * Xi[k]; Yi[k] = Wr[k] * Xi[k] + Wi[k] * Xr[k]; }
        fft(Yr, Yi, true);
        Er.fill(0); Ei.fill(0);
        let errBlkE = 0, predBlkE = 0;
        for (let i = 0; i < B; i++) {
          const idx = start + i, d = idx < N ? rec[idx] : 0, p = Yr[B + i], e = d - p;
          if (writeOut && idx < N) y[idx] = e;
          Er[B + i] = e; predBlkE += p * p; errBlkE += e * e;
        }
        if (refBlkE < 1e-9) continue;
        fft(Er, Ei, false);
        let mu = muBase;
        if (predBlkE > 1e-9 && errBlkE > predBlkE * 1.6) mu = muBase * 0.12;
        else if (predBlkE > 1e-9 && errBlkE > predBlkE * 0.8) mu = muBase * 0.35;
        let sumPwr = 0;
        for (let k = 0; k < M; k++) {
          const pk = Xr[k] * Xr[k] + Xi[k] * Xi[k];
          Pwr[k] = smooth * Pwr[k] + (1 - smooth) * pk;
          sumPwr += Pwr[k];
        }
        /* 빈 주파수 칸에서 필터 계수가 튀지 않도록 평균 전력 비례 정규화를 건다 */
        const reg = Math.max(eps, (sumPwr / M) * 0.08);
        for (let k = 0; k < M; k++) {
          const step = mu / (Pwr[k] + reg);
          Gr[k] = (Xr[k] * Er[k] + Xi[k] * Ei[k]) * step;
          Gi[k] = (Xr[k] * Ei[k] - Xi[k] * Er[k]) * step;
        }
        fft(Gr, Gi, true);
        for (let i = B; i < M; i++) { Gr[i] = 0; Gi[i] = 0; }
        fft(Gr, Gi, false);
        for (let k = 0; k < M; k++) { Wr[k] += Gr[k]; Wi[k] += Gi[k]; }
      }
    };
    const preStart = Math.floor(winStart / B), preEnd = Math.min(totalBlocks, preStart + Math.ceil(10 * sr / B));
    runBlocks(preStart, preEnd, false, 0.35);
    runBlocks(0, totalBlocks, true, 0.18);
    let inPow = 0, outPow = 0;
    for (let i = 0; i < N; i += 8) { inPow += rec[i] * rec[i]; outPow += y[i] * y[i]; }
    if (!Number.isFinite(outPow) || outPow > inPow * 1.15) {
      return { y: rec, applied: false, corr: Math.round(bestCorr * 1000) / 1000, snr: Math.round(snr * 10) / 10, lagMs, peak: Math.round(wide.peak * 10) / 10 };
    }
    return { y, applied: true, corr: Math.round(bestCorr * 1000) / 1000, snr: Math.round(snr * 10) / 10, lagMs, peak: Math.round(wide.peak * 10) / 10 };
  }

  /* 숨소리 · 방 소음 · 남은 반주가 섞이면 부르는 중에도 또렷함이 내려간다. 한 줄씩 버리지 않고
     음 높이가 매끄럽게 이어지는 구간(10ms 에 0.6반음 안)을 묶어, 또렷한 줄이 셋 이상이거나
     100ms 넘게 고르게 또렷한 구간이면 통째로 목소리로 본다. 악보의 목표 높이는 보지 않는다. */
  function holdPitch(raw, clar, midi) {
    const N = raw.length;
    for (let a = 0; a < N;) {
      if (!Number.isFinite(raw[a])) { a++; continue; }
      let b = a + 1, strong = clar[a] >= LIM.clarity ? 1 : 0;
      while (b < N && Number.isFinite(raw[b]) && Math.abs(raw[b] - raw[b - 1]) <= 0.6) { if (clar[b] >= LIM.clarity) strong++; b++; }
      const hold = strong >= 3 || (b - a >= 10 && median(clar.subarray(a, b)) >= LIM.clarityMid);
      for (let j = a; j < b; j++) if (hold || clar[j] >= LIM.clarity) midi[j] = raw[j];
      a = b;
    }
  }

  /* 반주 파일에서 이 녹음에 해당하는 만큼만, 모든 채널을 섞어 꺼낸다. 폰 스피커와 마이크에는 좌우가 함께 들어오므로 한쪽만 쓰면 반주가 남는다. */
  function mrRef(buf, offsetMs, durMs) {
    const sr = buf.sampleRate, a = Math.max(0, Math.floor((offsetMs - 1000) / 1000 * sr)), b = Math.min(buf.length, Math.ceil((offsetMs + durMs + 1000) / 1000 * sr));
    if (b <= a) return null;
    const x = new Float32Array(b - a), n = buf.numberOfChannels;
    for (let c = 0; c < n; c++) { const d = buf.getChannelData(c); for (let i = a; i < b; i++) x[i - a] += d[i] / n; }
    return { samples: x, sr, offsetMs: offsetMs - a / sr * 1000 };
  }

  /* 원음 → 10ms 줄. detect(frame Float32Array, sr) → [hz, clarity] */
  function track(samples, sr, detect, opt) {
    opt = opt || {};
    const f = Math.max(1, Math.round(sr / 16000)), sr2 = sr / f, n2 = Math.floor(samples.length / f), x = new Float32Array(n2);
    for (let i = 0; i < n2; i++) { let s = 0; for (let k = 0; k < f; k++) s += samples[i * f + k]; x[i] = s / f; }
    const cancel = opt.mr ? cancelMr(x, sr2, opt.mr) : null;
    const ana = highpass(cancel && cancel.applied ? cancel.y : x, sr2, 70);
    const hop = Math.round(sr2 * LIM.hopMs / 1000), W = LIM.win, N = Math.max(0, Math.floor((n2 - W) / hop) + 1);
    const midi = new Float32Array(N).fill(NaN), raw = new Float32Array(N).fill(NaN), clar = new Float32Array(N), db = new Float32Array(N), edb = new Float32Array(N), frame = new Float32Array(W);
    /* 짧은 창(20ms) 세기 — 음 사이 끊김 · 첫머리 튐은 긴 창(64ms)으로는 뭉개진다. 창 가운데 시각은 긴 창과 같다 */
    const cs = new Float64Array(n2 + 1); for (let i = 0; i < n2; i++) cs[i + 1] = cs[i] + ana[i] * ana[i];
    const SW = Math.max(2, Math.round(sr2 * 0.02));
    for (let j = 0; j < N; j++) { const c = j * hop + (W >> 1), a = Math.max(0, c - (SW >> 1)), b = Math.min(n2, a + SW); edb[j] = 10 * Math.log10((cs[b] - cs[a]) / Math.max(1, b - a) + 1e-12); }
    for (let j = 0; j < N; j++) {
      const o = j * hop; let e = 0;
      for (let k = 0; k < W; k++) { const v = ana[o + k]; frame[k] = v; e += v * v; }
      db[j] = 10 * Math.log10(e / W + 1e-12);
      if (db[j] < -70) continue;
      const r = detect(frame, sr2), hz = r[0], c = r[1];
      clar[j] = c || 0;
      if (c >= LIM.claritySoft && hz >= LIM.minHz && hz <= LIM.maxHz) raw[j] = hz2midi(hz);
    }
    holdPitch(raw, clar, midi);
    /* 시각 = 창 가운데. 첫 줄 가운데 = W/2 샘플 */
    const out = { hop: LIM.hopMs, t0: (W / 2) / sr2 * 1000, midi, clar, db, edb, sr: sr2, down: x, durMs: n2 / sr2 * 1000 };
    if (cancel) out.mrCancel = { applied: cancel.applied, peak: cancel.peak, corr: cancel.corr, snr: cancel.snr, lagMs: cancel.lagMs };
    return out;
  }
  const tAt = (T, j) => T.t0 + j * T.hop;
  const jAt = (T, ms) => Math.round((ms - T.t0) / T.hop);

  /* 채점 기준 세 단계 — 기준(악보 음 또는 원곡 가수의 실제 높이 · 시작)에서 벗어난 만큼만 깎는다. 기준과 같으면(0¢ · 0ms) 어느 단계든 100점.
     전공 = 처음부터 쓰던 값(녹음할 때 저장하는 판정도 이 값 — 원본은 그대로 두고 화면에서만 다른 단계로 다시 매긴다). 중급 · 초보는 점점 넉넉하게. */
  const LEVELS = {
    easy: { name: "초보", pitchOk: 55, pitchWarn: 95, pitchZero: 200, timeOk: 150, timeWarn: 260, timeZero: 400 },
    mid: { name: "중급", pitchOk: 40, pitchWarn: 70, pitchZero: 160, timeOk: 110, timeWarn: 200, timeZero: 320 },
    pro: { name: "전공", pitchOk: LIM.pitchOk, pitchWarn: LIM.pitchWarn, pitchZero: 120, timeOk: LIM.timeOk, timeWarn: LIM.timeWarn, timeZero: LIM.search }
  };
  /* 악보와 원곡 비교에 같은 경계·점수를 쓴다. 못 잰 값을 0점이나 오차 0으로 바꾸지 않는다. level 이 없으면 전공(녹음할 때와 같은 값). */
  function grade(cents, onsetMs, level) {
    const L = LEVELS[level] || LEVELS.pro;
    function axis(v, ok, warn, zero) {
      if (!Number.isFinite(v)) return ["none", null];
      const d = Math.abs(v);
      if (d <= ok) return ["ok", 100];
      if (d <= warn) return ["warn", Math.min(99, Math.round(100 - 30 * (d - ok) / (warn - ok)))];
      return ["bad", Math.max(0, Math.min(69, Math.round(70 * (zero - d) / (zero - warn))))];
    }
    const [pSt, pScore] = axis(cents, L.pitchOk, L.pitchWarn, L.pitchZero);
    const [tSt, tScore] = axis(onsetMs, L.timeOk, L.timeWarn, L.timeZero);
    return { pSt, pScore, tSt, tScore };
  }
  // 원곡은 각 항목을 별도로 검사한다. 여러 음 중 하나만 잡힌 항목은 개별 표에서만 보여 준다.
  function referenceSummary(notes,expected=notes.length) {
    if (expected<3) return summary(notes);
    const enough=k=>notes.filter(n=>Number.isFinite(n[k])).length>=2;
    const pitch=enough("pScore"), beat=enough("tScore");
    const result=summary(notes.map(n=>({...n,
      ...(!pitch?{pScore:null,pSt:"none"}:{}),...(!beat?{tScore:null,tSt:"none"}:{})})));
    return result;
  }
  function summary(notes) {
    const avg = k => {
      const a = notes.map(r => r[k]).filter(Number.isFinite);
      return a.length ? Math.round(mean(a)) : null;
    };
    const pitch = avg("pScore"), timing = avg("tScore");
    const score = pitch == null ? timing : timing == null ? pitch : Math.round(0.55 * pitch + 0.45 * timing);
    let st = score == null ? "none" : score >= 85 ? "ok" : score >= 70 ? "warn" : "bad";
    /* 한 축이 계속 어긋나도 다른 축의 높은 점수에 묻히지 않도록 한다. */
    if (st === "ok" && (notes.some(r => r.pSt === "bad" || r.tSt === "bad") ||
        ["pSt", "tSt"].some(k => notes.some(r => r[k] === "warn") && !notes.some(r => r[k] === "ok")))) st = "warn";
    return { pitch, timing, score, st };
  }

  /* 음별 시간 구간을 먼저 정한다. 같은 소리 시작이 앞뒤 두 음에 잡히지 않게
     이웃한 두 박의 중간에서 나누고, 음의 목표 높이는 여기서 전혀 쓰지 않는다. */
  function attacks(T, notes, voiced) {
    const E = T.edb || T.db;
    const side = (j, dir) => {
      const a = [];
      for (let k = 0; k < 6; k++, j += dir) if (voiced(j)) a.push(T.midi[j]);
      return a.length >= 4 ? median(a) : NaN;
    };
    return notes.map((x, i) => {
      const ms = x.recMs, prev = notes[i - 1], next = notes[i + 1];
      const lo = Math.max(ms - LIM.search, prev ? (prev.recMs + ms) / 2 : -Infinity);
      const hi = Math.min(ms + LIM.search, next ? (ms + next.recMs) / 2 : Infinity);
      const a = Math.max(0, Math.ceil((lo - T.t0) / T.hop)), b = Math.min(T.midi.length, Math.floor((hi - T.t0) / T.hop) + 1);
      let on = -1, cost = Infinity;
      for (let j = a; j < b; j++) {
        if (!voiced(j) || (next && tAt(T, j) >= (ms + next.recMs) / 2)) continue;
        /* 최소 40ms는 소리가 이어져야 한다. 분석 창이 한두 번 끊어져도 같은 음으로 본다. */
        let count = 0;
        for (let k = j; k < j + 5; k++) if (voiced(k)) count++;
        if (count < 4) continue;
        const fresh = !voiced(j - 1) && !voiced(j - 2) && !voiced(j - 3);
        /* 같은 음을 다시 낼 때는 앞서 작아졌다가 커지는 지점만 잡는다. */
        const rise = !fresh && voiced(j - 4) && E[j] - E[j - 1] >= 3 &&
          Math.min(E[j - 4], E[j], E[j + 1]) - Math.min(E[j - 2], E[j - 1]) >= 6;
        let penalty = 0;
        if (!fresh && !rise) {
          /* 이어 부른 두 음은 앞뒤가 구별되는 계단일 때만 잰다. 계속 같은 음을
             끌거나 음을 서서히 밀어 올리면 박자 근거가 없으므로 판정을 보류한다. */
          const before = side(j - 2, -1), after = side(j + 2, 1);
          const middle = (before + after) / 2, dir = Math.sign(after - before);
          const step = voiced(j - 1) ? (T.midi[j] - T.midi[j - 1]) * dir : null;
          if (!(Math.abs(after - before) >= 0.7) || (step != null && step < 0.15)) continue;
          if ((T.midi[j] - middle) * dir < 0 || (voiced(j - 1) && (T.midi[j - 1] - middle) * dir >= 0)) continue;
          const left = voiced(j - 2) ? j - 2 : j - 3;
          if (!voiced(left) || !voiced(j + 2) ||
              Math.abs(T.midi[left] - before) > 0.4 || Math.abs(T.midi[j + 2] - after) > 0.4) continue;
          penalty = 70;
        }
        /* 긴 분석 창은 실제 소리보다 일찍 반응한다. 짧은 창의 세기가
           올라오기 전이라면 그 안에서만 시작을 보정한다. */
        let at = j;
        if (fresh) {
          const target = Math.max(E[j], E[j + 1], E[j + 2], E[j + 3]) - 12;
          while (at < j + 3 && E[at] < target && tAt(T, at + 1) <= hi) at++;
        }
        const c = Math.abs(tAt(T, at) - ms) + penalty;
        if (c < cost) { on = at; cost = c; }
      }
      return on;
    });
  }

  /* notes: [{midi, recMs, spanMs(다음 음까지 · 마지막은 길이), marks, dyn, pos, n, label, lyric}] (녹음 안 시각 · 지연 보정 끝)
     occ: [{pos, n, label, recMs, lenMs}] · points: {자리: [{k, text}]} · upto: 이 시각(녹음 ms) 뒤 음은 빼기(멈춘 뒤) */
  function judge(T, notes, occ, points, opt) {
    opt = opt || {};
    const N = T.midi.length, upto = opt.upto != null ? opt.upto : Infinity;
    notes = notes.filter(x => x.recMs + Math.min(x.spanMs, 200) <= upto);
    occ = occ.filter(o => notes.some(x => x.pos === o.pos) || o.recMs + o.lenMs <= upto);
    /* 목소리 프레임 · 바닥 소리 */
    const vdb = [], alldb = [];
    for (let j = 0; j < N; j++) { alldb.push(T.db[j]); if (Number.isFinite(T.midi[j])) vdb.push(T.db[j]); }
    /* 긴 녹음(전곡)은 무음 비율이 작아 하위 5%를 바닥으로 본다. 여백이 거의 없으면 목소리 중앙값 기준으로 보정한다. */
    const vMed = median(vdb);
    const sortedDb = alldb.length ? Float64Array.from(alldb).sort() : null;
    let floor = sortedDb ? sortedDb[Math.floor(sortedDb.length * (N > 2000 ? 0.05 : 0.1))] : -90;
    if (vdb.length > N * 0.9) floor = Math.min(vMed - 12, floor);
    const gate = Number.isFinite(vMed)
      ? Math.max(-60, Math.min(floor + 6, Math.max(floor + 3, vMed - 5)))
      : Math.max(-60, floor + 6);
    const voiced = j => j >= 0 && j < N && Number.isFinite(T.midi[j]) && T.db[j] > gate;
    let vN = 0; for (let j = 0; j < N; j++) if (voiced(j)) vN++;
    const expected = notes.reduce((s, x) => s + Math.min(x.spanMs, 1500), 0);
    const voicedMs = vN * T.hop;
    const minMs = Math.max(Math.min(LIM.silentMs, expected * 0.35), Math.min(8000, expected * LIM.silentFrac));
    if (!notes.length || voicedMs < minMs) return { silent: true, voicedMs, totalVoicedMs: voicedMs, notes: [], measures: [] };

    /* 옥타브 — 남자가 한 옥타브 낮게 부르는 등. 음마다 창 안 목소리 − 목표의 중앙값 */
    const diffs = [];
    notes.forEach(x => { const a = jAt(T, x.recMs - 100), b = jAt(T, x.recMs + Math.min(x.spanMs, 800)); for (let j = Math.max(0, a); j < Math.min(N, b); j++) if (voiced(j)) diffs.push(T.midi[j] - x.midi); });
    const dm = median(diffs), oct = Math.abs(dm) >= 9 ? Math.round(dm / 12) * 12 : 0;
    const dev = (j, m) => (T.midi[j] - oct - m) * 100;   /* cents */
    const E = T.edb || T.db, medE = (a, b) => { const v = []; for (let j = Math.max(0, a); j <= Math.min(N - 1, b); j++) v.push(E[j]); return median(v); };
    const FR = [];   /* 음마다 소리 난 줄(on ~ e) — 이음 곡선에 쓴다 */
    const starts = attacks(T, notes, voiced);
    const res = notes.map((x, i) => {
      const next = notes[i + 1];
      const r = { pos: x.pos, n: x.n, k: x.k, midi: x.midi, lyric: x.lyric, marks: x.marks || [], dyn: x.dyn || "", recMs: x.recMs, spanMs: x.spanMs, durMs: x.durMs };
      if (x.pickup) r.pickup = true;
      const nextOn = next ? (starts[i + 1] >= 0 ? starts[i + 1] : jAt(T, next.recMs)) : N;
      const endLim = Math.min(nextOn - 1, N - 1, jAt(T, x.recMs + x.spanMs + 120));
      let on = starts[i];
      if (on < 0) {
        /* 시작이 안 보이면 박자는 유보하되, 음 구간 안에서 안정된 지속음이 잡히면 음정만 잰다. */
        const start0 = Math.max(0, jAt(T, x.recMs));
        const scanHi = Math.min(endLim, start0 + Math.max(2, Math.floor(Math.min(x.spanMs * 0.35, 180) / T.hop)));
        let found = -1;
        for (let j = start0; j <= scanHi; j++) { if (voiced(j)) { found = j; break; } }
        if (found < 0) { r.missed = true; return r; }
        on = found;
        r.legato = true;
      }
      let e = on, gap = 0, dip = 0, liveFrames = 0;
      for (let j = on; j <= endLim; j++) {
        if (voiced(j)) { e = j; gap = 0; dip = 0; liveFrames++; }
        /* 소리가 계속 나는데 비브라토·숨소리·반주로 또렷함만 잠깐 흔들린 경우는 60ms까지 이어 본다. 실제 무음은 20ms에서 끊어 스타카토 길이를 지킨다. */
        else if (T.db[j] > gate && ++dip <= 6) { gap = 0; }
        else if (++gap > 2) break;
      }
      /* 한두 줄 잡음, 앞 음의 짧은 꼬리 제외. */
      if (liveFrames < 4 || (r.legato && liveFrames * T.hop < Math.min(150, x.spanMs * 0.35))) { r.missed = true; return r; }
      const soundMs = (e - on + 1) * T.hop;
      r.ratio = Math.round(soundMs / x.spanMs * 100) / 100;
      /* 다음 음 전 쉼 */
      if (next) { let s = 0; const jn = Math.min(N - 1, jAt(T, next.recMs + 60)); for (let j = e + 1; j <= jn; j++) { if (voiced(j)) break; s++; } r.gapMs = s * T.hop; }
      const L = e - on + 1, ca = on + Math.floor(L * 0.2), cb = on + Math.max(Math.floor(L * 0.2) + 1, Math.ceil(L * 0.8));
      const cs = []; for (let j = ca; j < cb; j++) if (voiced(j)) cs.push(dev(j, x.midi));
      if (!cs.length) for (let j = on; j <= e; j++) if (voiced(j)) cs.push(dev(j, x.midi));
      /* 두 높이가 섞이거나 흔들려 실제로 내지 않은 중간값이 나왔다면 유보한다. */
      const center = median(cs);
      if (cs.filter(c => Math.abs(c - center) <= 100).length <= cs.length / 2) { r.missed = true; return r; }
      if (!r.legato) r.onsetMs = Math.round(tAt(T, on) - x.recMs);
      r.cents = Math.round(center);
      const head = []; for (let j = on; j < on + 3 && j <= e; j++) if (voiced(j)) head.push(dev(j, x.midi));
      r.scoop = head.length ? Math.round(r.cents - median(head)) : 0;   /* + 면 아래에서 끌어올림 */
      const ds = []; for (let j = on; j <= e; j++) ds.push(T.db[j]);
      r.dbRel = Math.round((median(ds) - vMed) * 10) / 10;
      let mx = -Infinity, mj = on; for (let j = on; j <= Math.min(e, on + 10); j++) if (T.db[j] > mx) { mx = T.db[j]; mj = j; }
      let rise = mj; for (let j = on; j <= mj; j++) if (T.db[j] >= mx - 3) { rise = j; break; }
      r.attackMs = (rise - on) * T.hop; r.peakRel = Math.round((mx - vMed) * 10) / 10;
      /* 내 피드백 기준 값 — 짧은 창 세기 · 음 끝 음정 */
      const r1 = v => Math.round(v * 10) / 10;
      const sus = L >= 25 ? medE(on + Math.max(12, Math.floor(L * 0.3)), on + Math.floor(L * 0.85)) : NaN;
      if (isFinite(sus)) { let pk = -Infinity; for (let j = Math.max(0, on - 2); j <= Math.min(N - 1, on + 8); j++) pk = Math.max(pk, E[j]); r.headDb = r1(pk - sus); }
      if (L >= 50) r.fadeDb = r1(medE(on + Math.floor(L * 0.75), e) - medE(on + Math.floor(L * 0.25), on + Math.floor(L * 0.6)));
      if (L >= 30) { const cm = [], ct = []; for (let j = on + Math.floor(L * 0.2); j < on + Math.floor(L * 0.6); j++) if (voiced(j)) cm.push(dev(j, x.midi));
        for (let j = on + Math.floor(L * 0.65); j < on + Math.floor(L * 0.95); j++) if (voiced(j)) ct.push(dev(j, x.midi));
        if (cm.length >= 3 && ct.length >= 3) r.tailCents = Math.round(median(ct) - median(cm)); }
      FR[i] = { on, e, liveFrames, lv: medE(on + Math.floor(L * 0.2), on + Math.max(Math.floor(L * 0.2), Math.floor(L * 0.8))) };
      return r;
    });

    /* 다음 음까지 이음 곡선 — 앞 음 가운데 ~ 다음 음 가운데의 세기를 두 음 중 작은 쪽 세기 기준 dB 로(10ms 마다).
       끊김 판정(얼마나 · 얼마 동안 줄었나)은 기준 단계마다 다르니 vc-habit.js 가 이 곡선으로 한다 */
    res.forEach((r, i) => { const a = FR[i], b = FR[i + 1]; if (!a || !b) return;
      const ja = a.on + Math.floor((a.e - a.on + 1) * 0.5), jb = Math.min(b.on + Math.floor((b.e - b.on + 1) * 0.5), jAt(T, res[i + 1].recMs + 250));
      if (jb <= ja) return; const ref = Math.min(a.lv, b.lv); if (!isFinite(ref)) return;
      const c = []; for (let j = ja; j <= jb; j++) c.push(Math.round(E[j] - ref)); r.joinCurve = c; });

    /* 음 점수 */
    res.forEach(r => {
      Object.assign(r, grade(r.cents, r.onsetMs));
      if (r.missed) return;
      if (r.marks.includes("stacc")) r.sSt = r.ratio <= LIM.staccOk ? "ok" : r.ratio <= LIM.staccWarn ? "warn" : "bad";
    });
    const top = Math.max(...notes.map(x => x.midi));

    /* 마디 */
    const measures = occ.map(o => {
      const R = res.filter(r => r.pos === o.pos), P = (points && points[o.pos]) || [];
      const m = { pos: o.pos, n: o.n, label: o.label || String(o.n), notes: R.map(r => res.indexOf(r)), points: [], strain: [] };
      if (!R.length) { m.empty = true; return m; }
      Object.assign(m, summary(R));
      if (m.score == null) return m;
      const live = R.filter(r => !r.missed);
      m.dbRel = live.length ? Math.round(median(live.map(r => r.dbRel)) * 10) / 10 : null;
      /* 연습 포인트 — 표시한 것 + 악보의 스타카토 점 */
      const kinds = new Set(P.map(p => p.k)); if (R.some(r => r.marks.includes("stacc"))) kinds.add("stacc");
      kinds.forEach(k => {
        const text = (P.find(p => p.k === k) || {}).text || "";
        if (k === "stacc") {
          let S = R.filter(r => r.marks.includes("stacc")); if (!S.length) S = R.filter(r => r.spanMs <= 700);
          S = S.filter(r => !r.missed); if (!S.length) { m.points.push({ k, ok: null, val: "잴 음 없음" }); return; }
          const avg = mean(S.map(r => r.ratio)), bad = S.filter(r => r.ratio > LIM.staccWarn).length;
          m.points.push({ k, ok: avg <= LIM.staccOk && !bad, val: `음 길이 ${Math.round(avg * 100)}%`, goal: `${Math.round(LIM.staccOk * 100)}% 아래`, detail: S.map(r => Math.round(r.ratio * 100) + "%").join(" · ") });
        } else if (k === "dyn") {
          const D = live.filter(r => r.dyn && r.dyn !== "cresc" && r.dyn !== "dim"), want = { pp: -6, p: -3, mp: -1, mf: 1, f: 3, ff: 6 };
          const cr = R.find(r => r.dyn === "cresc" || r.dyn === "dim");
          if (cr && live.length >= 2) { const d = live[live.length - 1].dbRel - live[0].dbRel, up = cr.dyn === "cresc";
            m.points.push({ k, ok: up ? d >= LIM.dynStep : d <= -LIM.dynStep, val: `처음→끝 ${d > 0 ? "+" : ""}${d.toFixed(1)}dB`, goal: up ? `+${LIM.dynStep}dB 넘게 (점점 세게)` : `−${LIM.dynStep}dB 넘게 (점점 여리게)` }); }
          else if (D.length) { const d = D[0].dyn, v = median(D.map(r => r.dbRel)), w = want[d];
            m.points.push({ k, ok: w < 0 ? v <= w + 1 : v >= w - 1, val: `내 평소보다 ${v > 0 ? "+" : ""}${v.toFixed(1)}dB`, goal: `${d} — ${w > 0 ? "+" : ""}${w}dB쯤` }); }
          else m.points.push({ k, ok: null, val: `내 평소보다 ${m.dbRel > 0 ? "+" : ""}${m.dbRel}dB`, goal: text || "악보에 셈여림이 없어 크기만 보여요" });
        } else if (k === "breath") {
          const first = R[0], i0 = res.indexOf(first), pr = res[i0 - 1];
          const g = pr && pr.gapMs != null ? pr.gapMs : null;
          m.points.push({ k, ok: g == null ? null : g >= LIM.breathGap, val: g == null ? "앞 음 없음" : `앞에서 쉰 ${g}ms`, goal: `${LIM.breathGap}ms 넘게` });
        } else if (k === "high") {
          const highest = Math.max(...R.map(x => x.midi)), h = live.find(r => r.midi === highest);
          if (!h) { m.points.push({ k, ok: null, val: "고음 측정 보류" }); return; }
          m.points.push({ k, ok: Math.abs(h.cents) <= LIM.highCents && h.scoop <= LIM.highScoop, val: `${h.lyric ? "‘" + h.lyric + "’ " : ""}${h.cents > 0 ? "+" : ""}${h.cents}¢ · 끌어올림 ${Math.max(0, h.scoop)}¢`, goal: `±${LIM.highCents}¢ 안 · 끌어올림 ${LIM.highScoop}¢ 아래` });
        } else m.points.push({ k, ok: null, val: text || "직접 확인", goal: "앱이 못 재요 — 들어 보고 판단" });
      });
      /* 힘 들어감 단서 — 추정 */
      const sharp = live.filter(r => r.midi >= top - 2 && r.cents > LIM.sharpHigh);
      if (sharp.length) m.strain.push(`고음 ${sharp.length}개가 +${Math.max(...sharp.map(r => r.cents))}¢ 높게 뜸`);
      const spike = live.filter(r => r.peakRel > LIM.spikeDb);
      if (spike.length) m.strain.push(`소리 크기 급히 ↑ (평소보다 +${Math.max(...spike.map(r => r.peakRel)).toFixed(0)}dB)`);
      const hard = live.filter(r => !r.legato && r.attackMs < LIM.hardMs && r.peakRel > 6);
      if (hard.length >= 2) m.strain.push(`급한 소리 시작 ${hard.length}번`);
      return m;
    });
    const live = res.filter(r => !r.missed);
    const matchedMs = FR.reduce((sum, f) => sum + f.liveFrames * T.hop, 0);
    if (!live.length || matchedMs < minMs) return { silent: true, voicedMs: matchedMs, totalVoicedMs: voicedMs, notes: [], measures: [] };
    const { pitch, timing, score } = summary(res);
    const out = { silent: false, voicedMs: matchedMs, octave: oct, notes: res, measures, hop: T.hop, pitch, timing, total: score };
    const pts = measures.flatMap(m => m.points).filter(p => p.ok != null);
    out.pointsOk = pts.filter(p => p.ok).length; out.pointsN = pts.length;
    out.missed = res.length - live.length;
    return out;
  }

  /* 시간표 → 녹음 안 음 목록. 고른 자리 from~to 의 음 + 그 소절로 들어가는 못갖춘 음(첫 마디 판정에 넣음).
     recAt = 곡 시각 atMs 가 녹음 안에서 「들린」 시각(지연 보정 포함). 앞 여유 동안 부른 음은 여기 없으니 판정 · 점수에 안 들어간다 */
  function place(tl, from, to, recAt, atMs) {
    const S = G.VCSONG, occ = S.occRange(tl, from, to); if (!occ.length) return { notes: [], occ: [] };
    if (atMs == null) atMs = occ[0].startMs;
    const pk = S.pickupNotes(tl, from).map(x => Object.assign({}, x, { pos0: x.pos, pos: from, pickup: true }));
    const sung = pk.concat(S.sungNotes(tl, from, to)), at = ms => recAt + ms - atMs;
    const notes = sung.map((x, i) => { const nx = sung[i + 1], gapTo = nx ? nx.startMs - x.startMs : x.durMs;
      return Object.assign({}, x, { recMs: at(x.startMs), spanMs: Math.max(40, Math.min(gapTo, gapTo > x.durMs * 1.5 ? x.durMs : gapTo)) }); });
    return { notes, occ: occ.filter(o => o.sing).map(o => ({ pos: o.pos, n: o.n, label: o.label, recMs: at(o.startMs), lenMs: o.lenMs })) };
  }

  /* 기록용 작은 음 높이 줄 — 50ms 마다 (cent/10 정수, 무음 = null). 기기 저장소에만 (비교 그림) */
  function compact(T) { const k = Math.round(50 / T.hop), out = []; for (let j = 0; j < T.midi.length; j += k) { const v = T.midi[j]; out.push(isNaN(v) ? null : Math.round(v * 10)); } return { step: 50, t0: T.t0, v: out }; }

  const api = { LIM, LEVELS, track, cancelMr, mrRef, grade, summary, referenceSummary, judge, place, compact, median, hz2midi };
  G.VCA = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
