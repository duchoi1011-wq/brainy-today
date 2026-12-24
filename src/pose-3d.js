/* 🧊 3D 동작 보기 — 맨몸 스쿼트 한 동작 (#3d · 2026-12-24 시험 — 남길 기준 · 지울 날 2027-01-23 은 프로젝트 「운동 자세」 PROJECT.md 맨 위 줄)
   손으로 돌려 보고 천천히 움직여 보는 입체 인체 모형.
   들어오기: 교과서(#book) 머리 칸 「🧊 3D 스쿼트」 · 주소 #3d 바로. 나가기: 「← 교과서」 · Esc. 다시 열면 동작 위치 · 방향 · 비교 · 강조 · 재생이 그대로(이 기기 localStorage ps.3d).
   위키 운동 자료가 없어도 보인다 — 몸 치수 · 동작은 이 파일 안에서 계산한다(위키 자세 기준이 아니라 그림용 모형). 운동 기록 · 카메라 · 서버는 읽지도 쓰지도 않는다.
   그리기: WebGL 한 장. 몸 = 둥근 원뿔 · 공을 부드럽게 이은 거리장(SDF)을 광선으로 따라가(레이 마칭) 깊이 가림 · 빛 셋(주광 · 보조 · 윤곽) · 부드러운 그림자 · 바닥 고리.
   WebGL 이 없으면 캔버스 2D 로 마디를 먼 것부터 그린다. 바깥 파일 · 전송 · 소리 · 유료 호출 없음.
   비교 예시(뒤꿈치 · 무릎 방향)는 두 모형을 나란히 그리는 그림일 뿐 — 내 자세를 재거나 판정하지 않는다. */
window.SQ3D = (() => {
  const D2R = Math.PI / 180, KEY = "ps.3d";
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.sqrt(dot(a, a)), norm = a => mul(a, 1 / (len(a) || 1));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const VIEWS = { front: 0, side: Math.PI / 2, back: Math.PI }, VLAB = { front: "앞", side: "옆", back: "뒤" };
  /* 비교 예시 — 왼쪽 A(기본) · 오른쪽 B. 고르면 차이가 잘 보이는 방향으로 돌린다 */
  const CMP = {
    "": { lab: "하나만 보기" },
    heel: { lab: "뒤꿈치", view: "side", A: "뒤꿈치 붙임", B: "뒤꿈치 들림", vr: "heel", mark: 1,
      cap: "왼쪽은 발바닥 전체가 바닥에 붙은 채, 오른쪽은 뒤꿈치가 들린 채 내려가요. 옆에서 보면 오른쪽은 발 뒤쪽에 틈이 생기고, 무릎이 발끝보다 더 앞으로 나가요." },
    knee: { lab: "무릎 방향", view: "front", A: "무릎 → 발끝 방향", B: "무릎이 안으로", vr: "knee", mark: 2,
      cap: "왼쪽은 무릎이 발끝과 같은 쪽으로 벌어지고, 오른쪽은 내려갈수록 무릎이 안쪽으로 모여요. 앞에서 보면 차이가 잘 보여요." } };
  const CUES = ["발바닥 전체 — 특히 뒤꿈치가 바닥에 붙은 채로 내려가고 올라와요.", "무릎은 발끝과 같은 방향으로 벌어져요.", "엉덩이를 뒤로 빼면서 몸통도 함께 앞으로 기울어요. 등은 곧게."];
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } };
  const S = Object.assign({ t: 0.55, view: "side", cmp: "", hl: true, slow: false, play: false }, read() || {});
  if (!CMP[S.cmp]) S.cmp = "";
  if (!VIEWS.hasOwnProperty(S.view)) S.view = "front";
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  let saveT = 0;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }, 200); };

  /* ── 몸 · 동작 (미터 · y 위 · z 앞 · x 모형의 왼쪽). 발은 바닥에 고정, 무릎은 두 마디 IK 로 발끝 방향 ── */
  const SH = 0.42, TH = 0.43, PSI = 15 * D2R;
  function ik(H, A, l1, l2, pole){
    const ha = sub(A, H), d0 = len(ha), u = mul(ha, 1 / d0), d = Math.min(d0, l1 + l2 - 1e-4);
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
    const v = norm(sub(pole, mul(u, dot(pole, u))));
    return add(add(H, mul(u, x)), mul(v, h));
  }
  /* d = 깊이 0(선 자세) ~ 1(맨 아래). vr: "" 기본 · "heel" 뒤꿈치 들림 · "knee" 무릎이 안으로.
     돌려주는 24점 — 셰이더 uJ 순서와 같다: P A C X U Nt Hd · lS lE lW · rS rE rW · lH lK lA lB lT · rH rK rA rB rT · F (X U F 는 방향) */
  function pose(d, vr){
    const e = clamp(d, 0, 1), heel = vr === "heel", knee = vr === "knee";
    const a = (heel ? lerp(4, 46, e) : lerp(4, 35, e)) * D2R;          // 정강이 앞 기울기
    const th = lerp(6, heel ? 98 : 101, e) * D2R;                        // 넙다리(세로에서)
    const ph = (heel ? lerp(3, 20, e) : lerp(3, 38, e)) * D2R;          // 몸통 앞 기울기
    const lift = heel ? lerp(0, 24, e) * D2R : 0;                        // 뒤꿈치 들림 — 발볼을 축으로
    const BALL = [0.13, 0.02], rot = (z, y) => [z * Math.cos(lift) + y * Math.sin(lift), -z * Math.sin(lift) + y * Math.cos(lift)];
    const fp = q => { const r = rot(q[0] - BALL[0], q[1] - BALL[1]); return [BALL[0] + r[0], BALL[1] + r[1]]; };
    const ank = fp([0, 0.085]), hee = fp([-0.065, 0.04]), toe = fp([0.165, 0.03]);
    const foot = s => { const ox = s * 0.14, c = Math.cos(PSI), n = Math.sin(PSI) * s, W = q => [ox + n * q[0], q[1], c * q[0]]; return { A: W(ank), B: W(hee), T: W(toe) }; };
    const fl = foot(1), fr = foot(-1);
    const az = fl.A[2], ay = fl.A[1], kz = az + SH * Math.sin(a), ky = ay + SH * Math.cos(a);
    const P = [0, ky + TH * Math.cos(th), kz - TH * Math.sin(th)];
    const X = [1, 0, 0], U = [0, Math.cos(ph), Math.sin(ph)], F = [0, -Math.sin(ph), Math.cos(ph)];
    const leg = (s, f) => { const H = add(P, mul(X, s * 0.092)), k = knee ? lerp(0, 28, e) * D2R : 0, an = PSI - k;
      return [H, ik(H, f.A, TH, SH, [s * Math.sin(an), 0.12, Math.cos(an)]), f.A, f.B, f.T]; };
    const g = lerp(6, 86, e) * D2R, dl = lerp(10, 5, e) * D2R, bend = lerp(14, 6, e) * D2R;   // 팔: 내려갈수록 앞으로 나란히
    const arm = s => { const Sh = add(add(P, mul(U, 0.465)), add(mul(X, s * 0.172), mul(F, -0.012)));
      const dir = norm([s * Math.sin(dl), -Math.cos(g) * Math.cos(dl), Math.sin(g) * Math.cos(dl)]), up2 = [0, Math.sin(g), Math.cos(g)];
      const E = add(Sh, mul(dir, 0.285)), fd = norm(add(mul(dir, Math.cos(bend)), mul(up2, Math.sin(bend))));
      return [Sh, E, add(E, mul(fd, 0.25))]; };
    const hp = ph * 0.45, hu = [0, Math.cos(hp), Math.sin(hp)], hf = [0, -Math.sin(hp), Math.cos(hp)];
    const Nt = add(add(P, mul(U, 0.49)), mul(hu, 0.075)), Hd = add(add(Nt, mul(hu, 0.1)), mul(hf, 0.012));
    const A = add(P, mul(U, 0.23)), C = add(add(P, mul(U, 0.37)), mul(F, 0.008));
    return [P, A, C, X, U, Nt, Hd, ...arm(1), ...arm(-1), ...leg(1, fl), ...leg(-1, fr), F];
  }
  const DIRS = new Set([3, 4, 23]);
  const place = (J, yaw, ox) => { const c = Math.cos(yaw), s = Math.sin(yaw);
    return J.map((p, i) => { const q = [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; return DIRS.has(i) ? q : [q[0] + ox, q[1], q[2]]; }); };
  const boxOf = J => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    J.forEach((p, i) => { if (DIRS.has(i)) return; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } });
    lo[1] = 0; const m = 0.16; return { c: [0, 1, 2].map(k => (lo[k] + hi[k]) / 2), h: [0, 1, 2].map(k => (hi[k] - lo[k]) / 2 + m) }; };

  /* ── 동작 재생: 한 번 = 내려가기 42% · 멈춤 10% · 올라오기 38% · 멈춤 10% ── */
  const depthAt = p => p < 0.42 ? ease(p / 0.42) : p < 0.52 ? 1 : p < 0.9 ? 1 - ease((p - 0.52) / 0.38) : 0;
  const dirAt = p => p < 0.42 ? 1 : p >= 0.52 && p < 0.9 ? -1 : 0;
  const invEase = y => 0.5 - Math.sin(Math.asin(clamp(1 - 2 * y, -1, 1)) / 3);
  let phase = 0.42 * invEase(S.t), moveDir = 0;

  /* ── 화면 ── */
  let root = null, stage = null, canvas = null, gl = null, prog = null, U_ = {}, ctx2 = null, mode = "", active = false;
  let raf = 0, last = 0, frames = 0, ro = null, q = 1, slowN = 0, ftimes = [];
  let yaw = VIEWS[S.view], yawTo = null, pitch = 10 * D2R, drag = null, vel = 0, cw = 0, chh = 0, cam = null, figs = [];
  const figList = () => { const c = CMP[S.cmp]; return S.cmp ? [{ vr: "", ox: -0.72 }, { vr: c.vr, ox: 0.72 }] : [{ vr: "", ox: 0 }]; };

  const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const NAMES = "P,A,C,X,U,Nt,H,lS,lE,lW,rS,rE,rW,lH,lK,lA,lB,lT,rH,rK,rA,rB,rT,F".split(",");
  const ld = k => `void ld${k}(){${NAMES.map((n, i) => `${n}=uJ[${k * 24 + i}];`).join("")}}`;
  const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;uniform vec3 uJ[48];uniform vec3 uCp,uCf,uCr,uCu;uniform float uTh,uAsp,uN,uHl,uMark;
uniform vec3 uB0c,uB0h,uB1c,uB1h,uUc,uUh;uniform vec4 uFl;
vec3 ${NAMES.join(",")};
${ld(0)}
${ld(1)}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float sdCap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float sdRC(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba);float rr=r1-r2;float a2=l2-rr*rr;float il2=1./l2;
 vec3 pa=p-a;float y=dot(pa,ba);float z=y-l2;vec3 xv=pa*l2-ba*y;float x2=dot(xv,xv);float y2=y*y*l2;float z2=z*z*l2;float k=sign(rr)*rr*rr*x2;
 if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il2-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il2-r1;return(sqrt(x2*a2*il2)+y*rr)*il2-r1;}
float sdBox(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
vec3 hand(vec3 w,vec3 e){return w+normalize(w-e)*.05;}
float dTorso(vec3 p){return min(min(sdCap(p,P+X*.08+U*.035-F*.012,P-X*.08+U*.035-F*.012,.105),sdRC(p,P+U*.09-F*.005,A,.112,.102)),min(sdRC(p,A,C-U*.03,.102,.118),min(sdCap(p,C+X*.058+F*.005,C-X*.058+F*.005,.118),sdCap(p,lS,rS,.052))));}
float body(vec3 p){
 vec3 hu=normalize(H-Nt);
 float d=sdCap(p,P+X*.08+U*.035-F*.012,P-X*.08+U*.035-F*.012,.105);
 d=smin(d,sdRC(p,P+U*.09-F*.005,A,.112,.102),.06);
 d=smin(d,sdRC(p,A,C-U*.03,.102,.118),.06);
 d=smin(d,sdCap(p,C+X*.058+F*.005,C-X*.058+F*.005,.118),.05);
 d=smin(d,sdCap(p,lS,rS,.052),.06);
 d=smin(d,sdRC(p,(lS+rS)*.5-F*.01,Nt,.058,.046),.04);
 d=smin(d,length(p-H)-.098,.035);
 d=smin(d,length(p-(H-hu*.045+F*.025))-.072,.04);
 d=smin(d,length(p-(lH-F*.06+X*.012-U*.012))-.085,.05);
 d=smin(d,length(p-(rH-F*.06-X*.012-U*.012))-.085,.05);
 d=smin(d,sdRC(p,lH,lK,.088,.054),.05);
 d=smin(d,sdRC(p,rH,rK,.088,.054),.05);
 d=smin(d,sdRC(p,lK,lA,.054,.036),.025);
 d=smin(d,sdRC(p,rK,rA,.054,.036),.025);
 d=smin(d,max(sdRC(p,lB,lT,.048,.04),-p.y),.03);
 d=smin(d,max(sdRC(p,rB,rT,.048,.04),-p.y),.03);
 d=smin(d,sdRC(p,lS,lE,.048,.037),.04);
 d=smin(d,sdRC(p,rS,rE,.048,.037),.04);
 d=smin(d,sdRC(p,lE,lW,.036,.027),.02);
 d=smin(d,sdRC(p,rE,rW,.036,.027),.02);
 d=smin(d,length(p-hand(lW,lE))-.04,.025);
 d=smin(d,length(p-hand(rW,rE))-.04,.025);
 return d;}
float mapD(vec3 p){float b=sdBox(p-uB0c,uB0h);float d=b+.25;if(b<.25){ld0();d=body(p);}
 if(uN>1.5){float c=sdBox(p-uB1c,uB1h);float e=c+.25;if(c<.25){ld1();e=body(p);}d=min(d,e);}return d;}
vec3 s2l(vec3 c){return pow(c,vec3(2.2));}
vec3 mat(vec3 p,out float hq,out float hg,out float mk,out float sh){
 if(uN>1.5&&sdBox(p-uB1c,uB1h)<sdBox(p-uB0c,uB0h))ld1();else ld0();
 hq=0.;hg=0.;mk=0.;sh=.18;
 vec3 hu=normalize(H-Nt);
 float m=dTorso(p);int id=0;float x;
 x=min(length(p-(lH-F*.06+X*.012-U*.012)),length(p-(rH-F*.06-X*.012-U*.012)))-.085;if(x<m){m=x;id=1;}
 x=min(length(p-H)-.098,length(p-(H-hu*.045+F*.025))-.072);if(x<m){m=x;id=2;}
 x=sdRC(p,(lS+rS)*.5-F*.01,Nt,.058,.046);if(x<m){m=x;id=3;}
 x=sdRC(p,lH,lK,.088,.054);if(x<m){m=x;id=4;}
 x=sdRC(p,rH,rK,.088,.054);if(x<m){m=x;id=5;}
 x=sdRC(p,lK,lA,.054,.036);if(x<m){m=x;id=6;}
 x=sdRC(p,rK,rA,.054,.036);if(x<m){m=x;id=7;}
 x=sdRC(p,lB,lT,.048,.04);if(x<m){m=x;id=8;}
 x=sdRC(p,rB,rT,.048,.04);if(x<m){m=x;id=9;}
 x=sdRC(p,lS,lE,.048,.037);if(x<m){m=x;id=10;}
 x=sdRC(p,rS,rE,.048,.037);if(x<m){m=x;id=11;}
 x=min(sdRC(p,lE,lW,.036,.027),length(p-hand(lW,lE))-.04);if(x<m){m=x;id=12;}
 x=min(sdRC(p,rE,rW,.036,.027),length(p-hand(rW,rE))-.04);if(x<m){m=x;id=13;}
 vec3 SKIN=s2l(vec3(.86,.65,.53)),SHIRT=s2l(vec3(.33,.42,.53)),SHORTS=s2l(vec3(.17,.18,.21)),SHOE=s2l(vec3(.9,.9,.88)),SOLE=s2l(vec3(.93,.45,.27)),HAIR=s2l(vec3(.13,.11,.1));
 vec3 col=SKIN;sh=.28;
 if(id==0){float w=dot(p-P,U);col=w>.135?SHIRT:SHORTS;if(w>.11&&w<.135)col=SHORTS*2.2;sh=.12;
  if(w<.11)hg=smoothstep(-.01,-.07,dot(p-P,F))*smoothstep(.11,.03,w);}
 else if(id==1){col=SHORTS;sh=.12;hg=smoothstep(.0,-.05,dot(p-(lH+rH)*.5,F));}
 else if(id==2){vec3 v=normalize(p-H);float hm=smoothstep(.02,.1,dot(v,hu)-dot(v,F)*.55+.12*(1.-abs(dot(v,X))));col=mix(SKIN,HAIR,hm);sh=mix(.28,.35,hm);}
 else if(id==4||id==5){vec3 h0=id==4?lH:rH,k0=id==4?lK:rK,a0=id==4?lA:rA;vec3 ax=k0-h0;float t=clamp(dot(p-h0,ax)/dot(ax,ax),0.,1.);
  if(t<.48){col=SHORTS;sh=.12;}vec3 c=cross(a0-h0,ax);vec3 hn=dot(c,c)>1e-8?normalize(c):X;vec3 fr=normalize(cross(hn,normalize(ax)));
  hq=smoothstep(-.35,.3,dot(normalize(p-(h0+ax*t)),fr))*smoothstep(.0,.14,t)*smoothstep(1.,.84,t);
  if(uMark>1.5)mk=smoothstep(.1,.045,length(p-k0));}
 else if(id==6||id==7){if(uMark>1.5)mk=smoothstep(.1,.045,length(p-(id==6?lK:rK)));}
 else if(id==8||id==9){vec3 b0=id==8?lB:rB,t0=id==8?lT:rT;vec3 fd=normalize(t0-b0);vec3 fu=normalize(vec3(0.,1.,0.)-fd*fd.y);
  float s=dot(p-(b0+fd*clamp(dot(p-b0,fd),0.,length(t0-b0))),fu);col=s<-.026?SOLE:SHOE;sh=.4;
  if(uMark>.5&&uMark<1.5)mk=smoothstep(.1,.035,dot(p-b0,fd));}
 else if(id==10||id==11){vec3 s0=id==10?lS:rS,e0=id==10?lE:rE;if(dot(p-s0,e0-s0)/dot(e0-s0,e0-s0)<.45){col=SHIRT;sh=.12;}}
 return col;}
vec2 iBox(vec3 ro,vec3 rd,vec3 h){vec3 m=1./(rd+vec3(1e-6));vec3 n=m*ro;vec3 k=abs(m)*h;vec3 t1=-n-k,t2=-n+k;
 float tN=max(max(t1.x,t1.y),t1.z),tF=min(min(t2.x,t2.y),t2.z);return(tN>tF||tF<0.)?vec2(-1.):vec2(tN,tF);}
vec3 calcN(vec3 p){const vec2 k=vec2(1.,-1.);float e=.0012;return normalize(k.xyy*mapD(p+k.xyy*e)+k.yyx*mapD(p+k.yyx*e)+k.yxy*mapD(p+k.yxy*e)+k.xxx*mapD(p+k.xxx*e));}
float softSh(vec3 ro,vec3 rd){vec2 b=iBox(ro-uUc,rd,uUh);if(b.y<0.)return 1.;float res=1.;float t=max(b.x,.015);
 for(int i=0;i<32;i++){float h=mapD(ro+rd*t);res=min(res,8.*h/t);t+=clamp(h,.015,.12);if(res<.004||t>b.y)break;}return clamp(res,0.,1.);}
float occ(vec3 p,vec3 n){float o=0.,s=1.;for(int i=1;i<=4;i++){float h=.02+.035*float(i);o+=(h-mapD(p+n*h))*s;s*=.7;}return clamp(1.-2.*o,0.,1.);}
float rings(vec2 q){float r=length(q);return(exp(-pow((r-.6)/.006,2.))*.55+exp(-pow((r-.92)/.0045,2.))*.3+exp(-pow((r-1.3)/.0035,2.))*.16)*smoothstep(1.9,.3,r);}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
 vec2 uv=(gl_FragCoord.xy/uRes)*2.-1.;
 vec3 ro=uCp,rd=normalize(uCf+uCr*uv.x*uTh*uAsp+uCu*uv.y*uTh);
 vec3 L=normalize(vec3(-.45,1.,.62)),Lf=normalize(vec3(.8,.3,.35)),Lr=normalize(vec3(.35,.55,-1.));
 vec3 col=mix(vec3(.02,.022,.027),vec3(.006,.007,.009),clamp(rd.y*1.8+.25,0.,1.));
 col+=vec3(.022,.027,.036)*exp(-dot(uv-vec2(0.,.15),uv-vec2(0.,.15))*1.6);
 float tH=-1.;vec2 bx=iBox(ro-uUc,rd,uUh);
 if(bx.y>0.){float t=max(bx.x,0.);for(int i=0;i<96;i++){float h=mapD(ro+rd*t);if(h<.0011*t){tH=t;break;}t+=h*.95;if(t>bx.y)break;}}
 float tF=rd.y<0.?-ro.y/rd.y:-1.;
 if(tH>0.&&(tF<0.||tH<tF)){
  vec3 p=ro+rd*tH,n=calcN(p);float hq,hg,mk,shn;vec3 alb=mat(p,hq,hg,mk,shn);
  vec3 QC=vec3(1.,.42,.16),GC=vec3(.95,.22,.52),MC=vec3(.25,.85,1.);
  alb=mix(alb,QC*.9,hq*uHl*.88);alb=mix(alb,GC*.85,hg*uHl*.85);alb=mix(alb,MC*.75,mk*.72);
  float o=occ(p,n),sd=softSh(p+n*.012,L);
  float dif=clamp(dot(n,L),0.,1.)*sd,fil=clamp(dot(n,Lf),0.,1.);
  float fre=pow(1.-clamp(dot(n,-rd),0.,1.),3.),rim=fre*clamp(dot(n,Lr)*.5+.6,0.,1.);
  float sp=pow(clamp(dot(n,normalize(L-rd)),0.,1.),28.)*shn*sd;
  col=alb*(vec3(1.,.95,.88)*1.3*dif+vec3(.45,.55,.75)*.32*fil+vec3(.13,.14,.16)*o*(.6+.4*n.y)+vec3(.05,.045,.04)*clamp(-n.y,0.,1.))+vec3(.8,.88,1.)*rim*.5*o+sp*.55;
  col+=(QC*hq*.3+GC*hg*.26)*uHl+MC*mk*.22;
 }else if(tF>0.){
  vec3 p=ro+rd*tF;vec2 g0=p.xz-uFl.xy,g1=p.xz-uFl.zw;
  float rg=rings(g0)+(uN>1.5?rings(g1):0.);float pool=exp(-dot(g0,g0)*1.5)+(uN>1.5?exp(-dot(g1,g1)*1.5):0.);
  float sd=softSh(p+vec3(0.,.002,0.),L);float ca=clamp(.3+.7*mapD(p+vec3(0.,.07,0.))/.07,0.,1.);
  vec3 fc=vec3(.016,.018,.022)*(.35+.65*sd)*ca+vec3(.075,.07,.066)*pool*(.35+.65*sd)*ca+vec3(.5,.64,.78)*rg*.5;
  col=mix(fc,col,smoothstep(1.6,5.,length(p.xz-(uFl.xy+uFl.zw)*.5)));
 }
 col*=1.-.22*dot(uv*.75,uv*.75);
 col=1.-exp(-col*1.55);col=pow(col,vec3(1./2.2));col+=(hash(gl_FragCoord.xy)-.5)/255.;
 gl_FragColor=vec4(col,1.);}`;

  function initGL(){
    try {
      const g = canvas.getContext("webgl", { antialias: false, depth: false, stencil: false, alpha: false, preserveDrawingBuffer: false });
      if (!g) return false;
      const sh = (t, src) => { const s = g.createShader(t); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s) || "셰이더"); return s; };
      const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p);
      if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) || "링크");
      g.useProgram(p);
      const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
      const loc = g.getAttribLocation(p, "a"); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
      U_ = {}; "uRes uJ uCp uCf uCr uCu uTh uAsp uN uHl uMark uB0c uB0h uB1c uB1h uUc uUh uFl".split(" ").forEach(n => U_[n] = g.getUniformLocation(p, n === "uJ" ? "uJ[0]" : n));
      gl = g; prog = p; return true;
    } catch (e) { console.warn("3D: WebGL 대신 2D 로 그려요 —", e && e.message); gl = null; return false; }
  }
  function newCanvas(){
    const c = document.createElement("canvas"); c.className = "s3-cv"; c.tabIndex = 0; c.setAttribute("role", "img");
    c.addEventListener("pointerdown", onDown); c.addEventListener("pointermove", onMove);
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => c.addEventListener(n, onUp));
    c.addEventListener("keydown", ev => { if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") { ev.preventDefault(); turn(ev.key === "ArrowLeft" ? -1 : 1); } });
    return c;
  }
  function makeCanvas(){   // 한 번만 — 다시 열어도 같은 캔버스 · 같은 WebGL 을 다시 붙인다(맥락이 쌓이지 않게)
    canvas = newCanvas();
    canvas.addEventListener("webglcontextlost", ev => { ev.preventDefault(); gl = null; mode = "lost"; }, false);
    canvas.addEventListener("webglcontextrestored", () => { if (initGL()) { mode = "webgl"; request(); } }, false);
    if (initGL()) { mode = "webgl"; return; }
    canvas = newCanvas(); ctx2 = canvas.getContext("2d"); mode = ctx2 ? "2d" : "none";   // WebGL 을 한 번 청한 캔버스는 2D 를 못 받을 수 있어 새로
  }

  /* ── 카메라 · 한 장 그리기 ── */
  function camera(){
    const asp = cw / Math.max(1, chh), th = Math.tan(16 * D2R), two = figs.length > 1;
    const hw = two ? 1.5 : 0.8, hh = two ? 1.0 : 0.94, dist = Math.max(hh / th, hw / (th * asp)) * 1.04;
    const T = [0, 0.78, 0], Cp = [0, T[1] + dist * Math.sin(pitch), dist * Math.cos(pitch)];
    const f = norm(sub(T, Cp)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
    return { Cp, f, r, u, th, asp };
  }
  const project = p => { const v = sub(p, cam.Cp), z = dot(v, cam.f); return { x: (dot(v, cam.r) / (z * cam.th * cam.asp) + 1) / 2 * cw, y: (1 - dot(v, cam.u) / (z * cam.th)) / 2 * chh, z }; };
  function scene(){
    const d = S.t, list = figList();
    figs = list.map(f => { const J = place(pose(d, f.vr), yaw, f.ox); return { J, box: boxOf(J), ox: f.ox, vr: f.vr }; });
    cam = camera();
  }
  function drawGL(){
    const g = gl; g.viewport(0, 0, cw, chh);
    const J = new Float32Array(48 * 3); figs.forEach((f, k) => f.J.forEach((p, i) => J.set(p, (k * 24 + i) * 3)));
    if (figs.length < 2) J.set(J.subarray(0, 72), 72);
    const b0 = figs[0].box, b1 = (figs[1] || figs[0]).box, lo = [0, 1, 2].map(k => Math.min(b0.c[k] - b0.h[k], b1.c[k] - b1.h[k])), hi = [0, 1, 2].map(k => Math.max(b0.c[k] + b0.h[k], b1.c[k] + b1.h[k]));
    g.uniform2f(U_.uRes, cw, chh); g.uniform3fv(U_.uJ, J);
    g.uniform3fv(U_.uCp, cam.Cp); g.uniform3fv(U_.uCf, cam.f); g.uniform3fv(U_.uCr, cam.r); g.uniform3fv(U_.uCu, cam.u);
    g.uniform1f(U_.uTh, cam.th); g.uniform1f(U_.uAsp, cam.asp); g.uniform1f(U_.uN, figs.length);
    g.uniform1f(U_.uHl, S.hl ? 0.35 + 0.65 * ease(S.t) : 0); g.uniform1f(U_.uMark, S.cmp ? CMP[S.cmp].mark : 0);
    g.uniform3fv(U_.uB0c, b0.c); g.uniform3fv(U_.uB0h, b0.h); g.uniform3fv(U_.uB1c, b1.c); g.uniform3fv(U_.uB1h, b1.h);
    g.uniform3fv(U_.uUc, lo.map((v, k) => (v + hi[k]) / 2)); g.uniform3fv(U_.uUh, lo.map((v, k) => (hi[k] - v) / 2));
    g.uniform4f(U_.uFl, figs[0].ox, 0, (figs[1] || figs[0]).ox, 0);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  /* 2D 대신 그리기 — 마디를 둥근 선으로, 먼 것부터(깊이 가림). 같은 색 · 강조 */
  const SEG2 = [[13, 0, 0.105, "sh"], [18, 0, 0.105, "sh"], [0, 1, 0.11, "sh"], [1, 2, 0.115, "sw"], [7, 10, 0.06, "sw"], [2, 5, 0.05, "sk"], [6, 6, 0.1, "hd"],
    [13, 14, 0.075, "th"], [18, 19, 0.075, "th"], [14, 15, 0.045, "sk"], [19, 20, 0.045, "sk"], [16, 17, 0.045, "fo"], [21, 22, 0.045, "fo"],
    [7, 8, 0.043, "sw"], [10, 11, 0.043, "sw"], [8, 9, 0.032, "sk"], [11, 12, 0.032, "sk"]];
  const C2 = { sh: "#2b2e35", sw: "#55687e", sk: "#d6a98f", hd: "#d6a98f", th: "#d6a98f", fo: "#e6e5e0" };
  function draw2D(){
    const c = ctx2, W = cw, H = chh; if (!c) return;
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#14171c"); gr.addColorStop(1, "#08090b"); c.fillStyle = gr; c.fillRect(0, 0, W, H);
    figs.forEach(f => { c.strokeStyle = "rgba(140,170,200,.35)"; c.lineWidth = 1.2; [0.6, 0.92].forEach(r => { c.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, s = project([f.ox + Math.cos(a) * r, 0, Math.sin(a) * r]); i ? c.lineTo(s.x, s.y) : c.moveTo(s.x, s.y); } c.stroke(); });
      const s0 = project([f.ox, 0, 0]); c.fillStyle = "rgba(0,0,0,.45)"; c.beginPath(); c.ellipse(s0.x, s0.y, W * 0.12, H * 0.02, 0, 0, Math.PI * 2); c.fill(); });
    const L = [], fpx = chh / (2 * cam.th);
    figs.forEach(f => SEG2.forEach(([i, j, r, k]) => { const a = project(f.J[i]), b = project(f.J[j]); L.push({ a, b, r, k, z: (a.z + b.z) / 2 }); }));
    L.sort((x, y) => y.z - x.z).forEach(s => { const w = 2 * s.r * fpx / s.z;
      let col = C2[s.k]; if (S.hl && s.k === "th") col = "#ff8a4c"; if (S.hl && s.k === "sh") col = "#c2457a";
      c.lineCap = "round"; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(s.a.x, s.a.y); c.lineTo(s.b.x + 0.01, s.b.y); c.stroke();
      c.strokeStyle = "rgba(255,255,255,.14)"; c.lineWidth = w * 0.35; c.beginPath(); c.moveTo(s.a.x - w * 0.15, s.a.y - w * 0.15); c.lineTo(s.b.x - w * 0.15 + 0.01, s.b.y - w * 0.15); c.stroke(); });
  }
  function draw(){
    if (!canvas || !cw) return;
    scene();
    if (mode === "webgl" && gl) drawGL(); else if (mode === "2d") draw2D();
    frames++; overlay();
  }

  /* ── 겹친 글(단계 · 비교 이름표) · 단추 상태 ── */
  const $ = id => root && root.querySelector("#" + id);
  function phaseText(){
    const d = S.t; if (d < 0.05) return "선 자세"; if (d > 0.95) return "맨 아래";
    if (S.play && moveDir > 0) return "내려가는 중"; if (S.play && moveDir < 0) return "올라오는 중";
    return `깊이 ${Math.round(d * 100)}%`;
  }
  function overlay(){
    if (!root) return;
    const ph = $("s3-ph"); if (ph) ph.textContent = phaseText();
    const sl = $("s3-t"); if (sl) sl.value = String(Math.round(S.t * 100));
    if (sl) sl.setAttribute("aria-valuetext", `${phaseText()} · 깊이 ${Math.round(S.t * 100)}%`);
    const c = CMP[S.cmp];
    ["A", "B"].forEach((k, i) => { const el = $("s3-lab" + k); if (!el) return;
      if (!S.cmp || !figs[i]) { el.hidden = true; return; }
      const s = project(add(figs[i].J[6], [0, 0.2, 0])); el.hidden = false; el.textContent = `${k} · ${c[k]}`;
      el.style.left = clamp(s.x * (stage.clientWidth / cw), 70, stage.clientWidth - 70) + "px"; el.style.top = Math.max(46, s.y * (stage.clientHeight / chh) - 30) + "px"; });
    const la = $("s3-labA"), lb = $("s3-labB");   // 좁은 폭 — 두 이름표가 겹치면 B 를 한 줄 아래로
    if (la && lb && !la.hidden && !lb.hidden) { const a = la.getBoundingClientRect(), b = lb.getBoundingClientRect();
      if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) lb.style.top = (parseFloat(lb.style.top) + a.height + 4) + "px"; }
  }
  function syncUi(){
    if (!root) return;
    const near = Object.keys(VIEWS).find(k => Math.abs(angDiff(yawTo != null ? yawTo : yaw, VIEWS[k])) < 12 * D2R) || "";
    root.querySelectorAll("[data-s3v]").forEach(b => { const on = b.dataset.s3v === near; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    root.querySelectorAll("[data-s3c]").forEach(b => b.setAttribute("aria-pressed", b.dataset.s3c === S.cmp));
    const pl = $("s3-play"); if (pl) { pl.textContent = S.play ? "❚❚ 정지" : "▶ 느리게 재생"; pl.setAttribute("aria-pressed", S.play); }
    const sp = $("s3-slow"); if (sp) { sp.setAttribute("aria-pressed", S.slow); sp.textContent = S.slow ? "아주 느리게 ✓" : "아주 느리게"; }
    const hl = $("s3-hl"); if (hl) hl.setAttribute("aria-pressed", S.hl);
    const lg = $("s3-lg"); if (lg) lg.hidden = !S.hl;
    const cap = $("s3-cap"); if (cap) cap.textContent = S.cmp ? CMP[S.cmp].cap : "비교할 예시를 고르면 두 모형이 나란히 움직여요.";
  }

  /* ── 움직임 ── */
  const angDiff = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
  const busy = () => S.play || yawTo != null || Math.abs(vel) > 0.02 || !!drag;
  function request(){ if (!active || raf) return; raf = requestAnimationFrame(frame); }
  function frame(now){
    raf = 0; if (!active) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    if (S.play) { phase = (phase + dt / (S.slow ? 11 : 6)) % 1; S.t = depthAt(phase); moveDir = dirAt(phase); }
    if (yawTo != null) { const d = angDiff(yaw, yawTo); if (Math.abs(d) < 0.002 || calm()) { yaw = yawTo; yawTo = null; syncUi(); save(); } else yaw += d * Math.min(1, dt * 7); }
    if (!drag && Math.abs(vel) > 0.02) { yaw += vel * dt; vel *= Math.pow(0.04, dt); if (Math.abs(vel) <= 0.02) { vel = 0; syncUi(); } }
    if (busy() && dt) { ftimes.push(dt); if (ftimes.length > 12) ftimes.shift(); tune(); }   // 크기를 바꿀 땐 아래에서 한 번만 그린다
    draw();
    if (busy()) { last = now; request(); }
    else { last = 0; ftimes = []; }
  }
  function tune(){   // 느린 기기 — 그리는 점 수를 줄인다(0.5 까지). 다시 늘리지는 않는다(왔다갔다 깜빡임 막기)
    if (ftimes.length < 12 || q <= 0.5) return;
    const avg = ftimes.reduce((a, b) => a + b, 0) / ftimes.length;
    if (avg > 0.04) { q = Math.max(0.5, q - 0.15); ftimes = []; resize(true); }
  }
  function turn(k){ yawTo = (yawTo != null ? yawTo : yaw) + k * 15 * D2R; vel = 0; request(); }
  function setView(v){ if (!VIEWS.hasOwnProperty(v)) return; S.view = v; vel = 0; const cur = yaw; yawTo = cur + angDiff(cur, VIEWS[v]); if (calm()) { yaw = yawTo; yawTo = null; } syncUi(); save(); request(); }
  function setPlay(on){ S.play = !!on; if (S.play) { phase = S.t >= 0.999 ? 0.42 : 0.42 * invEase(S.t); last = 0; } else moveDir = 0; syncUi(); save(); request(); }
  function setT(v){ S.t = clamp(v, 0, 1); if (S.play) setPlay(false); moveDir = 0; save(); request(); }
  function setCmp(c){ if (!CMP.hasOwnProperty(c)) return; S.cmp = c; if (c && CMP[c].view) setView(CMP[c].view); syncUi(); save(); request(); }
  function onDown(ev){ if (ev.button > 0) return; drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, yaw, pitch, lx: ev.clientX, lt: performance.now(), mouse: ev.pointerType === "mouse" };
    try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch (e) {} yawTo = null; vel = 0; ev.currentTarget.style.cursor = "grabbing"; }
  function onMove(ev){ if (!drag || ev.pointerId !== drag.id) return;
    const w = Math.max(200, stage ? stage.clientWidth : 360), now = performance.now();
    yaw = drag.yaw + (ev.clientX - drag.x) / w * Math.PI * 1.6;
    if (drag.mouse) pitch = clamp(drag.pitch + (ev.clientY - drag.y) * 0.004, 0, 0.6);
    const dts = (now - drag.lt) / 1000; if (dts > 0.005) { vel = (ev.clientX - drag.lx) / w * Math.PI * 1.6 / dts; drag.lx = ev.clientX; drag.lt = now; }
    request(); }
  function onUp(ev){ if (!drag || (ev.pointerId != null && ev.pointerId !== drag.id)) return; drag = null; if (ev.currentTarget && ev.currentTarget.style) ev.currentTarget.style.cursor = "";
    vel = calm() ? 0 : clamp(vel, -6, 6);
    const near = Object.keys(VIEWS).find(k => Math.abs(angDiff(yaw, VIEWS[k])) < 12 * D2R); if (near) S.view = near; syncUi(); save(); request(); }
  function onKey(ev){
    if (!active || ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    const t = ev.target, tag = t && t.tagName;
    if (tag === "TEXTAREA" || tag === "SELECT" || (tag === "INPUT" && t.type !== "range") || (t && t.isContentEditable)) return;
    if (ev.key === "Escape") { ev.preventDefault(); location.hash = "#book"; return; }
    if (tag === "INPUT" && /^Arrow|^Home$|^End$|^Page/.test(ev.key)) return;   // 동작 슬라이더는 제 화살표로
    if (ev.key === " " || ev.key === "k" || ev.key === "K") { if (ev.key === " " && (tag === "BUTTON" || tag === "A")) return; ev.preventDefault(); setPlay(!S.play); return; }
    if (ev.key === "1" || ev.key === "2" || ev.key === "3") { setView(["front", "side", "back"][+ev.key - 1]); return; }
    if ((ev.key === "ArrowLeft" || ev.key === "ArrowRight") && t !== canvas) { ev.preventDefault(); turn(ev.key === "ArrowLeft" ? -1 : 1); return; }
    if (ev.key === "h" || ev.key === "H") { S.hl = !S.hl; syncUi(); save(); request(); }
  }
  function resize(noDraw){   // noDraw === true: 크기만 바꾼다(그리기 · 다음 예약은 부른 쪽이)
    if (!stage || !canvas) return;
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    let sc = Math.min(window.devicePixelRatio || 1, 2) * q; const budget = 900000; if (w * h * sc * sc > budget) sc = Math.sqrt(budget / (w * h));
    cw = Math.max(1, Math.round(w * sc)); chh = Math.max(1, Math.round(h * sc));
    if (canvas.width !== cw || canvas.height !== chh) { canvas.width = cw; canvas.height = chh; }
    if (noDraw === true) return;
    draw(); if (busy()) request();
  }
  function onVis(){ if (document.hidden) { cancelAnimationFrame(raf); raf = 0; last = 0; } else request(); }

  function wikiLink(){
    const A = window.PS_APP, D = A && A.data && A.data(), L = (D && D.ex) || [];
    const e = L.find(x => x && /스쿼트/.test(x.name) && !/스플릿|불가리안|점프|고블릿|프론트|바벨|핵|레그/.test(x.name)) || L.find(x => x && /스쿼트/.test(x.name));
    return e ? `<a class="lk" href="#book/${encodeURIComponent(e.name)}"><span>📖 교과서에서 「${esc(e.name)}」 읽기<br><small>위키 운동 페이지의 자세 · 사진</small></span></a>` : "";
  }
  function html(){
    return `<section class="s3" aria-label="3D 동작 보기 — 맨몸 스쿼트">
  <div class="s3-top"><a class="btn s3-out" href="#book" aria-label="교과서로 나가기">← 교과서</a><h2 class="s3-h">맨몸 스쿼트 <span class="pill">3D · 시험</span></h2></div>
  <div class="s3-main"><div class="s3-stage" id="s3-stage">
    <p class="s3-ph" id="s3-ph" aria-hidden="true"></p>
    <span class="s3-lab" id="s3-labA" hidden></span><span class="s3-lab" id="s3-labB" hidden></span>
    <p class="s3-lg" id="s3-lg" aria-hidden="true"><span><i style="background:#ff8a4c"></i>허벅지 앞</span><span><i style="background:#e0508a"></i>엉덩이</span></p>
    <p class="s3-hint" aria-hidden="true">↔ 끌어서 돌려 보기</p>
  </div></div>
  <div class="s3-side">
    <div class="card s3-ctl">
      <div class="seg s3-views" role="group" aria-label="보는 방향">${Object.keys(VIEWS).map(k => `<button type="button" data-s3v="${k}" aria-pressed="false">${VLAB[k]}</button>`).join("")}</div>
      <label class="s3-sl" for="s3-t"><input type="range" id="s3-t" min="0" max="100" step="1" value="${Math.round(S.t * 100)}" aria-label="동작 위치 — 선 자세에서 맨 아래까지"><span class="s3-ends small muted"><span>선 자세</span><span>맨 아래</span></span></label>
      <div class="s3-row"><button type="button" class="btn primary s3-play" id="s3-play" aria-pressed="false">▶ 느리게 재생</button><button type="button" class="chip" id="s3-slow" aria-pressed="false">아주 느리게</button><button type="button" class="chip" id="s3-hl" aria-pressed="true">강조</button></div>
    </div>
    <div class="card s3-cmp"><h2>비교 예시</h2>
      <div class="s3-chips" role="group" aria-label="비교 예시">${Object.keys(CMP).map(k => `<button type="button" class="chip" data-s3c="${k}" aria-pressed="false">${CMP[k].lab}</button>`).join("")}</div>
      <p class="s3-cap" id="s3-cap"></p><p class="small muted s3-note">차이를 눈으로 보는 그림이에요 — 내 자세를 재거나 판정하지 않아요.</p></div>
    <div class="card s3-read"><h2>눈여겨볼 곳</h2><ol class="s3-cues">${CUES.map(c => `<li>${esc(c)}</li>`).join("")}</ol>
      <div class="s3-wl" id="s3-wl">${wikiLink()}</div>
      <p class="small muted s3-keys">컴퓨터: <kbd>Space</kbd> 재생 · <kbd>←</kbd><kbd>→</kbd> 돌리기 · <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> 앞 · 옆 · 뒤 · <kbd>H</kbd> 강조 · <kbd>Esc</kbd> 나가기</p></div>
  </div>
</section>`;
  }
  const CSS = `.s3{display:flex;flex-direction:column;gap:12px;min-width:0}
.s3-top{display:flex;align-items:center;gap:10px;min-width:0}
.s3 .s3-out{flex:none;min-height:44px}
.s3-h{flex:1;min-width:0;margin:0;font-size:20px;font-weight:700;letter-spacing:-.01em;color:var(--ink);display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.s3-main{min-width:0}
.s3-stage{position:relative;width:100%;aspect-ratio:1/1;max-height:54vh;min-height:280px;border-radius:20px;overflow:hidden;background:#07080a;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.s3-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab;touch-action:pan-y;outline:none}
.s3-stage canvas:focus-visible{box-shadow:inset 0 0 0 3px var(--accent)}
.s3-ph{position:absolute;left:12px;top:12px;z-index:1;margin:0;padding:4px 12px;border-radius:999px;background:rgba(8,10,13,.6);color:#eef2f6;font-size:14px;font-weight:600;pointer-events:none}
.s3-lab{position:absolute;z-index:1;transform:translateX(-50%);padding:3px 10px;border-radius:999px;background:rgba(8,10,13,.66);color:#eef2f6;font-size:12px;font-weight:600;white-space:nowrap;pointer-events:none}
.s3-lg{position:absolute;left:12px;bottom:10px;z-index:1;margin:0;display:flex;gap:10px;font-size:12px;color:#d5dbe2;pointer-events:none}
.s3-lg i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px;vertical-align:-1px}
.s3-hint{position:absolute;right:12px;bottom:10px;z-index:1;margin:0;font-size:12px;color:#9aa6b3;pointer-events:none}
.s3-side{display:flex;flex-direction:column;gap:12px;min-width:0}
.s3 .s3-ctl{display:flex;flex-direction:column;gap:8px;padding:12px}
.s3 .s3-views button{min-height:44px}
.s3-sl{display:flex;flex-direction:column;gap:0;font-size:12px;color:var(--muted)}
.s3-sl input{width:100%;min-height:44px;margin:0;accent-color:var(--accent);touch-action:pan-y}
.s3-ends{display:flex;justify-content:space-between;margin-top:-4px;line-height:1.3}
.s3-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.s3 .s3-row .btn,.s3 .s3-row .chip,.s3 .s3-chips .chip{min-height:44px}
.s3-play{flex:1 1 140px}
.s3-chips{display:flex;gap:6px;flex-wrap:wrap}
.s3-cap{margin:10px 0 4px;font-size:14px;word-break:keep-all}
.s3-note{margin:0}
.s3-cues{margin:0;padding-left:20px;font-size:14px}
.s3-cues li{margin:4px 0;word-break:keep-all}
.s3-wl .lk{display:flex;align-items:center;gap:10px;min-height:48px;margin-top:8px;padding:6px 2px;border-top:1px solid var(--line);text-decoration:none;color:var(--ink)}
.s3-wl .lk span{flex:1;min-width:0}.s3-wl .lk small{color:var(--muted)}.s3-wl .lk::after{content:"›";color:var(--muted);font-size:20px}
.s3-keys{margin-top:8px}
.s3-keys kbd{font:12px var(--f-mono,monospace);border:1px solid var(--line);border-radius:5px;padding:0 4px;margin:0 1px;background:var(--surface-2)}
@media (pointer:coarse){.s3-keys{display:none}}
@media (min-width:1024px){
  body[data-view="3d"] .wrap{max-width:1120px}
  .s3{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:16px;align-items:start}
  .s3-top{grid-column:1/-1}
  .s3-stage{aspect-ratio:auto;height:calc(100vh - 230px);max-height:760px;min-height:420px}
}`;
  function bind(){
    root.addEventListener("click", ev => {
      const b = ev.target.closest && ev.target.closest("button"); if (!b || !root.contains(b)) return;
      if (b.dataset.s3v) return setView(b.dataset.s3v);
      if (b.dataset.s3c != null) return setCmp(b.dataset.s3c);
      if (b.id === "s3-play") return setPlay(!S.play);
      if (b.id === "s3-slow") { S.slow = !S.slow; syncUi(); save(); return; }
      if (b.id === "s3-hl") { S.hl = !S.hl; syncUi(); save(); request(); }
    });
    const sl = $("s3-t"); sl.addEventListener("input", () => setT(sl.value / 100));
  }

  function show(main){
    if (active && root && main.contains(root)) { refresh(); return; }
    if (!document.getElementById("s3-css")) { const st = document.createElement("style"); st.id = "s3-css"; st.textContent = CSS; document.head.appendChild(st); }
    main.innerHTML = html(); root = main.querySelector(".s3"); stage = root.querySelector("#s3-stage");
    if (!canvas) makeCanvas();
    canvas.setAttribute("aria-label", "맨몸 스쿼트 3D 모형 — 끌거나 화살표 키로 돌려 봐요");
    stage.prepend(canvas);
    if (mode === "none") stage.insertAdjacentHTML("beforeend", `<p class="s3-ph" style="top:auto;bottom:50%">이 기기에서는 3D를 그릴 수 없어요.</p>`);
    bind(); active = true; last = 0;
    if (calm()) S.play = false;   // 움직임 줄이기 — 저절로 재생하지 않는다(누르면 재생)
    if (S.play) phase = 0.42 * invEase(S.t);
    yaw = VIEWS[S.view] != null ? VIEWS[S.view] : 0; yawTo = null; vel = 0;
    window.addEventListener("keydown", onKey); document.addEventListener("visibilitychange", onVis);
    if (window.ResizeObserver) { ro = new ResizeObserver(() => resize()); ro.observe(stage); } else window.addEventListener("resize", resize);
    syncUi(); resize(); request();
  }
  function refresh(){ const w = $("s3-wl"); if (w) { const h = wikiLink(); if (w.innerHTML !== h) w.innerHTML = h; } }
  function stop(){
    if (!active) return; active = false;
    cancelAnimationFrame(raf); raf = 0; last = 0; drag = null; vel = 0;
    window.removeEventListener("keydown", onKey); document.removeEventListener("visibilitychange", onVis); window.removeEventListener("resize", resize);
    if (ro) { ro.disconnect(); ro = null; }
    if (yawTo != null) { yaw = yawTo; yawTo = null; }
    clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    root = null; stage = null;
  }
  /* 시험 창구 — 상태 읽기 · 한 장 그려 가운데 점 세기 · 모형 점 */
  function sample(){
    if (!active) return null; draw();
    if (mode === "webgl" && gl) { const px = new Uint8Array(4 * 64 * 64), x0 = Math.max(0, (cw >> 1) - 32), y0 = Math.max(0, (chh >> 1) - 32);
      gl.readPixels(x0, y0, 64, 64, gl.RGBA, gl.UNSIGNED_BYTE, px); let lit = 0; for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 150) lit++; return { mode, lit }; }
    if (mode === "2d" && ctx2) { const d = ctx2.getImageData((cw >> 1) - 32, (chh >> 1) - 32, 64, 64).data; let lit = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 150) lit++; return { mode, lit }; }
    return { mode, lit: 0 };
  }
  const state = () => ({ mode, active, running: !!raf, play: S.play, t: S.t, view: S.view, cmp: S.cmp, hl: S.hl, slow: S.slow, yaw, yawTo, pitch, frames, q, figs: figs.length, w: cw, h: chh });
  return { show, stop, refresh, state, sample, pose, set: o => { if (o.t != null) setT(o.t); if (o.view) setView(o.view); if (o.cmp != null) setCmp(o.cmp); if (o.play != null) setPlay(o.play); } };
})();
