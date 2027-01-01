/* 홈에서만 선택 사항인 스킬 제안을 본문에 남긴다. 실행, 승인, 실제 자료 접근 없음. */
const assert = require("node:assert/strict");
const fs = require("node:fs"), vm = require("node:vm"), path = require("node:path");
const src = name => fs.readFileSync(path.join(__dirname, "../../src", name), "utf8");
const c = { window: {} };
vm.createContext(c);
for (const f of ["wrap-ask.js", "home-skill-close.js", "task-talk-rules.js"]) vm.runInContext(src(f), c);
const H = c.HOME_SKILL, question = "어떤 스킬을 개선할까요?";
assert(c.WRAP_ASK.includes(question));
assert(!c.WRAP_ASK.includes("최적화할까요"));
assert.equal(vm.runInContext("TTR.FLOW", c).filter(x => x.includes(question)).length, 1);
const turn = content => ({role:"assistant", content});
const old = turn("검증 결과를 확인했어요.");
const answer = turn("완료했어요.\n"+question+"\n1. 추천 · 빠진 값 확인\n2. 경로 확인\n0. 그대로 마감\n```report\n{}\n```");
assert.match(H.action([old]), /스킬 제안 받기/);
for (const state of ["err", "wait", "pending"]) assert.equal(H.action([{...old, [state]:true}]), "");
assert.equal(H.action([old],true),"");
assert.equal(H.action([old],false,true),"");
assert.equal(H.action([old],false,false,true),"");
assert.equal(H.action([answer,{role:"user",content:"1번"},old]),"");
assert.equal(H.action([{role:"user",content:question}]),"");
assert.equal((H.action([answer]).match(/data-choice/g)||[]).length,3);
assert(!H.action([answer]).includes("스킬 제안 받기"));
assert(!H.action([turn(question+"\n2. 예시\n0. 그대로 마감")]).includes("data-choice"));
assert(!H.action([turn(question+"\n1. <script>\n0. 그대로 마감")]).includes("<script>"));
assert.equal(H.draft("4"),"");
assert.match(H.draft("0"),/그대로 마감/);
assert.match(H.draft(null),/아직 변경하거나 보내지 마/);
const html=src("brainy-home.html");
assert(html.indexOf("include home-skill-close.js") < html.indexOf("include task-talk-rules.js"));
assert(html.includes("chatRules(true)") && src("home-talkopen.js").includes("HOME_SKILL.rule"));
const t3 = src("home-t3.js");
vm.runInContext(t3.slice(t3.indexOf("  function t3Rule("), t3.indexOf("\n  }", t3.indexOf("  function t3Rule("))+4), c);
for (const k of ["proj","task","alert","settle"]) assert(c.t3Rule("사용자가",k).join("").includes(question));
assert(!c.t3Rule("사용자가","ask").join("").includes(question));
const w = src("home-worktabs.js"), link = {wk:"wk-00000001",env:"f00df00d-0000-4000-8000-000000000001", th:"thread-test1",st:"end",runVerified:true,run:"rn-00000000000000000000",at:new Date().toISOString(),pick:"2026-12-31",skillOffered:true};
Object.assign(c, {pwOf:()=>({t3:link}), TALKHUB:{handKey:()=>"wk-00000001"}, T3CHAT:{link:()=>"", links:()=>""}, t3Touch:()=>false, T3R:require("../../src/t3-resume.js"), esc:s=>String(s).replace(/</g,"&lt;"), kstText:()=>"", wtMaterials:()=>""});
vm.runInContext(w.slice(w.indexOf("  function wtPicked("),w.indexOf("  function wtNowRow(")),c);
assert.match(c.wtPicked({},{}),/스킬 제안이 있어요/);
c.pwOf=()=>({t3:{...link,decide:[{q:"완료로 할까요?"}]}});
assert.match(c.wtPicked({},{}),/스킬 제안이 있어요/);
for (const patch of [{skillOffered:"공개 금지"},{wk:"wk-00000002"},{st:"run"},{runVerified:false}]) {
  c.pwOf=()=>({t3:{...link,...patch}});
  assert(!c.wtPicked({},{}).includes("스킬 제안"));
}
assert.match(H.action([turn(question+"\n① 추천 · 확인\n0번 그대로 마감")]),/data-choice="1"/);
assert.equal(H.action([turn("어떤 스킬을 고칠까요?\n0번 그대로 마감")]), "");

// 완료 여부를 묻는 것과 외부 승인을 구분한다. 스킬 번호가 무엇을 고르는지 눈에도 보이게 한다.
const task=src("home-talk.js");
vm.runInContext(task.slice(task.indexOf("  function ttSkillDraft("), task.indexOf("  function ttCfg(")), c);
const state={ k:"mine", ai:answer, r:{decide:[{q:"완료로 할까요?"}]} };
c.WT={ turns:()=>[answer], state:()=>state, busy:()=>false, choices:()=>[] };
const markup=c.ttSkillDraft("");
assert.match(markup,/>스킬 제안 선택</);
assert.match(markup,/data-choice="2"/);
state.ap=true;
assert.equal(c.ttSkillDraft(""),"");
console.log("홈 마감 질문 · 초안 · 선택 · T3 결과 확인 통과");
