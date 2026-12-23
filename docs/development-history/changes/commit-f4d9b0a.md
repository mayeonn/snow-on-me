# Commit f4d9b0a — 파일 변경 내역

[← 커밋 기록](../records/21-pr.md#commit-f4d9b0a)

GitHub에서 조회한 파일별 변경 내역입니다. 텍스트 패치는 조회된 diff hunk를 그대로 보존했습니다. 바이너리 변경은 패치 대신 파일명과 상태만 표시합니다.

| 파일 | 상태 | 추가 | 삭제 |
| --- | --- | ---: | ---: |
| `src/ui/camera.ts` | modified | 0 | 3 |
| `src/ui/frame-rate.ts` | added | 4 | 0 |
| `src/ui/record-button.ts` | modified | 1 | 2 |
| `src/ui/recording.ts` | modified | 3 | 4 |
| `src/ui/scene.ts` | modified | 5 | 5 |
| `src/ui/screen.ts` | modified | 4 | 7 |
| `src/ui/video-source.ts` | modified | 1 | 1 |

## `src/ui/camera.ts`

~~~~diff
@@ -1,6 +1,5 @@
 import { offscreenVideo, VideoSource } from './video-source';
 import { followScreen } from './orientation';
-import { FRAME_RATE } from './recording';
 
 /** 전면(user)과 후면(environment) 카메라 */
 export type Facing = 'user' | 'environment';
@@ -111,8 +110,6 @@ function constraints({ facing, exact }: CameraRequest): MediaTrackConstraints {
     facingMode: exact ? { exact: facing } : facing,
     width: { ideal: IDEAL_WIDTH },
     height: { ideal: IDEAL_HEIGHT },
-    // 1080p를 낮은 프레임 수로만 주는 웹캠에서 프레임 수가 떨어지지 않게, 녹화와 같은 프레임 수를 함께 요청한다.
-    frameRate: { ideal: FRAME_RATE },
   };
 }
~~~~

## `src/ui/frame-rate.ts`

~~~~diff
@@ -0,0 +1,4 @@
+/**
+ * 초당 장수의 기준. 카메라와 녹화가 초당 이만큼이라, 화면은 이보다 자주 그리지 않고 사람은 이 절반만큼 찾는다.
+ */
+export const FRAME_RATE = 30;
~~~~

## `src/ui/record-button.ts`

~~~~diff
@@ -29,7 +29,7 @@ export interface RecordParts {
 
 /**
  * 녹화 버튼이 지켜보는 것. 새 입력이 올라오거나(inputs 'replaced'), 찍을 것이 없어지거나(inputs 'shown'),
- * 보이는 크기나 캔버스의 픽셀 수가 바뀌기 직전(scene 'resizing') 녹화를 멈춘다.
+ * 보이는 크기나 캔버스의 픽셀 수가 바뀌어 캔버스를 다시 그리기 전(scene 'resizing') 녹화를 멈춘다.
  */
 export interface RecordWatch {
   readonly inputs: Inputs;
@@ -65,7 +65,6 @@ type Phase =
  * 화면 아래 가운데의 녹화 버튼. 누르면 캔버스 녹화를 시작하고, 다시 누르면 멈춰 녹화한 영상을 띄운다.
  * 녹화하는 동안 녹화한 시간을 보여 준다. 찍을 것이 없거나(canRecord) 영상을 만드는 동안은 누를 수 없다.
  * 녹화는 한 장면, 한 해상도로, 보이는 동안만 한다. 녹화 하나에 해상도가 바뀌면 영상이 깨지고,
- * 보이는 크기가 바뀌면 격자가 바뀌어 쌓인 눈이 새로 시작하며,
  * 가려지면 그리기가 멈춰 멈춘 화면이 녹화되기 때문이다.
  * 누를 수 없을 때도 disabled 대신 aria-disabled 로 둔다. 초점이 빠지지 않아, 띄운 창을 닫으면 이 버튼으로 돌아온다.
  * 단계에 따른 버튼의 모습은 render 에서만 바꾼다. 녹화 중 흐르는 시간만 타이머가 고친다.
~~~~

## `src/ui/recording.ts`

~~~~diff
@@ -1,7 +1,5 @@
+import { FRAME_RATE } from './frame-rate';
 import type { PixelSize } from './stage';
-
-/** 녹화하는 초당 프레임 수. 카메라에 요청하는 프레임 수와 화면을 그리는 횟수의 상한도 이 값을 따른다. */
-export const FRAME_RATE = 30;
 /**
  * 녹화 영상의 긴 변 상한(px). 폰 카메라의 기본 녹화(1080p)와 같다.
  * 큰 사진을 불러와도 녹화기가 감당할 수 있는 크기로 줄인다.
@@ -85,7 +83,8 @@ export class Recording {
   static start(canvas: HTMLCanvasElement): Recording | null {
     if (!('MediaRecorder' in window)) return null;
     const videoBitsPerSecond = bitrate({ width: canvas.width, height: canvas.height });
-    const stream = canvas.captureStream(FRAME_RATE);
+    // 장수를 정하지 않아, 화면을 그릴 때마다 한 장씩 담는다. 따로 정하면 그리기와 맞지 않는 시계로 담아 장이 빠진다.
+    const stream = canvas.captureStream();
     // 형식을 지원한다고 해도 만들거나 시작하다 실패하는 브라우저가 있어, 실패하면 다음 형식으로 넘어간다.
     for (const type of videoTypes((candidate) => MediaRecorder.isTypeSupported(candidate))) {
       const recording = Recording.open(stream, { mimeType: type, videoBitsPerSecond });
~~~~

## `src/ui/scene.ts`

~~~~diff
@@ -50,11 +50,11 @@ export class Scene extends EventTarget {
   /** 캔버스가 화면에 보이는 크기(CSS px)와 화면 배율에 맞춘다. */
   resize(width: number, height: number, pixelRatio: number): void {
     const { stage } = this;
-    const moved =
+    const reshaped =
       width !== stage.width || height !== stage.height || pixelRatio !== this.pixelRatio;
     this.pixelRatio = pixelRatio;
     this.layout(fitStage(width, height, stage.cell));
-    this.fitCanvas(moved);
+    this.fitCanvas(reshaped);
   }
 
   /** 지금 입력의 화소 크기에 맞춘다. 입력이 바뀌거나 입력의 크기가 바뀌면 부른다. */
@@ -98,17 +98,17 @@ export class Scene extends EventTarget {
 
   /**
    * 캔버스의 픽셀 수를 녹화할 크기로 맞춘다. 크기를 넣으면 캔버스가 지워지므로, 바뀔 때만 넣는다.
-   * 보이는 크기나 화면 배율이 바뀌었거나(moved) 픽셀 수가 바뀌면 그 전에 'resizing' 을 보낸다.
+   * 보이는 크기나 화면 배율이 바뀌었거나(reshaped) 픽셀 수가 바뀌면 그 전에 'resizing' 을 보낸다.
    */
-  private fitCanvas(moved: boolean): void {
+  private fitCanvas(reshaped: boolean): void {
     const { canvas, stage, pixelRatio } = this;
     const screen = {
       width: Math.round(stage.width * pixelRatio),
       height: Math.round(stage.height * pixelRatio),
     };
     const { width, height } = recordingSize(this.input, screen);
     const resized = width !== canvas.width || height !== canvas.height;
-    if (!moved && !resized) return;
+    if (!reshaped && !resized) return;
     this.dispatchEvent(new Event('resizing'));
     if (!resized) return;
     canvas.width = width;
~~~~

## `src/ui/screen.ts`

~~~~diff
@@ -1,21 +1,18 @@
 import { FramePacer } from './pacer';
-import { FRAME_RATE } from './recording';
+import { FRAME_RATE } from './frame-rate';
 import type { Scene } from './scene';
 
 /** 한 프레임에 흘려보낼 시간의 상한(초). 다른 탭에 다녀온 사이의 시간은 건너뛴다. */
 const MAX_FRAME_SECONDS = 0.25;
 const MS_PER_SECOND = 1000;
 
 /**
- * 초당 그리는 횟수의 상한. 카메라와 녹화가 초당 FRAME_RATE 장이라 더 자주 그려도 영상에 담기지 않는다.
- * 주사율이 높은 화면(120Hz)에서 그리기를 줄여 발열을 줄인다.
+ * 화면이 갱신될 때, 초당 FRAME_RATE 번까지 frame(dt, now)를 부른다. dt 는 앞 그리기에서 지난 초다.
+ * 카메라와 녹화가 초당 FRAME_RATE 장이라 더 자주 그려도 영상에 담기지 않으므로, 주사율이 높은 화면(120Hz)에서 그리기를 줄여 발열을 줄인다.
  */
-const MAX_FPS = FRAME_RATE;
-
-/** 화면이 갱신될 때, 초당 MAX_FPS 번까지 frame(dt, now)를 부른다. dt 는 앞 그리기에서 지난 초다. */
 export function animate(frame: (dt: number, now: number) => void): void {
   let drawn = performance.now();
-  const pacer = new FramePacer(drawn, MAX_FPS);
+  const pacer = new FramePacer(drawn, FRAME_RATE);
   const tick = (now: number): void => {
     requestAnimationFrame(tick);
     if (!pacer.tick(now)) return;
~~~~

## `src/ui/video-source.ts`

~~~~diff
@@ -2,7 +2,7 @@ import type { Grid } from '../domain/grid';
 import type { Frame, PersonSegmenter } from '../vision/segmenter';
 import { centerCrop } from './crop';
 import { FramePacer } from './pacer';
-import { FRAME_RATE } from './recording';
+import { FRAME_RATE } from './frame-rate';
 import type { Source, SourceHandlers } from './source';
 
 /**
~~~~
