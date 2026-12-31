// node tests/ad/direct.cjs — 설계 이력은 유지하고 현재 안내에서는 제외한 절차를 쓰지 않는다.
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs');
const source=name=>fs.readFileSync(__dirname+'/../../src/ad-'+name+'.js','utf8');
const {guides,plans,paths,actions}=vm.runInNewContext(source('guide')+'\n;({guides:adGuides,plans:adSinglePlans,paths:adPaths(),actions:adActions})');
const unit=source('unit');
const charts=vm.runInNewContext(unit.slice(unit.indexOf('const charts'),unit.indexOf('const tracking'))+'charts');
assert.match(paths,/직접 연결/);
assert.match(paths,/초기 설계만.*스토어이동_클릭/);
const current=[guides.M2,plans.M2,charts.M2,guides.M3,charts.M3,guides.M4,charts.M4,guides.W1,plans.C2,...actions.map(row=>row.slice(1))].flat(Infinity).join(' ');
assert.doesNotMatch(current,/중간 페이지|안내 페이지|스토어이동_클릭|스토어 이동|상품 이동 수/);
assert.match(charts.M2.flat().join(' '),/직접 연결.*경로별 방문·결제.*날짜별 합계/);
assert.match(plans.M2.flat().join(' '),/목표.*승인/);
assert.match(charts.M3.flat().join(' '),/행사 문의.*상품 광고.*경로별/);
const n1=actions.find(([re])=>re.test('스마트스토어 직접 연결을 유지하고 입찰 인상 후 3일간 광고비·노출·클릭 확인'));
assert.match(n1[2],/직접 연결.*노출·클릭/);
const edit=source('edit');
const context=vm.runInNewContext(edit.slice(edit.indexOf('function adCorrectionContext('),edit.indexOf('function adMark('))+'adCorrectionContext({id:"M2"})',{adEdits:new Map(),name:()=>'제목',adHeldRows:()=>[]});
assert.match(context,/app-042.*연결된 과.*원본을 고치고.*다시 확인.*미정/);
