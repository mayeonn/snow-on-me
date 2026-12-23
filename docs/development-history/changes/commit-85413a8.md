# Commit 85413a8 — 파일 변경 내역

[← 커밋 기록](../records/32-pr.md#commit-85413a8)

GitHub에서 조회한 파일별 변경 내역입니다. 텍스트 패치는 조회된 diff hunk를 그대로 보존했습니다. 바이너리 변경은 패치 대신 파일명과 상태만 표시합니다.

| 파일 | 상태 | 추가 | 삭제 |
| --- | --- | ---: | ---: |
| `docs/architecture.md` | modified | 20 | 11 |
| `docs/requirements.md` | modified | 24 | 8 |
| `index.html` | modified | 61 | 12 |
| `public/apple-touch-icon.png` | added | 0 | 0 |
| `public/favicon.svg` | added | 10 | 0 |
| `src/domain/world.ts` | modified | 1 | 1 |
| `src/main.ts` | modified | 22 | 8 |
| `src/ui/camera-life.test.ts` | added | 92 | 0 |
| `src/ui/camera-life.ts` | added | 84 | 0 |
| `src/ui/camera.ts` | modified | 6 | 3 |
| `src/ui/capture-sheet.ts` | modified | 22 | 21 |
| `src/ui/controls.ts` | modified | 40 | 13 |
| `src/ui/defaults.test.ts` | added | 55 | 0 |
| `src/ui/defaults.ts` | added | 52 | 0 |
| `src/ui/demo-source.ts` | modified | 9 | 8 |
| `src/ui/flip-button.ts` | modified | 9 | 12 |
| `src/ui/frame-rate.ts` | added | 4 | 0 |
| `src/ui/help-guide.test.ts` | added | 137 | 0 |
| `src/ui/help-guide.ts` | added | 95 | 0 |
| `src/ui/help-hint.ts` | removed | 0 | 36 |
| `src/ui/idle.test.ts` | added | 130 | 0 |
| `src/ui/idle.ts` | added | 95 | 0 |
| `src/ui/image-source.ts` | modified | 5 | 0 |
| `src/ui/inputs.test.ts` | modified | 23 | 1 |
| `src/ui/inputs.ts` | modified | 148 | 23 |
| `src/ui/order.test.ts` | modified | 7 | 0 |
| `src/ui/order.ts` | modified | 5 | 0 |
| `src/ui/orientation.ts` | modified | 8 | 0 |
| `src/ui/pacer.test.ts` | added | 51 | 0 |
| `src/ui/pacer.ts` | added | 30 | 0 |
| `src/ui/player.ts` | modified | 25 | 11 |
| `src/ui/record-button.ts` | modified | 2 | 2 |
| `src/ui/recording.test.ts` | modified | 37 | 1 |
| `src/ui/recording.ts` | modified | 37 | 7 |
| `src/ui/renderer.ts` | modified | 1 | 1 |
| `src/ui/rotate-tip.test.ts` | added | 14 | 0 |
| `src/ui/rotate-tip.ts` | added | 23 | 0 |
| `src/ui/scene.ts` | modified | 125 | 25 |
| `src/ui/screen.ts` | modified | 24 | 8 |
| `src/ui/source.ts` | modified | 2 | 0 |
| `src/ui/stage.ts` | modified | 5 | 2 |
| `src/ui/status.test.ts` | modified | 51 | 0 |
| `src/ui/status.ts` | modified | 46 | 18 |
| `src/ui/style.css` | modified | 279 | 94 |
| `src/ui/toast.test.ts` | added | 83 | 0 |
| `src/ui/toast.ts` | modified | 38 | 7 |
| `src/ui/video-source.ts` | modified | 22 | 6 |
| `vite.config.ts` | modified | 2 | 0 |

## `docs/architecture.md`

~~~~diff
@@ -21,6 +21,10 @@
 
 입력은 카메라, 불러온 영상과 사진, 예시 실루엣 네 가지이고 모두 `ui/source.ts`의 `Source` 모양을 따른다. 예시 실루엣은 사람 모양을 직접 그리므로 모델 없이 사람 위치를 안다.
 
+캔버스는 늘 녹화할 크기(입력의 화소 크기와 화면 픽셀 수 중 큰 쪽)로 그린다. 녹화를 시작하고 멈출 때 크기를 바꾸지 않으므로 그림이 지워지지 않는다. 눈과 격자는 보이는 크기를 기준으로 한다.
+
+카메라를 끄고 켜는 일(여는 중, 켜짐, 쉬는 중, 파일 고르는 중, 그 밖)은 `ui/camera-life.ts`의 상태×계기 표 하나로 정한다. `Inputs`는 계기를 그 표에 넘기고 나온 할 일만 한다. 표는 #20에 있고, 테스트가 칸마다 지킨다.
+
 각 입력은 자기가 연 스트림과 영상 요소를 직접 갖고, 멈출 때 자기 것만 정리한다. 모델은 하나를 두고 입력에 따라 영상 모드와 사진 모드를 오간다. 사진은 새 프레임이 오지 않으므로 블록 크기가 바뀌거나 모델이 준비될 때 다시 인식한다.
 
 | 위치          | 역할                                    | 의존할 수 있는 것  |
@@ -32,7 +36,9 @@
 
 계층 사이에는 단순한 배열과 숫자만 오간다. 의존 방향은 ESLint가 막는다.
 
-`main.ts`가 모듈을 만들어 서로 넘겨준다. 만든 뒤에 알릴 일(격자가 바뀜, 모델이 준비됨, 새 입력이 올라옴, 보이는 입력의 상태가 바뀜, 캔버스 크기가 바뀜)은 `EventTarget` 이벤트로 알리고, 받는 쪽이 생성자에서 구독한다.
+`main.ts`가 모듈을 만들어 서로 넘겨준다. 만든 뒤에 알릴 일(격자가 바뀜, 화면에 맞춘 기본값이 바뀜, 모델이 준비됨, 새 입력이 올라옴, 보이는 입력의 상태가 바뀜, 보이는 크기나 캔버스의 픽셀 수가 바뀜, 조작이 있음, 조작이 오래 없음, 안내 토스트를 띄움)은 `EventTarget` 이벤트로 알리고, 받는 쪽이 생성자에서 구독한다. 첫 방문 도움말처럼 서로 모르는 모듈을 잇는 일은 `main.ts`가 구독해 잇는다.
+
+화면 배치(넓은 화면에서 촬영 화면 옆에 슬라이더 열)는 CSS가 정한다. 같은 판단을 TypeScript에 다시 적지 않도록, CSS가 `--layout` 변수로 배치를 알리고 `screen.ts`가 읽는다. 화면에 맞춘 기본값(블록 크기, 눈 양)은 `screen.ts`가 보이는 크기와 배치로 `defaults.ts`에서 구해 장면에 넘기고, 장면은 사용자가 고르지 않은 값에만 쓴다. 배치 경계는 `style.css` 맨 위의 `@custom-media`에서만 정의하고, 빌드 때 Vite가 Lightning CSS로 풀어 쓴다.
 
 ## 영상은 기기 밖으로 나가지 않는다
 
@@ -47,16 +53,19 @@ MediaPipe는 영상은 보내지 않지만 사용 지표를 Google로 보내도
 
 ## 정석에서 덜어낸 것
 
-| 덜어낸 것                            | 이유                                                                                                            | 되돌릴 조건                                  |
-| ------------------------------------ | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
-| 커버리지는 domain만 측정             | vision, ui는 카메라와 화면에 묶여 단위 테스트 비용이 크다                                                       | 이 계층에서 같은 회귀가 두 번 나면           |
-| E2E 테스트 없음                      | 카메라 입력은 자동화가 어렵다. 실기기 미리보기로 확인한다                                                       | 같은 회귀가 두 번 나면                       |
-| git pre-commit 없음                  | 커밋은 대부분 Claude가 하고, 같은 검사를 hook과 CI가 한다                                                       | 사람이 직접 커밋하는 일이 잦아지면           |
-| PR, 이슈 템플릿 없음                 | 혼자 작업한다. PR·이슈에 적을 내용은 CLAUDE.md에 있다                                                           | 다른 기여자가 생기면                         |
-| 효과 튜닝용 스킬 없음                | 수치는 화면의 슬라이더로 바로 확인한다                                                                          | 같은 튜닝 절차를 반복하게 되면               |
-| 개발 서버에는 보안 헤더 없음         | 개발 서버가 스타일을 인라인으로 넣어 헤더를 쓰면 화면이 깨진다. 빌드 결과(`preview`, 배포)에는 같은 헤더를 쓴다 | 개발 서버가 인라인 스타일 없이 돌게 되면     |
-| 끝내기 전 검사는 두 번째 시도에 통과 | 검사가 같은 이유로 계속 실패하면 끝내지 못하고 끝없이 되풀이한다. 머지 전 최종 검사는 CI가 한다                 | hook이 되풀이 없이 실패를 남길 방법이 생기면 |
+| 덜어낸 것                            | 이유                                                                                                                                                                                                                                                                                   | 되돌릴 조건                                  |
+| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
+| 커버리지는 domain만 측정             | vision, ui는 카메라와 화면에 묶여 단위 테스트 비용이 크다                                                                                                                                                                                                                              | 이 계층에서 같은 회귀가 두 번 나면           |
+| E2E 테스트 없음                      | 카메라 입력은 자동화가 어렵다. 실기기 미리보기로 확인한다                                                                                                                                                                                                                              | 같은 회귀가 두 번 나면                       |
+| git pre-commit 없음                  | 커밋은 대부분 Claude가 하고, 같은 검사를 hook과 CI가 한다                                                                                                                                                                                                                              | 사람이 직접 커밋하는 일이 잦아지면           |
+| PR, 이슈 템플릿 없음                 | 혼자 작업한다. PR·이슈에 적을 내용은 CLAUDE.md에 있다                                                                                                                                                                                                                                  | 다른 기여자가 생기면                         |
+| 효과 튜닝용 스킬 없음                | 수치는 화면의 슬라이더로 바로 확인한다                                                                                                                                                                                                                                                 | 같은 튜닝 절차를 반복하게 되면               |
+| 개발 서버에는 보안 헤더 없음         | 개발 서버가 스타일을 인라인으로 넣어 헤더를 쓰면 화면이 깨진다. 빌드 결과(`preview`, 배포)에는 같은 헤더를 쓴다                                                                                                                                                                        | 개발 서버가 인라인 스타일 없이 돌게 되면     |
+| 끝내기 전 검사는 두 번째 시도에 통과 | 검사가 같은 이유로 계속 실패하면 끝내지 못하고 끝없이 되풀이한다. 머지 전 최종 검사는 CI가 한다                                                                                                                                                                                        | hook이 되풀이 없이 실패를 남길 방법이 생기면 |
+| 녹화용 캔버스를 따로 두지 않음       | 화면 캔버스를 늘 녹화 크기로 그려, 녹화를 시작하고 멈출 때 크기가 바뀌지 않게 한다. 그래서 화면도 긴 변 1920px로 그려 그보다 큰 화면(레티나 데스크톱의 큰 창)에서는 조금 흐리고, 작은 창에 1080p 카메라면 화면보다 크게 그린다. 폰은 화면과 카메라의 픽셀 수가 비슷해 거의 차이가 없다 | 데스크톱에서 흐림이나 발열이 문제가 되면     |
 
 ## 지원 브라우저
 
-카메라가 있는 최신 브라우저를 대상으로 한다. 화면 방향(`screen.orientation`)을 쓰므로 Safari는 16.4 이상이 필요하다.
+카메라가 있는 최신 브라우저를 대상으로 한다. 도움말 창에 popover를 쓰므로 Safari는 17 이상이 필요하다.
+
+iOS Safari는 카메라 영상의 가로·세로 처리가 버전마다 다르다. 세로 화면에서 세로 영상을 받으려면 카메라를 가로 숫자(1920×1080)로 요청해야 한다. 세로 영상을 주지 않는 기기에서는 가로 영상을 9:16으로 잘라 쓰므로, 세로 녹화에 담기는 카메라 화소가 1080×1920보다 적다.
~~~~

## `docs/requirements.md`

~~~~diff
@@ -12,37 +12,53 @@
 
 - 페이지를 열면 카메라를 켠다. 권한을 묻기 직전에 "영상은 기기 밖으로 나가지 않아요"를 보여 준다.
 - 영상이나 사진은 언제든 불러올 수 있다. 카메라를 쓸 수 없으면 예시 실루엣을 보여 준다.
-- 영상이나 사진을 보다가 Camera 버튼으로 카메라로 돌아갈 수 있다. 카메라를 열지 못하면 보던 것을 그대로 두고, 이유와 푸는 방법을 다음 동작까지 상태 줄에 남긴다.
+- 영상이나 사진을 보거나 카메라를 꺼 둔 동안에는 Camera 버튼으로 카메라로 돌아갈 수 있다. 카메라를 열지 못하면 보던 것을 그대로 두고, 이유와 푸는 방법을 다음 동작까지 상태 줄에 남긴다.
 - 쓰던 카메라가 도중에 끊기면(권한 회수, 장치 분리) 이유를 알리고 예시 실루엣으로 바꾼다.
 - 쓰던 카메라가 잠시 멈추면(다른 앱의 점유, 백그라운드에 다녀옴) 알리고, 다시 이어지면 계속한다.
+- 카메라가 켜진 뒤 2분 동안 조작(화면이나 버튼 누르기, 키 입력, 스크린 리더로 누르거나 슬라이더 바꾸기)이 없으면 카메라를 끈다(켜 둔 채 잊은 폰이 뜨거워지지 않게). 마우스 움직임과 수정 키(Shift, Control, Option, ⌘)만 누른 것은 조작으로 세지 않는다. 카메라가 켜지는 순간부터 세고, 다른 탭이나 앱에 가 있던 시간도 센다. 끈 동안은 이유와 다시 켜는 방법을 상태 줄에 남기고, 다음 조작에서 다시 켠다. 곧 꺼진다는 안내는 없다.
+- 카메라를 볼 때 Open을 누르면 카메라를 끄고 파일 창을 띄운다. 파일 창을 취소하거나 고른 파일을 열 수 없으면 카메라를 다시 켠다. 카메라를 꺼 둔 동안 Open을 누른 것 자체는 카메라를 켜지 않는다(파일 창을 취소하면 켠다).
+- 카메라를 끄면(조작 없음, Open, 전면·후면 전환) 마지막 화면을 멈춘 채 두고, 눈도 멈춘다. 다시 켜면 눈은 처음부터 쌓는다. 멈춘 화면에서 카메라를 열지 못하면 이유와 함께 예시 실루엣으로 바꾼다. 영상·사진을 보다 Camera를 누르고 카메라가 열리기 전에 Open을 누르면 보던 것도 멈춘 화면이 되므로, 이때 카메라를 열지 못해도 예시로 바꾼다.
 - 카메라 화면 오른쪽 위에 전면·후면 카메라 전환 버튼을 둔다. 카메라가 하나뿐이면 숨긴다. 영상·사진과 예시 실루엣에는 없다.
 - 반대쪽 카메라를 열지 못하면 원래 카메라로 돌아간 뒤 알린다. 반대쪽 카메라가 없다고 확인되면 전환 버튼을 숨긴다.
 - 카메라 화면의 비율은 가로 16:9, 세로 9:16 한 가지다. 불러온 영상·사진과 예시 실루엣은 원래 비율 그대로 보여 준다. 찍는 방향은 기기 화면의 방향(창의 모양이 아님) 하나로 정하고, 폰을 돌려 화면 방향이 바뀔 때마다 다시 정한다(화면 자동 회전이 켜져 있어야 한다). 눈은 항상 화면 아래로 내린다. 데스크톱도 같은 규칙이라, 보통의 가로 모니터에서는 가로로 찍는다.
 - 찍는 방향을 바꾸는 버튼은 두지 않는다. 자동 회전이 꺼진 폰에서 가로로 찍는 방법도 두지 않는다.
-- 가로로 든 폰처럼 화면 높이가 낮을 때는 촬영 화면이 화면 높이를 거의 다 쓰게 한다. 맨 위에 제목(세로 화면과 같은 크기)과 링크 공유·도움말 버튼, 그 아래 왼쪽에 촬영 화면(왼쪽 정렬)과 오른쪽에 상태 줄과 버튼, 그 아래에 슬라이더와 하단을 둔다.
 - 입력을 바꾸면 쌓인 눈을 지우고 새로 시작한다.
 - 카메라 화면이 시작될 때마다, 사람 인식이 준비되면 몇 초 동안 화면 위에 "움직여 보세요" 안내를 띄운다.
 
 ## 조절
 
 - 눈 양, 블록 크기, 달라붙는 정도, 녹는 속도, 눈송이 진하기를 슬라이더로 바꾼다. 항목 이름은 영어로 크게, 그 아래 한국어로 작게 쓴다.
+- 블록 크기의 기본값은 촬영 화면의 짧은 변에 같은 수의 블록이 들어가는 크기로, 화면이 클수록 커진다(세로 폰 8~10px). 눈 양의 기본값은 넓은 화면 배치(촬영 화면 옆에 슬라이더 열)에서 1.2, 그 밖에서 0.4다. 슬라이더로 직접 고르기 전까지는 화면이 바뀌면 기본값도 따라 바뀌고, 고른 뒤에는 그 값을 지킨다.
+- 그 밖의 기본값: 달라붙는 정도 40%, 녹는 속도 off, 눈송이 진하기 80%.
 - 눈 털기 버튼으로 쌓인 눈을 한 번에 떨어뜨린다.
-- 슬라이더는 화면 아래에 항상 펼쳐 둔다.
+- 슬라이더는 접지 않고 항상 펼쳐 둔다. 놓는 자리는 아래 "화면"의 배치를 따른다. 기기마다 모양이 다르지 않게 직접 그린다(가는 회색 트랙을 값까지 검정으로 채우고, 검정 테두리의 흰 손잡이). 누르는 범위는 손가락 크기로 둔다.
 
 ## 촬영과 공유
 
 - 화면 아래 가운데의 녹화 버튼을 누르면 녹화를 시작하고, 다시 누르면 멈춘다. 녹화하는 동안 녹화한 시간을 보여 준다. 녹화는 길어도 60초에서 멈추고, 소리는 녹음하지 않는다. 사진은 찍지 않는다.
+- 녹화는 입력의 화소 크기와 화면에 그리는 픽셀 수 중 큰 쪽으로 찍는다(긴 변 1920px까지). 입력이 작아도(예시 실루엣, 720p 웹캠) 눈은 화면만큼 선명하게 찍기 위해서다. 카메라는 폰 카메라의 기본 녹화와 같은 1080p로 연다(기기가 못 주면 그 기기의 최대치). 화질은 해상도에 맞춰 카메라 앱과 비슷하게 하고, 용량 상한은 두지 않는다.
 - 녹화 중에 화면 크기나 입력이 바뀌거나, 입력이 없어지거나, 카메라가 멈추거나, 페이지가 가려지면(다른 탭, 다른 앱) 녹화를 거기서 멈추고 찍은 데까지 보여 준다. 입력이 없거나 카메라가 멈춰 있을 때는 녹화 버튼을 누를 수 없다.
-- 녹화한 영상을 화면 위에 띄워 보여 준다. 저장을 누르면 공유 시트로 저장하거나 공유하고, 공유 시트가 없거나 열지 못하면 내려받는다. 사용자가 공유 시트를 닫은 경우는 그대로 둔다.
+- 녹화한 영상을 화면 위에 띄워 보여 준다. 창에서는 저장만 흰 바탕으로 채워 주요 동작으로 보이게 하고, 닫기와 파일로 받기는 테두리만 둔다. 저장을 누르면 공유 시트로 저장하거나 공유하고, 공유 시트가 없거나 열지 못하면 내려받는다. 사용자가 공유 시트를 닫은 경우는 그대로 둔다.
 - 띄운 영상은 소리 없이 반복 재생하고, 브라우저 기본 재생 도구로 멈출 수 있다. 저장해도 창은 닫지 않는다. 데스크톱에서는 파일로 받기 버튼을 따로 둔다(데스크톱의 공유 시트에는 파일로 저장하는 항목이 없는 경우가 많다).
+- 아이콘만 있는 원형 버튼(링크 공유, 도움말, 전면·후면 전환, 도움말 닫기)에는 마우스를 올리면 이름이 뜨는 툴팁을 둔다.
 - 제목 오른쪽, 도움말 버튼 옆의 링크 공유 버튼은 지금 페이지 주소로 공유 시트를 연다. 공유 시트가 없거나 열지 못하면 링크를 복사해 알린다. 사용자가 공유 시트를 닫은 경우는 그대로 둔다.
 
 ## 화면
 
-- 한 페이지에 화면과 조절 UI, 맨 아래 한 줄짜리 하단(깃헙 레포 링크)만 둔다. 화면을 크게, 조절 UI는 그 아래에 둔다(화면 높이가 낮으면 상태 줄과 버튼은 화면 오른쪽).
-- 제목은 Snow on Me.
-- 흰 배경과 검정의 단순한 스타일. 크고 굵은 제목, 작은 산세리프, 장식 없음. 눈을 나타내는 곳(눈 털기 아이콘)에만 하늘색을 쓴다.
-- 사용법은 "?" 도움말 창에만 두고, 창 맨 아래에 이 레포와 오픈소스 고지로 가는 링크를 둔다. 처음 들어올 때 도움말 창을 띄우지는 않는다. 대신 도움말을 한 번도 열지 않았으면 "?" 버튼을 몇 초마다 살짝 흔들고, 한 번 열면 그 기기에서는 멈춘다. 움직임 줄이기 설정에서는 움직이지 않는다.
+- 한 페이지에 화면과 조절 UI(상태 줄, 버튼, 슬라이더), 맨 아래 한 줄짜리 하단(깃헙 레포 링크)만 둔다. 화면을 크게 두고, 조절 UI는 화면 모양에 따라 놓는다.
+  - 세로로 든 폰: 촬영 화면 아래에 상태 줄, 버튼, 슬라이더를 차례로 둔다.
+  - 가로로 든 폰처럼 높이가 낮은 화면: 촬영 화면이 화면 높이를 거의 다 쓰게 하고(제목은 세로 화면과 같은 크기), 촬영 화면 오른쪽에 상태 줄과 버튼을 두고, 슬라이더는 그 아래에 둔다.
+  - 데스크톱처럼 넓은 가로 화면과 세로로 든 태블릿: 촬영 화면(제목과 같은 왼쪽 선) 오른쪽 열에 상태 줄, 버튼, 슬라이더를 모두 두어, 스크롤하지 않고 조절하면서 화면을 본다.
+- 키가 작은 세로 폰처럼 촬영 화면이 높이에 맞춰 화면 폭보다 좁아지면 가운데에 둔다.
+- 알릴 것이 없으면 상태 줄은 자리를 차지하지 않는다.
+- 제목은 snow on me(소문자). 탭 제목, 화면 제목, 링크 공유, 홈 화면 아이콘 이름 등 제목을 쓰는 모든 곳에 같다.
+- 화면은 초당 30번까지만 그린다. 카메라와 녹화가 초당 30장이라, 주사율이 높은 화면에서 그리기를 줄여 발열을 줄인다. 예시 실루엣도 화면 그리기와 같이 움직인다.
+- 카메라와 불러온 영상에서 사람은 초당 15번까지만 찾는다. 사람 인식이 가장 무거운 일이라 발열을 줄이기 위해서다. 그만큼 몸을 움직였을 때 눈이 떨어지는 반응이 조금 늦다.
+- 흰 배경과 검정의 단순한 스타일. 크고 굵은 제목, 작은 산세리프, 장식 없음. 눈을 나타내는 곳(눈 털기 아이콘, 탭 아이콘)에만 하늘색을 쓴다.
+- 탭 아이콘은 눈 털기 아이콘과 같은 하늘색 눈송이다. iPhone 홈 화면에 추가할 때는 흰 바탕의 같은 눈송이(180px)를 쓴다.
+- 사용법은 "?" 도움말 창에만 두고, 창 맨 아래에 이 레포와 오픈소스 고지로 가는 링크를 둔다. 창에는 제목과 닫기 버튼을 둔다. 폰(가로로 든 폰 포함)에서는 아래에서 올라오고, 태블릿과 데스크톱에서는 가운데 뜬다.
+- 처음 온 기기에서는 카메라 권한을 정한 뒤(카메라나 예시가 처음 화면에 오를 때) 도움말 창을 한 번 띄운다. 권한을 묻는 동안 연 파일은 세지 않는다. 사용자가 먼저 열었으면 띄우지 않는다. 도움말 창이 떠 있는 동안은 안내 토스트("움직여 보세요")를 미루고, 닫으면 띄운다. 저장소를 쓸 수 없는 브라우저(일부 사생활 보호 모드)에서는 본 것을 기억하지 못해 들어올 때마다 띄운다.
+- 처음 온 기기에서는 "움직여 보세요"가 끝까지 뜬 뒤, 터치 기기(폰, 태블릿)를 세로로 들고 있으면 "화면 자동 회전을 켜고 기기를 돌리면 가로로도 찍을 수 있어요."를 이어서 한 번 띄운다. "움직여 보세요"가 일찍 닫히거나 다른 안내에 밀리면 띄우지 않는다.
 
 ## 로딩
~~~~

## `index.html`

~~~~diff
@@ -3,14 +3,23 @@
   <head>
     <meta charset="UTF-8" />
     <meta name="viewport" content="width=device-width, initial-scale=1.0" />
-    <title>Snow on Me</title>
+    <title>snow on me</title>
+    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
+    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
+    <meta name="apple-mobile-web-app-title" content="snow on me" />
   </head>
   <body>
     <main class="page">
       <header>
-        <h1 lang="en">Snow on Me</h1>
+        <h1 lang="en">snow on me</h1>
         <div class="header-actions">
-          <button type="button" id="share-link" class="round" aria-label="링크 공유">
+          <button
+            type="button"
+            id="share-link"
+            class="round"
+            aria-label="링크 공유"
+            title="링크 공유"
+          >
             <svg
               viewBox="0 0 24 24"
               width="16"
@@ -27,10 +36,10 @@ <h1 lang="en">Snow on Me</h1>
           </button>
           <button
             type="button"
-            id="help-button"
             class="round"
             popovertarget="help"
             aria-label="도움말"
+            title="도움말"
           >
             ?
           </button>
@@ -44,6 +53,7 @@ <h1 lang="en">Snow on Me</h1>
           id="flip-camera"
           class="overlay"
           aria-label="전면·후면 카메라 바꾸기"
+          title="전면·후면 카메라 바꾸기"
           hidden
         >
           <svg
@@ -200,19 +210,58 @@ <h1 lang="en">Snow on Me</h1>
       <a href="https://github.com/mayeonn/snow-on-me" lang="en">GitHub</a>
     </footer>
 
-    <div id="help" class="sheet" popover>
+    <div id="help" class="sheet" popover role="dialog" aria-labelledby="help-title">
+      <div class="sheet-header">
+        <h2 id="help-title">
+          <span lang="en">How to use</span>
+          <small>사용법</small>
+        </h2>
+        <button
+          type="button"
+          class="round"
+          popovertarget="help"
+          popovertargetaction="hide"
+          aria-label="닫기"
+          title="닫기"
+          autofocus
+        >
+          <svg
+            viewBox="0 0 24 24"
+            width="14"
+            height="14"
+            fill="none"
+            stroke="currentColor"
+            stroke-width="2"
+            stroke-linecap="round"
+            aria-hidden="true"
+          >
+            <path d="M6 6l12 12M18 6 6 18" />
+          </svg>
+        </button>
+      </div>
       <ul>
-        <li>카메라 앞에 서면 눈이 내려 쌓여요.</li>
-        <li>움직이면 쌓인 눈이 떨어져요.</li>
+        <li>카메라 앞에 서면 눈이 내려 몸 위에 쌓여요. 움직이면 쌓인 눈이 떨어져요.</li>
+        <li>
+          녹화 버튼(화면 아래 가운데의 빨간 원)으로 녹화를 시작하고 멈춰요. 녹화는 최대 60초예요.
+        </li>
+        <li><strong lang="en">Shake off</strong>를 누르면 쌓인 눈을 한 번에 털어요.</li>
         <li>
-          화면 아래 가운데의 녹화 버튼을 누르면 녹화를 시작하고, 다시 누르면 멈춰요. 녹화는 최대
-          60초예요.
+          <strong lang="en">Open</strong>으로 영상이나 사진을 열면 그 위에 눈이 내려요.
+          <strong lang="en">Camera</strong>를 누르면 카메라로 돌아와요.
         </li>
+        <li>폰이나 태블릿은 화면 자동 회전을 켜고 돌리면 가로로도 찍을 수 있어요.</li>
         <li>
-          폰이나 태블릿은 기기를 돌리면 가로·세로로 찍을 수 있어요. 화면 자동 회전이 켜져 있어야
-          해요.
+          슬라이더로 눈을 바꿔요.
+          <ul>
+            <li><span lang="en">Snowfall</span>: 내리는 눈의 양</li>
+            <li><span lang="en">Block size</span>: 쌓이는 눈 블록의 크기</li>
+            <li><span lang="en">Stickiness</span>: 눈이 몸에 달라붙는 정도</li>
+            <li><span lang="en">Melt</span>: 쌓인 눈이 녹는 속도</li>
+            <li><span lang="en">Flake opacity</span>: 내리는 눈송이의 진하기</li>
+          </ul>
         </li>
-        <li>슬라이더로 눈 양과 블록 크기를 바꿀 수 있어요.</li>
+        <li>2분 동안 아무것도 누르지 않으면 카메라가 꺼져요. 화면을 누르면 다시 켜져요.</li>
+        <li>오른쪽 위 공유 버튼으로 이 페이지 주소를 보낼 수 있어요.</li>
         <li>영상은 기기 안에서만 처리하고, 어디에도 보내지 않아요.</li>
       </ul>
       <p class="links">
~~~~

## `public/apple-touch-icon.png`

바이너리 파일 또는 텍스트 패치가 제공되지 않은 파일입니다.

## `public/favicon.svg`

~~~~diff
@@ -0,0 +1,10 @@
+<!-- 탭 아이콘. index.html 의 눈 털기(Shake off) 아이콘과 같은 눈송이를 눈 색(--snow-blue)으로 그린다. -->
+<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
+  <path
+    d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"
+    fill="none"
+    stroke="#3a8fd4"
+    stroke-width="2.6"
+    stroke-linecap="round"
+  />
+</svg>
~~~~

## `src/domain/world.ts`

~~~~diff
@@ -14,7 +14,7 @@ export interface SnowSettings {
 
 export const DEFAULT_SETTINGS: Readonly<SnowSettings> = {
   density: 0.4,
-  stickiness: 0.2,
+  stickiness: 0.4,
   meltRate: 0,
 };
~~~~

## `src/main.ts`

~~~~diff
@@ -2,10 +2,13 @@ import './ui/style.css';
 import { CaptureSheet } from './ui/capture-sheet';
 import { renderControls } from './ui/controls';
 import { find } from './ui/dom';
+import { deviceStore, HelpGuide } from './ui/help-guide';
+import { chainRotateTip } from './ui/rotate-tip';
 import { FlipButton } from './ui/flip-button';
-import { showHelpHint } from './ui/help-hint';
+import { IDLE_MS, IdleWatch } from './ui/idle';
 import { Inputs } from './ui/inputs';
 import { ModelLoader } from './ui/model';
+import { canTurnToLandscape } from './ui/orientation';
 import { Player } from './ui/player';
 import { RecordButton } from './ui/record-button';
 import { Scene } from './ui/scene';
@@ -21,7 +24,6 @@ if (context === null) throw new Error('캔버스를 만들 수 없습니다.');
 // 권한 안내 문구는 index.html 의 첫 화면에 이미 있다. 권한을 묻기 전에 그려져 있도록 하기 위해서다.
 const toast = new Toast(find(document, 'toast', HTMLElement));
 listenShareLink(find(document, 'share-link', HTMLButtonElement), toast);
-showHelpHint(find(document, 'help-button', HTMLButtonElement), find(document, 'help', HTMLElement));
 const retry = find(document, 'retry', HTMLButtonElement);
 const board = new StatusBoard(
   {
@@ -31,6 +33,13 @@ const board = new StatusBoard(
   },
   toast,
 );
+// 처음 온 기기라면 도움말을 띄우기 전부터 안내 토스트를 미뤄야 하므로, 입력과 모델보다 먼저 만든다.
+const helpGuide = new HelpGuide({
+  help: find(document, 'help', HTMLElement),
+  hints: board,
+  store: deviceStore(),
+});
+if (helpGuide.first) chainRotateTip(board, toast, canTurnToLandscape);
 const loader = new ModelLoader(board);
 retry.addEventListener('click', () => {
   loader.retry();
@@ -47,22 +56,27 @@ find(document, 'controls', HTMLElement).hidden = false;
 find(document, 'shake', HTMLButtonElement).addEventListener('click', () => {
   scene.shake();
 });
-animate((dt) => {
-  player.draw(dt);
+animate((dt, now) => {
+  player.draw(dt, now);
 });
 
 const recordButton = find(document, 'record', HTMLButtonElement);
 const cameraButton = find(document, 'use-camera', HTMLButtonElement);
-// 카메라가 돌아왔는데 전환 버튼이 보이지 않으면, 잃은 키보드 초점은 가까운 녹화 버튼으로 옮긴다.
-const flip = new FlipButton(find(document, 'flip-camera', HTMLButtonElement), recordButton);
+const flip = new FlipButton(find(document, 'flip-camera', HTMLButtonElement));
 const inputs = new Inputs(
-  { player, board, toast, flip },
+  { player, board, toast, flip, idle: new IdleWatch(window, IDLE_MS) },
   {
     file: find(document, 'file', HTMLInputElement),
     cameraButton,
+    // 카메라가 화면에 올라 Camera 버튼이나 전환 버튼이 숨으면, 잃은 키보드 초점은 가까운 녹화 버튼으로 옮긴다.
+    focusFallback: recordButton,
   },
 );
-void inputs.useCamera();
+// 보이는 입력이 바뀔 때마다 알린다. 카메라 권한을 정했는지는 helpGuide 가 판단한다.
+inputs.addEventListener('shown', () => {
+  helpGuide.welcome(inputs.shown);
+});
+inputs.start();
 
 const sheet = new CaptureSheet({
   dialog: find(document, 'capture-sheet', HTMLDialogElement),
~~~~

## `src/ui/camera-life.test.ts`

~~~~diff
@@ -0,0 +1,92 @@
+import { describe, expect, it } from 'vitest';
+import { stepCamera, type CameraPhase, type CameraTrigger } from './camera-life';
+
+const TRIGGERS: readonly CameraTrigger[] = [
+  'idle',
+  'interact',
+  'open',
+  'file-shown',
+  'pick-ended',
+  'camera',
+  'flip',
+  'opened',
+  'failed',
+  'ended',
+];
+
+/** #20의 상태×계기 표. "–"는 상태를 그대로 두고 아무것도 하지 않는 칸이다. 칸은 "다음 상태 / 할 일"이다. */
+const EXPECTED: Record<CameraPhase, Record<CameraTrigger, string>> = {
+  opening: {
+    idle: '–',
+    interact: '–',
+    open: 'picking / pick',
+    'file-shown': '–',
+    'pick-ended': '–',
+    camera: 'opening / open-camera',
+    flip: '–',
+    opened: 'live / none',
+    failed: 'away / none',
+    ended: '–',
+  },
+  live: {
+    idle: 'resting / rest',
+    interact: '–',
+    open: 'picking / pick',
+    'file-shown': '–',
+    'pick-ended': '–',
+    camera: '–',
+    flip: 'opening / flip',
+    opened: '–',
+    failed: '–',
+    ended: 'away / none',
+  },
+  resting: {
+    idle: '–',
+    interact: 'opening / open-camera',
+    open: 'picking / pick',
+    'file-shown': '–',
+    'pick-ended': '–',
+    camera: 'opening / open-camera',
+    flip: '–',
+    opened: '–',
+    failed: '–',
+    ended: '–',
+  },
+  picking: {
+    idle: '–',
+    interact: '–',
+    open: '–',
+    'file-shown': 'away / none',
+    'pick-ended': 'opening / open-camera',
+    camera: 'opening / open-camera',
+    flip: '–',
+    opened: '–',
+    failed: '–',
+    ended: '–',
+  },
+  away: {
+    idle: '–',
+    interact: '–',
+    open: '–',
+    'file-shown': '–',
+    'pick-ended': '–',
+    camera: 'opening / open-camera',
+    flip: '–',
+    opened: '–',
+    failed: '–',
+    ended: '–',
+  },
+};
+
+const PHASES = Object.keys(EXPECTED) as CameraPhase[];
+const cells = PHASES.flatMap((phase) =>
+  TRIGGERS.map((trigger) => [phase, trigger, EXPECTED[phase][trigger]] as const),
+);
+
+describe('카메라 상태×계기 표', () => {
+  it.each(cells)('%s 에서 %s → %s', (phase, trigger, expected) => {
+    const { phase: next, action } = stepCamera(phase, trigger);
+    const actual = next === phase && action === 'none' ? '–' : `${next} / ${action}`;
+    expect(actual).toBe(expected);
+  });
+});
~~~~

## `src/ui/camera-life.ts`

~~~~diff
@@ -0,0 +1,84 @@
+/**
+ * 카메라 쪽 상태. 카메라를 끄고 켜는 일은 모두 이 상태와 아래 표로만 정한다.
+ * - opening: 카메라를 여는 중. 화면은 이전 그대로다.
+ * - live: 카메라가 켜져 화면에 보인다(잠시 멈춤 포함). 조작이 없는 시간은 이 상태에서만 센다.
+ * - resting: 조작이 오래 없어 카메라를 껐다. 마지막 화면을 멈춘 채 둔다.
+ * - picking: 카메라 쪽 상태에서 Open을 눌러 카메라를 끄고 파일 창을 띄웠다. 마지막 화면을 멈춘 채 둔다.
+ * - away: 카메라와 상관없다. 파일이나 예시 실루엣을 보고 있거나, 아직 아무것도 열지 않았다(처음).
+ */
+export type CameraPhase = 'opening' | 'live' | 'resting' | 'picking' | 'away';
+
+/**
+ * 카메라 상태를 바꿀 수 있는 계기.
+ * - idle: 켜진 뒤 조작 없이 정한 시간이 지났다.
+ * - interact: 화면이나 버튼을 눌렀거나 키를 눌렀다(수정 키만 누른 것은 빼고). Open, Camera 버튼은 각자의 계기로만 센다.
+ * - open: Open을 눌렀다.
+ * - file-shown: 고른 파일을 화면에 올렸다.
+ * - pick-ended: 파일 창을 취소했거나, 고른 파일을 열 수 없다.
+ * - camera: Camera 버튼을 눌렀다.
+ * - flip: 전면·후면 전환 버튼을 눌렀다.
+ * - opened / failed: 연 카메라를 화면에 올렸다 / 카메라를 열지 못했다.
+ * - ended: 쓰던 카메라가 끊겼다.
+ */
+export type CameraTrigger =
+  | 'idle'
+  | 'interact'
+  | 'open'
+  | 'file-shown'
+  | 'pick-ended'
+  | 'camera'
+  | 'flip'
+  | 'opened'
+  | 'failed'
+  | 'ended';
+
+/**
+ * 전이에서 할 일.
+ * - open-camera: 쓰던 쪽 카메라를 새로 연다.
+ * - flip: 반대쪽 카메라로 바꿔 연다.
+ * - rest: 카메라를 끄고 쉬는 중으로 마지막 화면을 둔다.
+ * - pick: 카메라를 끄고(여는 중이면 그 요청을 버리고) 마지막 화면을 둔다.
+ * 파일과 예시를 보여 주거나 실패를 알리는 일은 그 계기를 만든 쪽이 이미 했다.
+ */
+export type CameraAction = 'none' | 'open-camera' | 'flip' | 'rest' | 'pick';
+
+export interface CameraStep {
+  readonly phase: CameraPhase;
+  readonly action: CameraAction;
+}
+
+const to = (phase: CameraPhase, action: CameraAction = 'none'): CameraStep => ({ phase, action });
+
+/** 상태×계기 표(#20). 표에 없는 칸은 상태를 그대로 두고 아무것도 하지 않는다. */
+const TABLE: Readonly<Record<CameraPhase, Partial<Record<CameraTrigger, CameraStep>>>> = {
+  opening: {
+    open: to('picking', 'pick'),
+    camera: to('opening', 'open-camera'),
+    opened: to('live'),
+    failed: to('away'),
+  },
+  live: {
+    idle: to('resting', 'rest'),
+    open: to('picking', 'pick'),
+    flip: to('opening', 'flip'),
+    ended: to('away'),
+  },
+  resting: {
+    interact: to('opening', 'open-camera'),
+    open: to('picking', 'pick'),
+    camera: to('opening', 'open-camera'),
+  },
+  picking: {
+    'file-shown': to('away'),
+    'pick-ended': to('opening', 'open-camera'),
+    camera: to('opening', 'open-camera'),
+  },
+  away: {
+    camera: to('opening', 'open-camera'),
+  },
+};
+
+/** 지금 상태에서 계기가 오면 다음 상태와 할 일을 돌려준다. */
+export function stepCamera(phase: CameraPhase, trigger: CameraTrigger): CameraStep {
+  return TABLE[phase][trigger] ?? to(phase);
+}
~~~~

## `src/ui/camera.ts`

~~~~diff
@@ -4,9 +4,12 @@ import { followScreen } from './orientation';
 /** 전면(user)과 후면(environment) 카메라 */
 export type Facing = 'user' | 'environment';
 
-/** 요청하는 카메라 해상도. 기기가 지원하는 가장 가까운 값으로 열린다. */
-const IDEAL_WIDTH = 1280;
-const IDEAL_HEIGHT = 720;
+/**
+ * 요청하는 카메라 해상도. 폰 카메라의 기본 녹화(1080p)와 같고, 기기가 지원하는 가장 가까운 값으로 열린다.
+ * 세로 화면에서도 가로 숫자로 요청한다. iOS Safari는 가로 숫자로 요청해야 세로 화면에서 영상을 세로로 돌려준다.
+ */
+const IDEAL_WIDTH = 1920;
+const IDEAL_HEIGHT = 1080;
 
 /**
  * 카메라를 쓸 수 없는 이유. unplayable 은 카메라는 열었지만 영상을 재생하지 못한 것이다.
~~~~

## `src/ui/capture-sheet.ts`

~~~~diff
@@ -1,7 +1,10 @@
 import { shareOr } from './share';
 
-/** 내려받기를 시작한 뒤 파일 주소를 해제하기까지 기다리는 시간(ms) */
-const REVOKE_AFTER_MS = 10_000;
+/** 띄운 녹화. 내려받기는 이 주소를 다시 쓰고, 창을 닫을 때 해제한다. */
+interface Shown {
+  readonly file: File;
+  readonly url: string;
+}
 
 export interface CaptureSheetElements {
   readonly dialog: HTMLDialogElement;
@@ -18,15 +21,14 @@ export interface CaptureSheetElements {
  * 영상은 소리 없이 반복 재생하고, 멈출 수 있게 브라우저 기본 재생 도구를 둔다.
  */
 export class CaptureSheet {
-  private file: File | null = null;
-  private url = '';
+  private shown: Shown | null = null;
 
   constructor(private readonly elements: CaptureSheetElements) {
     elements.save.addEventListener('click', () => {
       void this.save();
     });
     elements.download.addEventListener('click', () => {
-      if (this.file !== null) download(this.file);
+      if (this.shown !== null) download(this.shown);
     });
     elements.close.addEventListener('click', () => {
       elements.dialog.close();
@@ -39,31 +41,32 @@ export class CaptureSheet {
 
   /** 파일을 띄운다. 초점은 저장 버튼(autofocus)으로 가고, 닫으면 띄우기 전 자리로 돌아간다. */
   show(file: File): void {
-    this.file = file;
-    this.url = URL.createObjectURL(file);
-    this.elements.preview.replaceChildren(previewOf(this.url));
+    const shown = { file, url: URL.createObjectURL(file) };
+    this.shown = shown;
+    this.elements.preview.replaceChildren(previewOf(shown.url));
     this.elements.dialog.showModal();
   }
 
   private async save(): Promise<void> {
-    const { file } = this;
-    if (file === null) return;
-    // 공유 시트가 없거나 열지 못하면 내려받는다.
-    await shareOr({ files: [file] }, () => {
-      download(file);
+    const { shown } = this;
+    if (shown === null) return;
+    // 공유 시트가 없거나 열지 못하면 내려받는다. 그사이 창을 닫았으면 주소가 해제되었으므로 받지 않는다.
+    await shareOr({ files: [shown.file] }, () => {
+      if (this.shown === shown) download(shown);
     });
   }
 
   private cleanUp(): void {
-    this.file = null;
+    if (this.shown === null) return;
+    const { url } = this.shown;
+    this.shown = null;
     // 영상 디코더를 쓰레기 수집에 맡기지 않고 바로 놓는다. 디코더 수가 적은 기기가 있다.
     for (const video of this.elements.preview.querySelectorAll('video')) {
       video.removeAttribute('src');
       video.load();
     }
     this.elements.preview.replaceChildren();
-    URL.revokeObjectURL(this.url);
-    this.url = '';
+    URL.revokeObjectURL(url);
   }
 }
 
@@ -79,12 +82,10 @@ function previewOf(url: string): HTMLVideoElement {
   return video;
 }
 
-function download(file: File): void {
+/** 창에 띄운 영상의 주소로 내려받는다. 주소는 창을 닫을 때 해제한다. */
+function download({ file, url }: Shown): void {
   const link = document.createElement('a');
-  link.href = URL.createObjectURL(file);
+  link.href = url;
   link.download = file.name;
   link.click();
-  setTimeout(() => {
-    URL.revokeObjectURL(link.href);
-  }, REVOKE_AFTER_MS);
 }
~~~~

## `src/ui/controls.ts`

~~~~diff
@@ -1,3 +1,4 @@
+import { CELL_STEP, MAX_CELL, MIN_CELL } from './defaults';
 import type { Scene } from './scene';
 
 interface Slider {
@@ -16,7 +17,7 @@ interface Slider {
 const PERCENT = 100;
 const percent = (v: number): string => `${String(Math.round(v * PERCENT))}%`;
 
-/** 조절 슬라이더. 범위, 표시 형식, 바꾸는 값이 이 표에만 있다. */
+/** 조절 슬라이더. 범위, 표시 형식, 바꾸는 값을 이 표에 둔다. 블록 크기의 범위는 기본값 계산과 함께 defaults.ts 에 둔다. */
 const SLIDERS: readonly Slider[] = [
   {
     name: 'Snowfall',
@@ -26,14 +27,16 @@ const SLIDERS: readonly Slider[] = [
     step: 0.1,
     format: (v) => `${v.toFixed(1)}×`,
     get: (scene) => scene.settings.density,
-    set: (scene, v) => (scene.settings.density = v),
+    set: (scene, v) => {
+      scene.setDensity(v);
+    },
   },
   {
     name: 'Block size',
     hint: '블록 크기',
-    min: 4,
-    max: 16,
-    step: 2,
+    min: MIN_CELL,
+    max: MAX_CELL,
+    step: CELL_STEP,
     format: (v) => `${String(v)}px`,
     get: (scene) => scene.cell,
     set: (scene, v) => {
@@ -48,7 +51,9 @@ const SLIDERS: readonly Slider[] = [
     step: 0.05,
     format: percent,
     get: (scene) => scene.settings.stickiness,
-    set: (scene, v) => (scene.settings.stickiness = v),
+    set: (scene, v) => {
+      scene.setStickiness(v);
+    },
   },
   {
     name: 'Melt',
@@ -58,7 +63,9 @@ const SLIDERS: readonly Slider[] = [
     step: 0.1,
     format: (v) => (v === 0 ? 'off' : v.toFixed(1)),
     get: (scene) => scene.settings.meltRate,
-    set: (scene, v) => (scene.settings.meltRate = v),
+    set: (scene, v) => {
+      scene.setMeltRate(v);
+    },
   },
   {
     name: 'Flake opacity',
@@ -68,7 +75,9 @@ const SLIDERS: readonly Slider[] = [
     step: 0.1,
     format: percent,
     get: (scene) => scene.flakeOpacity,
-    set: (scene, v) => (scene.flakeOpacity = v),
+    set: (scene, v) => {
+      scene.setFlakeOpacity(v);
+    },
   },
 ];
 
@@ -80,9 +89,13 @@ function text(tag: 'span' | 'small' | 'output', content: string): HTMLElement {
 
 /**
  * 슬라이더 하나. 보조 기술에는 이름과 한국어 설명을 이름으로, 화면에 보이는 값("20%")을 값으로 읽힌다.
- * 화면의 값 표시는 이름에 섞이지 않게 뺀다.
+ * 화면의 값 표시는 이름에 섞이지 않게 뺀다. 돌려준 sync 는 장면의 값을 다시 읽어 표시를 맞춘다.
  */
-function createSlider(slider: Slider, scene: Scene, index: number): HTMLLabelElement {
+function createSlider(
+  slider: Slider,
+  scene: Scene,
+  index: number,
+): { readonly label: HTMLLabelElement; readonly sync: () => void } {
   const input = document.createElement('input');
   input.type = 'range';
   input.min = String(slider.min);
@@ -101,6 +114,9 @@ function createSlider(slider: Slider, scene: Scene, index: number): HTMLLabelEle
     const formatted = slider.format(input.valueAsNumber);
     value.textContent = formatted;
     input.ariaValueText = formatted;
+    // 트랙을 지금 값까지 채운다(style.css 의 --fill).
+    const fill = (input.valueAsNumber - slider.min) / (slider.max - slider.min);
+    input.style.setProperty('--fill', String(fill));
   };
   show();
   input.addEventListener('input', () => {
@@ -109,10 +125,21 @@ function createSlider(slider: Slider, scene: Scene, index: number): HTMLLabelEle
   });
   const label = document.createElement('label');
   label.append(name, value, hint, input);
-  return label;
+  const sync = (): void => {
+    input.valueAsNumber = slider.get(scene);
+    show();
+  };
+  return { label, sync };
 }
 
-/** container 안에 장면을 조절하는 슬라이더들을 만든다. */
+/**
+ * container 안에 장면을 조절하는 슬라이더들을 만든다.
+ * 고르기 전의 기본값은 화면에 따라 바뀌므로, 바뀌면('defaultschange') 표시를 장면에 맞춘다.
+ */
 export function renderControls(container: HTMLElement, scene: Scene): void {
-  container.replaceChildren(...SLIDERS.map((slider, index) => createSlider(slider, scene, index)));
+  const sliders = SLIDERS.map((slider, index) => createSlider(slider, scene, index));
+  container.replaceChildren(...sliders.map(({ label }) => label));
+  scene.addEventListener('defaultschange', () => {
+    for (const { sync } of sliders) sync();
+  });
 }
~~~~

## `src/ui/defaults.test.ts`

~~~~diff
@@ -0,0 +1,55 @@
+import { describe, expect, it } from 'vitest';
+import {
+  defaultCell,
+  defaultDensity,
+  followScreen,
+  MAX_CELL,
+  MIN_CELL,
+  screenDefaults,
+} from './defaults';
+
+describe('화면에 맞춘 기본값', () => {
+  it('블록 크기는 짧은 변에 같은 수의 블록이 들어가는 짝수로, 화면이 클수록 커진다', () => {
+    // 세로 폰(390×844)의 촬영 화면
+    expect(defaultCell(351, 624)).toBe(8);
+    // 데스크톱(1440×900)의 촬영 화면
+    expect(defaultCell(876, 493)).toBe(12);
+    // 큰 모니터
+    expect(defaultCell(1600, 900)).toBe(MAX_CELL);
+    expect(defaultCell(160, 90)).toBe(MIN_CELL);
+    expect(defaultCell(0, 0)).toBe(MIN_CELL);
+  });
+
+  it('눈 양은 넓은 화면 배치에서 1.2, 그 밖에서 0.4다', () => {
+    expect(defaultDensity(true)).toBe(1.2);
+    expect(defaultDensity(false)).toBe(0.4);
+  });
+
+  it('화면의 기본값은 보이는 크기로 블록 크기를, 화면 배치로 눈 양을 정한다', () => {
+    expect(screenDefaults({ width: 876, height: 493, wide: true })).toEqual({
+      cell: 12,
+      density: 1.2,
+    });
+    expect(screenDefaults({ width: 351, height: 624, wide: false })).toEqual({
+      cell: 8,
+      density: 0.4,
+    });
+  });
+
+  it('화면이 바뀌면 고르지 않은 값만 기본값을 따르고, 직접 고른 값은 지킨다', () => {
+    const current = { cell: 6, density: 0.9 };
+    const desktop = { cell: 12, density: 1.2 };
+    expect(followScreen({ cell: false, density: false }, current, desktop)).toEqual({
+      cell: 12,
+      density: 1.2,
+    });
+    expect(followScreen({ cell: true, density: false }, current, desktop)).toEqual({
+      cell: 6,
+      density: 1.2,
+    });
+    expect(followScreen({ cell: false, density: true }, current, desktop)).toEqual({
+      cell: 12,
+      density: 0.9,
+    });
+  });
+});
~~~~

## `src/ui/defaults.ts`

~~~~diff
@@ -0,0 +1,52 @@
+import { DEFAULT_SETTINGS } from '../domain/world';
+
+/** 블록 크기 슬라이더의 범위(CSS px). 슬라이더의 단계(2px)에 맞춰 기본값도 짝수로 둔다. */
+export const MIN_CELL = 4;
+export const MAX_CELL = 16;
+export const CELL_STEP = 2;
+
+/** 촬영 화면의 짧은 변에 들어가는 블록 수. 화면이 클수록 블록이 커져, 어느 화면에서나 비슷한 수의 블록이 쌓인다. */
+const BLOCKS_ON_SHORT_SIDE = 43;
+
+/** 넓은 화면 배치(촬영 화면 옆에 슬라이더 열)에서 쓰는 눈 양의 기본값. 그 밖의 화면은 DEFAULT_SETTINGS 를 쓴다. */
+const WIDE_DENSITY = 1.2;
+
+/** 보이는 크기(CSS px)에 맞춘 블록 크기의 기본값 */
+export function defaultCell(width: number, height: number): number {
+  const cell = Math.round(Math.min(width, height) / BLOCKS_ON_SHORT_SIDE / CELL_STEP) * CELL_STEP;
+  return Math.min(MAX_CELL, Math.max(MIN_CELL, cell));
+}
+
+/** 화면 배치에 맞춘 눈 양의 기본값 */
+export function defaultDensity(wide: boolean): number {
+  return wide ? WIDE_DENSITY : DEFAULT_SETTINGS.density;
+}
+
+/** 화면을 따라 바뀌는 값(블록 크기, 눈 양) */
+export interface ScreenDefaults {
+  readonly cell: number;
+  readonly density: number;
+}
+
+/**
+ * 화면에 맞춘 기본값. screen 은 촬영 화면이 보이는 크기(CSS px)와 화면 배치(wide: 촬영 화면 옆에 슬라이더 열)다.
+ */
+export function screenDefaults(screen: {
+  readonly width: number;
+  readonly height: number;
+  readonly wide: boolean;
+}): ScreenDefaults {
+  return { cell: defaultCell(screen.width, screen.height), density: defaultDensity(screen.wide) };
+}
+
+/** 화면이 바뀌었을 때의 값. 사용자가 직접 고른 값은 지키고, 고르지 않은 값만 화면에 맞춘 기본값으로 바꾼다. */
+export function followScreen(
+  chosen: { readonly cell: boolean; readonly density: boolean },
+  current: ScreenDefaults,
+  defaults: ScreenDefaults,
+): ScreenDefaults {
+  return {
+    cell: chosen.cell ? current.cell : defaults.cell,
+    density: chosen.density ? current.density : defaults.density,
+  };
+}
~~~~

## `src/ui/demo-source.ts`

~~~~diff
@@ -106,15 +106,16 @@ export class DemoSource implements Source {
   private readonly cells = canvasOf(1, 1);
   private readonly cellsContext = context2d(this.cells, true);
   private confidence = new Float32Array(1);
-  private frameRequest = 0;
+  private onFrame: () => void = () => undefined;
 
   start(handlers: SourceHandlers): void {
-    const next = (now: number): void => {
-      this.render(now / MS_PER_SECOND);
-      handlers.onFrame();
-      this.frameRequest = requestAnimationFrame(next);
-    };
-    this.frameRequest = requestAnimationFrame(next);
+    this.onFrame = handlers.onFrame;
+  }
+
+  /** 화면을 그릴 때마다 사람 모양을 움직여 새 그림으로 알린다. 화면 그리기와 같은 시계를 쓴다. */
+  advance(now: number): void {
+    this.render(now / MS_PER_SECOND);
+    this.onFrame();
   }
 
   /** 다음 프레임이 곧 오므로 따로 할 일이 없다. */
@@ -142,7 +143,7 @@ export class DemoSource implements Source {
   }
 
   stop(): void {
-    cancelAnimationFrame(this.frameRequest);
+    this.onFrame = () => undefined;
   }
 
   private render(time: number): void {
~~~~

## `src/ui/flip-button.ts`

~~~~diff
@@ -4,8 +4,8 @@ import type { VideoSource } from './video-source';
 /**
  * 카메라 화면 오른쪽 위의 전면·후면 전환 버튼. 보이는 카메라가 있고 반대쪽 카메라가 있을 때만 보인다.
  * 누르면 'flip' 이벤트를 보낸다. 카메라를 다시 여는 일은 그 이벤트를 듣는 쪽(Inputs)이 맡고, 여기서는 보이기와 키보드 초점만 맡는다.
- * 숨기며 잃은 초점은 다시 보이면 돌려주고, 카메라가 돌아왔는데 보이지 않으면 fallback 으로,
- * 카메라가 돌아오지 않으면(leave) 부른 쪽이 넘긴 곳으로 옮긴다.
+ * 숨기며 잃은 초점은 다시 보이면 돌려주고, 카메라가 돌아왔는데 보이지 않으면 붙일 때(attach) 넘긴 곳으로,
+ * 카메라가 돌아오지 않으면(leave) 부른 쪽이 넘긴 곳으로 옮긴다. 옮길 곳은 부르는 쪽(Inputs)이 정한다.
  */
 export class FlipButton extends EventTarget {
   private camera: VideoSource | null = null;
@@ -14,26 +14,23 @@ export class FlipButton extends EventTarget {
   /** 숨길 때 키보드 초점이 이 버튼에 있었는지 */
   private lostFocus = false;
 
-  constructor(
-    private readonly button: HTMLButtonElement,
-    private readonly fallback: HTMLElement,
-  ) {
+  constructor(private readonly button: HTMLButtonElement) {
     super();
     button.addEventListener('click', () => {
       this.dispatchEvent(new Event('flip'));
     });
   }
 
-  /** 카메라가 화면에 올랐다. 카메라가 둘 이상이면 보인다. */
-  attach(camera: VideoSource): void {
+  /** 카메라가 화면에 올랐다. 카메라가 둘 이상이면 보인다. 보이지 않으면 잃은 초점은 fallback 으로 옮긴다. */
+  attach(camera: VideoSource, fallback: HTMLElement): void {
     this.camera = camera;
     void cameraCount().then((count) => {
       // 그사이 다른 입력으로 바뀌었으면 반영하지 않는다.
-      if (this.camera === camera) this.show(count >= 2 && !this.noOtherSide);
+      if (this.camera === camera) this.show(count >= 2 && !this.noOtherSide, fallback);
     });
   }
 
-  /** 카메라가 화면에서 잠시 내려갔다(전면·후면 전환 중). 숨기고, 잃은 초점은 카메라가 돌아올 때 정한다. */
+  /** 카메라가 화면에서 내려갔다(전면·후면 전환, 쉬기, Open). 숨기고, 잃은 초점은 카메라가 돌아올 때 정한다. */
   detach(): void {
     if (document.activeElement === this.button) this.lostFocus = true;
     this.camera = null;
@@ -51,9 +48,9 @@ export class FlipButton extends EventTarget {
     this.noOtherSide = true;
   }
 
-  private show(visible: boolean): void {
+  private show(visible: boolean, fallback: HTMLElement): void {
     this.button.hidden = !visible;
-    this.restoreFocus(visible ? this.button : this.fallback);
+    this.restoreFocus(visible ? this.button : fallback);
   }
 
   /** 잃은 초점이 있으면 target 으로 옮긴다. 그사이 사용자가 초점을 다른 곳으로 옮겼으면 빼앗지 않는다. */
~~~~

## `src/ui/frame-rate.ts`

~~~~diff
@@ -0,0 +1,4 @@
+/**
+ * 초당 장수의 기준. 카메라와 녹화가 초당 이만큼이라, 화면은 이보다 자주 그리지 않고 사람은 이 절반만큼 찾는다.
+ */
+export const FRAME_RATE = 30;
~~~~

## `src/ui/help-guide.test.ts`

~~~~diff
@@ -0,0 +1,137 @@
+import { describe, expect, it } from 'vitest';
+import { HelpGuide, type SeenStore } from './help-guide';
+import type { InputState } from './status';
+
+/** 브라우저처럼 열고 닫기 직전에 beforetoggle(newState)을 그 자리에서 보내는 도움말 창 */
+class FakeHelp extends EventTarget {
+  shown = 0;
+
+  showPopover(): void {
+    this.shown += 1;
+    this.toggle('open');
+  }
+
+  /** 열거나 닫는다(사용자가 누르거나 showPopover 가 연다). */
+  toggle(newState: 'open' | 'closed'): void {
+    this.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState }));
+  }
+}
+
+/** 안내를 미뤘는지 기록한다. */
+class FakeHints {
+  held = false;
+
+  holdHints(held: boolean): void {
+    this.held = held;
+  }
+}
+
+function memoryStore(): SeenStore {
+  const values = new Map<string, string>();
+  return {
+    getItem: (key) => values.get(key) ?? null,
+    setItem: (key, value) => {
+      values.set(key, value);
+    },
+  };
+}
+
+function seenStore(): SeenStore {
+  const store = memoryStore();
+  store.setItem('snow-on-me:help-seen', '1');
+  return store;
+}
+
+/** 쓰기를 막는 저장소(사생활 보호 모드처럼) */
+const lockedStore: SeenStore = {
+  getItem: () => null,
+  setItem: () => {
+    throw new DOMException('', 'QuotaExceededError');
+  },
+};
+
+const camera: InputState = { kind: 'camera', paused: false };
+
+function visit(store: SeenStore | null) {
+  const help = new FakeHelp();
+  const hints = new FakeHints();
+  const guide = new HelpGuide({ help, hints, store });
+  return { help, hints, guide };
+}
+
+describe('처음 온 기기의 도움말', () => {
+  it('카메라 권한을 정하면 한 번만 띄우고, 다음 방문에는 띄우지 않는다', () => {
+    const store = memoryStore();
+    const first = visit(store);
+    expect(first.guide.first).toBe(true);
+    first.guide.welcome(camera);
+    first.guide.welcome(camera);
+    expect(first.help.shown).toBe(1);
+
+    const next = visit(store);
+    expect(next.guide.first).toBe(false);
+    next.guide.welcome(camera);
+    expect(next.help.shown).toBe(0);
+  });
+
+  it('카메라를 못 써 예시가 올라와도 권한을 정한 것으로 보고 띄운다', () => {
+    const { help, guide } = visit(memoryStore());
+    guide.welcome({ kind: 'demo', reason: 'denied' });
+    expect(help.shown).toBe(1);
+  });
+
+  it('권한을 묻는 동안 연 파일이나 보이는 입력이 없는 때는 띄우지 않고 기다린다', () => {
+    const { help, guide } = visit(memoryStore());
+    guide.welcome({ kind: 'file' });
+    guide.welcome(null);
+    expect(help.shown).toBe(0);
+    guide.welcome(camera);
+    expect(help.shown).toBe(1);
+  });
+
+  it('사용자가 먼저 열었으면 띄우지 않는다', () => {
+    const { help, guide } = visit(memoryStore());
+    help.toggle('open');
+    help.toggle('closed');
+    guide.welcome(camera);
+    expect(help.shown).toBe(0);
+  });
+
+  it('띄우는 그 자리에서 본 것으로 기억하고 안내를 미루며, 닫으면 안내를 풀어 준다', () => {
+    const store = memoryStore();
+    const { help, hints, guide } = visit(store);
+    guide.welcome(camera);
+    expect(visit(store).guide.first).toBe(false);
+    expect(hints.held).toBe(true);
+    help.toggle('closed');
+    expect(hints.held).toBe(false);
+  });
+
+  it('저장소에 쓰지 못해도 이번 방문에는 한 번만 띄운다', () => {
+    const { help, guide } = visit(lockedStore);
+    guide.welcome(camera);
+    help.toggle('closed');
+    guide.welcome(camera);
+    expect(help.shown).toBe(1);
+  });
+});
+
+describe('안내 토스트 미루기', () => {
+  it('처음 온 기기에서는 도움말을 띄우기 전부터 닫을 때까지 미룬다', () => {
+    const { help, hints, guide } = visit(memoryStore());
+    expect(hints.held).toBe(true);
+    guide.welcome(camera);
+    expect(hints.held).toBe(true);
+    help.toggle('closed');
+    expect(hints.held).toBe(false);
+  });
+
+  it('처음이 아니면 도움말이 떠 있는 동안만 미룬다', () => {
+    const { help, hints } = visit(seenStore());
+    expect(hints.held).toBe(false);
+    help.toggle('open');
+    expect(hints.held).toBe(true);
+    help.toggle('closed');
+    expect(hints.held).toBe(false);
+  });
+});
~~~~

## `src/ui/help-guide.ts`

~~~~diff
@@ -0,0 +1,95 @@
+import type { InputState } from './status';
+
+/** 이 기기에서 도움말을 한 번이라도 열었는지 기억하는 키 */
+const SEEN_KEY = 'snow-on-me:help-seen';
+
+/** 본 적이 있는지 기억하는 곳. 기기에서는 localStorage 다. */
+export type SeenStore = Pick<Storage, 'getItem' | 'setItem'>;
+
+/**
+ * 도움말 창(popover)에서 이 모듈이 쓰는 부분.
+ * 열고 닫기 직전에 beforetoggle 이벤트(newState)를 그 자리에서 보낸다. showPopover() 안에서도 바로 온다.
+ */
+export interface Popover extends EventTarget {
+  showPopover(): void;
+}
+
+/** 이 beforetoggle 이 창을 여는 것인지 */
+function isOpening(event: Event): boolean {
+  return 'newState' in event && event.newState === 'open';
+}
+
+export interface HelpGuideParts {
+  readonly help: Popover;
+  /** 안내 토스트("움직여 보세요")를 미루고 다시 띄우게 하는 곳 */
+  readonly hints: { holdHints(held: boolean): void };
+  /** 저장소를 쓸 수 없는 브라우저(사생활 보호 모드 등)에서는 null. 기억하지 못해 다음 방문에도 처음으로 본다. */
+  readonly store: SeenStore | null;
+}
+
+/**
+ * 도움말 창을 맡는다. 도움말을 한 번도 열지 않은 기기는 처음 온 기기다.
+ * - 안내 토스트는 도움말 창이 떠 있는 동안, 그리고 처음 온 기기에서 도움말을 띄우기 전까지 미룬다. 창 뒤에 가려 보이지 않기 때문이다.
+ *   미룰지는 여기서만 정한다.
+ * - 처음 온 기기에서는 카메라 권한을 정한 뒤(welcome) 도움말 창을 한 번 띄운다. 사용자가 먼저 열었으면 띄우지 않는다.
+ */
+export class HelpGuide {
+  /** 이번 방문이 처음인지. 시작할 때 한 번 정한다. */
+  readonly first: boolean;
+  /** 이번 방문에 도움말을 연 적이 있는지 */
+  private opened = false;
+
+  constructor(private readonly parts: HelpGuideParts) {
+    this.first = !readSeen(parts.store);
+    // toggle 은 나중에 오고 빠르게 열고 닫으면 하나로 합쳐지므로, 그 자리에서 오는 beforetoggle 을 듣는다.
+    parts.help.addEventListener('beforetoggle', (event) => {
+      const open = isOpening(event);
+      if (open && !this.opened) {
+        this.opened = true;
+        writeSeen(parts.store);
+      }
+      this.hold(open);
+    });
+    this.hold(false);
+  }
+
+  /**
+   * 보이는 입력이 바뀌었다. 카메라 요청이 끝나 카메라나 예시가 화면에 오르면 카메라 권한을 정한 것이다.
+   * 그때 처음 온 기기이고 아직 도움말을 연 적이 없으면 띄운다. 권한을 묻는 동안 연 파일은 세지 않는다.
+   */
+  welcome(shown: InputState | null): void {
+    if (!this.first || this.opened) return;
+    if (shown === null || shown.kind === 'file') return;
+    this.parts.help.showPopover();
+  }
+
+  /** open: 도움말 창이 떠 있는지. 따로 들고 있지 않고 창이 보낸 이벤트에서 받는다. */
+  private hold(open: boolean): void {
+    this.parts.hints.holdHints(open || (this.first && !this.opened));
+  }
+}
+
+/** 기기의 저장소. 접근부터 막는 브라우저에서는 null. */
+export function deviceStore(): SeenStore | null {
+  try {
+    return localStorage;
+  } catch {
+    return null;
+  }
+}
+
+function readSeen(store: SeenStore | null): boolean {
+  try {
+    return store?.getItem(SEEN_KEY) != null;
+  } catch {
+    return false;
+  }
+}
+
+function writeSeen(store: SeenStore | null): void {
+  try {
+    store?.setItem(SEEN_KEY, '1');
+  } catch {
+    // 기억하지 못해도 이번 방문에서는 이미 열었으므로 다시 띄우지 않는다.
+  }
+}
~~~~

## `src/ui/help-hint.ts`

~~~~diff
@@ -1,36 +0,0 @@
-/** 이 기기에서 도움말을 한 번이라도 열었는지 기억하는 키 */
-const SEEN_KEY = 'snow-on-me:help-seen';
-
-/**
- * 도움말을 아직 열어 보지 않았으면 도움말 버튼을 몇 초마다 살짝 흔든다(hint 클래스).
- * 한 번 열면 효과를 거두고, 이 기기에서는 다시 보이지 않는다.
- * 저장소를 쓸 수 없는 브라우저(사생활 보호 모드 등)에서는 기억하지 못해 다음 방문에 다시 보인다.
- */
-export function showHelpHint(button: HTMLElement, help: HTMLElement): void {
-  if (readSeen()) return;
-  button.classList.add('hint');
-  help.addEventListener(
-    'toggle',
-    () => {
-      button.classList.remove('hint');
-      writeSeen();
-    },
-    { once: true },
-  );
-}
-
-function readSeen(): boolean {
-  try {
-    return localStorage.getItem(SEEN_KEY) !== null;
-  } catch {
-    return false;
-  }
-}
-
-function writeSeen(): void {
-  try {
-    localStorage.setItem(SEEN_KEY, '1');
-  } catch {
-    // 기억하지 못해도 이번 방문에서는 효과를 거뒀으므로 그대로 둔다.
-  }
-}
~~~~

## `src/ui/idle.test.ts`

~~~~diff
@@ -0,0 +1,130 @@
+import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
+import { IdleWatch, InteractEvent } from './idle';
+
+const LIMIT = 120_000;
+
+function watch(): { source: EventTarget; idle: IdleWatch; fired: () => number } {
+  const source = new EventTarget();
+  const idle = new IdleWatch(source, LIMIT);
+  let count = 0;
+  idle.addEventListener('idle', () => {
+    count += 1;
+  });
+  return { source, idle, fired: () => count };
+}
+
+describe('조작 없음 감시', () => {
+  beforeEach(() => {
+    vi.useFakeTimers();
+  });
+  afterEach(() => {
+    vi.useRealTimers();
+  });
+
+  it('세기 시작하고 2분 동안 조작이 없으면 한 번 알린다', () => {
+    const { idle, fired } = watch();
+    idle.setCounting(true);
+    vi.advanceTimersByTime(LIMIT - 1);
+    expect(fired()).toBe(0);
+    vi.advanceTimersByTime(1);
+    expect(fired()).toBe(1);
+    vi.advanceTimersByTime(LIMIT * 2);
+    expect(fired()).toBe(1);
+  });
+
+  it('누르거나 키를 누르면 그때부터 다시 센다', () => {
+    const { source, idle, fired } = watch();
+    idle.setCounting(true);
+    vi.advanceTimersByTime(LIMIT - 1000);
+    source.dispatchEvent(new Event('pointerdown'));
+    vi.advanceTimersByTime(LIMIT - 1000);
+    source.dispatchEvent(new Event('keydown'));
+    vi.advanceTimersByTime(LIMIT - 1);
+    expect(fired()).toBe(0);
+    vi.advanceTimersByTime(1);
+    expect(fired()).toBe(1);
+  });
+
+  it('스크린 리더로 누르거나 슬라이더를 바꾸면(click, input) 조작으로 센다', () => {
+    const { source, idle, fired } = watch();
+    idle.setCounting(true);
+    vi.advanceTimersByTime(LIMIT - 1000);
+    source.dispatchEvent(new Event('click'));
+    vi.advanceTimersByTime(LIMIT - 1000);
+    source.dispatchEvent(new Event('input'));
+    vi.advanceTimersByTime(LIMIT - 1);
+    expect(fired()).toBe(0);
+  });
+
+  it('수정 키만 누른 것은 조작으로 세지 않는다', () => {
+    const { source, idle, fired } = watch();
+    let interactions = 0;
+    idle.addEventListener('interact', () => {
+      interactions += 1;
+    });
+    idle.setCounting(true);
+    vi.advanceTimersByTime(LIMIT - 1000);
+    for (const key of ['Shift', 'Control', 'Alt', 'Meta']) {
+      source.dispatchEvent(Object.assign(new Event('keydown'), { key }));
+    }
+    vi.advanceTimersByTime(1000);
+    expect(interactions).toBe(0);
+    expect(fired()).toBe(1);
+  });
+
+  it('잠들었다 깨어 화면이 다시 보이면, 타이머보다 먼저 지난 시간을 잰다', () => {
+    const { source, idle, fired } = watch();
+    idle.setCounting(true);
+    // 기기가 잠든 동안 시계만 흐르고 타이머는 오지 않았다.
+    vi.setSystemTime(Date.now() + LIMIT + 60_000);
+    source.dispatchEvent(new Event('visibilitychange'));
+    expect(fired()).toBe(1);
+  });
+
+  it('화면이 다시 보여도 아직 시간이 남았으면 알리지 않는다', () => {
+    const { source, idle, fired } = watch();
+    idle.setCounting(true);
+    vi.setSystemTime(Date.now() + 1000);
+    source.dispatchEvent(new Event('visibilitychange'));
+    vi.advanceTimersByTime(LIMIT - 1001);
+    expect(fired()).toBe(0);
+    vi.advanceTimersByTime(1);
+    expect(fired()).toBe(1);
+  });
+
+  it('마우스 움직임은 조작으로 세지 않는다', () => {
+    const { source, idle, fired } = watch();
+    idle.setCounting(true);
+    vi.advanceTimersByTime(LIMIT - 1000);
+    source.dispatchEvent(new Event('pointermove'));
+    vi.advanceTimersByTime(1000);
+    expect(fired()).toBe(1);
+  });
+
+  it('세지 않는 동안에는 알리지 않고, 이미 세는 중에 다시 세라고 해도 처음부터 세지 않는다', () => {
+    const { idle, fired } = watch();
+    idle.setCounting(true);
+    vi.advanceTimersByTime(LIMIT - 1000);
+    idle.setCounting(true);
+    vi.advanceTimersByTime(1000);
+    expect(fired()).toBe(1);
+    idle.setCounting(true);
+    idle.setCounting(false);
+    vi.advanceTimersByTime(LIMIT * 2);
+    expect(fired()).toBe(1);
+  });
+
+  it('조작마다 누른 곳과 누른 키(누르기면 없음)를 함께 알린다', () => {
+    const { source, idle } = watch();
+    const seen: [EventTarget | null, string | null][] = [];
+    idle.addEventListener('interact', (event) => {
+      if (event instanceof InteractEvent) seen.push([event.origin, event.key]);
+    });
+    source.dispatchEvent(new Event('pointerdown'));
+    source.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Tab' }));
+    expect(seen).toEqual([
+      [source, null],
+      [source, 'Tab'],
+    ]);
+  });
+});
~~~~

## `src/ui/idle.ts`

~~~~diff
@@ -0,0 +1,95 @@
+/** 카메라를 켜 둔 채 조작이 없으면 끄기까지의 시간(ms). 2분이다. */
+export const IDLE_MS = 120_000;
+
+/**
+ * 조작으로 세는 입력. 누르기와 키 입력이다. 스크린 리더로 누르면 pointerdown 이나 keydown 없이 click 이나 input 만 오므로 함께 센다.
+ * 마우스 움직임은 세지 않는다.
+ */
+const INTERACTIONS = ['pointerdown', 'keydown', 'click', 'input'] as const;
+
+/**
+ * 혼자 눌러서는 조작으로 세지 않는 키. 다른 키와 함께 누르는 키라서, 쉬는 중에 ⌘+Tab 으로 다른 앱으로 떠날 때
+ * 페이지에 오는 ⌘ 만으로 카메라가 켜지지 않게 한다.
+ */
+const MODIFIER_KEYS: ReadonlySet<string> = new Set(['Shift', 'Control', 'Alt', 'Meta']);
+
+/**
+ * 조작이 있었다. origin 은 누른 곳(키면 초점이 있던 곳), key 는 누른 키(누르기면 null)다.
+ * 카메라를 끄고 켜는 버튼처럼 따로 세는 곳을 가려내는 데 쓴다.
+ */
+export class InteractEvent extends Event {
+  constructor(
+    readonly origin: EventTarget | null,
+    readonly key: string | null,
+  ) {
+    super('interact');
+  }
+}
+
+/**
+ * 조작(누르기, 키, 클릭, 값 바꾸기)을 지켜본다. 조작마다 'interact'(InteractEvent)를 보내고,
+ * 세는 동안(setCounting) 마지막 조작부터 limitMs 동안 조작이 없으면 'idle' 을 한 번 보내고 세기를 멈춘다.
+ * 남은 시간은 조작 때마다 타이머를 다시 걸지 않고, 타이머가 올 때 벽시계로 다시 잰다.
+ * 기기가 잠들면 타이머도 멈출 수 있으므로, 화면이 다시 보이면(visibilitychange) 그 자리에서 다시 잰다.
+ * 그래야 돌아와서 처음 누른 조작이 그동안 지난 시간을 지우지 않는다.
+ */
+export class IdleWatch extends EventTarget {
+  private lastAt = 0;
+  private timer: ReturnType<typeof setTimeout> | null = null;
+
+  constructor(
+    source: EventTarget,
+    private readonly limitMs: number,
+  ) {
+    super();
+    for (const type of INTERACTIONS) {
+      source.addEventListener(
+        type,
+        (event) => {
+          const key = 'key' in event && typeof event.key === 'string' ? event.key : null;
+          if (key !== null && MODIFIER_KEYS.has(key)) return;
+          this.lastAt = Date.now();
+          this.dispatchEvent(new InteractEvent(event.target, key));
+        },
+        { capture: true },
+      );
+    }
+    source.addEventListener('visibilitychange', () => {
+      if (this.timer !== null) this.check();
+    });
+  }
+
+  /** 셀지 정한다. 세기 시작하는 순간을 조작으로 친다. 이미 세는 중이면 다시 시작하지 않는다. */
+  setCounting(counting: boolean): void {
+    if (!counting) {
+      this.stop();
+      return;
+    }
+    if (this.timer !== null) return;
+    this.lastAt = Date.now();
+    this.schedule(this.limitMs);
+  }
+
+  private schedule(delay: number): void {
+    this.timer = setTimeout(() => {
+      this.check();
+    }, delay);
+  }
+
+  /** 마지막 조작부터 지난 시간을 잰다. 다 지났으면 'idle' 을 보내고 세기를 멈추고, 아니면 남은 만큼 다시 기다린다. */
+  private check(): void {
+    this.stop();
+    const left = this.lastAt + this.limitMs - Date.now();
+    if (left > 0) {
+      this.schedule(left);
+      return;
+    }
+    this.dispatchEvent(new Event('idle'));
+  }
+
+  private stop(): void {
+    if (this.timer === null) return;
+    clearTimeout(this.timer);
+    this.timer = null;
+  }
+}
~~~~

## `src/ui/image-source.ts`

~~~~diff
@@ -27,6 +27,11 @@ export class ImageSource implements Source {
     this.onFrame();
   }
 
+  /** 그림은 사진이 정하므로 할 일이 없다. */
+  advance(): void {
+    return;
+  }
+
   refresh(): void {
     this.onFrame();
   }
~~~~

## `src/ui/inputs.test.ts`

~~~~diff
@@ -1,5 +1,5 @@
 import { describe, expect, it } from 'vitest';
-import { afterCameraFailure } from './inputs';
+import { afterCameraFailure, pressesControl } from './inputs';
 
 describe('카메라를 열지 못했을 때', () => {
   it('보던 것이 없으면 예시 실루엣을 보여 준다', () => {
@@ -14,3 +14,25 @@ describe('카메라를 열지 못했을 때', () => {
     expect(afterCameraFailure({ kind: 'file' })).toBe('note');
   });
 });
+
+describe('카메라 버튼을 누르는 조작', () => {
+  const inside = { name: 'inside' };
+  const outside = { name: 'outside' };
+  const button = { contains: (node: object): boolean => node === inside };
+
+  it('버튼 안을 누르면 버튼을 누른 것이다', () => {
+    expect(pressesControl(inside, null, [button])).toBe(true);
+    expect(pressesControl(outside, null, [button])).toBe(false);
+  });
+
+  it('초점이 버튼에 있을 때 Enter와 스페이스만 버튼을 누른 것이다', () => {
+    expect(pressesControl(inside, 'Enter', [button])).toBe(true);
+    expect(pressesControl(inside, ' ', [button])).toBe(true);
+    expect(pressesControl(inside, 'Tab', [button])).toBe(false);
+    expect(pressesControl(inside, 'ArrowDown', [button])).toBe(false);
+  });
+
+  it('누른 곳을 모르면 버튼을 누른 것이 아니다', () => {
+    expect(pressesControl(null, null, [button])).toBe(false);
+  });
+});
~~~~

## `src/ui/inputs.ts`

~~~~diff
@@ -1,3 +1,4 @@
+import { stepCamera, type CameraPhase, type CameraTrigger } from './camera-life';
 import {
   openCamera,
   type CameraFailure,
@@ -8,6 +9,7 @@ import {
 } from './camera';
 import type { FlipButton } from './flip-button';
 import { DemoSource } from './demo-source';
+import { InteractEvent, type IdleWatch } from './idle';
 import { openFile } from './media';
 import { RequestOrder } from './order';
 import type { Player } from './player';
@@ -18,6 +20,22 @@ import type { Toast } from './toast';
 /** 열 수 없는 파일을 골랐을 때 띄우는 안내와 그 시간 */
 const UNREADABLE_TEXT = '이 파일은 열 수 없어요. 다른 영상이나 사진을 골라 주세요.';
 const UNREADABLE_MS = 4000;
+/** 버튼을 누르는 키 */
+const ACTIVATION_KEYS: ReadonlySet<string> = new Set(['Enter', ' ']);
+
+/**
+ * 조작이 controls 중 하나를 누르는 것인지. origin 은 누른 곳(키면 초점이 있던 곳), key 는 누른 키(누르기면 null)다.
+ * 누르기는 그 안을 눌렀으면, 키는 그 안에 초점이 있고 누르는 키(Enter, 스페이스)일 때만 누르는 것이다.
+ */
+export function pressesControl<T>(
+  origin: T | null,
+  key: string | null,
+  controls: readonly { contains(node: T): boolean }[],
+): boolean {
+  if (origin === null) return false;
+  if (key !== null && !ACTIVATION_KEYS.has(key)) return false;
+  return controls.some((control) => control.contains(origin));
+}
 /** 전면·후면 전환이 안 되어 원래 카메라로 돌아올 때 띄우는 안내와 그 시간 */
 const FLIP_FAILED_TEXT = '반대쪽 카메라를 열지 못해 원래 카메라로 돌아왔어요.';
 const FLIP_FAILED_MS = 4000;
@@ -27,17 +45,21 @@ type CameraOutcome =
   | { readonly kind: 'opened' | 'superseded' }
   | { readonly kind: 'failed'; readonly request: number; readonly reason: CameraFailure };
 
-/** 입력을 바꾸면 함께 알려야 하는 것들 */
+/** 입력을 바꾸면 함께 알려야 하는 것들과, 카메라를 끄고 켤 계기를 알려 주는 것 */
 export interface InputParts {
   readonly player: Player;
   readonly board: StatusBoard;
   readonly toast: Toast;
   readonly flip: FlipButton;
+  /** 조작과 조작 없음을 알려 준다. 카메라가 켜진 동안만 센다. */
+  readonly idle: IdleWatch;
 }
 
 export interface InputElements {
   readonly file: HTMLInputElement;
   readonly cameraButton: HTMLButtonElement;
+  /** 카메라가 화면에 올랐는데 그 버튼(Camera, 전면·후면 전환)이 보이지 않을 때, 그 버튼에 있던 키보드 초점을 옮길 곳 */
+  readonly focusFallback: HTMLElement;
 }
 
 /**
@@ -52,10 +74,13 @@ export function afterCameraFailure(shown: InputState | null): 'show-demo' | 'upd
 
 /**
  * 어떤 입력을 쓸지 정한다. 카메라가 기본이고, 못 쓰면 예시 실루엣, 사용자가 고르면 파일이다.
+ * 카메라를 끄고 켜는 일은 카메라 상태(phase)와 그 표(stepCamera)로만 정한다. 계기는 모두 apply 로 넘긴다.
  * 새 입력을 화면에 올리면 'replaced', 보이는 입력이나 그 상태(카메라 멈춤, 예시의 이유)가 바뀌면 'shown' 이벤트를 보낸다.
  */
 export class Inputs extends EventTarget {
   private readonly order = new RequestOrder();
+  /** 카메라 상태. 처음에는 아무것도 열지 않았고, start 로 카메라를 연다. */
+  private phase: CameraPhase = 'away';
   /** 지금 화면에 보이는 입력 */
   private state: InputState | null = null;
   /** 쓰는 카메라 쪽. 그 카메라가 화면에 올랐을 때만 바뀐다. */
@@ -65,6 +90,7 @@ export class Inputs extends EventTarget {
   private readonly board: StatusBoard;
   private readonly toast: Toast;
   private readonly flip: FlipButton;
+  private readonly idle: IdleWatch;
 
   constructor(
     parts: InputParts,
@@ -75,13 +101,88 @@ export class Inputs extends EventTarget {
     this.board = parts.board;
     this.toast = parts.toast;
     this.flip = parts.flip;
-    elements.file.addEventListener('change', () => void this.openChosen());
-    elements.cameraButton.addEventListener('click', () => void this.useCamera());
-    this.flip.addEventListener('flip', () => void this.switchSide());
+    this.idle = parts.idle;
+    const { file, cameraButton } = elements;
+    // 파일 창을 띄우는 것은 input 의 click 이다. Open(label)을 누르거나 키로 눌러도 여기로 온다.
+    file.addEventListener('click', () => {
+      this.apply('open');
+    });
+    file.addEventListener('change', () => void this.openChosen());
+    file.addEventListener('cancel', () => {
+      this.apply('pick-ended');
+    });
+    cameraButton.addEventListener('click', () => {
+      this.apply('camera');
+    });
+    this.flip.addEventListener('flip', () => {
+      this.apply('flip');
+    });
+    this.idle.addEventListener('interact', (event) => {
+      if (event instanceof InteractEvent && !this.pressesCameraControl(event)) {
+        this.apply('interact');
+      }
+    });
+    this.idle.addEventListener('idle', () => {
+      this.apply('idle');
+    });
+  }
+
+  /** 처음 카메라를 켠다. Camera 버튼을 누른 것과 같다. */
+  start(): void {
+    this.apply('camera');
   }
 
-  /** 카메라를 켠다. 쓰던 카메라가 도중에 끊기면 이유와 함께 예시 실루엣으로 바꾼다. */
-  async useCamera(): Promise<void> {
+  /** 계기를 카메라 상태 표에 넘기고, 나온 할 일을 한다. 조작 없는 시간은 켜짐에서만 센다. */
+  private apply(trigger: CameraTrigger): void {
+    const { phase, action } = stepCamera(this.phase, trigger);
+    this.phase = phase;
+    this.idle.setCounting(phase === 'live');
+    switch (action) {
+      case 'open-camera':
+        void this.useCamera();
+        return;
+      case 'flip':
+        void this.switchSide();
+        return;
+      case 'rest':
+        this.turnOff();
+        this.board.setNote({ kind: 'rest' });
+        return;
+      case 'pick':
+        // 여는 중이던 카메라는 열려도 쓰지 않는다. 권한 안내도 함께 거둔다.
+        this.order.dropCamera();
+        this.board.setAsking(false);
+        this.turnOff();
+        return;
+      case 'none':
+        return;
+    }
+  }
+
+  /**
+   * Open, Camera 버튼은 각자의 계기로만 센다. 그 버튼을 누르는 것(누르기, Enter, 스페이스)은 조작으로 다시 세지 않는다.
+   * 초점이 그 버튼에 있어도 다른 키(Tab, 방향키)는 조작이다.
+   * 전환 버튼은 거르지 않는다. 켜짐에서만 보이고, 켜짐에서 조작은 타이머를 다시 세는 일만 하기 때문이다.
+   */
+  private pressesCameraControl({ origin, key }: InteractEvent): boolean {
+    const { file, cameraButton } = this.elements;
+    const controls = [file, cameraButton, ...(file.labels ?? [])];
+    return pressesControl(origin instanceof Node ? origin : null, key, controls);
+  }
+
+  /**
+   * 카메라를 끄고 마지막 화면을 멈춘 채 둔다. 멈춘 화면은 보던 입력이 아니므로 보이는 입력은 없다.
+   * 카메라가 화면에 없으므로 Camera 버튼을 보인다.
+   */
+  private turnOff(): void {
+    this.player.freeze();
+    this.flip.detach();
+    this.elements.cameraButton.hidden = false;
+    this.setShown(null);
+  }
+
+  /** 쓰던 쪽 카메라를 새로 연다. */
+  private async useCamera(): Promise<void> {
     const request = this.order.nextCamera();
     const outcome = await this.openCamera({ facing: this.facing, exact: false }, request);
     if (outcome.kind === 'failed') this.cameraFailed(outcome.request, outcome.reason);
@@ -94,10 +195,7 @@ export class Inputs extends EventTarget {
    */
   private async switchSide(): Promise<void> {
     const previous = this.facing;
-    this.player.stop();
-    this.flip.detach();
-    this.setShown(null);
-    this.elements.cameraButton.hidden = false;
+    this.turnOff();
     const target = previous === 'user' ? 'environment' : 'user';
     const request = this.order.nextCamera();
     const outcome = await this.openCamera({ facing: target, exact: true }, request);
@@ -132,18 +230,28 @@ export class Inputs extends EventTarget {
     const chosen = file.files?.[0];
     // 같은 파일을 다시 골라도 change 가 일어나도록 비운다.
     file.value = '';
-    if (chosen === undefined) return;
+    if (chosen === undefined) {
+      this.apply('pick-ended');
+      return;
+    }
     const request = this.order.next();
     const source = await openFile(chosen);
     if (source === null) {
       this.toast.show(UNREADABLE_TEXT, UNREADABLE_MS);
+      this.apply('pick-ended');
       return;
     }
-    this.show(request, source, { kind: 'file' });
+    this.show(request, source, { kind: 'file' }, () => {
+      this.apply('file-shown');
+    });
   }
 
-  /** 카메라를 열지 못했다. 보던 것은 그대로 두고 이유를 알리거나, 보던 것이 없으면 예시를 보여 준다. */
+  /**
+   * 카메라를 열지 못했다. 보던 것은 그대로 두고 이유를 알리거나, 보던 것이 없으면 예시를 보여 준다.
+   * 멈춰 둔 마지막 화면은 보던 입력이 아니므로, 그때도 예시를 보여 준다.
+   */
   private cameraFailed(request: number, reason: CameraFailure): void {
+    this.apply('failed');
     switch (afterCameraFailure(this.state)) {
       case 'show-demo':
         this.show(request, new DemoSource(), { kind: 'demo', reason });
@@ -161,7 +269,9 @@ export class Inputs extends EventTarget {
     return {
       onEnded: () => {
         // 같은 순번으로 바꿔, 그사이 요청한 다른 입력이 있으면 그 입력이 이기게 한다.
-        this.show(request, new DemoSource(), { kind: 'demo', reason: 'ended' });
+        this.show(request, new DemoSource(), { kind: 'demo', reason: 'ended' }, () => {
+          this.apply('ended');
+        });
       },
       onPaused: (paused) => {
         // 끄지 않은 카메라만 알리므로, 멈춤이 오는 카메라는 지금 보이는 카메라다.
@@ -172,27 +282,42 @@ export class Inputs extends EventTarget {
 
   /** 연 카메라를 보여 준다. 화면에 올렸으면 그 쪽을 쓰는 카메라로 정하고 전환 버튼을 붙인다. */
   private showCamera(request: number, { source, paused, facing }: OpenedCamera): boolean {
-    if (!this.show(request, source, { kind: 'camera', paused })) return false;
-    this.facing = facing;
-    this.flip.attach(source);
-    return true;
+    return this.show(request, source, { kind: 'camera', paused }, () => {
+      this.facing = facing;
+      this.flip.attach(source, this.elements.focusFallback);
+      this.apply('opened');
+    });
   }
 
-  /** 지금 보이는 입력보다 나중에 요청한 입력만 보여 준다. 아니면 이 입력은 정리하고 false 를 돌려준다. */
-  private show(request: number, source: Source, input: InputState): boolean {
+  /**
+   * 새 입력을 화면에 올린다. 지금 보이는 입력보다 나중에 요청한 입력만 올리고, 아니면 이 입력은 정리하고 false 를 돌려준다.
+   * 올리면 settle(부른 쪽이 할 일: 상태 전이, 전환 버튼)을 하고, Camera 버튼과 키보드 초점을 정리한 뒤 마지막에 보이는 입력이 바뀌었다고 알린다.
+   * 지켜보는 쪽(도움말 창 띄우기 등)이 정리 중인 화면을 보지 않게 하기 위해서다. 새 입력을 올리는 경로는 모두 이 메서드를 거친다.
+   */
+  private show(
+    request: number,
+    source: Source,
+    input: InputState,
+    settle: () => void = () => undefined,
+  ): boolean {
     if (!this.order.claim(request)) {
       source.stop();
       return false;
     }
     this.player.play(source);
     this.dispatchEvent(new Event('replaced'));
-    this.setShown(input);
+    settle();
     const onCamera = input.kind === 'camera';
-    this.elements.cameraButton.hidden = onCamera;
+    const { cameraButton, focusFallback } = this.elements;
+    // 숨기면 초점을 잃으므로, 숨기기 전에 거기 있었는지 본다.
+    const focused = document.activeElement === cameraButton;
+    cameraButton.hidden = onCamera;
+    if (onCamera && focused) focusFallback.focus();
     if (!onCamera) {
       // 전환 버튼에 있던 키보드 초점은, 그 버튼이 다시 보이지 않으므로 방금 보인 Camera 버튼으로 옮긴다.
-      this.flip.leave(this.elements.cameraButton);
+      this.flip.leave(cameraButton);
     }
+    this.setShown(input);
     return true;
   }
~~~~

## `src/ui/order.test.ts`

~~~~diff
@@ -40,4 +40,11 @@ describe('입력 요청의 순서', () => {
     expect(order.replaced(first)).toBe(true);
     expect(order.replaced(second)).toBe(false);
   });
+
+  it('기다리던 카메라 요청을 버리면 그 결과는 대체된 것이다', () => {
+    const order = new RequestOrder();
+    const camera = order.nextCamera();
+    order.dropCamera();
+    expect(order.replaced(camera)).toBe(true);
+  });
 });
~~~~

## `src/ui/order.ts`

~~~~diff
@@ -21,6 +21,11 @@ export class RequestOrder {
     return this.camera;
   }
 
+  /** 기다리던 카메라 요청을 버린다. 그 결과는 열리면 정리하고, 실패해도 알리지 않는다. */
+  dropCamera(): void {
+    this.camera = 0;
+  }
+
   /** 뒤에 다른 카메라 요청이 있어 이 카메라 요청의 결과를 쓰지 않는지 */
   replaced(request: number): boolean {
     return request !== this.camera;
~~~~

## `src/ui/orientation.ts`

~~~~diff
@@ -15,6 +15,14 @@ export function screenOrientation(type: OrientationType): Orientation {
   return type.startsWith('portrait') ? 'portrait' : 'landscape';
 }
 
+/** 기기를 돌려 가로로 찍는 법을 알려 줄 상태인지. 터치 기기(폰, 태블릿)를 세로로 들고 있을 때다. */
+export function canTurnToLandscape(): boolean {
+  return (
+    matchMedia('(pointer: coarse)').matches &&
+    screenOrientation(screen.orientation.type) === 'portrait'
+  );
+}
+
 /**
  * 카메라 영상을 화면 방향의 비율로 잘라 쓰게 한다. 폰을 돌려 화면 방향이 바뀌면 다시 맞춘다.
  * 돌려받은 함수로 그만 따른다.
~~~~

## `src/ui/pacer.test.ts`

~~~~diff
@@ -0,0 +1,51 @@
+import { describe, expect, it } from 'vitest';
+import { FramePacer } from './pacer';
+
+/** 주사율 hz 인 화면에서 1초 동안, 초당 perSecond 번까지 하게 하면 몇 번 하는지 센다. */
+function drawsPerSecond(hz: number, perSecond = 30): number {
+  const interval = 1000 / hz;
+  const pacer = new FramePacer(0, perSecond);
+  let draws = 0;
+  for (let tick = 1; tick <= hz; tick += 1) {
+    if (pacer.tick(tick * interval)) draws += 1;
+  }
+  return draws;
+}
+
+describe('그리기 간격', () => {
+  it.each([60, 75, 90, 100, 120, 144])('%iHz 화면에서도 초당 30번 안팎으로 그린다', (hz) => {
+    expect(Math.abs(drawsPerSecond(hz) - 30)).toBeLessThanOrEqual(1);
+  });
+
+  it('30Hz보다 느린 화면에서는 갱신될 때마다 그린다', () => {
+    expect(drawsPerSecond(24)).toBe(24);
+  });
+
+  it('갱신 시각이 조금씩 흔들려도 60Hz 화면에서 초당 30번 안팎으로 그린다', () => {
+    const pacer = new FramePacer(0, 30);
+    let draws = 0;
+    for (let tick = 1; tick <= 60; tick += 1) {
+      const jitter = tick % 2 === 0 ? -0.5 : 0.5;
+      if (pacer.tick((tick * 1000) / 60 + jitter)) draws += 1;
+    }
+    expect(Math.abs(draws - 30)).toBeLessThanOrEqual(1);
+  });
+
+  it('오래 멈췄다 돌아오면 밀린 만큼 몰아서 그리지 않는다', () => {
+    const pacer = new FramePacer(0, 30);
+    const frame = 1000 / 60;
+    expect(pacer.tick(1000)).toBe(true);
+    expect(pacer.tick(1000 + frame)).toBe(false);
+    expect(pacer.tick(1000 + 2 * frame)).toBe(true);
+  });
+});
+
+describe('사람 인식 간격', () => {
+  it('초당 30장 영상에서는 한 장 건너 한 장, 초당 15번 찾는다', () => {
+    expect(drawsPerSecond(30, 15)).toBe(15);
+  });
+
+  it.each([50, 60])('초당 %i장 영상에서도 초당 15번 안팎으로 찾는다', (fps) => {
+    expect(Math.abs(drawsPerSecond(fps, 15) - 15)).toBeLessThanOrEqual(1);
+  });
+});
~~~~

## `src/ui/pacer.ts`

~~~~diff
@@ -0,0 +1,30 @@
+const MS_PER_SECOND = 1000;
+
+/** 갱신 시각이 조금씩 흔들려도, 두 번에 한 번이어야 할 때 두 번에 한 번은 하도록 두는 여유(ms) */
+const JITTER_MS = 1;
+
+/**
+ * 화면 갱신이나 영상 프레임이 올 때마다 이번에 할지 정한다. 초당 perSecond 번까지 한다.
+ * 넘친 시간을 다음으로 넘겨, 간격이 나누어떨어지지 않을 때(75Hz 화면, 25fps 영상)도 평균 perSecond 번에 가깝게 한다.
+ * 간격 하나 넘게 밀렸으면(다른 탭에 다녀옴, 메인 스레드가 막힘) 넘기지 않고 지금부터 다시 센다. 밀린 만큼 몰아서 하지 않는다.
+ */
+export class FramePacer {
+  /** 다음 간격을 재는 기준 시각(ms) */
+  private anchor: number;
+  private readonly interval: number;
+
+  constructor(now: number, perSecond: number) {
+    this.anchor = now;
+    this.interval = MS_PER_SECOND / perSecond;
+  }
+
+  /** now(ms)에 갱신됐다. 이번에 할지 돌려준다. */
+  tick(now: number): boolean {
+    const { interval } = this;
+    const elapsed = now - this.anchor;
+    if (elapsed < interval - JITTER_MS) return false;
+    const over = elapsed - interval;
+    this.anchor = over < interval ? now - Math.max(over, 0) : now;
+    return true;
+  }
+}
~~~~

## `src/ui/player.ts`

~~~~diff
@@ -4,7 +4,7 @@ import type { Source } from './source';
 
 /**
  * 지금 재생 중인 입력을 하나만 둔다. 바꿀 때 이전 입력을 멈추고, 모델을 새 입력의 모드로 맞추고,
- * 캔버스 비율을 새 입력에 맞춘다. 새 프레임마다 사람을 찾아 눈에 넘기고, 그릴 때도 이 입력을 쓴다.
+ * 캔버스의 비율과 픽셀 수를 새 입력에 맞춘다. 새 프레임마다 사람을 찾아 눈에 넘기고, 그릴 때도 이 입력을 쓴다.
  */
 export class Player {
   private current: Source | null = null;
@@ -20,17 +20,28 @@ export class Player {
       this.current?.refresh();
     };
     scene.addEventListener('regrid', refresh);
+    // 캔버스 크기가 바뀌면 그림이 지워진다. 다음 그리기를 기다리지 않고 바로 다시 그려, 빈 화면이 보이지 않게 한다.
+    scene.addEventListener('resized', () => {
+      scene.draw(0, this.current);
+    });
     models.addEventListener('ready', refresh);
   }
 
-  /** 지금 입력을 멈춘다. 다음 입력이 오기 전에 자원을 먼저 놓아야 할 때 쓴다. 그동안은 그리지 않는다. */
-  stop(): void {
-    this.current?.stop();
+  /**
+   * 지금 입력을 멈추고(카메라를 끌 때) 마지막 화면을 멈춘 채 둔다. 다음 입력이 올라올 때까지 눈은 움직이지 않고,
+   * 캔버스가 지워질 때('resized')만 멈춘 화면으로 다시 채운다.
+   */
+  freeze(): void {
+    if (this.current === null) return;
+    this.current.stop();
     this.current = null;
+    this.scene.hold();
   }
 
-  /** dt 초만큼 눈을 움직이고 지금 입력 위에 그린다. */
-  draw(dt: number): void {
+  /** now(ms) 시각에, dt 초만큼 눈을 움직이고 지금 입력 위에 그린다. 멈춘 동안은 그리지 않는다. */
+  draw(dt: number, now: number): void {
+    if (this.current === null) return;
+    this.current.advance(now);
     this.scene.draw(dt, this.current);
   }
 
@@ -39,25 +50,28 @@ export class Player {
     this.current = source;
     this.scene.restart();
     if (source.mode !== null) this.models.use(source.mode);
-    this.matchRatio(source);
+    this.fit(source);
     source.start({
       onFrame: () => {
         this.sense(source);
       },
       onResize: () => {
-        this.matchRatio(source);
+        this.fit(source);
       },
     });
   }
 
   private sense(source: Source): void {
-    const confidence = source.presence(this.scene.grid, this.models.current);
+    const { scene } = this;
+    if (scene.empty) return;
+    const confidence = source.presence(scene.grid, this.models.current);
     if (confidence !== null) this.scene.sense(confidence);
   }
 
-  /** 보이는 비율을 입력 비율에 맞춘다. 실제 크기는 CSS가 정한다. */
-  private matchRatio(source: Source): void {
+  /** 보이는 비율을 입력 비율에, 캔버스의 픽셀 수를 입력의 화소 크기에 맞춘다. 보이는 크기는 CSS가 정한다. */
+  private fit(source: Source): void {
     const { width, height } = source.frame;
     this.viewer.style.setProperty('--ratio', `${String(width)} / ${String(height)}`);
+    this.scene.setInput(source.frame);
   }
 }
~~~~

## `src/ui/record-button.ts`

~~~~diff
@@ -29,14 +29,14 @@ export interface RecordParts {
 
 /**
  * 녹화 버튼이 지켜보는 것. 새 입력이 올라오거나(inputs 'replaced'), 찍을 것이 없어지거나(inputs 'shown'),
- * 캔버스 크기가 바뀌기 직전(scene 'resizing') 녹화를 멈춘다.
+ * 보이는 크기나 캔버스의 픽셀 수가 바뀌어 캔버스를 다시 그리기 전(scene 'resizing') 녹화를 멈춘다.
  */
 export interface RecordWatch {
   readonly inputs: Inputs;
   readonly scene: Scene;
 }
 
-/** 찍을 것이 있다. 보이는 입력이 없거나 카메라가 멈춰 있으면 찍을 것이 없다. */
+/** 찍을 것이 있다. 보이는 입력이 없거나(카메라를 꺼 둔 동안 포함) 카메라가 멈춰 있으면 찍을 것이 없다. */
 export function canRecord(input: InputState | null): boolean {
   return input !== null && !(input.kind === 'camera' && input.paused);
 }
~~~~

## `src/ui/recording.test.ts`

~~~~diff
@@ -1,5 +1,5 @@
 import { describe, expect, it } from 'vitest';
-import { baseType, captureName, videoTypes } from './recording';
+import { baseType, bitrate, captureName, recordingSize, videoTypes } from './recording';
 
 describe('녹화 형식', () => {
   it('MP4를 먼저, WebM을 나중에 둔다', () => {
@@ -20,6 +20,42 @@ describe('녹화 형식', () => {
   });
 });
 
+describe('녹화 크기', () => {
+  const phone = { width: 1053, height: 1872 };
+
+  it('폰 카메라의 1080p 세로 영상은 그대로 찍는다', () => {
+    expect(recordingSize({ width: 1080, height: 1920 }, phone)).toEqual({
+      width: 1080,
+      height: 1920,
+    });
+  });
+
+  it('입력이 화면보다 작으면 화면 크기로 찍는다', () => {
+    expect(recordingSize({ width: 405, height: 720 }, phone)).toEqual({
+      width: 1054,
+      height: 1872,
+    });
+  });
+
+  it('긴 변이 1920px을 넘으면 비율대로 줄인다', () => {
+    expect(recordingSize({ width: 4032, height: 3024 }, phone)).toEqual({
+      width: 1920,
+      height: 1440,
+    });
+  });
+
+  it('입력과 화면이 모두 작으면 키우지 않고, 크기만 가까운 짝수로 맞춘다', () => {
+    expect(recordingSize({ width: 405, height: 720 }, { width: 351, height: 624 })).toEqual({
+      width: 406,
+      height: 720,
+    });
+  });
+
+  it('화질은 화소 수에 비례한다', () => {
+    expect(bitrate({ width: 1080, height: 1920 })).toBe(4 * bitrate({ width: 540, height: 960 }));
+  });
+});
+
 describe('저장할 파일 이름', () => {
   const at = new Date(2026, 11, 3, 9, 5, 7);
~~~~

## `src/ui/recording.ts`

~~~~diff
@@ -1,5 +1,33 @@
-/** 녹화하는 초당 프레임 수 */
-const FRAME_RATE = 30;
+import { FRAME_RATE } from './frame-rate';
+import type { PixelSize } from './stage';
+/**
+ * 녹화 영상의 긴 변 상한(px). 폰 카메라의 기본 녹화(1080p)와 같다.
+ * 큰 사진을 불러와도 녹화기가 감당할 수 있는 크기로 줄인다.
+ */
+const MAX_LONG_SIDE = 1920;
+/**
+ * 화소 하나가 한 프레임에 쓰는 비트 수. 1080p 30fps에서 약 12Mbps로, 폰 카메라 앱의 H.264 녹화와 비슷한 화질이다.
+ * 화질을 해상도에 맞추기 위해 영상 전체 크기가 아니라 화소당 양으로 정한다.
+ */
+const BITS_PER_PIXEL = 0.2;
+
+/**
+ * 녹화할 크기를 정한다. 입력의 화소 크기와 화면에 그리는 픽셀 수 중 큰 쪽을 쓴다.
+ * 입력이 작아도(예시 실루엣, 720p 웹캠) 눈은 화면만큼 선명하게 찍기 위해서다.
+ * 긴 변이 MAX_LONG_SIDE 를 넘으면 비율대로 줄이고, 영상 부호화기가 홀수 크기를 받지 못하는 경우가 있어 짝수로 맞춘다.
+ */
+export function recordingSize(input: PixelSize, screen: PixelSize): PixelSize {
+  const { width, height } =
+    input.width * input.height >= screen.width * screen.height ? input : screen;
+  const scale = Math.min(1, MAX_LONG_SIDE / Math.max(width, height));
+  const even = (value: number): number => Math.max(2, Math.round((value * scale) / 2) * 2);
+  return { width: even(width), height: even(height) };
+}
+
+/** 이 크기로 녹화할 때의 초당 비트 수 */
+export function bitrate({ width, height }: PixelSize): number {
+  return Math.round(width * height * FRAME_RATE * BITS_PER_PIXEL);
+}
 
 /**
  * 녹화 형식의 우선순위. MP4를 먼저 고른다. 갤러리 앱과 공유할 곳 대부분이 그대로 열 수 있기 때문이다.
@@ -51,24 +79,26 @@ export class Recording {
     });
   }
 
-  /** 녹화를 시작한다. 이 브라우저가 녹화하지 못하면 null. */
+  /** 캔버스를 그 픽셀 수의 크기와 화질로 녹화한다. 이 브라우저가 녹화하지 못하면 null. */
   static start(canvas: HTMLCanvasElement): Recording | null {
     if (!('MediaRecorder' in window)) return null;
-    const stream = canvas.captureStream(FRAME_RATE);
+    const videoBitsPerSecond = bitrate({ width: canvas.width, height: canvas.height });
+    // 장수를 정하지 않아, 화면을 그릴 때마다 한 장씩 담는다. 따로 정하면 그리기와 맞지 않는 시계로 담아 장이 빠진다.
+    const stream = canvas.captureStream();
     // 형식을 지원한다고 해도 만들거나 시작하다 실패하는 브라우저가 있어, 실패하면 다음 형식으로 넘어간다.
     for (const type of videoTypes((candidate) => MediaRecorder.isTypeSupported(candidate))) {
-      const recording = Recording.open(stream, type);
+      const recording = Recording.open(stream, { mimeType: type, videoBitsPerSecond });
       if (recording !== null) return recording;
     }
     for (const track of stream.getTracks()) track.stop();
     return null;
   }
 
   /** 이 형식으로 녹화를 시작한다. 브라우저가 거부하면(DOMException) null. 그 밖의 예외는 코드 결함이므로 그대로 던진다. */
-  private static open(stream: MediaStream, type: string): Recording | null {
+  private static open(stream: MediaStream, options: MediaRecorderOptions): Recording | null {
     try {
       // 녹화기의 이벤트를 받을 준비를 마친 뒤에 시작한다.
-      const recording = new Recording(new MediaRecorder(stream, { mimeType: type }), stream);
+      const recording = new Recording(new MediaRecorder(stream, options), stream);
       recording.recorder.start();
       return recording;
     } catch (error) {
~~~~

## `src/ui/renderer.ts`

~~~~diff
@@ -10,7 +10,7 @@ const FLAKE_RANGE = 1.8;
 /** 쌓인 눈의 투명도 단계 수 */
 const ALPHA_LEVELS = 10;
 /** 눈송이 진하기의 기본값(0~1) */
-export const DEFAULT_FLAKE_OPACITY = 0.9;
+export const DEFAULT_FLAKE_OPACITY = 0.8;
 
 /** 한 프레임을 그린다. mirrored 면 거울처럼 좌우를 뒤집는다. */
 export function drawScene(
~~~~

## `src/ui/rotate-tip.test.ts`

~~~~diff
@@ -0,0 +1,14 @@
+import { describe, expect, it } from 'vitest';
+import { chainRotateTip, ROTATE_TEXT } from './rotate-tip';
+
+describe('회전 안내', () => {
+  it('처음 뜬 안내 뒤에 한 번만 잇고, 돌려 찍을 수 있는지는 띄울 차례에 본다', () => {
+    const hints = new EventTarget();
+    const queued: { text: string; when: () => boolean }[] = [];
+    const canRotate = (): boolean => true;
+    chainRotateTip(hints, { queue: (text, _ms, when) => queued.push({ text, when }) }, canRotate);
+    hints.dispatchEvent(new Event('hint'));
+    hints.dispatchEvent(new Event('hint'));
+    expect(queued).toEqual([{ text: ROTATE_TEXT, when: canRotate }]);
+  });
+});
~~~~

## `src/ui/rotate-tip.ts`

~~~~diff
@@ -0,0 +1,23 @@
+import type { Toast } from './toast';
+
+/** 처음 온 기기에 "움직여 보세요" 다음에 띄우는 회전 안내 */
+export const ROTATE_TEXT = '화면 자동 회전을 켜고 기기를 돌리면 가로로도 찍을 수 있어요.';
+const ROTATE_MS = 6000;
+
+/**
+ * 처음 온 기기에서 부른다. 안내 토스트("움직여 보세요")가 처음 뜨면, 그 안내가 끝까지 뜬 뒤 회전 안내를 한 번 잇는다.
+ * 돌려 찍을 수 있는 상태(canRotate)인지는 이어서 띄울 차례가 왔을 때 본다. 그 사이 기기를 돌렸을 수 있기 때문이다.
+ */
+export function chainRotateTip(
+  hints: EventTarget,
+  toast: Pick<Toast, 'queue'>,
+  canRotate: () => boolean,
+): void {
+  hints.addEventListener(
+    'hint',
+    () => {
+      toast.queue(ROTATE_TEXT, ROTATE_MS, canRotate);
+    },
+    { once: true },
+  );
+}
~~~~

## `src/ui/scene.ts`

~~~~diff
@@ -1,20 +1,33 @@
 import { SnowWorld, type SnowSettings } from '../domain/world';
 import { DEFAULT_FLAKE_OPACITY, drawScene } from './renderer';
 import { sameGrid, type Grid } from '../domain/grid';
+import { followScreen, MIN_CELL, type ScreenDefaults } from './defaults';
+import { recordingSize } from './recording';
 import type { Source } from './source';
-import { DEFAULT_CELL, fitStage, type Stage } from './stage';
+import { fitStage, type PixelSize, type Stage } from './stage';
 
 /**
  * 입력 영상 위의 눈.
- * 크기의 기준은 캔버스가 화면에 보이는 크기 하나다. 그 크기가 바뀌면 resize 로 다시 맞춘다.
- * 격자가 새로 만들어지면 'regrid', 캔버스의 픽셀 크기를 바꾸기 직전에 'resizing' 이벤트를 보낸다.
+ * 눈과 격자의 기준은 캔버스가 화면에 보이는 크기 하나다. 그 크기가 바뀌면 resize 로 다시 맞춘다.
+ * 캔버스의 픽셀 수는 늘 녹화할 크기(recordingSize)다. 녹화를 시작하고 멈출 때 크기를 바꾸지 않으므로,
+ * 그림이 지워지지 않고 녹화 첫 장부터 같은 크기다. 픽셀 수는 보이는 크기, 화면 배율, 입력의 화소 크기가 바뀔 때만 바뀐다.
+ * 격자가 새로 만들어지면 'regrid', 고르지 않은 블록 크기나 눈 양의 기본값이 바뀌면 'defaultschange', 보이는 크기나 화면 배율이나 캔버스의 픽셀 수가 바뀌면 캔버스를 바꾸기 직전에 'resizing',
+ * 캔버스의 픽셀 수를 바꿔 그림이 지워진 직후에 'resized' 이벤트를 보낸다.
+ * 카메라를 끄면(hold) 마지막 화면을 떠 두고, 다음 입력이 올라오기 전에 캔버스가 지워지면 그것으로 다시 채운다.
  */
 export class Scene extends EventTarget {
-  private stage: Stage = fitStage(1, 1, DEFAULT_CELL);
+  /** 보이는 크기를 받기 전의 자리 표시. 처음 resize 에서 화면에 맞춘다. */
+  private stage: Stage = fitStage(1, 1, MIN_CELL);
   private world = new SnowWorld(this.stage.grid);
   private pixelRatio = 1;
+  /** 지금 입력의 화소 크기. 입력이 아직 크기를 모르면 0이다. */
+  private input: PixelSize = { width: 0, height: 0 };
+  /** 카메라를 끄며 떠 둔 마지막 화면. 다음 입력이 올라오면(restart) 놓는다. */
+  private still: HTMLCanvasElement | null = null;
+  /** 사용자가 슬라이더로 직접 고른 값. 고르기 전까지는 화면에 맞춘 기본값(defaults.ts)을 따른다. */
+  private readonly chosen = { cell: false, density: false };
   /** 눈송이 진하기(0~1). 그리기에만 쓰는 값이라 눈 설정과 따로 둔다. */
-  flakeOpacity = DEFAULT_FLAKE_OPACITY;
+  private opacity = DEFAULT_FLAKE_OPACITY;
 
   constructor(
     private readonly canvas: HTMLCanvasElement,
@@ -23,16 +36,21 @@ export class Scene extends EventTarget {
     super();
   }
 
-  /** 다른 장면이 되었다. 쌓인 눈을 지우고 새로 시작한다. */
+  /** 다른 장면이 되었다. 쌓인 눈을 지우고 새로 시작한다. 떠 둔 마지막 화면은 놓는다. */
   restart(): void {
+    this.still = null;
     this.world = new SnowWorld(this.stage.grid, Math.random, this.world.settings);
   }
 
-  /** 슬라이더가 바꾸는 눈 설정 */
-  get settings(): SnowSettings {
+  /** 슬라이더가 바꾸는 눈 설정. 바꾸는 것은 아래 setter 로만 한다(눈 양은 직접 고른 것을 기록해야 하므로). */
+  get settings(): Readonly<SnowSettings> {
     return this.world.settings;
   }
 
+  get flakeOpacity(): number {
+    return this.opacity;
+  }
+
   get grid(): Grid {
     return this.stage.grid;
   }
@@ -41,47 +59,129 @@ export class Scene extends EventTarget {
     return this.stage.cell;
   }
 
-  /** 캔버스가 화면에 보이는 크기(CSS px)와 화면 배율에 맞춘다. 선명하게 그리려고 실제 픽셀 수로 잡는다. */
-  resize(width: number, height: number, pixelRatio: number): void {
-    const { canvas } = this;
-    const pixelWidth = Math.round(width * pixelRatio);
-    const pixelHeight = Math.round(height * pixelRatio);
-    if (pixelWidth !== canvas.width || pixelHeight !== canvas.height) {
-      this.dispatchEvent(new Event('resizing'));
-    }
-    canvas.width = pixelWidth;
-    canvas.height = pixelHeight;
+  /**
+   * 캔버스가 화면에 보이는 크기(CSS px)와 화면 배율에 맞춘다.
+   * 고르지 않은 블록 크기와 눈 양은 defaults(화면에 맞춘 기본값)로 바꾸고, 바뀌면 'defaultschange' 를 보낸다.
+   */
+  resize(width: number, height: number, pixelRatio: number, defaults: ScreenDefaults): void {
+    const { stage, settings, chosen } = this;
+    const reshaped =
+      width !== stage.width || height !== stage.height || pixelRatio !== this.pixelRatio;
+    const { cell, density } = followScreen(
+      chosen,
+      { cell: stage.cell, density: settings.density },
+      defaults,
+    );
+    const defaultsChanged = cell !== stage.cell || density !== settings.density;
     this.pixelRatio = pixelRatio;
-    this.layout(fitStage(width, height, this.stage.cell));
+    this.world.settings.density = density;
+    this.layout(fitStage(width, height, cell));
+    this.fitCanvas(reshaped);
+    if (defaultsChanged) this.dispatchEvent(new Event('defaultschange'));
+  }
+
+  /** 지금 입력의 화소 크기에 맞춘다. 입력이 바뀌거나 입력의 크기가 바뀌면 부른다. */
+  setInput({ width, height }: PixelSize): void {
+    this.input = { width, height };
+    this.fitCanvas(false);
   }
 
-  /** 블록 크기(CSS px)를 바꾼다. */
+  /** 사용자가 고른 블록 크기(CSS px). 이후로는 화면이 바뀌어도 이 값을 지킨다. */
   setCell(cell: number): void {
+    this.chosen.cell = true;
     this.layout(fitStage(this.stage.width, this.stage.height, cell));
   }
 
+  /** 사용자가 고른 눈 양. 이후로는 화면이 바뀌어도 이 값을 지킨다. */
+  setDensity(density: number): void {
+    this.chosen.density = true;
+    this.world.settings.density = density;
+  }
+
+  setStickiness(stickiness: number): void {
+    this.world.settings.stickiness = stickiness;
+  }
+
+  setMeltRate(meltRate: number): void {
+    this.world.settings.meltRate = meltRate;
+  }
+
+  setFlakeOpacity(opacity: number): void {
+    this.opacity = opacity;
+  }
+
+  /** 보이는 크기가 0이다(창이 아주 낮을 때). 그동안은 그릴 곳도, 사람을 찾을 격자도 없다. */
+  get empty(): boolean {
+    return this.stage.width === 0 || this.stage.height === 0;
+  }
+
   shake(): void {
     this.world.shake();
   }
 
+  /** 지금 화면을 마지막 화면으로 떠 둔다. 입력이 없는 동안 캔버스가 지워지면 이것으로 다시 채운다. */
+  hold(): void {
+    const { canvas } = this;
+    const still = document.createElement('canvas');
+    still.width = canvas.width;
+    still.height = canvas.height;
+    still.getContext('2d')?.drawImage(canvas, 0, 0);
+    this.still = still;
+  }
+
   /** 칸마다 사람일 신뢰도를 눈에 반영한다. */
   sense(confidence: ArrayLike<number>): void {
     this.world.sense(confidence);
   }
 
-  /** dt 초만큼 눈을 움직이고 source 위에 그린다. 입력이 없으면 그리지 않는다. */
+  /**
+   * dt 초만큼 눈을 움직이고 source 위에 그린다. 보이는 크기가 0이면 그리지 않는다.
+   * 입력이 없으면 떠 둔 마지막 화면을 캔버스 크기에 맞춰 그린다. 눈은 움직이지 않는다.
+   */
   draw(dt: number, source: Source | null): void {
-    if (source === null) return;
+    const { canvas, stage } = this;
+    if (this.empty) return;
+    if (source === null) {
+      this.drawStill();
+      return;
+    }
     this.world.step(dt);
-    const ratio = this.pixelRatio;
-    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
+    // 보이는 크기(CSS px)로 그린 것을 캔버스의 픽셀 수에 맞춰 늘린다.
+    this.context.setTransform(canvas.width / stage.width, 0, 0, canvas.height / stage.height, 0, 0);
     drawScene(this.context, source.frame, this.world, {
       stage: this.stage,
       mirrored: source.mirrored,
-      flakeOpacity: this.flakeOpacity,
+      flakeOpacity: this.opacity,
     });
   }
 
+  private drawStill(): void {
+    const { canvas, context, still } = this;
+    if (still === null) return;
+    context.setTransform(1, 0, 0, 1, 0, 0);
+    context.drawImage(still, 0, 0, canvas.width, canvas.height);
+  }
+
+  /**
+   * 캔버스의 픽셀 수를 녹화할 크기로 맞춘다. 크기를 넣으면 캔버스가 지워지므로, 바뀔 때만 넣는다.
+   * 보이는 크기나 화면 배율이 바뀌었거나(reshaped) 픽셀 수가 바뀌면 그 전에 'resizing' 을 보낸다.
+   */
+  private fitCanvas(reshaped: boolean): void {
+    const { canvas, stage, pixelRatio } = this;
+    const screen = {
+      width: Math.round(stage.width * pixelRatio),
+      height: Math.round(stage.height * pixelRatio),
+    };
+    const { width, height } = recordingSize(this.input, screen);
+    const resized = width !== canvas.width || height !== canvas.height;
+    if (!reshaped && !resized) return;
+    this.dispatchEvent(new Event('resizing'));
+    if (!resized) return;
+    canvas.width = width;
+    canvas.height = height;
+    this.dispatchEvent(new Event('resized'));
+  }
+
   /** 격자 크기가 바뀔 때만 눈을 새로 시작한다. 설정은 이어받는다. */
   private layout(next: Stage): void {
     const { grid } = this.stage;
~~~~

## `src/ui/screen.ts`

~~~~diff
@@ -1,16 +1,24 @@
+import { FramePacer } from './pacer';
+import { FRAME_RATE } from './frame-rate';
+import { screenDefaults } from './defaults';
 import type { Scene } from './scene';
 
 /** 한 프레임에 흘려보낼 시간의 상한(초). 다른 탭에 다녀온 사이의 시간은 건너뛴다. */
 const MAX_FRAME_SECONDS = 0.25;
 const MS_PER_SECOND = 1000;
 
-/** 화면을 그릴 때마다 frame(dt)를 부른다. */
-export function animate(frame: (dt: number) => void): void {
-  let last = performance.now();
+/**
+ * 화면이 갱신될 때, 초당 FRAME_RATE 번까지 frame(dt, now)를 부른다. dt 는 앞 그리기에서 지난 초다.
+ * 카메라와 녹화가 초당 FRAME_RATE 장이라 더 자주 그려도 영상에 담기지 않으므로, 주사율이 높은 화면(120Hz)에서 그리기를 줄여 발열을 줄인다.
+ */
+export function animate(frame: (dt: number, now: number) => void): void {
+  let drawn = performance.now();
+  const pacer = new FramePacer(drawn, FRAME_RATE);
   const tick = (now: number): void => {
-    frame(Math.min((now - last) / MS_PER_SECOND, MAX_FRAME_SECONDS));
-    last = now;
     requestAnimationFrame(tick);
+    if (!pacer.tick(now)) return;
+    frame(Math.min((now - drawn) / MS_PER_SECOND, MAX_FRAME_SECONDS), now);
+    drawn = now;
   };
   requestAnimationFrame(tick);
 }
@@ -28,13 +36,21 @@ function watchPixelRatio(onChange: () => void): void {
   );
 }
 
+/** 화면 배치가 넓은 화면(촬영 화면 옆에 슬라이더 열)인지. 배치는 style.css 가 정하고 --layout 으로 알린다. */
+function wideLayout(): boolean {
+  return getComputedStyle(document.documentElement).getPropertyValue('--layout').trim() === 'wide';
+}
+
 /**
- * 캔버스가 화면에 보이는 크기가 바뀔 때(회전, 창 크기, 입력 비율) 장면을 다시 맞춘다.
- * 보이는 크기는 CSS가 입력 비율로 정한다.
+ * 캔버스가 화면에 보이는 크기가 바뀔 때(회전, 창 크기, 입력 비율) 장면을 다시 맞추고, 그 화면에 맞춘 기본값을 넘긴다.
+ * 보이는 크기는 CSS가 입력 비율로 정한다. 화면 배치가 바뀌면 캔버스 크기도 바뀌므로 그때 배치도 다시 읽는다.
  */
 export function fitToScreen(canvas: HTMLCanvasElement, scene: Scene): void {
   const fit = (): void => {
-    scene.resize(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio);
+    const width = canvas.clientWidth;
+    const height = canvas.clientHeight;
+    const defaults = screenDefaults({ width, height, wide: wideLayout() });
+    scene.resize(width, height, window.devicePixelRatio, defaults);
   };
   new ResizeObserver(fit).observe(canvas);
   watchPixelRatio(fit);
~~~~

## `src/ui/source.ts`

~~~~diff
@@ -20,6 +20,8 @@ export interface Source {
   readonly mode: SegmenterMode | null;
   /** 새 프레임이 생길 때와 크기가 바뀔 때 알린다. */
   start(handlers: SourceHandlers): void;
+  /** 화면을 그리기 직전에 부른다. 스스로 움직이는 입력(예시 실루엣)은 여기서 now(ms) 시각의 그림을 만든다. */
+  advance(now: number): void;
   /** 격자나 모델이 바뀌었다. 저절로 새 프레임이 오지 않는 입력은 지금 그림으로 onFrame 을 다시 알린다. */
   refresh(): void;
   /** 지금 그림의 칸마다 사람일 신뢰도(0~1). 알 수 없으면 null. 돌려준 배열은 다음 호출에서 덮어쓸 수 있다. */
~~~~

## `src/ui/stage.ts`

~~~~diff
@@ -1,7 +1,10 @@
 import type { Grid } from '../domain/grid';
 
-/** 블록 한 칸의 기본 크기(CSS px) */
-export const DEFAULT_CELL = 8;
+/** 화소 수(px) */
+export interface PixelSize {
+  readonly width: number;
+  readonly height: number;
+}
 
 /** 화면에 보이는 캔버스 크기(CSS px)와, 그 위에 눈이 쌓이는 격자 */
 export interface Stage {
~~~~

## `src/ui/status.test.ts`

~~~~diff
@@ -4,6 +4,7 @@ import {
   awaitsHint,
   describe as describeView,
   failureText,
+  StatusBoard,
   type InputState,
   type ModelState,
 } from './status';
@@ -90,6 +91,18 @@ group('상태 문구', () => {
   it('모두 준비되면 아무것도 보여 주지 않는다', () => {
     expect(describe({ kind: 'camera', paused: false }, { kind: 'ready' }, false)).toBeNull();
   });
+
+  it('조작이 없어 카메라를 끈 동안은 이유와 다시 켜는 방법을 알린다', () => {
+    const view = {
+      input: null,
+      model: { kind: 'ready' },
+      asking: false,
+      note: { kind: 'rest' },
+    } as const;
+    expect(describeView(view)?.text).toBe(
+      '2분 동안 조작이 없어 카메라를 껐어요. 화면이나 키를 누르면 다시 켜져요.',
+    );
+  });
 });
 
 group('힌트', () => {
@@ -122,3 +135,41 @@ group('카메라를 못 쓴 이유', () => {
     );
   });
 });
+
+/** 상태 줄 요소와, 띄운 안내를 기록하는 토스트 */
+function board(): { board: StatusBoard; shown: string[]; toast: { showing: boolean } } {
+  const shown: string[] = [];
+  const toast = {
+    showing: false,
+    show: (text: string) => {
+      shown.push(text);
+      toast.showing = true;
+      return () => undefined;
+    },
+  };
+  const elements = {
+    line: { toggleAttribute: () => true },
+    text: { textContent: '' },
+    retry: { hidden: false },
+  };
+  return { board: new StatusBoard(elements, toast), shown, toast };
+}
+
+group('힌트를 미룰 때', () => {
+  it('미루는 동안에는 띄울 때가 되어도 기다렸다가, 그만 미루면 띄운다', () => {
+    const { board: b, shown, toast } = board();
+    let hints = 0;
+    b.addEventListener('hint', () => {
+      // 'hint' 를 받는 쪽(회전 안내)이 떠 있는 안내 뒤에 이을 수 있게, 안내를 띄운 다음에 보낸다.
+      expect(toast.showing).toBe(true);
+      hints += 1;
+    });
+    b.holdHints(true);
+    b.setInput({ kind: 'camera', paused: false });
+    b.setModel({ kind: 'ready' });
+    expect(shown).toEqual([]);
+    b.holdHints(false);
+    expect(shown).toEqual(['움직여 보세요. 쌓인 눈이 떨어져요.']);
+    expect(hints).toBe(1);
+  });
+});
~~~~

## `src/ui/status.ts`

~~~~diff
@@ -1,3 +1,4 @@
+import { IDLE_MS } from './idle';
 import { ASKING_TEXT } from './messages';
 import type { CameraFailure } from './camera';
 import type { Toast } from './toast';
@@ -19,11 +20,12 @@ export type ModelState =
   | { readonly kind: 'loading' | 'slow' | 'switching' | 'ready' | 'switch-failed' }
   | { readonly kind: 'failed'; readonly offline: boolean };
 
-/** 보던 입력은 그대로인 채 상태 줄에 남겨 두는 안내. 영상·사진을 보다 카메라를 열지 못한 이유다. */
-export interface Note {
-  readonly kind: 'camera-failed';
-  readonly reason: CameraFailure;
-}
+/**
+ * 보이는 입력과 따로 상태 줄에 남겨 두는 안내. 다음 입력이 올라오거나 카메라를 다시 열 때 지운다.
+ * camera-failed 는 영상·사진을 보다 카메라를 열지 못한 이유, rest 는 조작이 오래 없어 카메라를 끈 것이다.
+ */
+export type Note =
+  { readonly kind: 'camera-failed'; readonly reason: CameraFailure } | { readonly kind: 'rest' };
 
 /** 상태 문구를 정하는 데 드는 것 */
 export interface StatusView {
@@ -43,6 +45,8 @@ export interface StatusMessage {
 const HINT_MS = 6000;
 const HINT_TEXT = '움직여 보세요. 쌓인 눈이 떨어져요.';
 const PAUSED_TEXT = '카메라가 잠시 멈췄어요. 다시 이어지면 계속돼요.';
+const MS_PER_MINUTE = 60_000;
+const REST_TEXT = `${String(IDLE_MS / MS_PER_MINUTE)}분 동안 조작이 없어 카메라를 껐어요. 화면이나 키를 누르면 다시 켜져요.`;
 
 /** 카메라를 못 쓴 이유와, 사용자가 풀 수 있으면 그 방법 */
 const FAILURE_TEXT: Record<CameraFailure, { readonly reason: string; readonly fix?: string }> = {
@@ -106,10 +110,19 @@ export function describe({ input, model, asking, note }: StatusView): StatusMess
   if (asking) return { text: ASKING_TEXT, retry: false };
   // 다시 시도해야 하는 모델 실패는 남겨 둔 안내보다 먼저 보여 준다.
   if (input?.kind !== 'demo' && needsRetry(model)) return describeModel(model);
-  if (note !== null) return { text: failureText(note.reason, false), retry: false };
+  if (note !== null) return describeNote(note);
   return input === null ? null : describeInput(input, model);
 }
 
+function describeNote(note: Note): StatusMessage {
+  switch (note.kind) {
+    case 'camera-failed':
+      return { text: failureText(note.reason, false), retry: false };
+    case 'rest':
+      return { text: REST_TEXT, retry: false };
+  }
+}
+
 function describeInput(input: InputState, model: ModelState): StatusMessage | null {
   switch (input.kind) {
     case 'demo':
@@ -131,28 +144,40 @@ export function awaitsHint(waiting: boolean, from: InputState | null, to: InputS
 }
 
 export interface StatusElements {
-  /** 상태 줄 전체. 보여 줄 문구가 없으면 숨긴다. */
-  readonly line: HTMLElement;
-  readonly text: HTMLElement;
+  /** 상태 줄 전체. 보여 줄 문구가 없으면 data-empty 를 단다(자리만 비우고 안내 영역은 남긴다. style.css 참고). */
+  readonly line: Pick<HTMLElement, 'toggleAttribute'>;
+  readonly text: Pick<HTMLElement, 'textContent'>;
   /** 누르면 할 일은 만든 쪽이 정한다. 여기서는 보일지만 정한다. */
-  readonly retry: HTMLButtonElement;
+  readonly retry: Pick<HTMLElement, 'hidden'>;
 }
 
-/** 화면의 상태 문구와 힌트. 입력과 모델은 상태만 알리고, 무엇을 보여 줄지는 여기서 정한다. */
-export class StatusBoard {
+/**
+ * 화면의 상태 문구와 힌트. 입력과 모델은 상태만 알리고, 무엇을 보여 줄지는 여기서 정한다.
+ * 힌트를 띄우면 'hint' 이벤트를 보낸다. 힌트를 미루는 동안(holdHints)은 띄울 때가 되어도 기다린다.
+ */
+export class StatusBoard extends EventTarget {
   private input: InputState | null = null;
   private model: ModelState = { kind: 'loading' };
   private asking = false;
   private note: Note | null = null;
   private waitingHint = false;
+  private hintsHeld = false;
   private closeHint: () => void = () => undefined;
 
   constructor(
     private readonly elements: StatusElements,
-    private readonly toast: Toast,
-  ) {}
+    private readonly toast: Pick<Toast, 'showing' | 'show'>,
+  ) {
+    super();
+  }
+
+  /** 힌트를 미룰지. 도움말 창처럼 화면을 가리는 것이 떠 있는 동안 미룬다. 그만 미루면 기다리던 힌트를 띄운다. */
+  holdHints(held: boolean): void {
+    this.hintsHeld = held;
+    this.render();
+  }
 
-  /** 지금 보이는 입력. null 이면 보이는 입력이 없다(카메라를 바꾸느라 잠시 끈 동안). */
+  /** 지금 보이는 입력. null 이면 보이는 입력이 없다(카메라를 끄고 마지막 화면을 멈춰 둔 동안이나, 다시 여는 동안). */
   setInput(input: InputState | null): void {
     this.waitingHint = input !== null && awaitsHint(this.waitingHint, this.input, input);
     if (input?.kind !== 'camera') this.closeHint();
@@ -180,15 +205,18 @@ export class StatusBoard {
   }
 
   private render(): void {
-    if (this.waitingHint && this.model.kind === 'ready') {
+    if (this.waitingHint && !this.hintsHeld && this.model.kind === 'ready') {
       this.waitingHint = false;
       // 다른 안내(전환 실패 등)가 떠 있으면 그것을 덮지 않고 힌트는 건너뛴다.
-      if (!this.toast.showing) this.closeHint = this.toast.show(HINT_TEXT, HINT_MS);
+      if (!this.toast.showing) {
+        this.closeHint = this.toast.show(HINT_TEXT, HINT_MS);
+        this.dispatchEvent(new Event('hint'));
+      }
     }
     const { input, model, asking, note } = this;
     const message = describe({ input, model, asking, note });
     const { line, text, retry } = this.elements;
-    line.hidden = message === null;
+    line.toggleAttribute('data-empty', message === null);
     text.textContent = message?.text ?? '';
     retry.hidden = message?.retry !== true;
   }
~~~~

## `src/ui/style.css`

~~~~diff
@@ -1,25 +1,62 @@
 @import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
 
+/*
+ * 화면 배치의 경계. 미디어 쿼리는 경계값을 직접 쓰지 않고 이 이름으로만 쓴다. 빌드 때 Lightning CSS 가 풀어 쓴다.
+ * 높이 600px 이하의 가로 화면은 가로로 든 폰으로 본다.
+ */
+@custom-media --tablet-up (width >= 768px);
+/* 가로로 든 폰처럼 높이가 낮은 화면. 촬영 화면 옆에 상태 줄과 버튼을 두고 슬라이더는 아래에 둔다. */
+@custom-media --short-landscape (orientation: landscape) and (height <= 600px);
+/* 넓은 화면(가로로 둔 데스크톱·태블릿)과 세로로 든 태블릿. 촬영 화면 옆 열에 상태 줄, 버튼, 슬라이더를 모두 둔다. */
+@custom-media --wide (orientation: landscape) and (width >= 1024px) and (height > 600px),
+  (orientation: portrait) and (width >= 768px);
+/* 도움말 창을 가운데 띄우는 화면(태블릿, 데스크톱). 높이가 낮은 화면은 폰으로 보고 아래에서 올린다. */
+@custom-media --centered-sheet (width >= 768px) and (height > 600px);
+
 :root {
   --ink: #000;
   --paper: #fff;
   --muted: #f0f0f0;
   --line: #d9d9d9;
+  /* 슬라이더의 빈 트랙. 범위를 보여 주는 유일한 표시라 흰 바탕과 3:1 이상 대비를 둔다. */
+  --track: #949494;
   --record: #cc2f35;
-  /* 눈을 나타내는 하늘색. 눈 털기 아이콘에만 쓴다. */
+  /* 눈을 나타내는 하늘색. 눈 털기 아이콘과 탭 아이콘에만 쓴다. 바꾸면 public/favicon.svg 와 public/apple-touch-icon.png 도 함께 바꾼다. */
   --snow-blue: #3a8fd4;
-  /* 화면, 버튼, 슬라이더 사이의 간격. 세 덩어리가 같은 간격으로 떨어져 보이게 한 값만 쓴다. */
-  --space: 24px;
+  /*
+   * 간격은 세 단계만 쓴다. 큰 덩어리(제목, 화면, 버튼 줄, 슬라이더) 사이는 l,
+   * 덩어리 안의 묶음(원형 버튼끼리, 슬라이더끼리) 사이는 m, 붙어 있는 것(버튼끼리, 글과 버튼) 사이는 s.
+   */
+  --space-l: 24px;
+  --space-m: 16px;
+  --space-s: 8px;
   /*
    * 캔버스가 차지할 수 있는 최대 높이. 아래 도구 줄이 한 화면에 함께 보이게 남긴다.
    * 주소창이 접혔다 펴져도 변하지 않는 svh 를 쓴다. 높이가 바뀌면 격자가 다시 만들어져 쌓인 눈이 지워지기 때문이다.
    */
   --stage-max-height: calc(100svh - 220px);
+  /* 제목 줄의 높이. 제목과 원형 버튼 중 큰 쪽이 정한다. */
+  --header-height: max(var(--round-size), calc(var(--title-size) * var(--title-line-height)));
+  /* 촬영 화면 옆에 열을 두는 배치에서 촬영 화면이 차지할 수 있는 최대 높이. 제목 줄 아래를 다 쓴다. */
+  --beside-stage-max-height: calc(
+    100svh - 2 * var(--page-padding) - var(--header-height) - var(--space-l)
+  );
   --page-padding: clamp(16px, 3vw, 32px);
+  /* 슬라이더 손잡이의 지름과 트랙의 두께 */
+  --thumb-size: 16px;
+  --track-size: 4px;
   /* 도움말 버튼처럼 작은 원형 버튼의 지름 */
   --round-size: 32px;
   --page-max-width: 1200px;
-  --title-size: clamp(32px, 6vw, 64px);
+  /* 화면 배치. screen.ts 가 읽어 기본값(눈 양)을 정한다. 넓은 화면 배치에서는 wide 다. */
+  --layout: narrow;
+  /* 촬영 화면 오른쪽에 두는 열의 최소 너비. 넓은 화면(상태 줄, 버튼, 슬라이더)의 값이다. */
+  --side-width: 300px;
+  /* 폰에서도 제목이 작아 보이지 않게 최소 크기를 둔다. 가장 좁은 폰(320px)에서도 원형 버튼 두 개와 한 줄에 들어가는 크기다. */
+  --title-size: clamp(36px, 12vw, 64px);
+  /* 영어 이름 아래의 작은 한국어(버튼, 슬라이더) */
+  --sub-size: 12px;
+  --sub-opacity: 0.6;
   --title-line-height: 0.95;
 
   color: var(--ink);
@@ -34,10 +71,10 @@ body {
 
 .page {
   display: grid;
-  gap: var(--space);
+  gap: var(--space-l);
   max-width: var(--page-max-width);
   margin: 0 auto;
-  padding: var(--page-padding);
+  padding: var(--page-padding) var(--page-padding) var(--space-l);
 }
 
 header {
@@ -62,6 +99,7 @@ h1 {
   --ratio: 16 / 9;
 
   position: relative;
+  /* 보통은 폭을 다 채운다. 키가 작은 폰처럼 높이에 맞춰 폭보다 좁아지면 가운데에 두어 양옆을 같게 비운다. */
   justify-self: center;
   width: min(100%, calc(var(--stage-max-height) * var(--ratio)));
   aspect-ratio: var(--ratio);
@@ -203,7 +241,7 @@ h1 {
   box-shadow: 0 0 0 5px var(--ink);
 }
 
-@media (min-width: 768px) {
+@media (--tablet-up) {
   .record {
     bottom: 16px;
     min-width: 52px;
@@ -217,7 +255,7 @@ h1 {
   }
 }
 
-/* 녹화한 영상을 띄우는 모달 창. 아래에 저장과 닫기를 둔다. */
+/* 녹화한 영상을 띄우는 모달 창. 아래에 저장과 닫기를 두고, 영상은 버튼 줄을 뺀 나머지 높이에 맞춘다. */
 .capture-sheet {
   width: min(92vw, 960px);
   max-height: 92dvh;
@@ -230,25 +268,30 @@ h1 {
 
 .capture-sheet[open] {
   display: grid;
+  grid-template-rows: minmax(0, 1fr) auto;
   gap: 12px;
 }
 
+.capture-preview {
+  min-height: 0;
+}
+
 .capture-sheet::backdrop {
   background: rgb(0 0 0 / 60%);
 }
 
 .capture-preview video {
   display: block;
   width: 100%;
-  max-height: calc(92dvh - 100px);
+  height: 100%;
   object-fit: contain;
 }
 
 .capture-actions {
   display: flex;
   flex-wrap: wrap;
   justify-content: center;
-  gap: 8px;
+  gap: var(--space-s);
 }
 
 /*
@@ -265,9 +308,15 @@ h1 {
   }
 }
 
-/* 어두운 바탕 위라 닫기와 파일로 받기도 흰 바탕을 둔다. */
-.capture-actions .secondary {
+/* 어두운 바탕 위에서는 주요 동작(저장)만 흰 바탕으로 채우고, 닫기와 파일로 받기는 흰 테두리만 둔다. */
+.capture-actions .primary {
   background: var(--paper);
+  color: var(--ink);
+}
+
+.capture-actions .secondary {
+  border-color: rgb(255 255 255 / 60%);
+  color: var(--paper);
 }
 
 /* 검정 바탕에서도 초점이 보이게 녹화 버튼과 같은 흰 테두리를 쓴다. */
@@ -280,19 +329,31 @@ h1 {
 #status {
   display: flex;
   flex-wrap: wrap;
-  gap: 8px;
+  gap: var(--space-s);
   align-items: baseline;
-  min-height: 1.5em;
   font-size: 14px;
 }
 
+/*
+ * 알릴 것이 없으면 status.ts 가 상태 줄에 data-empty 를 단다. 그때는 자리를 비운다. 비워 두지 않으면 화면과 버튼 줄 사이만 간격이 두 배로 벌어진다.
+ * display: none 대신 화면에서만 빼서, 안내 영역(role="status")이 접근성 트리에 남아 다음 안내를 읽게 한다.
+ */
+#status[data-empty] {
+  position: absolute;
+  width: 1px;
+  height: 1px;
+  overflow: hidden;
+  clip-path: inset(50%);
+  white-space: nowrap;
+}
+
 #status-text {
   margin: 0;
 }
 
 .controls {
   display: grid;
-  gap: var(--space);
+  gap: var(--space-l);
 }
 
 .controls[hidden] {
@@ -302,7 +363,7 @@ h1 {
 .toolbar {
   display: flex;
   flex-wrap: wrap;
-  gap: 8px;
+  gap: var(--space-s);
 }
 
 button {
@@ -335,39 +396,7 @@ input:focus-visible {
 /* 제목 오른쪽의 원형 버튼들(링크 공유, 도움말) */
 .header-actions {
   display: flex;
-  gap: 16px;
-}
-
-/*
- * 도움말을 아직 열어 보지 않았을 때, 몇 초마다 버튼을 살짝 흔들어 눈길을 끈다.
- * transform 만 움직여 다시 그리지 않는다. 움직임 줄이기 설정에서는 움직이지 않는다.
- */
-.round.hint {
-  animation: help-nudge 3s ease-in-out infinite;
-}
-
-@keyframes help-nudge {
-  0%,
-  80%,
-  100% {
-    transform: rotate(0);
-  }
-
-  84% {
-    transform: rotate(-14deg);
-  }
-
-  88% {
-    transform: rotate(12deg);
-  }
-
-  92% {
-    transform: rotate(-8deg);
-  }
-
-  96% {
-    transform: rotate(4deg);
-  }
+  gap: var(--space-m);
 }
 
 /* 보이는 원은 작게 두되, 누르는 범위는 손가락 크기(44px)를 유지한다. */
@@ -426,8 +455,8 @@ input:focus-visible {
 
 .primary small,
 .secondary small {
-  font-size: 11px;
-  opacity: 0.65;
+  font-size: var(--sub-size);
+  opacity: var(--sub-opacity);
 }
 
 .primary:active,
@@ -436,59 +465,72 @@ input:focus-visible {
 }
 
 /*
- * 가로로 든 폰처럼 화면 높이가 낮을 때. 촬영 화면이 화면 높이를 거의 다 쓰게 한다.
- * 맨 위에 제목과 링크 공유·도움말 버튼, 그 아래 왼쪽에 촬영 화면과 오른쪽에 상태 줄과 버튼, 그 아래에 슬라이더를 둔다.
+ * 촬영 화면 옆에 열을 두는 두 배치의 공통 규칙. 아래 두 미디어 쿼리(높이가 낮은 화면, 넓은 화면)를 합친 것이다.
+ * - 촬영 화면은 제목 줄 아래 높이를 다 쓰고, 제목과 같은 왼쪽 선에 맞춘다. 첫 열의 너비는 촬영 화면이 정한다.
+ *   캔버스 크기에 끌려가지 않게 너비를 화면 크기로만 계산하고, 오른쪽 열(--side-width)과 간격을 남긴다.
+ * - 촬영 화면 너비는 페이지 내용 너비(cqw) 기준으로 잰다. 스크롤바와 최대 너비가 이미 빠진 값이다.
+ * - 상태 줄은 알릴 것이 없으면 자리를 빼므로, 행 사이 간격 대신 각자의 아래 여백으로 띄운다.
+ *   행 간격을 쓰면 빈 상태 줄 행에도 간격이 붙어 버튼 줄이 촬영 화면보다 아래에서 시작한다.
  */
-@media (orientation: landscape) and (max-height: 600px) {
+@media (--short-landscape), (--wide) {
   :root {
-    --space: 12px;
-    --page-padding: 12px;
-    /* 세로로 들었을 때와 같은 크기. 세로 화면의 너비가 곧 가로 화면의 높이라 vw 대신 vh 로 잰다. */
-    --title-size: clamp(32px, 6vh, 64px);
-    /* 제목 줄의 높이. 제목과 원형 버튼 중 큰 쪽이 정한다. */
-    --header-height: max(var(--round-size), calc(var(--title-size) * var(--title-line-height)));
-    /* 오른쪽 열(상태 줄과 버튼)의 최소 너비 */
-    --side-min: 12em;
-    --stage-max-height: calc(
-      100svh - 2 * var(--page-padding) - var(--header-height) - var(--space)
-    );
+    --stage-max-height: var(--beside-stage-max-height);
   }
 
-  /* 촬영 화면 너비를 페이지 내용 너비(cqw) 기준으로 잰다. 스크롤바와 최대 너비가 이미 빠진 값이다. */
   .page {
     container-type: inline-size;
-    grid-template-columns: auto minmax(var(--side-min), 1fr);
-    grid-template-areas:
-      'header header'
-      'viewer status'
-      'viewer toolbar'
-      'viewer .'
-      'sliders sliders';
-    grid-template-rows: auto auto auto 1fr auto;
+    grid-template-columns: auto minmax(var(--side-width), 1fr);
+    row-gap: 0;
     align-items: start;
   }
 
   header {
     grid-area: header;
+    margin-bottom: var(--space-l);
   }
 
-  /*
-   * 첫 열의 너비는 촬영 화면이 정한다. 캔버스 크기에 끌려가지 않게 너비를 화면 크기로만 계산하고,
-   * 오른쪽 열(최소 --side-min)과 간격을 남긴다.
-   */
   .viewer {
     grid-area: viewer;
     justify-self: start;
     width: min(
       calc(var(--stage-max-height) * var(--ratio)),
-      calc(100cqw - var(--side-min) - var(--space))
+      calc(100cqw - var(--side-width) - var(--space-l))
     );
   }
 
   #status {
     grid-area: status;
   }
 
+  #status:not([data-empty]) {
+    margin-bottom: var(--space-m);
+  }
+}
+
+/*
+ * 가로로 든 폰처럼 화면 높이가 낮을 때. 촬영 화면이 화면 높이를 거의 다 쓰게 한다.
+ * 맨 위에 제목과 링크 공유·도움말 버튼, 그 아래 왼쪽에 촬영 화면과 오른쪽에 상태 줄과 버튼, 그 아래에 슬라이더를 둔다.
+ */
+@media (--short-landscape) {
+  :root {
+    --space-l: 12px;
+    --page-padding: 12px;
+    /* 세로로 들었을 때와 같은 크기. 세로 화면의 너비가 곧 가로 화면의 높이라 vw 대신 vh 로 잰다. */
+    --title-size: clamp(36px, 12vh, 64px);
+    /* 오른쪽 열(상태 줄과 버튼)은 슬라이더가 없어 좁다. */
+    --side-width: 12em;
+  }
+
+  .page {
+    grid-template-areas:
+      'header header'
+      'viewer status'
+      'viewer toolbar'
+      'viewer .'
+      'sliders sliders';
+    grid-template-rows: auto auto auto 1fr auto;
+  }
+
   /* 버튼 줄과 슬라이더를 페이지 격자에 바로 놓는다. 숨긴 동안은 [hidden] 규칙이 이긴다. */
   .controls {
     display: contents;
@@ -500,49 +542,109 @@ input:focus-visible {
 
   .sliders {
     grid-area: sliders;
+    margin-top: var(--space-l);
   }
 }
 
-@media (prefers-reduced-motion: reduce) {
-  .round.hint {
-    animation: none;
+/*
+ * 넓은 화면(가로로 둔 데스크톱·태블릿)과 세로로 든 태블릿. 촬영 화면 오른쪽 열에 상태 줄, 버튼, 슬라이더를 모두 두어
+ * 스크롤하지 않고 조절하면서 화면을 본다.
+ */
+@media (--wide) {
+  :root {
+    --layout: wide;
   }
 
+  .page {
+    grid-template-areas:
+      'header header'
+      'viewer status'
+      'viewer controls'
+      'viewer .';
+    grid-template-rows: auto auto auto 1fr;
+  }
+
+  .controls {
+    grid-area: controls;
+  }
+
+  /* 오른쪽 열은 좁으므로 슬라이더를 한 줄에 하나씩 둔다. */
+  .sliders {
+    grid-template-columns: 1fr;
+  }
+}
+
+@media (prefers-reduced-motion: reduce) {
   .primary,
   .secondary,
   .record::before {
     transition: none;
   }
 }
 
-/* 도움말은 화면 아래에서 올라오는 판. 바깥을 누르면 닫힌다. */
+/* 도움말은 폰에서는 화면 아래에서 올라오는 판, 태블릿과 데스크톱에서는 가운데 뜨는 창. 닫기 버튼이나 바깥을 누르면 닫힌다. */
 .sheet {
   inset: auto 0 0;
   width: min(100%, 560px);
-  max-height: 70dvh;
+  max-height: 80dvh;
   margin: 0 auto;
-  padding: 24px;
+  padding: var(--space-l);
+  overflow-y: auto;
   border: 1px solid var(--ink);
   border-bottom: 0;
+  /* 한국어 문장이 낱말 가운데서 꺾이지 않게 한다. */
+  word-break: keep-all;
   background: var(--paper);
   color: var(--ink);
   box-sizing: border-box;
 }
 
+@media (--centered-sheet) {
+  .sheet {
+    inset: 0;
+    height: fit-content;
+    margin: auto;
+    border-bottom: 1px solid var(--ink);
+  }
+}
+
+.sheet-header {
+  display: flex;
+  align-items: flex-start;
+  justify-content: space-between;
+  gap: var(--space-m);
+  margin-bottom: var(--space-m);
+}
+
+.sheet-header h2 {
+  display: grid;
+  gap: 2px;
+  margin: 0;
+  font-size: 24px;
+  font-weight: 800;
+  line-height: 1.1;
+}
+
+.sheet-header small {
+  font-size: var(--sub-size);
+  font-weight: 400;
+  opacity: var(--sub-opacity);
+}
+
 .sheet::backdrop {
   background: rgb(0 0 0 / 0.2);
 }
 
 .sliders {
   display: grid;
   grid-template-columns: repeat(auto-fill, minmax(min(180px, 100%), 1fr));
-  gap: 16px 32px;
+  gap: var(--space-m) var(--space-l);
 }
 
 .sliders label {
   display: grid;
   grid-template-columns: 1fr auto;
-  column-gap: 8px;
+  column-gap: var(--space-s);
 }
 
 .sliders span {
@@ -552,14 +654,94 @@ input:focus-visible {
 
 .sliders small {
   grid-column: 1 / -1;
-  font-size: 12px;
-  opacity: 0.6;
+  font-size: var(--sub-size);
+  opacity: var(--sub-opacity);
 }
 
+/*
+ * 슬라이더는 기기마다 모양이 다르지 않게 직접 그린다. 가는 회색 트랙을 지금 값까지(--fill, controls.ts) 검정으로 채우고,
+ * 검정 테두리의 흰 손잡이를 둔다. 보이는 트랙은 가늘어도 누르는 범위는 손가락 크기(44px)다.
+ * 채우는 끝은 손잡이 가운데다. 손잡이는 트랙 안에서 양 끝 반지름만큼 덜 움직이므로 그만큼 빼고 잰다.
+ */
 .sliders input {
+  --fill-end: calc(var(--thumb-size) / 2 + var(--fill, 0) * (100% - var(--thumb-size)));
+
   grid-column: 1 / -1;
   width: 100%;
-  accent-color: var(--ink);
+  height: 44px;
+  margin: 0;
+  background: transparent;
+  appearance: none;
+  cursor: pointer;
+}
+
+.sliders input::-webkit-slider-runnable-track {
+  height: var(--track-size);
+  border-radius: var(--track-size);
+  background: linear-gradient(to right, var(--ink) var(--fill-end), var(--track) 0);
+}
+
+.sliders input::-moz-range-track {
+  height: var(--track-size);
+  border-radius: var(--track-size);
+  background: linear-gradient(to right, var(--ink) var(--fill-end), var(--track) 0);
+}
+
+.sliders input::-webkit-slider-thumb {
+  width: var(--thumb-size);
+  height: var(--thumb-size);
+  /* 트랙 가운데에 손잡이 가운데를 맞춘다. */
+  margin-top: calc((var(--track-size) - var(--thumb-size)) / 2);
+  border: 2px solid var(--ink);
+  border-radius: 50%;
+  background: var(--paper);
+  box-sizing: border-box;
+  appearance: none;
+}
+
+.sliders input::-moz-range-thumb {
+  width: var(--thumb-size);
+  height: var(--thumb-size);
+  border: 2px solid var(--ink);
+  border-radius: 50%;
+  background: var(--paper);
+  box-sizing: border-box;
+}
+
+/*
+ * 키보드 초점은 누르는 범위 전체가 아니라 손잡이에 고리로 보여 준다.
+ * 손잡이의 outline 은 브라우저마다 그리지 않기도 해서 box-shadow 로 그린다.
+ * 고대비 모드는 box-shadow 를 지우므로, 투명 outline(고대비에서는 보이는 색으로 바뀐다)을 함께 둔다.
+ */
+.sliders input:focus-visible {
+  outline: none;
+}
+
+.sliders input:focus-visible::-webkit-slider-thumb {
+  box-shadow:
+    0 0 0 2px var(--paper),
+    0 0 0 4px var(--ink);
+  outline: 2px solid transparent;
+  outline-offset: 2px;
+}
+
+.sliders input:focus-visible::-moz-range-thumb {
+  box-shadow:
+    0 0 0 2px var(--paper),
+    0 0 0 4px var(--ink);
+  outline: 2px solid transparent;
+  outline-offset: 2px;
+}
+
+/* 고대비(강제 색) 모드에서는 그라디언트가 지워져 트랙이 보이지 않으므로, 테두리로 트랙을 그린다. */
+@media (forced-colors: active) {
+  .sliders input::-webkit-slider-runnable-track {
+    border: 1px solid CanvasText;
+  }
+
+  .sliders input::-moz-range-track {
+    border: 1px solid CanvasText;
+  }
 }
 
 #help ul {
@@ -573,11 +755,14 @@ input:focus-visible {
   color: var(--snow-blue);
 }
 
-/* 페이지 맨 아래 한 줄. 페이지 내용(.page)과 같은 너비로 맞추고, 보조 기술이 페이지 하단으로 알아보게 main 밖에 둔다. */
+/*
+ * 페이지 맨 아래 한 줄. 페이지 내용(.page)과 같은 너비로 맞추고, 보조 기술이 페이지 하단으로 알아보게 main 밖에 둔다.
+ * 위 덩어리와는 큰 간격(페이지 아래 여백), 구분선과 링크 사이는 중간 간격을 둔다.
+ */
 .site-footer {
   width: min(calc(100% - 2 * var(--page-padding)), var(--page-max-width));
   margin: 0 auto;
-  padding: 8px 0 var(--page-padding);
+  padding: var(--space-m) 0 var(--page-padding);
   border-top: 1px solid var(--line);
   font-size: 13px;
 }
@@ -588,8 +773,8 @@ input:focus-visible {
 
 .links {
   display: flex;
-  gap: 16px;
-  margin: 16px 0 0;
+  gap: var(--space-m);
+  margin: var(--space-m) 0 0;
   font-size: 13px;
 }
~~~~

## `src/ui/toast.test.ts`

~~~~diff
@@ -0,0 +1,83 @@
+import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
+import { Toast, type ToastElement } from './toast';
+
+/** 문구와 보임 여부만 기록하는 안내 요소 */
+function fakeElement(): ToastElement {
+  const classes = new Set<string>();
+  return {
+    textContent: '',
+    classList: {
+      add: (...names: string[]) => {
+        for (const name of names) classes.add(name);
+      },
+      remove: (...names: string[]) => {
+        for (const name of names) classes.delete(name);
+      },
+      contains: (name: string) => classes.has(name),
+    },
+  };
+}
+
+describe('안내 토스트', () => {
+  beforeEach(() => {
+    vi.useFakeTimers();
+  });
+  afterEach(() => {
+    vi.useRealTimers();
+  });
+
+  it('이어서 띄울 안내는 지금 안내가 시간을 다 채워 닫힌 뒤에 뜬다', () => {
+    const element = fakeElement();
+    const toast = new Toast(element);
+    toast.show('첫째', 1000);
+    toast.queue('둘째', 1000, () => true);
+    expect(element.textContent).toBe('첫째');
+    vi.advanceTimersByTime(1000);
+    expect(element.textContent).toBe('둘째');
+    expect(toast.showing).toBe(true);
+    vi.advanceTimersByTime(1000);
+    expect(toast.showing).toBe(false);
+  });
+
+  it('띄울 조건은 이어서 띄울 차례가 왔을 때 본다', () => {
+    const element = fakeElement();
+    const toast = new Toast(element);
+    let allowed = true;
+    toast.show('첫째', 1000);
+    toast.queue('둘째', 1000, () => allowed);
+    allowed = false;
+    vi.advanceTimersByTime(1000);
+    expect(toast.showing).toBe(false);
+    expect(element.textContent).toBe('첫째');
+  });
+
+  it('떠 있는 안내가 없으면 이을 곳이 없으므로 띄우지 않는다', () => {
+    const element = fakeElement();
+    const toast = new Toast(element);
+    toast.queue('잇기', 1000, () => true);
+    vi.advanceTimersByTime(5000);
+    expect(toast.showing).toBe(false);
+  });
+
+  it('지금 안내가 일찍 닫히면 이어서 띄울 안내는 버린다', () => {
+    const element = fakeElement();
+    const toast = new Toast(element);
+    const close = toast.show('첫째', 1000);
+    toast.queue('둘째', 1000, () => true);
+    close();
+    vi.advanceTimersByTime(5000);
+    expect(toast.showing).toBe(false);
+    expect(element.textContent).toBe('첫째');
+  });
+
+  it('지금 안내가 다른 안내에 밀리면 이어서 띄울 안내는 버린다', () => {
+    const element = fakeElement();
+    const toast = new Toast(element);
+    toast.show('첫째', 1000);
+    toast.queue('둘째', 1000, () => true);
+    toast.show('다른 안내', 1000);
+    vi.advanceTimersByTime(1000);
+    expect(toast.showing).toBe(false);
+    expect(element.textContent).toBe('다른 안내');
+  });
+});
~~~~

## `src/ui/toast.ts`

~~~~diff
@@ -1,28 +1,59 @@
-/** 화면 위에 잠깐 떴다 사라지는 안내. 새 안내가 뜨면 앞의 안내를 대신한다. */
+/** 토스트가 쓰는 요소의 부분. 문구와, 보이게 하는 shown 클래스다. */
+export interface ToastElement {
+  textContent: string | null;
+  readonly classList: Pick<DOMTokenList, 'add' | 'remove' | 'contains'>;
+}
+
+/**
+ * 화면 위에 잠깐 떴다 사라지는 안내. 새 안내가 뜨면 앞의 안내를 대신한다.
+ * 이어서 띄울 안내(queue)는 지금 안내가 시간을 다 채워 닫힐 때만 뜬다. 지금 안내가 일찍 닫히거나 다른 안내에 밀리면 버린다.
+ */
 export class Toast {
   private timer: ReturnType<typeof setTimeout> | undefined;
   /** 지금 떠 있는 안내의 순번. 앞서 띄운 쪽이 나중 안내를 닫지 않게 한다. */
   private shown = 0;
+  private next: {
+    readonly text: string;
+    readonly ms: number;
+    readonly when: () => boolean;
+  } | null = null;
 
-  constructor(private readonly element: HTMLElement) {}
+  constructor(private readonly element: ToastElement) {}
 
   /** 안내가 떠 있는지 */
   get showing(): boolean {
     return this.element.classList.contains('shown');
   }
 
-  /** text 를 ms 동안 보여 준다. 돌려받은 함수는 이 안내가 아직 떠 있을 때만 닫는다. */
+  /** text 를 ms 동안 보여 준다. 돌려받은 함수는 이 안내가 아직 떠 있을 때만 일찍 닫는다. */
   show(text: string, ms: number): () => void {
     const shown = ++this.shown;
     clearTimeout(this.timer);
+    this.next = null;
     this.element.textContent = text;
     this.element.classList.add('shown');
-    const close = (): void => {
-      if (this.shown !== shown) return;
+    const hide = (): boolean => {
+      if (this.shown !== shown) return false;
       clearTimeout(this.timer);
       this.element.classList.remove('shown');
+      return true;
+    };
+    this.timer = setTimeout(() => {
+      const { next } = this;
+      if (!hide()) return;
+      this.next = null;
+      if (next?.when()) this.show(next.text, next.ms);
+    }, ms);
+    return () => {
+      if (hide()) this.next = null;
     };
-    this.timer = setTimeout(close, ms);
-    return close;
+  }
+
+  /**
+   * 지금 떠 있는 안내 뒤에 잇는다. 그 안내가 시간을 다 채워 닫히면, 그때 when 이 맞으면 text 를 ms 동안 보여 준다.
+   * 떠 있는 안내가 없으면 이을 곳이 없으므로 아무것도 하지 않는다.
+   */
+  queue(text: string, ms: number, when: () => boolean): void {
+    if (this.showing) this.next = { text, ms, when };
   }
 }
~~~~

## `src/ui/video-source.ts`

~~~~diff
@@ -1,8 +1,16 @@
 import type { Grid } from '../domain/grid';
 import type { Frame, PersonSegmenter } from '../vision/segmenter';
 import { centerCrop } from './crop';
+import { FramePacer } from './pacer';
+import { FRAME_RATE } from './frame-rate';
 import type { Source, SourceHandlers } from './source';
 
+/**
+ * 사람을 찾는 횟수의 상한(초당). 카메라가 초당 FRAME_RATE 장을 줘도 한 장 건너 한 장만 본다.
+ * 사람 인식이 페이지에서 가장 무거운 일이라, 횟수를 줄여 발열을 줄인다.
+ */
+const SENSE_PER_SECOND = FRAME_RATE / 2;
+
 /** 화면에 보이지 않는 입력용 영상 요소를 만든다. 입력마다 하나씩 쓰고, 다 쓰면 지운다. */
 export function offscreenVideo(): HTMLVideoElement {
   const video = document.createElement('video');
@@ -16,14 +24,14 @@ export function offscreenVideo(): HTMLVideoElement {
 }
 
 /**
- * 영상 요소(카메라, 불러온 영상)를 입력으로 쓴다. 새 프레임이 들어올 때만 사람을 찾는다.
+ * 영상 요소(카메라, 불러온 영상)를 입력으로 쓴다. 새 프레임이 들어올 때만, 초당 SENSE_PER_SECOND 번까지 사람을 찾는다.
  * 비율(aspect)을 정하면 영상의 가운데를 그 비율로 잘라 쓴다.
  */
 export class VideoSource implements Source {
   readonly mode = 'VIDEO';
   private frameRequest = 0;
-  /** 마지막 프레임의 시각. 영상 모드의 모델이 프레임을 이어 보는 데 쓴다. */
-  private frameTime = 0;
+  /** 마지막으로 사람을 찾은 프레임의 시각. 영상 모드의 모델이 프레임을 이어 보는 데 쓴다. */
+  private sensedAt = 0;
   private onResize: () => void = () => undefined;
   private aspect: number | null = null;
   /** 쓸 부분. 매 프레임 읽으므로, 영상 크기나 비율이 바뀔 때만 다시 계산한다. */
@@ -51,21 +59,29 @@ export class VideoSource implements Source {
   start(handlers: SourceHandlers): void {
     this.onResize = handlers.onResize;
     this.video.addEventListener('resize', this.resized);
+    const pacer = new FramePacer(performance.now(), SENSE_PER_SECOND);
     const next = (now: number): void => {
-      this.frameTime = now;
-      handlers.onFrame();
+      // 다음 프레임을 먼저 요청한다. onFrame 안에서 이 입력을 멈추더라도 그 요청이 함께 취소되게 하기 위해서다.
       this.frameRequest = this.video.requestVideoFrameCallback(next);
+      if (!pacer.tick(now)) return;
+      this.sensedAt = now;
+      handlers.onFrame();
     };
     this.frameRequest = this.video.requestVideoFrameCallback(next);
   }
 
+  /** 그림은 영상이 정하므로 할 일이 없다. */
+  advance(): void {
+    return;
+  }
+
   /** 다음 프레임이 곧 오므로 따로 할 일이 없다. */
   refresh(): void {
     return;
   }
 
   presence(grid: Grid, segmenter: PersonSegmenter | null): Float32Array | null {
-    return segmenter?.measure(this.frame, grid, this.frameTime) ?? null;
+    return segmenter?.measure(this.frame, grid, this.sensedAt) ?? null;
   }
 
   stop(): void {
~~~~

## `vite.config.ts`

~~~~diff
@@ -53,6 +53,8 @@ function thirdPartyNotices(): Plugin {
 
 export default defineConfig({
   plugins: [askingText(), thirdPartyNotices()],
+  // 화면 배치 경계를 @custom-media 로 한 번만 정의하고 이름으로 쓰기 위해 Lightning CSS 로 CSS 를 처리한다.
+  css: { transformer: 'lightningcss', lightningcss: { drafts: { customMedia: true } } },
   // 개발 서버는 스타일을 인라인으로 넣어서 이 헤더를 쓰면 화면이 깨진다. 빌드 결과를 띄우는 preview 에만 쓴다.
   preview: { headers: securityHeaders },
   test: {
~~~~
