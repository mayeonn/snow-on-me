# Commit fd2d335 — 파일 변경 내역

[← 커밋 기록](../records/32-pr.md#commit-fd2d335)

GitHub에서 조회한 파일별 변경 내역입니다. 텍스트 패치는 조회된 diff hunk를 보존했습니다. 과거 README에 적힌 원본 활동 날짜 1건은 `[날짜 생략]`으로 표시했습니다. 바이너리 변경은 패치 대신 파일명과 상태만 표시합니다.

| 파일 | 상태 | 추가 | 삭제 |
| --- | --- | ---: | ---: |
| `README.md` | modified | 36 | 43 |

## `README.md`

~~~~diff
@@ -1,69 +1,59 @@
 # snow-on-me
 
-카메라에 비친 사람 위로 눈이 내려 쌓이고, 몸을 움직이면 쌓인 눈이 떨어지는 웹 페이지입니다.
+카메라에 비친 사람 위로 눈이 쌓이고, 몸을 움직이면 쌓인 눈이 떨어지는 웹 페이지입니다.
 
-https://snow-on-me.vercel.app
+[**snow-on-me.vercel.app**](https://snow-on-me.vercel.app)에서 바로 써 볼 수 있습니다. 사람 인식은 브라우저 안에서만 합니다. 영상은 직접 저장하거나 공유하지 않는 한 기기 밖으로 나가지 않고, 배포된 사이트에서는 보안 헤더(CSP)가 다른 곳으로 데이터를 보내는 요청을 브라우저 수준에서 막습니다([자세히](docs/architecture.md#영상은-기기-밖으로-나가지-않는다)).
 
 ![인형 위에 눈이 쌓였다가, 흔들자 떨어지는 모습](docs/demo.gif)
 
-사람을 알아보는 일은 전부 브라우저 안에서 합니다. 영상은 직접 저장하거나 공유하지 않는 한 기기 밖으로 나가지 않고, 배포된 사이트에서는 보안 헤더(CSP)가 다른 곳으로 데이터를 보내는 요청을 막습니다. 자세한 내용은 [docs/architecture.md](docs/architecture.md#영상은-기기-밖으로-나가지-않는다)에 있습니다.
+> 코드는 대부분 AI(Claude Code)가 썼습니다.
+> 그래서 이 프로젝트에서 보여 드리고 싶은 것은 AI에게 무엇을 맡기지 않았는지, 그리고 맡긴 일은 어떻게 검증했는지입니다.
 
-## AI와 함께 만든 방식
+AI의 제안을 바꾼 PR에는 본문에 "AI 제안 → 결정 → 이유"를 남겼습니다([#15](https://github.com/mayeonn/snow-on-me/pull/15) 참고). 작업 규칙 전체는 [CLAUDE.md](CLAUDE.md)에 있습니다.
 
-재미로 만든 프로젝트지만, AI 에이전트(Claude Code)에게 일을 맡기는 방식을 제대로 해 보고 싶었습니다. 코드는 대부분 Claude가 쓰고, 앱이 어떻게 동작할지는 제가 정하고, 실제 폰에서 확인한 뒤에 머지합니다.
+## AI에게 맡기지 않은 것
 
-```mermaid
-flowchart LR
-    Q["Claude<br/>정할 것과 기기 한계를 질문"] --> D["나<br/>동작·정책 결정"]
-    D --> I["Claude<br/>결정을 이슈에 기록, 구현"]
-    I --> C{"npm run check"}
-    C -->|실패| I
-    C -->|통과| R{"리뷰어 에이전트"}
-    R -->|차단| I
-    R -->|통과| P["Claude<br/>PR 열기"]
-    P --> M["나<br/>실제 기기에서 확인 후 머지"]
+### 표로 먼저 정한 카메라 상태
 
-    classDef human fill:#ffe9a8,stroke:#b8860b,color:#222
-    classDef ai fill:#d6e8ff,stroke:#3b6ea5,color:#222
-    class D,M human
-    class Q,I,C,R,P ai
-```
+기능을 하나씩 덧대던 PR([#19](https://github.com/mayeonn/snow-on-me/pull/19))에서 카메라 상태끼리 부딪히는 문제가 계속 나왔습니다.
+
+- 그 PR을 닫고 녹화 화질([#21](https://github.com/mayeonn/snow-on-me/pull/21))과 카메라 끄기([#22](https://github.com/mayeonn/snow-on-me/pull/22))로 나눴습니다.
+- 카메라 끄기는 구현하기 전에 상태 5개와 상태를 바꾸는 이벤트 10개를 표로 먼저 정했습니다([#20](https://github.com/mayeonn/snow-on-me/issues/20)).
+- #22가 표의 카메라 전이를 코드로 옮겼고, 표의 50칸 전부를 [테스트](src/ui/camera-life.test.ts)가 확인합니다.
+
+### 폰에서 써 보고 바꾼 결정
 
-노란색은 제가, 파란색은 AI와 자동 검사가 하는 일입니다. 일이 끝났는지는 `npm run check`(Prettier, ESLint, TypeScript, Vitest)가 통과하는지로 보고, 같은 검사를 훅과 GitHub Actions도 돌립니다. [리뷰어 에이전트](.claude/agents/reviewer.md)에게는 구현한 쪽의 설명을 주지 않고 브랜치 이름만 알려 줍니다. 설명을 들으면 그 의도에 맞춰 읽게 되기 때문입니다. 규칙 전체는 [CLAUDE.md](CLAUDE.md)에 있습니다.
+Claude는 화면 비율을 버튼으로 바꾸자고 제안했습니다. 실제 폰에서 써 보니 폰을 돌려도 화면이 카메라 앱처럼 따라오지 않았습니다. 그래서 기기의 화면 방향을 따르게 바꾸고 버튼은 없앴습니다([#15](https://github.com/mayeonn/snow-on-me/pull/15)).
 
-### 기록에 남은 것들
+손에 든 기기의 감각은 AI가 확인할 수 없습니다. 그래서 화면이나 동작이 바뀌는 PR은 실제 폰에서 확인한 뒤에 머지합니다.
 
-규칙을 적어 두는 것과 실제로 지켜지는 것은 다르다고 생각해서, 어떻게 돌아갔는지를 PR과 이슈에 남겼습니다. 그중 몇 가지입니다.
+<p>
+  <img src="docs/orientation-before.jpg" alt="버튼을 눌러 16:9로 바꾼 세로 폰 화면" width="33%">
+  <img src="docs/orientation-after.jpg" alt="가로로 돌린 폰 화면" width="65%">
+</p>
 
-- **폰을 돌려 보고 AI 제안을 바꿨습니다.** Claude는 버튼으로 16:9와 9:16을 바꾸자고 했습니다. 실제 폰에서 돌려 보니 카메라 앱처럼 움직이지 않아서, 기기의 화면 방향을 따르게 바꿨습니다. ([#15](https://github.com/mayeonn/snow-on-me/pull/15))
+_#15 당시 화면. 전: 가로로 찍으려면 세로 폰에서 버튼으로 화면을 잘라야 했음 / 후: 폰을 돌리면 화면 전체가 가로로 바뀜_
 
-  <img src="docs/orientation-before.jpg" alt="전: 폰을 세로로 든 채 버튼으로 16:9로 바꾼 화면" height="220"> <img src="docs/orientation-after.jpg" alt="후: 폰을 가로로 돌리자 화면이 가로로 바뀐 모습" height="220">
+## AI에게 맡긴 일을 검증한 방법
 
-  왼쪽은 폰을 세로로 든 채 버튼으로 바꾼 16:9, 오른쪽은 폰을 가로로 돌린 화면입니다.
+### 구현 설명을 주지 않는 리뷰어
 
-- **촬영 방식도 바꿨습니다.** "누르면 사진, 길게 누르면 영상"이라는 제안을, 영상만 찍고 누를 때마다 시작과 멈춤으로 정했습니다. ([#12](https://github.com/mayeonn/snow-on-me/pull/12))
-- **한 번은 작업을 닫고 설계부터 다시 했습니다.** 기능을 하나씩 덧대다 카메라 상태끼리 경합이 계속 생겼습니다. 그래서 [#19](https://github.com/mayeonn/snow-on-me/pull/19)를 닫고, 상태와 계기를 표로 먼저 정한 다음([#20](https://github.com/mayeonn/snow-on-me/issues/20)) 두 PR([#21](https://github.com/mayeonn/snow-on-me/pull/21), [#22](https://github.com/mayeonn/snow-on-me/pull/22))로 나눠 다시 만들었습니다.
-- **세로로 녹화하면 406×720으로 나왔습니다.** 녹화가 화면에 보이는 캔버스 크기를 따라가고 카메라도 720p로 열고 있었기 때문입니다. 폰에서 찍어 보고 알았고, 원인은 [#21](https://github.com/mayeonn/snow-on-me/pull/21)에 적었습니다.
-- **리뷰어가 막은 문제도 있습니다.** 화면 그리기와 녹화가 서로 맞지 않는 두 30fps 시계로 돌아서, 그린 장이 녹화에서 빠질 수 있었습니다. 리뷰어가 차단 항목으로 지적했고 마지막 커밋([f4d9b0a](https://github.com/mayeonn/snow-on-me/commit/f4d9b0a))이 고쳤습니다. 당시 PR 본문에는 이 사실을 적지 않아서 머지 뒤에 [코멘트](https://github.com/mayeonn/snow-on-me/pull/21#issuecomment-7763882579)로 보강했습니다([날짜 생략]).
-- **작업이 빠진 일도 남겼습니다.** 화면 다듬기는 [#17](https://github.com/mayeonn/snow-on-me/pull/17)에 담을 작업이었는데, push하기 전에 #17이 먼저 머지되어 빠졌습니다. 코드가 남아 있지 않아서 정해 둔 결정([#23](https://github.com/mayeonn/snow-on-me/issues/23))을 기준으로 다시 구현했습니다. ([#24](https://github.com/mayeonn/snow-on-me/pull/24))
-- **리뷰어에게 main 전체를 맡겨 보기도 했습니다.** 기준 10가지로 검토했고 차단 항목은 없었습니다. 동작이 바뀌지 않는 지적을 반영했습니다. ([#5](https://github.com/mayeonn/snow-on-me/issues/5), [#6](https://github.com/mayeonn/snow-on-me/pull/6))
+구현이 끝나면 [리뷰어 에이전트](.claude/agents/reviewer.md)에게 브랜치 이름만 넘기고, 구현하며 한 설명은 주지 않습니다. 설명을 들으면 그 의도에 맞춰 코드를 읽게 되기 때문입니다.
 
-### 일부러 덜어낸 것
+[#21](https://github.com/mayeonn/snow-on-me/pull/21)에서는 이 리뷰어가 머지 전에 결함을 찾아 막았습니다. 차단 내용은 PR [코멘트](https://github.com/mayeonn/snow-on-me/pull/21#issuecomment-7763882579)에 있습니다.
 
-정석대로 하지 않은 것과 그 이유, 언제 되돌릴지는 [docs/architecture.md](docs/architecture.md)의 "정석에서 덜어낸 것"에 적었습니다. 예를 들어 카메라 입력은 자동화하기 어려워서 E2E 테스트 대신 실제 기기에서 미리보기로 확인합니다.
+- 문제: 화면 그리기와 녹화가 서로 다른 30fps 시계로 돌아서, 화면에 그린 장면이 녹화에서 빠질 수 있었습니다.
+- 해결: 녹화가 화면을 그릴 때마다 한 장씩 담도록 고쳤습니다([f4d9b0a](https://github.com/mayeonn/snow-on-me/pull/21/commits/f4d9b0a7b56e99b9e6f16459cf13c9b77760553c)).
 
 ## 기술 스택
 
-TypeScript(strict), Vite, Vitest, Canvas 2D, MediaPipe `tasks-vision`(selfie segmenter), Vercel. UI 프레임워크는 쓰지 않았습니다.
+TypeScript(strict), Vite, Vitest, Canvas 2D, MediaPipe `tasks-vision`, Vercel. UI 프레임워크는 쓰지 않았습니다.
 
-```mermaid
-flowchart LR
-    F["입력 프레임<br/>카메라·영상·사진"] --> V["vision<br/>사람 마스크"]
-    V --> S["domain<br/>눈 상태 갱신"]
-    S --> U["ui<br/>그리기"]
+```
+입력 프레임 → vision: 사람 마스크 → domain: 눈 상태 갱신 → ui: 그리기
 ```
 
-화살표는 데이터가 흐르는 방향입니다. 코드에서는 `ui`가 `vision`과 `domain`을 이어 붙이고, `domain`과 `vision`은 서로도, `ui`도 import하지 못하게 ESLint가 막습니다. 자세한 구조는 [docs/architecture.md](docs/architecture.md)에 있습니다.
+화살표는 데이터가 흐르는 방향입니다. `domain`과 `vision`은 서로도, `ui`도 import하지 못하게 ESLint가 막습니다. 자세한 구조는 [docs/architecture.md](docs/architecture.md)에 있습니다.
 
 ## 실행
 
@@ -80,8 +70,11 @@ npm run check   # 포맷, 린트, 타입, 테스트
 ## 문서
 
 - [docs/requirements.md](docs/requirements.md): 무엇을 만드는지
-- [docs/architecture.md](docs/architecture.md): 구조, 기술 선택, 정석에서 덜어낸 것
+- [docs/architecture.md](docs/architecture.md): 구조, 기술 선택, 정석에서 일부러 덜어낸 것과 그 이유
 
 ## 라이선스
 
-[MIT](LICENSE). 단, 인식 모델 `src/vision/selfie_segmenter.tflite`는 Google이 배포한 파일이라 MIT 적용 대상이 아닙니다([모델과 라이선스](docs/architecture.md#모델과-라이선스)). 함께 배포하는 MediaPipe와 Pretendard의 라이선스는 빌드 결과의 `third-party-notices.txt`에 있습니다.
+[MIT](LICENSE)
+
+- 사람 인식 모델 `src/vision/selfie_segmenter.tflite`는 Google이 배포한 파일이라 MIT를 적용하지 않습니다([모델과 라이선스](docs/architecture.md#모델과-라이선스)).
+- 함께 배포하는 MediaPipe와 Pretendard의 라이선스는 빌드 결과의 `third-party-notices.txt`에 있습니다.
~~~~
