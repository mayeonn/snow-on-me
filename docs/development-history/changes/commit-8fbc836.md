# Commit 8fbc836 — 파일 변경 내역

[← 커밋 기록](../records/32-pr.md#commit-8fbc836)

GitHub에서 조회한 파일별 변경 내역입니다. 텍스트 패치는 조회된 diff hunk를 그대로 보존했습니다. 바이너리 변경은 패치 대신 파일명과 상태만 표시합니다.

| 파일 | 상태 | 추가 | 삭제 |
| --- | --- | ---: | ---: |
| `README.md` | modified | 36 | 60 |

## `README.md`

~~~~diff
@@ -1,80 +1,56 @@
 # snow-on-me
 
-카메라에 비친 사람 위로 눈이 쌓이고, 몸을 움직이면 쌓인 눈이 떨어지는 웹 페이지입니다.
-
-[**snow-on-me.vercel.app**](https://snow-on-me.vercel.app)에서 바로 써 볼 수 있습니다. 사람 인식은 브라우저 안에서만 합니다. 영상은 직접 저장하거나 공유하지 않는 한 기기 밖으로 나가지 않고, 배포된 사이트에서는 보안 헤더(CSP)가 다른 곳으로 데이터를 보내는 요청을 브라우저 수준에서 막습니다([자세히](docs/architecture.md#영상은-기기-밖으로-나가지-않는다)).
-
-![인형 위에 눈이 쌓였다가, 흔들자 떨어지는 모습](docs/demo.gif)
-
-> 코드는 대부분 AI(Claude Code)가 썼습니다.
-> 그래서 이 프로젝트에서 보여 드리고 싶은 것은 AI에게 무엇을 맡기지 않았는지, 그리고 맡긴 일은 어떻게 검증했는지입니다.
-
-AI의 제안을 바꾼 PR에는 본문에 "AI 제안 → 결정 → 이유"를 남겼습니다([#15](https://github.com/mayeonn/snow-on-me/pull/15) 참고). 작업 규칙 전체는 [CLAUDE.md](CLAUDE.md)에 있습니다.
-
-## AI에게 맡기지 않은 것
-
-### 표로 먼저 정한 카메라 상태
-
-기능을 하나씩 덧대던 PR([#19](https://github.com/mayeonn/snow-on-me/pull/19))에서 카메라 상태끼리 부딪히는 문제가 계속 나왔습니다.
+🔗 [snow-on-me.vercel.app](https://snow-on-me.vercel.app)
 
-- 그 PR을 닫고 녹화 화질([#21](https://github.com/mayeonn/snow-on-me/pull/21))과 카메라 끄기([#22](https://github.com/mayeonn/snow-on-me/pull/22))로 나눴습니다.
-- 카메라 끄기는 구현하기 전에 상태 5개와 상태를 바꾸는 이벤트 10개를 표로 먼저 정했습니다([#20](https://github.com/mayeonn/snow-on-me/issues/20)).
-- #22가 표의 카메라 전이를 코드로 옮겼고, 표의 50칸 전부를 [테스트](src/ui/camera-life.test.ts)가 확인합니다.
-
-### 폰에서 써 보고 바꾼 결정
-
-Claude는 화면 비율을 버튼으로 바꾸자고 제안했습니다. 실제 폰에서 써 보니 폰을 돌려도 화면이 카메라 앱처럼 따라오지 않았습니다. 그래서 기기의 화면 방향을 따르게 바꾸고 버튼은 없앴습니다([#15](https://github.com/mayeonn/snow-on-me/pull/15)).
-
-손에 든 기기의 감각은 AI가 확인할 수 없습니다. 그래서 화면이나 동작이 바뀌는 PR은 실제 폰에서 확인한 뒤에 머지합니다.
-
-<p>
-  <img src="docs/orientation-before.jpg" alt="버튼을 눌러 16:9로 바꾼 세로 폰 화면" width="220">
-  <img src="docs/orientation-after.jpg" alt="가로로 돌린 폰 화면" width="435">
-</p>
-
-_#15 당시 화면. 전: 가로로 찍으려면 세로 폰에서 버튼으로 화면을 잘라야 했음 / 후: 폰을 돌리면 화면 전체가 가로로 바뀜_
-
-## AI에게 맡긴 일을 검증한 방법
+카메라에 비친 사람 위로 눈이 쌓이고, 몸을 움직이면 쌓인 눈이 떨어지는 웹 페이지입니다.
 
-### 구현 설명을 주지 않는 리뷰어
+![데모](docs/demo.gif)
 
-구현이 끝나면 [리뷰어 에이전트](.claude/agents/reviewer.md)에게 브랜치 이름만 넘기고, 구현하며 한 설명은 주지 않습니다. 설명을 들으면 그 의도에 맞춰 코드를 읽게 되기 때문입니다.
+## 기술
 
-[#21](https://github.com/mayeonn/snow-on-me/pull/21)에서는 이 리뷰어가 머지 전에 결함을 찾아 막았습니다. 차단 내용은 PR [코멘트](https://github.com/mayeonn/snow-on-me/pull/21#issuecomment-7763882579)에 있습니다.
+- **언어·빌드:** TypeScript(strict), Vite, Vitest
+- **렌더링:** Canvas 2D. 매 프레임 다시 그리는 캔버스 중심이라 UI 프레임워크 없이 구현
+- **사람 인식:** MediaPipe `tasks-vision`, Google 셀피 분할 모델([Apache 2.0](https://huggingface.co/litert-community/MediaPipe-ImageSegmenter-Selfie-Square))
+- **배포:** Vercel, PR별 미리보기
+- **구조:** `입력 프레임 → vision → domain → ui` ([architecture.md](docs/architecture.md))
+  - 눈 시뮬레이션(`domain`)은 브라우저 API에 의존하지 않아, 카메라 없이 테스트합니다.
 
-- 문제: 화면 그리기와 녹화가 서로 다른 30fps 시계로 돌아서, 화면에 그린 장면이 녹화에서 빠질 수 있었습니다.
-- 해결: 녹화가 화면을 그릴 때마다 한 장씩 담도록 고쳤습니다([f4d9b0a](https://github.com/mayeonn/snow-on-me/pull/21/commits/f4d9b0a7b56e99b9e6f16459cf13c9b77760553c)).
+## AI 활용
 
-## 기술 스택
+AI(Claude Code)로 구현했습니다. 대부분 익숙하지 않은 기술이라, 세 가지 기준을 두고 AI를 활용했습니다.
 
-TypeScript(strict), Vite, Vitest, Canvas 2D, MediaPipe `tasks-vision`, Vercel. UI 프레임워크는 쓰지 않았습니다.
+1. **설계와 원칙 먼저:** 구현 전에 기술을 조사하고 요구사항과 구조를 문서로 정합니다. 기기와 브라우저의 한계도 미리 확인해 이슈에 적습니다. 에이전트에게는 표준 기능을 쓰고, 막히면 우회하지 말고 구조를 고치라는 원칙을 줬습니다.
+2. **맥락 없는 리뷰:** [리뷰어 에이전트](.claude/agents/reviewer.md)에게 구현 설명 없이 브랜치 이름만 넘깁니다. 설명을 들으면 그 의도대로 코드를 읽게 되기 때문입니다.
+3. **PR별 실기기 검증:** 화면이나 동작이 바뀐 PR은 실제 폰에서 미리보기를 확인한 뒤 머지합니다.
 
-```
-입력 프레임 → vision: 사람 마스크 → domain: 눈 상태 갱신 → ui: 그리기
-```
+AI 제안을 바꾼 결정은 PR 본문에 "AI 제안 → 결정 → 이유"로 남겼습니다. 작업 규칙은 [CLAUDE.md](CLAUDE.md)에 있습니다.
 
-화살표는 데이터가 흐르는 방향입니다. `domain`과 `vision`은 서로도, `ui`도 import하지 못하게 ESLint가 막습니다. 자세한 구조는 [docs/architecture.md](docs/architecture.md)에 있습니다.
+## 사례
 
-## 실행
+### 1. 카메라 상태 경합을 상태 표로 해결 (기준 1)
 
-Node 22 이상이 필요합니다.
+- **상황:** 녹화 화질과 발열을 고치던 PR([#19](https://github.com/mayeonn/snow-on-me/pull/19))에 카메라 끄기 기능까지 덧붙이다 보니, 카메라 상태 간 경합이 반복됐습니다. 이 PR을 닫고, 상태 5개와 이벤트 10개를 표로 먼저 정의했습니다([#20](https://github.com/mayeonn/snow-on-me/issues/20)).
+- **판단:** 표를 채우며 AI 제안 네 가지를 바꿨습니다([#22](https://github.com/mayeonn/snow-on-me/pull/22)). 주된 기준은 "구조 단순함 60 : 편리 40"입니다. 예를 들어 마우스 움직임을 조작에서 빼서, 조작의 정의를 하나로 두고 경합이 생길 여지를 없앴습니다.
+- **결과:** 표의 상태 전이를 구현했고([#22](https://github.com/mayeonn/snow-on-me/pull/22)), 50칸 모두 [테스트](src/ui/camera-life.test.ts)로 검증합니다.
 
-```sh
-npm install
-npm run dev     # 개발 서버
-npm run check   # 포맷, 린트, 타입, 테스트
-```
+### 2. 머지 전 리뷰어의 녹화 결함 차단 (기준 2)
 
-카메라는 HTTPS나 localhost에서만 열립니다. 지원 브라우저는 [docs/architecture.md](docs/architecture.md#지원-브라우저)에 있습니다.
+- **상황:** 녹화 화질 PR([#21](https://github.com/mayeonn/snow-on-me/pull/21))을 구현한 뒤, 리뷰어에게 브랜치 이름만 넘겼습니다.
+- **판단:** 리뷰어가 녹화(`captureStream(30)`)가 그리기와 별개인 30fps 타이머로 장면을 담아, 화면에 그린 프레임이 녹화에서 빠질 수 있다고 보고 차단했습니다.
+- **결과:** 프레임 속도 지정을 빼서 캔버스가 바뀔 때마다 녹화되도록 고친 뒤 머지했습니다([f4d9b0a](https://github.com/mayeonn/snow-on-me/pull/21/commits/f4d9b0a7b56e99b9e6f16459cf13c9b77760553c), [차단 기록(사후 보강)](https://github.com/mayeonn/snow-on-me/pull/21#issuecomment-7763882579)).
 
-## 문서
+### 3. 실기기 검증으로 AI 제안 번복 (기준 3)
 
-- [docs/requirements.md](docs/requirements.md): 무엇을 만드는지
-- [docs/architecture.md](docs/architecture.md): 구조, 기술 선택, 정석에서 일부러 덜어낸 것과 그 이유
+- **상황:** AI 제안대로 화면 비율을 버튼으로 바꾸게 구현했습니다.
+- **판단:** 실기기에서 폰을 돌려도 화면이 카메라 앱처럼 따라오지 않아, 기기의 화면 방향을 따르기로 했습니다.
+- **결과:** 버튼을 없애고 화면 방향에 맞춰 전환되게 바꿨습니다([#15](https://github.com/mayeonn/snow-on-me/pull/15)).
 
-## 라이선스
+| <img src="docs/orientation-before.jpg" alt="버튼을 눌러 16:9로 바꾼 세로 폰 화면" width="220"> | <img src="docs/orientation-after.jpg" alt="가로로 돌린 폰 화면" width="435"> |
+| :--------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------: |
+|                          전(AI 제안): 버튼으로 16:9·9:16 비율을 전환                           |        후: 기기를 돌리면 찍는 방향(가로·세로)과 화면 배치가 함께 전환        |
 
-[MIT](LICENSE)
+## 개인정보 보호 조치
 
-- 사람 인식 모델 `src/vision/selfie_segmenter.tflite`는 Google이 배포한 파일이라 MIT를 적용하지 않습니다([모델과 라이선스](docs/architecture.md#모델과-라이선스)).
-- 함께 배포하는 MediaPipe와 Pretendard의 라이선스는 빌드 결과의 `third-party-notices.txt`에 있습니다.
+- 사람 인식은 브라우저 안에서만 합니다.
+- 영상은 직접 저장하거나 공유하지 않는 한 기기 밖으로 나가지 않습니다.
+- 배포 사이트는 보안 헤더(CSP)로 외부 요청을 차단합니다([자세히](docs/architecture.md#영상은-기기-밖으로-나가지-않는다)).
~~~~
