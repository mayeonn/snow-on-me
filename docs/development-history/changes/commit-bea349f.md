# Commit bea349f — 파일 변경 내역

[← 커밋 기록](../main-commits.md#commit-bea349f)

GitHub에서 조회한 파일별 변경 내역입니다. 텍스트 패치는 조회된 diff hunk를 그대로 보존했습니다. 바이너리 변경은 패치 대신 파일명과 상태만 표시합니다.

| 파일 | 상태 | 추가 | 삭제 |
| --- | --- | ---: | ---: |
| `docs/architecture.md` | modified | 5 | 1 |
| `docs/requirements.md` | modified | 3 | 1 |
| `index.html` | modified | 41 | 1 |
| `src/ui/app.ts` | modified | 36 | 40 |
| `src/ui/camera.ts` | modified | 21 | 6 |
| `src/ui/demo-source.ts` | added | 152 | 0 |
| `src/ui/image-source.ts` | added | 48 | 0 |
| `src/ui/inputs.ts` | added | 77 | 0 |
| `src/ui/media.ts` | added | 48 | 0 |
| `src/ui/model.ts` | modified | 28 | 4 |
| `src/ui/player.ts` | added | 52 | 0 |
| `src/ui/scene.ts` | modified | 24 | 11 |
| `src/ui/source.ts` | added | 32 | 0 |
| `src/ui/status.test.ts` | modified | 18 | 13 |
| `src/ui/status.ts` | modified | 63 | 19 |
| `src/ui/style.css` | modified | 70 | 9 |
| `src/ui/toast.ts` | added | 21 | 0 |
| `src/ui/video-source.ts` | added | 68 | 0 |
| `src/vision/segmenter.ts` | modified | 69 | 20 |

## `docs/architecture.md`

~~~~diff
@@ -16,9 +16,13 @@
 ## 구조
 
 ```
-카메라 프레임 → vision: 사람 마스크 → domain: 눈 상태 갱신 → ui: 그리기
+입력 프레임 → vision: 사람 마스크 → domain: 눈 상태 갱신 → ui: 그리기
 ```
 
+입력은 카메라, 불러온 영상과 사진, 예시 실루엣 네 가지이고 모두 `ui/source.ts`의 `Source` 모양을 따른다. 예시 실루엣은 사람 모양을 직접 그리므로 모델 없이 사람 위치를 안다.
+
+각 입력은 자기가 연 스트림과 영상 요소를 직접 갖고, 멈출 때 자기 것만 정리한다. 모델은 하나를 두고 입력에 따라 영상 모드와 사진 모드를 오간다. 사진은 새 프레임이 오지 않으므로 블록 크기가 바뀌거나 모델이 준비될 때 다시 인식한다.
+
 | 위치          | 역할                                    | 의존할 수 있는 것  |
 | ------------- | --------------------------------------- | ------------------ |
 | `src/domain`  | 눈 시뮬레이션. 브라우저 API를 쓰지 않음 | 없음               |
~~~~

## `docs/requirements.md`

~~~~diff
@@ -12,7 +12,9 @@
 
 - 페이지를 열면 카메라를 켠다. 권한을 묻기 직전에 "영상은 기기 밖으로 나가지 않아요"를 보여 준다.
 - 영상이나 사진은 언제든 불러올 수 있다. 카메라를 쓸 수 없으면 예시 실루엣을 보여 준다.
-- 처음 몇 초 동안 "움직여 보세요" 힌트를 보여 준다.
+- 영상이나 사진을 보다가 Camera 버튼으로 카메라로 돌아갈 수 있다.
+- 입력을 바꾸면 쌓인 눈을 지우고 새로 시작한다.
+- 카메라 화면이 시작될 때마다, 사람 인식이 준비되면 몇 초 동안 화면 위에 "움직여 보세요" 안내를 띄운다.
 
 ## 조절
~~~~

## `index.html`

~~~~diff
@@ -13,6 +13,7 @@ <h1>Snow on Me</h1>
       </header>
 
       <canvas id="stage" aria-label="눈이 쌓이는 카메라 화면"></canvas>
+      <p id="toast" class="toast" role="status"></p>
       <p id="status" role="status">%ASKING_TEXT%</p>
 
       <section id="controls" class="controls" hidden>
@@ -32,6 +33,46 @@ <h1>Snow on Me</h1>
               <small>눈 털기</small>
             </span>
           </button>
+          <label class="secondary" for="file">
+            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
+              <path
+                d="M3.5 6.5h6l2 2h9v10h-17z"
+                fill="none"
+                stroke="currentColor"
+                stroke-width="1.8"
+                stroke-linecap="round"
+                stroke-linejoin="round"
+              />
+            </svg>
+            <span class="label">
+              <strong>Open</strong>
+              <small>영상·사진 열기</small>
+            </span>
+          </label>
+          <input id="file" class="offscreen" type="file" accept="image/*,video/*" />
+          <button type="button" id="use-camera" class="secondary" hidden>
+            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
+              <path
+                d="M4 8h3l2-2.5h6L17 8h3v11H4z"
+                fill="none"
+                stroke="currentColor"
+                stroke-width="1.8"
+                stroke-linejoin="round"
+              />
+              <circle
+                cx="12"
+                cy="13.5"
+                r="3.5"
+                fill="none"
+                stroke="currentColor"
+                stroke-width="1.8"
+              />
+            </svg>
+            <span class="label">
+              <strong>Camera</strong>
+              <small>카메라로 돌아가기</small>
+            </span>
+          </button>
         </div>
         <div id="sliders" class="sliders"></div>
       </section>
@@ -50,7 +91,6 @@ <h1>Snow on Me</h1>
       </p>
     </div>
 
-    <video id="camera" playsinline muted></video>
     <script type="module" src="/src/main.ts"></script>
   </body>
 </html>
~~~~

## `src/ui/app.ts`

~~~~diff
@@ -1,8 +1,10 @@
-import { startCamera } from './camera';
 import { renderControls } from './controls';
+import { Inputs } from './inputs';
 import { ModelLoader } from './model';
+import { Player } from './player';
 import { Scene } from './scene';
 import { StatusBoard } from './status';
+import { Toast } from './toast';
 
 /** 한 프레임에 흘려보낼 시간의 상한(초). 다른 탭에 다녀온 사이의 시간은 건너뛴다. */
 const MAX_FRAME_SECONDS = 0.25;
@@ -25,33 +27,6 @@ function animate(frame: (dt: number) => void): void {
   requestAnimationFrame(tick);
 }
 
-/** 카메라에 새 프레임이 들어올 때만 onFrame(시각)을 부른다. 같은 프레임을 두 번 인식하지 않는다. */
-function watchFrames(video: HTMLVideoElement, onFrame: (now: number) => void): void {
-  const next = (now: number): void => {
-    onFrame(now);
-    video.requestVideoFrameCallback(next);
-  };
-  video.requestVideoFrameCallback(next);
-}
-
-/**
- * 캔버스 크기를 화면에 맞춘다. CSS가 영상 비율로 캔버스의 보이는 크기를 정하고,
- * 그 크기가 바뀔 때(회전, 창 크기, 영상 비율) 장면이 따라간다.
- */
-function fitToScreen(canvas: HTMLCanvasElement, video: HTMLVideoElement, scene: Scene): void {
-  const matchVideo = (): void => {
-    const ratio = `${String(video.videoWidth)} / ${String(video.videoHeight)}`;
-    canvas.style.setProperty('--ratio', ratio);
-  };
-  matchVideo();
-  video.addEventListener('resize', matchVideo);
-  const fit = (): void => {
-    scene.resize(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio);
-  };
-  new ResizeObserver(fit).observe(canvas);
-  watchPixelRatio(fit);
-}
-
 /** 크기는 그대로인데 화면 배율만 바뀔 때(다른 배율의 모니터로 창을 옮길 때) onChange 를 부른다. */
 function watchPixelRatio(onChange: () => void): void {
   const query = matchMedia(`(resolution: ${String(window.devicePixelRatio)}dppx)`);
@@ -65,34 +40,55 @@ function watchPixelRatio(onChange: () => void): void {
   );
 }
 
-/** 카메라 위에 눈이 쌓이는 화면을 시작한다. */
-export async function startApp(root: Document): Promise<void> {
+/**
+ * 캔버스가 화면에 보이는 크기가 바뀔 때(회전, 창 크기, 입력 비율) 장면을 다시 맞춘다.
+ * 보이는 크기는 CSS가 입력 비율로 정한다.
+ */
+function fitToScreen(canvas: HTMLCanvasElement, scene: Scene): void {
+  const fit = (): void => {
+    scene.resize(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio);
+  };
+  new ResizeObserver(fit).observe(canvas);
+  watchPixelRatio(fit);
+}
+
+function createScene(root: Document): { scene: Scene; canvas: HTMLCanvasElement } {
   const canvas = find(root, 'stage', HTMLCanvasElement);
-  const video = find(root, 'camera', HTMLVideoElement);
   const context = canvas.getContext('2d');
   if (context === null) throw new Error('캔버스를 만들 수 없습니다.');
+  const scene = new Scene(canvas, context);
+  fitToScreen(canvas, scene);
+  return { scene, canvas };
+}
 
+/** 입력 영상 위에 눈이 쌓이는 화면을 시작한다. */
+export async function startApp(root: Document): Promise<void> {
   // 권한 안내 문구는 index.html 의 첫 화면에 이미 있다. 권한을 묻기 전에 그려져 있도록 하기 위해서다.
-  const board = new StatusBoard(find(root, 'status', HTMLElement));
+  const toast = new Toast(find(root, 'toast', HTMLElement));
+  const board = new StatusBoard(find(root, 'status', HTMLElement), toast);
   const loader = new ModelLoader(board);
   board.onRetry = () => void loader.load();
   void loader.load();
 
-  const camera = await startCamera(video);
-  board.setCamera(camera);
-  if (camera !== 'ready') return;
+  const { scene, canvas } = createScene(root);
+  const player = new Player(scene, canvas, loader);
+  loader.onReady = () => {
+    player.refresh();
+  };
 
-  const scene = new Scene(canvas, context, video);
-  fitToScreen(canvas, video, scene);
+  // 카메라 권한을 기다리는 동안에도 파일을 불러오고 조절할 수 있게, 도구를 먼저 보여 준다.
   renderControls(find(root, 'sliders', HTMLElement), scene);
   find(root, 'controls', HTMLElement).hidden = false;
   find(root, 'shake', HTMLButtonElement).addEventListener('click', () => {
     scene.shake();
   });
-  watchFrames(video, (now) => {
-    if (loader.current !== null) scene.sense(loader.current, now);
-  });
   animate((dt) => {
     scene.draw(dt);
   });
+
+  const inputs = new Inputs(player, board, toast, {
+    file: find(root, 'file', HTMLInputElement),
+    cameraButton: find(root, 'use-camera', HTMLButtonElement),
+  });
+  await inputs.useCamera();
 }
~~~~

## `src/ui/camera.ts`

~~~~diff
@@ -1,11 +1,13 @@
-import type { CameraState } from './status';
+import type { Source } from './source';
+import type { CameraFailure } from './status';
+import { offscreenVideo, VideoSource } from './video-source';
 
 /** 요청하는 카메라 해상도. 기기가 지원하는 가장 가까운 값으로 열린다. */
 const IDEAL_WIDTH = 1280;
 const IDEAL_HEIGHT = 720;
 
 /** 카메라를 열지 못한 이유. 브라우저가 알려 주는 오류 이름으로 구분한다. */
-export function failure(error: unknown): CameraState {
+export function failure(error: unknown): CameraFailure {
   if (!(error instanceof DOMException)) return 'unsupported';
   switch (error.name) {
     case 'NotAllowedError':
@@ -22,18 +24,31 @@ export function failure(error: unknown): CameraState {
   }
 }
 
-/** 전면 카메라를 video 에 연결하고 재생한다. 성공하면 'ready', 아니면 그 이유를 돌려준다. */
-export async function startCamera(video: HTMLVideoElement): Promise<CameraState> {
+/** 전면 카메라를 연다. 성공하면 입력을, 아니면 열지 못한 이유를 돌려준다. */
+export async function openCamera(): Promise<Source | CameraFailure> {
   // HTTPS가 아니거나 오래된 브라우저에서는 mediaDevices 자체가 없다.
   if (!('mediaDevices' in navigator)) return 'unsupported';
+  let stream: MediaStream;
   try {
-    video.srcObject = await navigator.mediaDevices.getUserMedia({
+    stream = await navigator.mediaDevices.getUserMedia({
       video: { facingMode: 'user', width: { ideal: IDEAL_WIDTH }, height: { ideal: IDEAL_HEIGHT } },
       audio: false,
     });
+  } catch (error) {
+    return failure(error);
+  }
+  const video = offscreenVideo();
+  video.srcObject = stream;
+  // 이 입력이 연 스트림과 영상 요소만 정리한다.
+  const release = (): void => {
+    for (const track of stream.getTracks()) track.stop();
+    video.remove();
+  };
+  try {
     await video.play();
-    return 'ready';
+    return new VideoSource(video, true, release);
   } catch (error) {
+    release();
     return failure(error);
   }
 }
~~~~

## `src/ui/demo-source.ts`

~~~~diff
@@ -0,0 +1,152 @@
+import type { Grid } from '../domain/grid';
+import type { Source, SourceHandlers } from './source';
+
+const WIDTH = 640;
+const HEIGHT = 480;
+const MS_PER_SECOND = 1000;
+const OPAQUE = 255;
+/** 픽셀 하나의 값 수(RGBA)와, 그중 불투명도의 위치 */
+const CHANNELS = 4;
+const ALPHA = 3;
+
+/** 타원. 좌표와 크기는 화면 높이에 대한 비율이고, x 는 가운데에서 잰다. */
+interface Ellipse {
+  readonly kind: 'ellipse';
+  readonly x: number;
+  readonly y: number;
+  readonly rx: number;
+  readonly ry: number;
+}
+
+/** 팔다리처럼 한쪽 끝에서 뻗은 둥근 막대. angle 은 위쪽에서 잰 기울기, swing 은 흔드는 폭(라디안). */
+interface Limb {
+  readonly kind: 'limb';
+  readonly x: number;
+  readonly y: number;
+  readonly length: number;
+  readonly width: number;
+  readonly angle: number;
+  readonly swing: number;
+}
+
+type Part = Ellipse | Limb;
+
+/** 예시 사람의 몸. 뒤에 있는 것부터 그린다. */
+const FIGURE: readonly Part[] = [
+  { kind: 'ellipse', x: 0, y: 0.31, rx: 0.14, ry: 0.17 },
+  { kind: 'limb', x: 0, y: 0.62, length: 0.2, width: 0.12, angle: 0, swing: 0 },
+  { kind: 'ellipse', x: 0, y: 0.98, rx: 0.4, ry: 0.4 },
+  { kind: 'limb', x: 0.3, y: 0.75, length: 0.38, width: 0.09, angle: -0.5, swing: 0.6 },
+  { kind: 'limb', x: -0.3, y: 0.75, length: 0.36, width: 0.09, angle: 0.45, swing: 0 },
+];
+
+/** 흰 눈이 보이도록 배경은 회색 한 가지, 사람은 검정 실루엣으로만 그린다. */
+const COLOR = { backdrop: '#c8c8c8', body: '#000', mask: '#fff' };
+/** 몸이 좌우로 흔들리는 폭(화면 너비 비율)과 빠르기, 팔을 흔드는 빠르기(라디안/초) */
+const SWAY = 0.05;
+const SWAY_RATE = 0.5;
+const WAVE_RATE = 1.1;
+
+function drawPart(context: CanvasRenderingContext2D, part: Part, time: number): void {
+  const x = part.x * HEIGHT;
+  const y = part.y * HEIGHT;
+  context.beginPath();
+  if (part.kind === 'ellipse') {
+    context.ellipse(x, y, part.rx * HEIGHT, part.ry * HEIGHT, 0, 0, 2 * Math.PI);
+    context.fill();
+    return;
+  }
+  const angle = part.angle + Math.sin(time * WAVE_RATE) * part.swing;
+  context.lineWidth = part.width * HEIGHT;
+  context.moveTo(x, y);
+  context.lineTo(
+    x + Math.sin(angle) * part.length * HEIGHT,
+    y - Math.cos(angle) * part.length * HEIGHT,
+  );
+  context.stroke();
+}
+
+/** 몸을 color 로 그린다. */
+function drawFigure(context: CanvasRenderingContext2D, time: number, color: string): void {
+  context.save();
+  context.translate(WIDTH / 2 + Math.sin(time * SWAY_RATE) * SWAY * WIDTH, 0);
+  context.fillStyle = color;
+  context.strokeStyle = color;
+  context.lineCap = 'round';
+  for (const part of FIGURE) drawPart(context, part, time);
+  context.restore();
+}
+
+function context2d(canvas: HTMLCanvasElement, readBack = false): CanvasRenderingContext2D {
+  const context = canvas.getContext('2d', { willReadFrequently: readBack });
+  if (context === null) throw new Error('캔버스를 만들 수 없습니다.');
+  return context;
+}
+
+function canvasOf(width: number, height: number): HTMLCanvasElement {
+  const canvas = document.createElement('canvas');
+  canvas.width = width;
+  canvas.height = height;
+  return canvas;
+}
+
+/**
+ * 카메라를 쓸 수 없을 때 보여 주는 예시 실루엣.
+ * 사람 모양을 직접 그리므로, 어디가 사람인지 모델 없이 그림에서 바로 안다.
+ */
+export class DemoSource implements Source {
+  readonly mirrored = false;
+  /** 사람 모양을 직접 그리므로 모델이 필요 없다. */
+  readonly mode = null;
+  readonly width = WIDTH;
+  readonly height = HEIGHT;
+  private readonly picture = canvasOf(WIDTH, HEIGHT);
+  private readonly mask = canvasOf(WIDTH, HEIGHT);
+  private readonly cells = canvasOf(1, 1);
+  private frameRequest = 0;
+
+  get image(): CanvasImageSource {
+    return this.picture;
+  }
+
+  start(handlers: SourceHandlers): void {
+    const next = (now: number): void => {
+      this.render(now / MS_PER_SECOND);
+      handlers.onFrame();
+      this.frameRequest = requestAnimationFrame(next);
+    };
+    this.frameRequest = requestAnimationFrame(next);
+  }
+
+  /** 다음 프레임이 곧 오므로 따로 할 일이 없다. */
+  refresh(): void {
+    return;
+  }
+
+  /** 사람 모양 그림을 격자 크기로 줄여, 칸마다 덮인 정도를 신뢰도로 쓴다. */
+  presence(grid: Grid): Float32Array {
+    this.cells.width = grid.cols;
+    this.cells.height = grid.rows;
+    const context = context2d(this.cells, true);
+    context.drawImage(this.mask, 0, 0, grid.cols, grid.rows);
+    const { data } = context.getImageData(0, 0, grid.cols, grid.rows);
+    return Float32Array.from({ length: grid.cols * grid.rows }, (_, i) => {
+      const alpha = data[i * CHANNELS + ALPHA] ?? 0;
+      return alpha / OPAQUE;
+    });
+  }
+
+  stop(): void {
+    cancelAnimationFrame(this.frameRequest);
+  }
+
+  private render(time: number): void {
+    const picture = context2d(this.picture);
+    picture.fillStyle = COLOR.backdrop;
+    picture.fillRect(0, 0, WIDTH, HEIGHT);
+    drawFigure(picture, time, COLOR.body);
+    const mask = context2d(this.mask);
+    mask.clearRect(0, 0, WIDTH, HEIGHT);
+    drawFigure(mask, time, COLOR.mask);
+  }
+}
~~~~

## `src/ui/image-source.ts`

~~~~diff
@@ -0,0 +1,48 @@
+import type { Grid } from '../domain/grid';
+import type { PersonSegmenter } from '../vision/segmenter';
+import type { Source, SourceHandlers } from './source';
+
+/**
+ * 불러온 사진을 입력으로 쓴다. 바뀌지 않는 그림이라 시작할 때 한 번만 알린다.
+ * 격자나 모델이 바뀌면 같은 그림을 다시 알린다.
+ */
+export class ImageSource implements Source {
+  readonly mirrored = false;
+  readonly mode = 'IMAGE';
+  private onFrame: () => void = () => undefined;
+
+  constructor(
+    private readonly picture: HTMLImageElement,
+    private readonly release: () => void,
+  ) {}
+
+  get image(): CanvasImageSource {
+    return this.picture;
+  }
+
+  get width(): number {
+    return this.picture.naturalWidth;
+  }
+
+  get height(): number {
+    return this.picture.naturalHeight;
+  }
+
+  start(handlers: SourceHandlers): void {
+    this.onFrame = handlers.onFrame;
+    this.onFrame();
+  }
+
+  refresh(): void {
+    this.onFrame();
+  }
+
+  presence(grid: Grid, segmenter: PersonSegmenter | null): Float32Array | null {
+    const frame = { source: this.picture, width: this.width, height: this.height };
+    return segmenter?.measureStill(frame, grid) ?? null;
+  }
+
+  stop(): void {
+    this.release();
+  }
+}
~~~~

## `src/ui/inputs.ts`

~~~~diff
@@ -0,0 +1,77 @@
+import { openCamera } from './camera';
+import { DemoSource } from './demo-source';
+import { openFile } from './media';
+import type { Player } from './player';
+import type { Source } from './source';
+import type { InputState, StatusBoard } from './status';
+import type { Toast } from './toast';
+
+/** 열 수 없는 파일을 골랐을 때 띄우는 안내와 그 시간 */
+const UNREADABLE_TEXT = '이 파일은 열 수 없어요. 다른 영상이나 사진을 골라 주세요.';
+const UNREADABLE_MS = 4000;
+
+export interface InputElements {
+  readonly file: HTMLInputElement;
+  readonly cameraButton: HTMLButtonElement;
+}
+
+/** 어떤 입력을 쓸지 정한다. 카메라가 기본이고, 못 쓰면 예시 실루엣, 사용자가 고르면 파일이다. */
+export class Inputs {
+  /**
+   * 입력 요청에 매기는 순번과, 지금 화면에 보이는 입력의 순번.
+   * 여는 데 오래 걸린 입력은 그 뒤에 요청해 먼저 보인 입력을 덮지 않는다.
+   * 열지 못한 요청은 아무것도 보이지 않으므로, 앞서 기다리던 요청을 막지 않는다.
+   */
+  private requested = 0;
+  private shown = 0;
+
+  constructor(
+    private readonly player: Player,
+    private readonly board: StatusBoard,
+    private readonly toast: Toast,
+    private readonly elements: InputElements,
+  ) {
+    elements.file.addEventListener('change', () => void this.openChosen());
+    elements.cameraButton.addEventListener('click', () => void this.useCamera());
+  }
+
+  /** 카메라를 켠다. 쓸 수 없으면 그 이유와 함께 예시 실루엣을 보여 준다. */
+  async useCamera(): Promise<void> {
+    const request = ++this.requested;
+    this.board.setInput({ kind: 'asking' });
+    const result = await openCamera();
+    if (typeof result === 'string') {
+      this.show(request, new DemoSource(), { kind: 'demo', reason: result });
+    } else {
+      this.show(request, result, { kind: 'camera' });
+    }
+  }
+
+  /** 고른 파일을 연다. 열 수 없으면 지금 입력을 그대로 두고 잠깐 알린다. */
+  private async openChosen(): Promise<void> {
+    const { file } = this.elements;
+    const chosen = file.files?.[0];
+    // 같은 파일을 다시 골라도 change 가 일어나도록 비운다.
+    file.value = '';
+    if (chosen === undefined) return;
+    const request = ++this.requested;
+    const source = await openFile(chosen);
+    if (source === null) {
+      this.toast.show(UNREADABLE_TEXT, UNREADABLE_MS);
+      return;
+    }
+    this.show(request, source, { kind: 'file' });
+  }
+
+  /** 지금 보이는 입력보다 나중에 요청한 입력만 보여 준다. 아니면 이 입력은 정리한다. */
+  private show(request: number, source: Source, input: InputState): void {
+    if (request < this.shown) {
+      source.stop();
+      return;
+    }
+    this.shown = request;
+    this.player.play(source);
+    this.board.setInput(input);
+    this.elements.cameraButton.hidden = input.kind === 'camera';
+  }
+}
~~~~

## `src/ui/media.ts`

~~~~diff
@@ -0,0 +1,48 @@
+import { ImageSource } from './image-source';
+import type { Source } from './source';
+import { offscreenVideo, VideoSource } from './video-source';
+
+async function openVideo(file: File): Promise<Source | null> {
+  const url = URL.createObjectURL(file);
+  const clip = offscreenVideo();
+  clip.src = url;
+  clip.loop = true;
+  const release = (): void => {
+    clip.pause();
+    clip.remove();
+    URL.revokeObjectURL(url);
+  };
+  // 재생할 수 없는 영상이면 play() 가 거부된다.
+  const playable = await clip.play().then(
+    () => true,
+    () => false,
+  );
+  if (playable) return new VideoSource(clip, false, release);
+  release();
+  return null;
+}
+
+async function openImage(file: File): Promise<Source | null> {
+  const url = URL.createObjectURL(file);
+  const picture = new Image();
+  picture.src = url;
+  const release = (): void => {
+    URL.revokeObjectURL(url);
+  };
+  // 읽을 수 없는 그림이면 decode() 가 거부된다.
+  const decoded = await picture.decode().then(
+    () => true,
+    () => false,
+  );
+  if (decoded) return new ImageSource(picture, release);
+  release();
+  return null;
+}
+
+/** 사용자가 고른 영상이나 사진 파일을 입력으로 연다. 열 수 없는 파일이면 null. */
+export async function openFile(file: File): Promise<Source | null> {
+  if (file.type.startsWith('video/')) return openVideo(file);
+  if (file.type.startsWith('image/')) return openImage(file);
+  // 종류를 알려 주지 않는 파일 선택기도 있어, 사진으로 열어 보고 안 되면 영상으로 열어 본다.
+  return (await openImage(file)) ?? openVideo(file);
+}
~~~~

## `src/ui/model.ts`

~~~~diff
@@ -1,4 +1,4 @@
-import { PersonSegmenter } from '../vision/segmenter';
+import { PersonSegmenter, type SegmenterMode } from '../vision/segmenter';
 import type { StatusBoard } from './status';
 
 /**
@@ -7,9 +7,12 @@ import type { StatusBoard } from './status';
  */
 const SLOW_AFTER_MS = 15_000;
 
-/** 사람 인식 모델을 한 번만 불러오고, 상태를 상태 문구에 알린다. */
+/** 사람 인식 모델을 한 번만 불러오고, 지금 입력에 맞는 모드로 맞춘다. 상태는 상태 문구에 알린다. */
 export class ModelLoader {
   current: PersonSegmenter | null = null;
+  /** 모델이 준비되거나 모드가 바뀌어 다시 인식할 수 있게 되면 부른다. */
+  onReady: () => void = () => undefined;
+  private mode: SegmenterMode = 'VIDEO';
   private loading = false;
 
   constructor(private readonly board: StatusBoard) {
@@ -18,21 +21,42 @@ export class ModelLoader {
     });
   }
 
+  /** 모델을 불러온다. 이미 있으면 지금 모드로 다시 맞춰 본다. */
   async load(): Promise<void> {
-    if (this.loading || this.current !== null) return;
+    if (this.current !== null) {
+      this.use(this.mode);
+      return;
+    }
+    if (this.loading) return;
     this.loading = true;
     this.board.setModel({ kind: 'loading' });
     const slow = setTimeout(() => {
       this.board.setModel({ kind: 'slow' });
     }, SLOW_AFTER_MS);
     try {
       this.current = await PersonSegmenter.load();
-      this.board.setModel({ kind: 'ready' });
+      this.use(this.mode);
     } catch {
       this.board.setModel({ kind: 'failed', offline: !navigator.onLine });
     } finally {
       clearTimeout(slow);
       this.loading = false;
     }
   }
+
+  /** 지금 입력이 쓰는 모드로 맞춘다. 모델이 아직 없으면 불러온 뒤에 맞춘다. */
+  use(mode: SegmenterMode): void {
+    this.mode = mode;
+    const segmenter = this.current;
+    if (segmenter === null) return;
+    segmenter.use(mode).then(
+      () => {
+        this.board.setModel({ kind: 'ready' });
+        this.onReady();
+      },
+      () => {
+        this.board.setModel({ kind: 'failed', offline: !navigator.onLine });
+      },
+    );
+  }
 }
~~~~

## `src/ui/player.ts`

~~~~diff
@@ -0,0 +1,52 @@
+import type { ModelLoader } from './model';
+import type { Scene } from './scene';
+import type { Source } from './source';
+
+/**
+ * 지금 재생 중인 입력을 하나만 둔다. 바꿀 때 이전 입력을 멈추고, 모델을 새 입력의 모드로 맞추고,
+ * 캔버스 비율을 새 입력에 맞춘다. 새 프레임마다 사람을 찾아 눈에 넘긴다.
+ */
+export class Player {
+  private current: Source | null = null;
+
+  constructor(
+    private readonly scene: Scene,
+    private readonly canvas: HTMLCanvasElement,
+    private readonly models: ModelLoader,
+  ) {
+    scene.onRegrid = () => {
+      this.refresh();
+    };
+  }
+
+  /** 격자나 모델이 바뀌었다. 새 프레임이 오지 않는 입력도 다시 인식되게 한다. */
+  refresh(): void {
+    this.current?.refresh();
+  }
+
+  play(source: Source): void {
+    this.current?.stop();
+    this.current = source;
+    this.scene.use(source);
+    if (source.mode !== null) this.models.use(source.mode);
+    this.matchRatio(source);
+    source.start({
+      onFrame: () => {
+        this.sense(source);
+      },
+      onResize: () => {
+        this.matchRatio(source);
+      },
+    });
+  }
+
+  private sense(source: Source): void {
+    const confidence = source.presence(this.scene.grid, this.models.current);
+    if (confidence !== null) this.scene.sense(confidence);
+  }
+
+  /** 캔버스의 보이는 비율을 입력 비율에 맞춘다. 실제 크기는 CSS가 정한다. */
+  private matchRatio(source: Source): void {
+    this.canvas.style.setProperty('--ratio', `${String(source.width)} / ${String(source.height)}`);
+  }
+}
~~~~

## `src/ui/scene.ts`

~~~~diff
@@ -1,30 +1,44 @@
 import { SnowWorld, type SnowSettings } from '../domain/world';
-import type { PersonSegmenter } from '../vision/segmenter';
 import { DEFAULT_FLAKE_OPACITY, drawScene } from './renderer';
+import type { Grid } from '../domain/grid';
+import type { Source } from './source';
 import { DEFAULT_CELL, fitStage, type Stage } from './stage';
 
 /**
- * 카메라 영상 위의 눈.
+ * 입력 영상 위의 눈.
  * 크기의 기준은 캔버스가 화면에 보이는 크기 하나다. 그 크기가 바뀌면 resize 로 다시 맞춘다.
  */
 export class Scene {
   private stage: Stage = fitStage(1, 1, DEFAULT_CELL);
   private world = new SnowWorld(this.stage.grid);
   private pixelRatio = 1;
+  /** 그릴 입력. 처음 입력이 정해지기 전에는 없다. */
+  private source: Source | null = null;
+  /** 격자가 새로 만들어지면 부른다. 새 격자로 사람을 다시 찾아야 하기 때문이다. */
+  onRegrid: () => void = () => undefined;
   /** 눈송이 진하기(0~1). 그리기에만 쓰는 값이라 눈 설정과 따로 둔다. */
   flakeOpacity = DEFAULT_FLAKE_OPACITY;
 
   constructor(
     private readonly canvas: HTMLCanvasElement,
     private readonly context: CanvasRenderingContext2D,
-    private readonly video: HTMLVideoElement,
   ) {}
 
+  /** 입력을 바꾼다. 다른 장면이 되므로 쌓인 눈은 지운다. */
+  use(source: Source): void {
+    this.source = source;
+    this.world = new SnowWorld(this.stage.grid, Math.random, this.world.settings);
+  }
+
   /** 슬라이더가 바꾸는 눈 설정 */
   get settings(): SnowSettings {
     return this.world.settings;
   }
 
+  get grid(): Grid {
+    return this.stage.grid;
+  }
+
   get cell(): number {
     return this.stage.cell;
   }
@@ -46,22 +60,20 @@ export class Scene {
     this.world.shake();
   }
 
-  /** 새 카메라 프레임에서 사람을 찾아 눈에 반영한다. */
-  sense(segmenter: PersonSegmenter, timestamp: number): void {
-    const { video } = this;
-    const frame = { source: video, width: video.videoWidth, height: video.videoHeight };
-    const confidence = segmenter.measure(frame, this.stage.grid, timestamp);
-    if (confidence !== null) this.world.sense(confidence);
+  /** 칸마다 사람일 신뢰도를 눈에 반영한다. */
+  sense(confidence: ArrayLike<number>): void {
+    this.world.sense(confidence);
   }
 
   /** dt 초만큼 눈을 움직이고 그린다. */
   draw(dt: number): void {
+    if (this.source === null) return;
     this.world.step(dt);
     const ratio = this.pixelRatio;
     this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
-    drawScene(this.context, this.video, this.world, {
+    drawScene(this.context, this.source.image, this.world, {
       stage: this.stage,
-      mirrored: true,
+      mirrored: this.source.mirrored,
       flakeOpacity: this.flakeOpacity,
     });
   }
@@ -72,5 +84,6 @@ export class Scene {
     this.stage = next;
     if (next.grid.cols === grid.cols && next.grid.rows === grid.rows) return;
     this.world = new SnowWorld(next.grid, Math.random, this.world.settings);
+    this.onRegrid();
   }
 }
~~~~

## `src/ui/source.ts`

~~~~diff
@@ -0,0 +1,32 @@
+import type { Grid } from '../domain/grid';
+import type { PersonSegmenter, SegmenterMode } from '../vision/segmenter';
+
+/** 새 프레임과 크기 변화를 알려 받을 곳 */
+export interface SourceHandlers {
+  readonly onFrame: () => void;
+  readonly onResize: () => void;
+}
+
+/**
+ * 화면에 그릴 그림과, 그 안에서 사람이 어디 있는지를 알려 주는 입력.
+ * 카메라, 불러온 영상과 사진, 예시 실루엣이 모두 이 모양을 따른다.
+ */
+export interface Source {
+  /** 화면에 그릴 그림 */
+  readonly image: CanvasImageSource;
+  /** 그림의 크기(px). 카메라는 기기를 돌리면 바뀐다. */
+  readonly width: number;
+  readonly height: number;
+  /** 셀카처럼 좌우를 뒤집어 보여 줄지 */
+  readonly mirrored: boolean;
+  /** 사람을 찾는 모델의 모드. 모델 없이 아는 입력은 null. */
+  readonly mode: SegmenterMode | null;
+  /** 새 프레임이 생길 때와 크기가 바뀔 때 알린다. */
+  start(handlers: SourceHandlers): void;
+  /** 격자나 모델이 바뀌었다. 저절로 새 프레임이 오지 않는 입력은 지금 그림으로 onFrame 을 다시 알린다. */
+  refresh(): void;
+  /** 지금 그림의 칸마다 사람일 신뢰도(0~1). 알 수 없으면 null. */
+  presence(grid: Grid, segmenter: PersonSegmenter | null): Float32Array | null;
+  /** 알림을 멈추고 붙잡고 있던 자원을 놓는다. */
+  stop(): void;
+}
~~~~

## `src/ui/status.test.ts`

~~~~diff
@@ -4,30 +4,35 @@ import { describe } from './status';
 
 group('상태 문구', () => {
   it('카메라 권한을 묻기 전에는 영상이 기기 밖으로 나가지 않는다고 알린다', () => {
-    expect(describe('asking', { kind: 'loading' })?.text).toBe(ASKING_TEXT);
+    expect(describe({ kind: 'asking' }, { kind: 'loading' })?.text).toBe(ASKING_TEXT);
   });
 
-  it('카메라를 열 수 없으면 모델 상태와 상관없이 그 이유를 보여 준다', () => {
-    expect(describe('denied', { kind: 'ready' })?.text).toContain('권한');
-    expect(describe('missing', { kind: 'ready' })?.text).toContain('카메라가 없어요');
-    expect(describe('busy', { kind: 'ready' })?.text).toContain('다른 앱');
-    expect(describe('unsupported', { kind: 'failed', offline: true })).toEqual({
-      text: '이 브라우저에서는 카메라를 쓸 수 없어요.',
+  it('카메라를 못 쓰면 이유와 함께 예시로 보여 준다고 알리고, 모델 상태는 보이지 않는다', () => {
+    const failed = { kind: 'failed', offline: true } as const;
+    expect(describe({ kind: 'demo', reason: 'denied' }, failed)).toEqual({
+      text: '카메라 권한이 없어요. 예시로 보여 드릴게요. 브라우저 설정에서 카메라를 허용한 뒤 Camera를 눌러 주세요.',
       retry: false,
     });
+    expect(describe({ kind: 'demo', reason: 'missing' }, failed)?.text).toContain(
+      '카메라가 없어요',
+    );
+    expect(describe({ kind: 'demo', reason: 'busy' }, failed)?.text).toContain('다른 앱');
+    expect(describe({ kind: 'demo', reason: 'unsupported' }, failed)?.text).toContain('브라우저');
   });
 
-  it('카메라가 켜지면 모델 상태를 보여 주고, 실패했을 때만 다시 시도를 둔다', () => {
-    expect(describe('ready', { kind: 'loading' })?.retry).toBe(false);
-    expect(describe('ready', { kind: 'slow' })?.text).toContain('오래 걸리고');
-    expect(describe('ready', { kind: 'failed', offline: true })).toEqual({
+  it('카메라나 불러온 파일을 쓰면 모델 상태를 보여 주고, 실패했을 때만 다시 시도를 둔다', () => {
+    expect(describe({ kind: 'camera' }, { kind: 'loading' })?.retry).toBe(false);
+    expect(describe({ kind: 'file' }, { kind: 'slow' })?.text).toContain('오래 걸리고');
+    expect(describe({ kind: 'camera' }, { kind: 'failed', offline: true })).toEqual({
       text: '인터넷 연결이 끊겨 있어요.',
       retry: true,
     });
-    expect(describe('ready', { kind: 'failed', offline: false })?.text).toContain('불러오지');
+    expect(describe({ kind: 'file' }, { kind: 'failed', offline: false })?.text).toContain(
+      '불러오지',
+    );
   });
 
   it('모두 준비되면 아무것도 보여 주지 않는다', () => {
-    expect(describe('ready', { kind: 'ready' })).toBeNull();
+    expect(describe({ kind: 'camera' }, { kind: 'ready' })).toBeNull();
   });
 });
~~~~

## `src/ui/status.ts`

~~~~diff
@@ -1,7 +1,13 @@
 import { ASKING_TEXT } from './messages';
+import type { Toast } from './toast';
 
-/** 카메라를 열지 못한 이유까지 담은 카메라 상태 */
-export type CameraState = 'asking' | 'ready' | 'denied' | 'missing' | 'busy' | 'unsupported';
+/** 카메라를 열지 못한 이유 */
+export type CameraFailure = 'denied' | 'missing' | 'busy' | 'unsupported';
+
+/** 지금 화면에 쓰는 입력. 예시 실루엣이면 카메라를 못 쓴 이유도 함께 둔다. */
+export type InputState =
+  | { readonly kind: 'asking' | 'camera' | 'file' }
+  | { readonly kind: 'demo'; readonly reason: CameraFailure };
 
 export type ModelState =
   | { readonly kind: 'loading' | 'slow' | 'ready' }
@@ -12,13 +18,22 @@ export interface StatusMessage {
   readonly retry: boolean;
 }
 
-const CAMERA_TEXT: Record<CameraState, string | null> = {
-  asking: ASKING_TEXT,
-  ready: null,
-  denied: '카메라 권한이 없어요. 브라우저 설정에서 카메라를 허용해 주세요.',
-  missing: '사용할 수 있는 카메라가 없어요.',
-  busy: '다른 앱이 카메라를 쓰고 있어요. 그 앱을 닫고 새로고침해 주세요.',
-  unsupported: '이 브라우저에서는 카메라를 쓸 수 없어요.',
+/** 카메라로 눈이 쌓이기 시작할 때 "움직여 보세요"를 띄워 두는 시간 */
+const HINT_MS = 6000;
+const HINT_TEXT = '움직여 보세요. 쌓인 눈이 떨어져요.';
+
+/** 카메라를 못 쓴 이유와, 사용자가 풀 수 있으면 그 방법 */
+const FAILURE_TEXT: Record<CameraFailure, { readonly reason: string; readonly fix?: string }> = {
+  denied: {
+    reason: '카메라 권한이 없어요.',
+    fix: '브라우저 설정에서 카메라를 허용한 뒤 Camera를 눌러 주세요.',
+  },
+  missing: { reason: '사용할 수 있는 카메라가 없어요.' },
+  busy: {
+    reason: '다른 앱이 카메라를 쓰고 있어요.',
+    fix: '그 앱을 닫은 뒤 Camera를 눌러 주세요.',
+  },
+  unsupported: { reason: '이 브라우저에서는 카메라를 쓸 수 없어요.' },
 };
 
 function describeModel(model: ModelState): StatusMessage | null {
@@ -37,23 +52,44 @@ function describeModel(model: ModelState): StatusMessage | null {
   }
 }
 
-/** 카메라와 모델 상태를 합쳐 지금 보여 줄 문구 하나를 정한다. 카메라 문제가 먼저다. */
-export function describe(camera: CameraState, model: ModelState): StatusMessage | null {
-  const cameraText = CAMERA_TEXT[camera];
-  return cameraText === null ? describeModel(model) : { text: cameraText, retry: false };
+/**
+ * 입력과 모델 상태를 합쳐 지금 보여 줄 문구 하나를 정한다.
+ * 예시 실루엣은 모델 없이 돌아가므로, 그때는 모델 상태를 보여 주지 않는다.
+ */
+export function describe(input: InputState, model: ModelState): StatusMessage | null {
+  switch (input.kind) {
+    case 'asking':
+      return { text: ASKING_TEXT, retry: false };
+    case 'demo': {
+      const { reason, fix } = FAILURE_TEXT[input.reason];
+      const text = [reason, '예시로 보여 드릴게요.', fix].filter((part) => part !== undefined);
+      return { text: text.join(' '), retry: false };
+    }
+    case 'camera':
+    case 'file':
+      return describeModel(model);
+  }
 }
 
-/** 화면의 상태 문구. 카메라와 모델은 상태만 알리고, 무엇을 보여 줄지는 여기서 정한다. */
+/** 화면의 상태 문구. 입력과 모델은 상태만 알리고, 무엇을 보여 줄지는 여기서 정한다. */
 export class StatusBoard {
   /** "다시 시도"를 눌렀을 때 할 일 */
   onRetry: () => void = () => undefined;
-  private camera: CameraState = 'asking';
+  private input: InputState = { kind: 'asking' };
   private model: ModelState = { kind: 'loading' };
+  /** 카메라 화면이 시작됐고, 모델이 준비되면 힌트를 띄워야 한다. */
+  private hintDue = false;
 
-  constructor(private readonly element: HTMLElement) {}
+  constructor(
+    private readonly element: HTMLElement,
+    private readonly toast: Toast,
+  ) {}
 
-  setCamera(camera: CameraState): void {
-    this.camera = camera;
+  setInput(input: InputState): void {
+    const starting = input.kind === 'camera' && this.input.kind !== 'camera';
+    this.hintDue = starting || (this.hintDue && input.kind === 'camera');
+    if (input.kind !== 'camera') this.toast.hide();
+    this.input = input;
     this.render();
   }
 
@@ -63,7 +99,8 @@ export class StatusBoard {
   }
 
   private render(): void {
-    const message = describe(this.camera, this.model);
+    this.updateHint();
+    const message = describe(this.input, this.model);
     this.element.replaceChildren(message?.text ?? '');
     if (message?.retry !== true) return;
     const button = document.createElement('button');
@@ -78,4 +115,11 @@ export class StatusBoard {
     );
     this.element.append(' ', button);
   }
+
+  /** 카메라 화면이 시작될 때마다, 모델까지 준비되면 움직여 보라고 화면 위에 띄운다. */
+  private updateHint(): void {
+    if (!this.hintDue || this.model.kind !== 'ready') return;
+    this.hintDue = false;
+    this.toast.show(HINT_TEXT, HINT_MS);
+  }
 }
~~~~

## `src/ui/style.css`

~~~~diff
@@ -4,6 +4,7 @@
   --ink: #000;
   --paper: #fff;
   --muted: #f0f0f0;
+  --line: #d9d9d9;
   /* 화면, 버튼, 슬라이더 사이의 간격. 세 덩어리가 같은 간격으로 떨어져 보이게 한 값만 쓴다. */
   --space: 24px;
   /*
@@ -55,6 +56,36 @@ h1 {
   background: var(--ink);
 }
 
+/* 안내는 화면과 같은 칸에 겹쳐, 화면 아래 가운데에 띄운다. */
+#stage,
+.toast {
+  grid-row: 2;
+  grid-column: 1;
+}
+
+.toast {
+  align-self: end;
+  justify-self: center;
+  margin: 0 0 16px;
+  padding: 8px 16px;
+  border-radius: 999px;
+  background: rgb(0 0 0 / 60%);
+  color: var(--paper);
+  font-size: 14px;
+  backdrop-filter: blur(8px);
+  opacity: 0;
+  transform: translateY(4px);
+  transition:
+    opacity 0.3s,
+    transform 0.3s;
+  pointer-events: none;
+}
+
+.toast.shown {
+  opacity: 1;
+  transform: none;
+}
+
 #status {
   min-height: 1.5em;
   margin: 0;
@@ -114,40 +145,67 @@ input:focus-visible {
   content: '';
 }
 
-/* 주요 동작 버튼. 아이콘 옆에 영어 이름을 크게, 그 아래 한국어를 작게 쓴다. */
-.primary {
+/* 동작 버튼. 아이콘 옆에 영어 이름을 크게, 그 아래 한국어를 작게 쓴다. 주요 동작은 채우고, 나머지는 테두리만 둔다. */
+.primary,
+.secondary {
   display: inline-flex;
+  min-height: 44px;
   align-items: center;
   gap: 12px;
   padding: 8px 22px 8px 16px;
   border: 0;
+  border-radius: 999px;
   background: var(--muted);
+  font: inherit;
+  cursor: pointer;
   transition: transform 120ms ease;
 }
 
-.primary .label {
+.secondary {
+  padding-block: 7px;
+  border: 1px solid var(--line);
+  background: transparent;
+}
+
+/* 파일 선택 칸은 보이지 않게 두고 라벨을 버튼처럼 쓰므로, 키보드 초점은 라벨에 보여 준다. */
+.secondary:has(+ input:focus-visible) {
+  outline: 2px solid var(--ink);
+  outline-offset: 2px;
+}
+
+.primary[hidden],
+.secondary[hidden] {
+  display: none;
+}
+
+.primary .label,
+.secondary .label {
   display: grid;
   justify-items: start;
   gap: 2px;
 }
 
-.primary strong {
+.primary strong,
+.secondary strong {
   font-size: 16px;
   font-weight: 600;
   letter-spacing: 0.02em;
 }
 
-.primary small {
+.primary small,
+.secondary small {
   font-size: 11px;
   opacity: 0.65;
 }
 
-.primary:active {
+.primary:active,
+.secondary:active {
   transform: scale(0.96);
 }
 
 @media (prefers-reduced-motion: reduce) {
-  .primary {
+  .primary,
+  .secondary {
     transition: none;
   }
 }
@@ -216,8 +274,11 @@ input:focus-visible {
   color: inherit;
 }
 
-/* 카메라 영상은 캔버스에 그려서 보여 준다. 일부 모바일 브라우저는 display: none 인 영상의 프레임을 갱신하지 않아서, 보이지 않게만 둔다. */
-#camera {
+/*
+ * 화면에 보이지 않게 두는 요소(입력 영상, 파일 선택 칸).
+ * 일부 모바일 브라우저는 display: none 인 영상의 프레임을 갱신하지 않아서, 보이지 않게만 둔다.
+ */
+.offscreen {
   position: absolute;
   width: 1px;
   height: 1px;
~~~~

## `src/ui/toast.ts`

~~~~diff
@@ -0,0 +1,21 @@
+/** 화면 위에 잠깐 떴다 사라지는 안내 */
+export class Toast {
+  private timer: ReturnType<typeof setTimeout> | undefined;
+
+  constructor(private readonly element: HTMLElement) {}
+
+  /** text 를 ms 동안 보여 준다. 이미 떠 있으면 내용과 시간을 새로 잡는다. */
+  show(text: string, ms: number): void {
+    clearTimeout(this.timer);
+    this.element.textContent = text;
+    this.element.classList.add('shown');
+    this.timer = setTimeout(() => {
+      this.hide();
+    }, ms);
+  }
+
+  hide(): void {
+    clearTimeout(this.timer);
+    this.element.classList.remove('shown');
+  }
+}
~~~~

## `src/ui/video-source.ts`

~~~~diff
@@ -0,0 +1,68 @@
+import type { Grid } from '../domain/grid';
+import type { PersonSegmenter } from '../vision/segmenter';
+import type { Source, SourceHandlers } from './source';
+
+/** 화면에 보이지 않는 입력용 영상 요소를 만든다. 입력마다 하나씩 쓰고, 다 쓰면 지운다. */
+export function offscreenVideo(): HTMLVideoElement {
+  const video = document.createElement('video');
+  video.className = 'offscreen';
+  video.muted = true;
+  video.playsInline = true;
+  document.body.append(video);
+  return video;
+}
+
+/** 영상 요소(카메라, 불러온 영상)를 입력으로 쓴다. 새 프레임이 들어올 때만 사람을 찾는다. */
+export class VideoSource implements Source {
+  readonly mode = 'VIDEO';
+  private frameRequest = 0;
+  /** 마지막 프레임의 시각. 영상 모드의 모델이 프레임을 이어 보는 데 쓴다. */
+  private frameTime = 0;
+  private onResize: () => void = () => undefined;
+
+  /** release 는 이 입력이 연 것(스트림, 주소, 영상 요소)만 정리한다. */
+  constructor(
+    private readonly video: HTMLVideoElement,
+    readonly mirrored: boolean,
+    private readonly release: () => void,
+  ) {}
+
+  get image(): CanvasImageSource {
+    return this.video;
+  }
+
+  get width(): number {
+    return this.video.videoWidth;
+  }
+
+  get height(): number {
+    return this.video.videoHeight;
+  }
+
+  start(handlers: SourceHandlers): void {
+    this.onResize = handlers.onResize;
+    this.video.addEventListener('resize', this.onResize);
+    const next = (now: number): void => {
+      this.frameTime = now;
+      handlers.onFrame();
+      this.frameRequest = this.video.requestVideoFrameCallback(next);
+    };
+    this.frameRequest = this.video.requestVideoFrameCallback(next);
+  }
+
+  /** 다음 프레임이 곧 오므로 따로 할 일이 없다. */
+  refresh(): void {
+    return;
+  }
+
+  presence(grid: Grid, segmenter: PersonSegmenter | null): Float32Array | null {
+    const frame = { source: this.video, width: this.width, height: this.height };
+    return segmenter?.measure(frame, grid, this.frameTime) ?? null;
+  }
+
+  stop(): void {
+    this.video.cancelVideoFrameCallback(this.frameRequest);
+    this.video.removeEventListener('resize', this.onResize);
+    this.release();
+  }
+}
~~~~

## `src/vision/segmenter.ts`

~~~~diff
@@ -1,4 +1,4 @@
-import { ImageSegmenter } from '@mediapipe/tasks-vision';
+import { ImageSegmenter, type ImageSegmenterResult } from '@mediapipe/tasks-vision';
 import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';
 import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url';
 import modelAssetPath from './selfie_segmenter.tflite?url';
@@ -22,6 +22,12 @@ function pickDelegate(): Delegate {
   return 'GPU';
 }
 
+/**
+ * 영상 모드는 앞 프레임을 이어 보므로 프레임 시각이 늘 커져야 하고, 사진 모드는 그림을 한 장씩 따로 본다.
+ * 같은 모델이 두 모드를 오가며 쓴다.
+ */
+export type SegmenterMode = 'VIDEO' | 'IMAGE';
+
 function create(delegate: Delegate): Promise<ImageSegmenter> {
   return ImageSegmenter.createFromOptions(
     { wasmLoaderPath, wasmBinaryPath },
@@ -34,52 +40,95 @@ function create(delegate: Delegate): Promise<ImageSegmenter> {
   );
 }
 
-/** 영상 프레임에서 사람이 있는 곳을 찾는다. 모든 계산은 기기 안에서 한다. */
+interface Frame {
+  readonly source: CanvasImageSource;
+  readonly width: number;
+  readonly height: number;
+}
+
+interface GridSize {
+  readonly cols: number;
+  readonly rows: number;
+}
+
+/** 결과 마스크를 격자로 줄인다. 마스크가 없으면 null. */
+function toGrid(result: ImageSegmenterResult, grid: GridSize): Float32Array | null {
+  const mask = result.confidenceMasks?.[0];
+  if (mask === undefined) return null;
+  return sampleGrid(
+    { data: mask.getAsFloat32Array(), width: mask.width, height: mask.height },
+    grid.cols,
+    grid.rows,
+  );
+}
+
+/** 영상과 사진에서 사람이 있는 곳을 찾는다. 모든 계산은 기기 안에서 한다. */
 export class PersonSegmenter {
   private readonly input = document.createElement('canvas');
   private readonly context: CanvasRenderingContext2D;
+  /** 지금 모드. 바꾸는 중에는 null 이고, 그동안은 인식하지 않는다. */
+  private mode: SegmenterMode | null = 'VIDEO';
+  private wanted: SegmenterMode = 'VIDEO';
+  /** 모드 바꾸기를 한 번에 하나씩 차례로 한다. */
+  private switching: Promise<void> = Promise.resolve();
 
   private constructor(private readonly segmenter: ImageSegmenter) {
     const context = this.input.getContext('2d');
     if (context === null) throw new Error('캔버스를 만들 수 없습니다.');
     this.context = context;
   }
 
-  /** 모델을 불러온다. */
+  /** 모델을 영상 모드로 불러온다. */
   static async load(): Promise<PersonSegmenter> {
     return new PersonSegmenter(await create(pickDelegate()));
   }
 
+  /** 모드를 바꾼다. 모델은 그래프를 다시 만들어야 해서 비동기다. 실패하면 거부된다. */
+  use(mode: SegmenterMode): Promise<void> {
+    this.wanted = mode;
+    this.switching = this.switching.catch(() => undefined).then(() => this.apply());
+    return this.switching;
+  }
+
   /**
-   * 프레임의 칸마다 사람일 신뢰도(0~1)를 cols x rows 격자로 돌려준다.
-   * 이번 프레임에 결과가 없으면 null 이다. "사람 없음"과 구분하기 위해서다.
+   * 영상 프레임의 칸마다 사람일 신뢰도(0~1)를 cols x rows 격자로 돌려준다. timestamp 는 그 프레임의 시각이다.
+   * 결과가 없거나 영상 모드가 아니면 null 이다. "사람 없음"과 구분하기 위해서다.
    */
-  measure(
-    frame: { readonly source: CanvasImageSource; readonly width: number; readonly height: number },
-    grid: { readonly cols: number; readonly rows: number },
-    timestamp: number,
-  ): Float32Array | null {
-    this.fit(frame);
+  measure(frame: Frame, grid: GridSize, timestamp: number): Float32Array | null {
+    if (this.mode !== 'VIDEO') return null;
     let confidence: Float32Array | null = null;
-    this.segmenter.segmentForVideo(this.input, timestamp, (result) => {
-      const mask = result.confidenceMasks?.[0];
-      if (mask === undefined) return;
-      confidence = sampleGrid(
-        { data: mask.getAsFloat32Array(), width: mask.width, height: mask.height },
-        grid.cols,
-        grid.rows,
-      );
+    this.segmenter.segmentForVideo(this.fit(frame), timestamp, (result) => {
+      confidence = toGrid(result, grid);
     });
     return confidence;
   }
 
+  /** 사진 한 장에서 measure 와 같은 격자를 돌려준다. 사진 모드가 아니면 null 이다. */
+  measureStill(frame: Frame, grid: GridSize): Float32Array | null {
+    if (this.mode !== 'IMAGE') return null;
+    let confidence: Float32Array | null = null;
+    this.segmenter.segment(this.fit(frame), (result) => {
+      confidence = toGrid(result, grid);
+    });
+    return confidence;
+  }
+
+  private async apply(): Promise<void> {
+    const mode = this.wanted;
+    if (this.mode === mode) return;
+    this.mode = null;
+    await this.segmenter.setOptions({ runningMode: mode });
+    this.mode = mode;
+  }
+
   /** 프레임을 모델 입력 크기로 줄여 그린다. 크기가 바뀔 때만 캔버스를 다시 잡는다. */
-  private fit(frame: { readonly source: CanvasImageSource; width: number; height: number }): void {
+  private fit(frame: Frame): HTMLCanvasElement {
     const height = Math.round((INPUT_WIDTH * frame.height) / frame.width);
     if (this.input.width !== INPUT_WIDTH || this.input.height !== height) {
       this.input.width = INPUT_WIDTH;
       this.input.height = height;
     }
     this.context.drawImage(frame.source, 0, 0, this.input.width, this.input.height);
+    return this.input;
   }
 }
~~~~
