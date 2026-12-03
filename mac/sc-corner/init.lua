-- 맥 단축키 앱 · 모퉁이 창 (Hammerspoon 설정, 2026-12-03)
-- ⌃⌥⌘K: 오른쪽 아래에 지금 맨 앞 앱의 추천 단축키 창을 띄운다. 같은 키나 Esc 로 닫는다.
-- 앱 쪽 약속(src/sc-reco.js 머리말): 페이지를 ?corner=1&app=<앱 키>[&fill=1|none][&ax=0 키를 못 셈] 로 열고, 다시 열 때는
--   window.SC_CORNER(앱 키, 누른 횟수, true, 찾는 중) 를 부른다. 찾는 중 = true(찾아 넣는 중) · "none"(공식 단축키 없음) · false. 누른 횟수 = { 앱 키: { "⌃⌥⇧⌘+k": n } }
-- 목록에 없는 앱: 볼트 단축키 데이터 groups[].apps(번들 id)로 묶음을 찾아 앱 키 「g:<묶음>」, 없으면 볼트 .claude/scripts/sc_appgen.py 가 공식 단축키를 찾아 넣는다(앱마다 한 번).
-- 맥이 넘기는 건 앱 키와 ⌘·⌃·⌥ 가 들어간 조합의 횟수뿐 — 창 제목·주소·타자 내용은 넘기지 않는다.
-- 이 파일이 원본이다. ~/.hammerspoon/init.lua 는 이 파일을 가리키는 바로가기(심볼릭 링크)다.

require("hs.ipc")   -- 터미널에서 `hs -c` 로 점검할 수 있게

local URL = "https://duchoi1011-wq.github.io/brainy-today/shortcuts/?corner=1&app="
local W, H = 420, 620          -- 창 크기
local MARGIN = 16              -- 화면 오른쪽·아래 여백

-- 맨 앞 앱 → 앱 키 (src/sc-reco.js 의 RC_APPS 와 같은 키)
local BY_BUNDLE = {
  ["md.obsidian"] = "obsidian",
  ["notion.id"] = "notion",
  ["com.todoist.mac.Todoist"] = "todoist",
  ["com.google.Chrome"] = "chrome",
  ["com.adobe.PremierePro"] = "premiere",
  ["com.lemon.lvoverseas"] = "capcut",
  ["com.googlecode.iterm2"] = "term",
  ["com.apple.Terminal"] = "term",
  ["com.anthropic.claudefordesktop"] = "claude",
  ["com.todesktop.230313mzl4w4u92"] = "cursor",
  ["com.apple.finder"] = "finder",
}

local function chromeKind()
  -- 크롬은 지금 탭 주소로 시트·문서·Gmail 을 나눈다 (주소는 여기서만 보고 넘기지 않는다)
  local ok, url = hs.osascript.applescript('tell application "Google Chrome" to get URL of active tab of front window')
  if not ok or type(url) ~= "string" then return "chrome" end
  if url:find("docs.google.com/spreadsheets") then return "sheets" end
  if url:find("docs.google.com/document") then return "docs" end
  if url:find("mail.google.com") then return "gmail" end
  if url:find("notion.so") then return "notion" end
  if url:find("todoist.com") then return "todoist" end
  if url:find("claude.ai") then return "claude" end
  return "chrome"
end

-- 위 목록에 없는 앱 — 볼트 단축키 데이터에서 그 앱 묶음(groups[].apps 에 번들 id)을 찾고, 없으면 맥이 공식 단축키를 찾아 넣게 한다
-- 볼트 위치는 이 맥에만 둔다: ~/.hammerspoon/sc-corner.local.json {"vault": "<볼트 폴더>", "python": "/opt/homebrew/bin/python3"}
local LOCAL = hs.json.read(os.getenv("HOME") .. "/.hammerspoon/sc-corner.local.json") or {}
local VAULT = LOCAL.vault or ""
local VAULT_SC = VAULT .. "/4_Outputs/단축키 앱/단축키 데이터.json"
local GEN = VAULT .. "/.claude/scripts/sc_appgen.py"
local PY = LOCAL.python or "/opt/homebrew/bin/python3"
local SKIP = { ["org.hammerspoon.Hammerspoon"] = true, ["com.apple.loginwindow"] = true, ["com.apple.dock"] = true,
  ["com.apple.systemuiserver"] = true, ["com.apple.controlcenter"] = true }
local STATE = os.getenv("HOME") .. "/Library/Application Support/brainy/sc-appgen.json"   -- sc_appgen.py 가 쓰는 앱별 결과
local groupsCache, groupsAt = {}, nil
local function vaultGroup(bid)
  local at = hs.fs.attributes(VAULT_SC, "modification")
  if at and at ~= groupsAt then
    local f = io.open(VAULT_SC, "r")
    local ok, d = pcall(function() return hs.json.decode(f:read("a")) end)
    if f then f:close() end
    if ok and d and d.groups then
      groupsCache = {}
      for _, g in ipairs(d.groups) do
        for _, b in ipairs(g.apps or {}) do groupsCache[b] = g.g end
      end
      groupsAt = at
    end
  end
  return groupsCache[bid]
end

SC_GEN = {}   -- 번들 id → 찾는 중인 일 (전역: `hs -c` 점검용)
local function fillApp(bid, name)
  if SC_GEN[bid] or VAULT == "" then return end
  SC_GEN[bid] = hs.task.new(PY, function(code, out, err)
    SC_GEN[bid] = nil
    local res = (out or ""):gsub("%s+$", "")
    if res == "끝" then
      hs.alert.show("「" .. name .. "」 단축키를 볼트에 넣었어요 — 1분쯤 뒤 앱에 보여요", 4)
      hs.timer.doAfter(75, function()
        if SC.view and SC.view:isVisible() and SC.key == "g:" .. name then SC.view:url(SC.url("g:" .. name)) end
      end)
    elseif res == "못 찾음" then
      hs.alert.show("「" .. name .. "」 공식 단축키를 못 찾았어요 — 한 달 뒤 다시 찾아봐요", 4)
      if SC.view and SC.view:isVisible() and SC.key == "g:" .. name then SC.view:url(SC.url("g:" .. name, "none")) end
    elseif res == "오류" then
      hs.alert.show("「" .. name .. "」 단축키 찾다가 오류 — 로그: ~/Library/Logs/brainy-ai.log", 4)
    end
  end, { GEN, "--bundle", bid, "--name", name })
  SC_GEN[bid]:start()
end

-- 돌려주는 것: 앱 키, 지금 찾아 넣는 중이면 true
function appKey(app)
  if not app then return "mac" end
  local bid = app:bundleID() or ""
  local key = BY_BUNDLE[bid]
  if not key and bid:find("^com.adobe.PremierePro") then key = "premiere" end
  if key == "chrome" then return chromeKind() end
  if key == "term" then
    local win = app:focusedWindow()
    local title = win and win:title() or ""
    if title:lower():find("claude") then return "cc" end
  end
  if key then return key end
  if bid == "" or SKIP[bid] or bid:find("^com.apple.Safari.WebApp") then return "mac" end   -- 내 웹앱(단어장 등)은 앱 안에 단축키가 없다
  local g = vaultGroup(bid)
  if g then return "g:" .. g end
  local name = app:name() or bid
  -- sc_appgen.py 와 같은 주기: 못 찾음은 한 달, 오류는 하루 동안 다시 안 찾는다 — 실제로 찾으러 갈 때만 「찾는 중」
  local st = (hs.json.read(STATE) or {})[bid]
  local age = st and (os.time() - (st.at or 0)) or math.huge
  if st and st.status == "못 찾음" and age < 30 * 86400 then return "g:" .. name, "none" end
  if st and st.status == "오류" and age < 86400 then return "g:" .. name, false end
  fillApp(bid, name)
  return "g:" .. name, true
end

-- 누른 횟수 세기 — 앱 단위(크롬·터미널은 그 안을 나누지 않고 chrome·term 으로; 앱이 나눠 맞춘다)
local MODS = { { "ctrl", "⌃" }, { "alt", "⌥" }, { "shift", "⇧" }, { "cmd", "⌘" } }
local counts = {}
local function countKey(e)
  local f = e:getFlags()
  if not (f.cmd or f.ctrl or f.alt) then return false end
  local name = hs.keycodes.map[e:getKeyCode()]
  if not name then return false end
  local m = ""
  for _, p in ipairs(MODS) do if f[p[1]] then m = m .. p[2] end end
  local app = hs.application.frontmostApplication()
  local k = BY_BUNDLE[app and app:bundleID() or ""] or "mac"
  counts[k] = counts[k] or {}
  local combo = m .. "+" .. string.lower(name)
  counts[k][combo] = (counts[k][combo] or 0) + 1
  return false   -- 키는 그대로 앱에 보낸다
end
local tap = hs.eventtap.new({ hs.eventtap.event.types.keyDown }, countKey)
tap:start()

SC = { view = nil, key = nil }   -- 전역: 터미널 `hs -c` 로 점검할 때 본다
local esc

local function frame()
  local s = hs.screen.mainScreen():frame()
  return hs.geometry.rect(s.x + s.w - W - MARGIN, s.y + s.h - H - MARGIN, W, H)
end

local function hide()
  if SC.view then SC.view:hide() end
  if esc then esc:disable() end
end

function SC.url(key, filling)
  return URL .. hs.http.encodeForQuery(key) .. (filling == "none" and "&fill=none" or filling and "&fill=1" or "") .. (hs.accessibilityState() and "" or "&ax=0")
end

local function show(key, filling)
  SC.key = key
  local view = SC.view
  if not view then
    view = hs.webview.new(frame(), { developerExtrasEnabled = false })
      :windowStyle({ "titled", "closable", "utility", "nonactivating" })
      :windowTitle("맥 단축키 · 추천")
      :allowTextEntry(true)
      :closeOnEscape(true)
      :deleteOnClose(false)
      :level(hs.drawing.windowLevels.floating)
      :behaviorAsLabels({ "canJoinAllSpaces", "fullScreenAuxiliary" })   -- 어느 데스크톱·전체 화면 앱 위에서도 뜨게
    view:url(SC.url(key, filling))
    SC.view = view
  else
    view:frame(frame())
    local js = string.format("window.SC_CORNER && window.SC_CORNER(%q, %s, %s, %s)", key, hs.json.encode(counts), hs.accessibilityState() and "true" or "false", filling == "none" and '"none"' or filling and "true" or "false")
    view:evaluateJavaScript(js, function(res, err)
      SC.last = { res = res, err = err and hs.inspect(err) or nil }
      if res == "ok" then counts = {} end
    end)
  end
  view:show():bringToFront(true)
  if not esc then esc = hs.hotkey.new({}, "escape", hide) end
  esc:enable()
end

hs.hotkey.bind({ "ctrl", "alt", "cmd" }, "k", function()
  if hs.accessibilityState() and not tap:isEnabled() then tap:start() end   -- 손쉬운 사용을 나중에 켰으면 키 세기를 다시 켠다
  local key, filling = appKey(hs.application.frontmostApplication())
  -- 이미 떠 있어도 다른 앱에서 누르면 그 앱으로 바꿔 보여 주고, 같은 앱에서 다시 누르면 닫는다
  if SC.view and SC.view:isVisible() and key == SC.key then hide(); return end
  show(key, filling)
end)

hs.alert.show("맥 단축키 모퉁이 창 준비됨 — ⌃⌥⌘K")
