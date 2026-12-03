# 맥 단축키 · 모퉁이 창 (⌃⌥⌘K)

맨 앞 앱에 맞는 추천 단축키를 오른쪽 아래 작은 창으로 띄운다. 원본은 `init.lua` 하나.

## 설치 (한 번)
1. `brew install --cask hammerspoon`
2. `ln -s <이 저장소>/mac/sc-corner/init.lua ~/.hammerspoon/init.lua` 후 Hammerspoon 실행
3. 시스템 설정 → 개인정보 보호 및 보안 → **손쉬운 사용**에서 Hammerspoon 켜기 (누른 횟수 세기에 필요)
4. 크롬 탭 주소로 시트·문서·Gmail 을 나누려면 처음 한 번 「Hammerspoon이 Google Chrome을 제어」 허용
5. ⌃⌥⌘K → 창 안에서 한 번 로그인 (이후 기억)
6. (선택) 목록에 없는 앱을 자동으로 채우려면 `~/.hammerspoon/sc-corner.local.json` 에 `{"vault": "<볼트 폴더>", "python": "/opt/homebrew/bin/python3"}` — 볼트 위치는 저장소에 두지 않는다. 그 앱 묶음이 볼트 단축키 데이터에 없으면 볼트 `.claude/scripts/sc_appgen.py` 가 공식 도움말에서 찾아 넣는다(앱마다 한 번, 1~5분).

## 앱과의 약속
- 페이지: `shortcuts/?corner=1&app=<앱 키>`, 다시 열 때 `window.SC_CORNER(앱 키, 누른 횟수, true)` — `src/sc-reco.js` 머리말
- 넘기는 것: 앱 키와 ⌘·⌃·⌥ 조합 횟수뿐. 주소·창 제목·타자 내용은 넘기지 않는다.
