-- 맥 단축키 앱 · 모퉁이 창 (Hammerspoon 설정, 2026-12-03)
-- ⌃⌥⌘K: 오른쪽 아래에 지금 맨 앞 앱의 추천 단축키 창을 띄운다. 같은 키나 Esc 로 닫는다.
-- 앱 쪽 약속(src/sc-reco.js 머리말): 페이지를 ?corner=1&app=<앱 키> 로 열고, 다시 열 때는
--   window.SC_CORNER(앱 키, 누른 횟수, true) 를 부른다. 누른 횟수 = { 앱 키: { "⌃⌥⇧⌘+k": n } }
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
  return key or "mac"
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

local function show(key)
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
    view:url(URL .. key)
    SC.view = view
  else
    view:frame(frame())
    local js = string.format("window.SC_CORNER && window.SC_CORNER(%q, %s, true)", key, hs.json.encode(counts))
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
  local key = appKey(hs.application.frontmostApplication())
  -- 이미 떠 있어도 다른 앱에서 누르면 그 앱으로 바꿔 보여 주고, 같은 앱에서 다시 누르면 닫는다
  if SC.view and SC.view:isVisible() and key == SC.key then hide(); return end
  show(key)
end)

hs.alert.show("맥 단축키 모퉁이 창 준비됨 — ⌃⌥⌘K")
