/* 촬영 컨셉은 기존 결과만 모은다. 브랜드 설정, 추천 생성, 대본 컨펌은 각 원래 경로가 맡는다. */
function shootGroups(brand, rounds, scripts){
  var all = { id: "", name: "전체", scripts: [], recs: [] }, groups = [all];
  var names = new Map(), ids = new Map(), old = new Map();
  conceptsOf(brand).forEach(function(c,i){
    if(!conceptHas(c)) return;
    var name = conceptName(c,i), id = String(c.id || "index-" + i);
    var g = { id: id, name: name, info: c, scripts: [], recs: [] };
    groups.push(g); ids.set(id,g);
    names.set(name,names.has(name) ? null : g);
  });
  function group(x){
    var title = String(x.concept || "").trim(), bank = String(x.bank || "").trim();
    if(x.conceptId && ids.has(x.conceptId)) return ids.get(x.conceptId);
    if(!title && names.has(bank)) title = bank;
    if(names.get(title)) return names.get(title);
    if(names.has(title) || /^임시안 · 촬영 콘셉트 미정|^켜진 컨셉 없음/.test(title)) title = "";
    if(!old.has(title)) old.set(title,{ id: "past:" + title, name: title || "미분류", old: !!title, scripts: [], recs: [] });
    return old.get(title);
  }
  function add(kind,x){
    var g = group(x), item = { data:x, name:g.name };
    all[kind].push(item); g[kind].push(item);
  }
  scripts.forEach(function(x){
    if(!isGone("script",scKey(x)) && !isArch(scKey(x))) add("scripts",x);
  });
  // 추천 번호는 과거 회차에서 반복된다. 같은 제목까지 일치할 때만 최신 한 건을 보인다.
  var seen = new Set();
  rounds.slice().reverse().forEach(function(r){
    (r.items || []).forEach(function(x){
      var k = JSON.stringify([x.id,x.title]);
      if(!isLongRec(x) || isGone("rec",x.id) || seen.has(k)) return;
      seen.add(k); add("recs",x);
    });
  });
  return groups.concat(Array.from(old.values()));
}
function shootFilter(id){
  var hash = "#shoot" + (id ? "/" + encodeURIComponent(id) : "");
  if(location.hash !== hash) history.pushState(null,"",hash);
  render();
}
function shootSelected(){
  try { return decodeURIComponent(location.hash.slice("#shoot/".length)) } catch(e){ return "" }
}
function shootScriptRow(item, showName){
  var x = item.data, k = scKey(x), yes = dfLocked(x), undo = !!dfConf()[k];
  var attr = ' data-id="' + esc(JSON.stringify([cur,k])) + '" data-key="' + esc(k) + '" data-label="' + esc(x.title) + '"';
  var why = !SETS_LIVE ? "컨펌 기록을 읽고 있어요" : pastOn() ? "지난 기록에서는 읽기만 가능해요" :
    !k || dfFind(k).length !== 1 ? "대본을 하나로 구분할 수 없어요" : dfPend(k) && !dfResult(k,dfPend(k)) ? "수정 반영 후 컨펌할 수 있어요" :
    !yes && !String(x.script || "").trim() ? "본문을 기다리고 있어요" : "";
  var hint = tplLinked(cur) === false ? "촬영실과 연결되지 않아 컨펌만 저장해요" : "이 대본으로 촬영을 준비해요";
  var action = why ? '<span class="sh-note">' + why + '</span>' : yes && !undo ? "" :
    '<button class="btn' + (undo ? '' : ' primary') + '" data-act="' + (undo ? 'unconfirm' : 'confirm') + '"' + attr + ' title="' + (undo ? '컨펌 취소' : hint) + '">' + (undo ? '컨펌 취소' : '대본 컨펌') + '</button>';
  var body = [["요약",x.summary],["촬영",x.shoot],["대본",x.script],["정할 것",x.todo]].map(function(field){
    return field[1] ? '<h5>' + field[0] + '</h5>' + scriptFmt(field[1]) : "";
  }).join("");
  var mark = '<span class="sh-state' + (yes ? ' done' : '') + '">' + (!SETS_LIVE ? '확인 중' : yes ? '컨펌 완료' : '컨펌 전') + '</span>';
  var box = JSON.stringify(["shoot",cur,k]);
  return '<article class="sh-item"><div class="sh-meta">' + mark + (showName ? esc(item.name) : "") +
    '</div><h4>' + txt(x.title || "제목 미정") + '</h4><div class="sh-actions">' + action +
    '<button class="btn" data-act="scgo" data-to="script"' + attr + '>대본 칸으로 →</button></div>' +
    (body ? '<details data-wbox="' + esc(box) + '"' + ((ui.wOpen || {})[box] ? ' open' : '') +
      '><summary>대본 펼쳐보기</summary><div class="sh-copy">' + body + '</div></details>' : "") + '</article>';
}
function shootRecRow(item, showName){
  var x = item.data;
  var box = JSON.stringify(["rec",cur,x.id,x.title]);
  var link = /^https:\/\//i.test(x.officialUrl || "") ? '<a href="' + esc(x.officialUrl) + '" target="_blank" rel="noopener noreferrer">공식 안내 ↗</a>' : "";
  return '<article class="sh-item"><div class="sh-meta">' + [showName ? item.name : "",x.eventWhen || x.format,x.eventPlace].filter(Boolean).map(esc).join(" · ") +
    '</div><h4>' + txt(x.title || x.topic || "제목 미정") + '</h4>' +
    (x.structure ? '<p>' + txt(x.structure) + '</p>' : "") +
    (x.scene || x.basis || x.next ? '<details data-wbox="' + esc(box) + '"' + ((ui.wOpen || {})[box] ? ' open' : '') + '><summary>첫 장면과 추천 이유</summary>' +
      [["첫 장면",x.scene],["추천 이유",x.basis],["다음 단계",x.next]].map(function(f){
        return f[1] ? '<p><b>' + f[0] + '</b> ' + txt(f[1]) + '</p>' : "";
      }).join("") + '</details>' : "") + link + '</article>';
}
function viewShoot(){
  if(!B()) return '<p class="empty">브랜드를 먼저 골라 주세요.</p>';
  var groups = shootGroups(B(),(part("rec") || {}).rounds || [],dfAll());
  ui.shootSel = shootSelected();
  var current = groups.find(function(g){ return g.id === ui.shootSel }) || groups[0];
  var all = current === groups[0], info = current.info;
  function label(g){ return esc(g.name) + (g.old ? ' · 이전 컨셉' : g.info && g.info.on === false ? ' · 꺼짐' : '') }
  var picker = '<select id="shoot-select" aria-label="촬영 컨셉 선택">' + groups.map(function(g){
    return '<option value="' + esc(g.id) + '"' + (current === g ? ' selected' : '') + '>' + label(g) + '</option>';
  }).join("") + '</select>';
  var filters = groups.map(function(g){
    return '<button data-act="shootFilter" data-v="' + esc(g.id) + '" aria-pressed="' + (current === g) + '">' +
      label(g) + '</button>';
  }).join("");
  var desc = info ? (info.dir || info.shoot || "") : all ? "브랜드에서 정한 컨셉별로 대본과 추천을 모았어요." :
    current.old ? "예전에 쓰던 컨셉으로 만든 결과예요." : "컨셉이 명확하게 기록되지 않은 결과예요.";
  function section(title,items,row){
    var key = JSON.stringify(["more",cur,current.id,title]);
    function rows(list){ return list.map(function(o){ return row(o,all) }).join("") }
    var more = items.length > 5 ? '<details data-wbox="' + esc(key) + '"' + ((ui.wOpen || {})[key] ? " open" : "") + '><summary>나머지 ' + (items.length - 5) + '개 보기</summary>' + rows(items.slice(5)) + '</details>' : "";
    return '<section class="card sh-list"><div class="card-h"><h3>' + title + '</h3><span class="n">' + items.length + '개</span></div>' +
      (items.length ? rows(items.slice(0,5)) + more :
      '<p class="sh-note">아직 이 컨셉으로 나온 ' + title + (title === '대본' ? '이' : '가') + ' 없어요.</p>') + '</section>';
  }
  var scripts = section('대본',current.scripts,shootScriptRow), recs = section('추천 콘텐츠',current.recs,shootRecRow);
  return '<div class="sh-board"><section class="card"><div class="card-h"><h3>촬영 컨셉</h3><button class="btn" data-tab="brand">컨셉 관리</button></div>' +
    picker + '<div class="sh-filters" role="group" aria-label="컨셉별로 보기">' + filters + '</div>' + tplUnlinkedHtml() +
    (desc ? '<details><summary>컨셉 안내' + (info && info.shoot ? ' · 촬영 방식' : '') + '</summary><p>' + txt(desc) + '</p>' +
      (info && info.shoot && info.dir ? '<p>' + txt(info.shoot) + '</p>' : '') + '</details>' : '') +
    '</section><div class="sh-columns">' + (current.scripts.length ? scripts + recs : recs + scripts) + '</div></div>';
}
