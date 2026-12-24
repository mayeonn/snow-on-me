# snow-on-me

🔗 [snow-on-me.vercel.app](https://snow-on-me.vercel.app)

카메라에 비친 사람 위로 눈이 쌓이고, 몸을 움직이면 쌓인 눈이 떨어지는 웹 페이지입니다.

![데모](docs/demo.gif)

## 실행과 검사

Node.js 22 이상이 필요합니다.

```bash
npm ci
npm run dev
```

- `npm run check`: 포맷, ESLint, TypeScript, Vitest와 커버리지 검사
- `npm run build`: TypeScript 빌드와 Vite 프로덕션 빌드
- `npm run preview`: 빌드 결과를 로컬에서 확인

카메라는 브라우저 권한과 보안 컨텍스트가 필요합니다. 로컬 개발 서버 또는 HTTPS 환경에서 권한을 허용해야 하며, 실제 카메라·화면 방향·녹화·공유 동작은 기기와 브라우저별로 확인해야 합니다.

## 기술

- **언어·빌드:** TypeScript(strict), Vite, Vitest
- **렌더링:** Canvas 2D. 화면 대부분을 매 프레임 캔버스에 다시 그리기 때문에 UI 프레임워크를 쓰지 않았습니다.
- **사람 인식:** MediaPipe `tasks-vision`, Google의 Selfie Segmenter 모델
- **배포:** Vercel. 개발 당시 PR마다 미리보기 주소가 만들어졌습니다.
- **구조:** `입력 프레임 → vision → domain → ui` ([architecture.md](docs/architecture.md))
  - 눈 시뮬레이션을 맡은 `domain` 계층은 브라우저 API에 의존하지 않으므로, 카메라 없이도 테스트할 수 있습니다.

## AI 활용

이 프로젝트는 AI 코딩 에이전트인 Claude Code로 구현했습니다. 사용한 기술 대부분이 익숙하지 않았기 때문에, 아래 세 가지 기준을 정해 두고 AI를 활용했습니다.

1. **설계와 원칙 먼저:** 구현하기 전에 요구사항과 구조, 플랫폼의 제약을 문서로 먼저 정합니다. 에이전트에게는 언어와 브라우저의 표준 기능을 사용하고, 문제를 우회하지 말고 구조를 바꿔 해결하라는 원칙을 제시합니다.
2. **구현 설명 없는 리뷰:** 리뷰어가 구현 의도에 맞춰 코드를 읽지 않도록, [리뷰어 에이전트](.claude/agents/reviewer.md)에게는 구현 과정의 설명 없이 브랜치 이름만 전달합니다.
3. **실기기 검증:** AI가 확인할 수 없는 실제 사용감은 휴대폰에서 직접 사용해 보며 확인합니다.

AI의 제안을 바꾼 결정은 PR 본문에 "AI 제안 → 결정 → 이유" 형식으로 기록했습니다. 작업 규칙은 [CLAUDE.md](CLAUDE.md)에, 리뷰 기준은 [reviewer.md](.claude/agents/reviewer.md)에 있습니다.

공개 이전의 PR·이슈·댓글과 코드 변경 내역은 원본 활동 시각과 비공개 링크를 제외한 [개발 기록](docs/development-history/README.md)으로 보존했습니다.

## 공개용 개발 이력

이 저장소의 최초 19개 커밋은 비공개 원본 `main`의 최초 커밋과 기능별 squash commit 18개를 순서대로 이식한 것입니다. 커밋 날짜는 원본 개발 날짜가 아니라 공개용 이식을 수행한 시점입니다. 원본 PR·이슈·댓글, AI 협업 기록과 실제 변경 내역은 [개발 기록 아카이브](docs/development-history/README.md)에 보존했습니다.

이식 과정에서는 애플리케이션 로직을 바꾸지 않고, 모델 라이선스 동봉, 과거 링크의 아카이브 연결, 문서에 직접 적힌 개인 이메일 제거만 과거 스냅샷에 적용했습니다. 자세한 대응표와 차이는 [공개 이식 기록](docs/publication-migration.md)에 있습니다. 공개 이후의 개발은 이 저장소의 실제 이슈와 PR로 진행합니다.

## 사례

### 1. 상태 표로 해결한 카메라 켜기·끄기 경합 (기준 1)

- **상황:** 기능을 하나씩 덧붙이던 PR([#19](docs/development-history/records/19-pr.md))에서 카메라 상태 사이에 경합이 반복해서 발생했습니다.
- **판단:** 해당 PR을 닫고, 카메라의 상태 5개와 상태를 바꾸는 이벤트 10개를 표로 먼저 정의했습니다([#20](docs/development-history/records/20-issue.md)). 표를 정하는 과정에서는 주로 "구조 단순함 60 : 편리 40"을 기준으로 삼아 AI의 제안 네 가지를 바꿨습니다([#22](docs/development-history/records/22-pr.md)).
- **결과:** 표에 정의한 상태 전이를 구현했고, 표의 50칸 모두를 [테스트](src/ui/camera-life.test.ts)로 검증합니다.

### 2. 리뷰어가 머지 전에 막은 녹화 결함 (기준 2)

- **상황:** 녹화 화질과 발열 문제를 개선한 PR([#21](docs/development-history/records/21-pr.md))을 구현한 뒤, 리뷰어에게 브랜치 이름만 전달해 검토를 맡겼습니다.
- **판단:** 리뷰어는 `captureStream(30)`이 화면 그리기와 별개로 동작하는 30fps 타이머로 프레임을 담기 때문에, 화면에 그린 프레임이 녹화에서 빠질 수 있다고 보고 머지를 차단했습니다.
- **결과:** `captureStream()`에서 프레임 속도 지정을 제거해, 캔버스가 바뀔 때마다 프레임이 녹화되도록 수정했습니다([f4d9b0a](docs/development-history/changes/commit-f4d9b0a.md), [사후 기록](docs/development-history/records/21-pr.md#comment-01)).

### 3. 실기기 검증으로 바꾼 AI 제안 (기준 3)

- **상황:** AI의 제안에 따라 화면 비율을 바꾸는 버튼을 구현했습니다([#11](docs/development-history/records/11-pr.md)).
- **판단:** 실제 휴대폰에서 사용해 보니 기기를 돌려도 촬영 방향이 처음 켤 때 정한 그대로였기 때문에, 기기의 화면 방향을 따르는 방식으로 바꾸기로 했습니다.
- **결과:** 버튼을 없애고, 기기를 돌리면 촬영 방향과 화면 배치가 함께 바뀌도록 수정했습니다([#15](docs/development-history/records/15-pr.md)).

| <img src="docs/orientation-before.jpg" alt="버튼을 눌러 16:9로 바꾼 세로 폰 화면" width="220"> | <img src="docs/orientation-after.jpg" alt="가로로 돌린 폰 화면" width="435"> |
| :--------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------: |
|                         전(AI 제안): 버튼으로 16:9와 9:16 비율을 전환                          |        후: 기기를 돌리면 촬영 방향(가로·세로)과 화면 배치가 함께 전환        |

## 개인정보 보호 조치

- 사람을 인식하는 작업은 브라우저 안에서만 처리합니다.
- 영상은 사용자가 직접 저장하거나 공유하지 않는 한 기기 밖으로 나가지 않습니다.
- 배포된 사이트에서는 보안 헤더(CSP)가 다른 출처로 데이터를 보내는 요청(fetch, 스크립트, 이미지 등)을 차단합니다([자세히](docs/architecture.md#영상은-기기-밖으로-나가지-않는다)).
- Vercel Web Analytics로 방문자와 페이지 조회를 집계합니다. 이 과정에서 페이지 주소(쿼리 제외), 유입 경로, 대략적 위치, 기기·브라우저 정보 등이 Vercel에 전송될 수 있습니다. 기능 사용 이벤트와 영상·사진·녹화 데이터는 수집하지 않습니다([Vercel 수집 항목](https://vercel.com/docs/analytics/privacy-policy)).

## 라이선스

[MIT](LICENSE). 단, 사람 인식 모델 `src/vision/selfie_segmenter.tflite`는 Google이 배포한 모델로 Apache License 2.0을 따릅니다([모델과 라이선스](docs/architecture.md#모델과-라이선스)).
