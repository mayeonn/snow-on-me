# Commit 4a253e2 — 파일 변경 내역

[← 커밋 기록](../records/26-pr.md#commit-4a253e2)

GitHub에서 조회한 파일별 변경 내역입니다. 텍스트 패치는 조회된 diff hunk를 그대로 보존했습니다. 바이너리 변경은 패치 대신 파일명과 상태만 표시합니다.

| 파일 | 상태 | 추가 | 삭제 |
| --- | --- | ---: | ---: |
| `docs/architecture.md` | modified | 1 | 1 |
| `src/main.ts` | modified | 1 | 1 |
| `src/ui/help-guide.test.ts` | modified | 8 | 38 |
| `src/ui/help-guide.ts` | modified | 20 | 19 |
| `src/ui/inputs.ts` | modified | 22 | 23 |

## `docs/architecture.md`

~~~~diff
@@ -38,7 +38,7 @@
 
 `main.ts`가 모듈을 만들어 서로 넘겨준다. 만든 뒤에 알릴 일(격자가 바뀜, 화면에 맞춘 기본값이 바뀜, 모델이 준비됨, 새 입력이 올라옴, 보이는 입력의 상태가 바뀜, 보이는 크기나 캔버스의 픽셀 수가 바뀜, 조작이 있음, 조작이 오래 없음, 안내 토스트를 띄움)은 `EventTarget` 이벤트로 알리고, 받는 쪽이 생성자에서 구독한다. 첫 방문 도움말처럼 서로 모르는 모듈을 잇는 일은 `main.ts`가 구독해 잇는다.
 
-화면 배치(넓은 화면에서 촬영 화면 옆에 슬라이더 열)는 CSS가 정한다. 같은 판단을 TypeScript에 다시 적지 않도록, CSS가 `--layout` 변수로 배치를 알리고 `screen.ts`가 읽는다. 화면에 맞춘 기본값(블록 크기, 눈 양)도 `screen.ts`가 계산해 장면에 넘기고, 장면은 사용자가 고르지 않은 값에만 쓴다. 배치 경계는 `style.css` 맨 위의 `@custom-media`에서만 정의하고, 빌드 때 Vite가 Lightning CSS로 풀어 쓴다.
+화면 배치(넓은 화면에서 촬영 화면 옆에 슬라이더 열)는 CSS가 정한다. 같은 판단을 TypeScript에 다시 적지 않도록, CSS가 `--layout` 변수로 배치를 알리고 `screen.ts`가 읽는다. 화면에 맞춘 기본값(블록 크기, 눈 양)은 `screen.ts`가 보이는 크기와 배치로 `defaults.ts`에서 구해 장면에 넘기고, 장면은 사용자가 고르지 않은 값에만 쓴다. 배치 경계는 `style.css` 맨 위의 `@custom-media`에서만 정의하고, 빌드 때 Vite가 Lightning CSS로 풀어 쓴다.
 
 ## 영상은 기기 밖으로 나가지 않는다
~~~~

## `src/main.ts`

~~~~diff
@@ -62,13 +62,13 @@ animate((dt, now) => {
 
 const recordButton = find(document, 'record', HTMLButtonElement);
 const cameraButton = find(document, 'use-camera', HTMLButtonElement);
-// 카메라가 돌아왔는데 전환 버튼이 보이지 않으면, 잃은 키보드 초점은 가까운 녹화 버튼으로 옮긴다.
 const flip = new FlipButton(find(document, 'flip-camera', HTMLButtonElement));
 const inputs = new Inputs(
   { player, board, toast, flip, idle: new IdleWatch(window, IDLE_MS) },
   {
     file: find(document, 'file', HTMLInputElement),
     cameraButton,
+    // 카메라 쪽 버튼(Camera, 전면·후면 전환)이 숨을 때, 잃은 키보드 초점은 가까운 녹화 버튼으로 옮긴다.
     focusFallback: recordButton,
   },
 );
~~~~

## `src/ui/help-guide.test.ts`

~~~~diff
@@ -2,36 +2,18 @@ import { describe, expect, it } from 'vitest';
 import { HelpGuide, type SeenStore } from './help-guide';
 import type { InputState } from './status';
 
-/**
- * 브라우저처럼 열고 닫는 도움말 창. 열렸는지는 바로 :popover-open 으로 답하고, toggle 이벤트는 나중에(flush) 보낸다.
- */
+/** 브라우저처럼 열고 닫기 직전에 beforetoggle(newState)을 그 자리에서 보내는 도움말 창 */
 class FakeHelp extends EventTarget {
   shown = 0;
-  private open = false;
-  private pending = false;
 
   showPopover(): void {
     this.shown += 1;
-    this.open = true;
-    this.pending = true;
+    this.toggle('open');
   }
 
-  matches(): boolean {
-    return this.open;
-  }
-
-  /** 미뤄 둔 toggle 을 보낸다. */
-  flush(): void {
-    if (!this.pending) return;
-    this.pending = false;
-    this.dispatchEvent(new Event('toggle'));
-  }
-
-  /** 사용자가 열거나 닫는다. toggle 은 바로 보낸다. */
-  toggle(state: 'open' | 'closed'): void {
-    this.open = state === 'open';
-    this.pending = false;
-    this.dispatchEvent(new Event('toggle'));
+  /** 열거나 닫는다(사용자가 누르거나 showPopover 가 연다). */
+  toggle(newState: 'open' | 'closed'): void {
+    this.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState }));
   }
 }
 
@@ -83,7 +65,6 @@ describe('처음 온 기기의 도움말', () => {
     const first = visit(store);
     expect(first.guide.first).toBe(true);
     first.guide.welcome(camera);
-    first.help.flush();
     first.guide.welcome(camera);
     expect(first.help.shown).toBe(1);
 
@@ -116,29 +97,19 @@ describe('처음 온 기기의 도움말', () => {
     expect(help.shown).toBe(0);
   });
 
-  it('창이 열렸다는 toggle 이 오기 전에 다시 불려도 한 번만 띄우고, 그 사이 안내를 미룬다', () => {
-    const { help, hints, guide } = visit(memoryStore());
-    guide.welcome(camera);
-    guide.welcome(camera);
-    expect(help.shown).toBe(1);
-    expect(hints.held).toBe(true);
-    help.flush();
-    expect(hints.held).toBe(true);
-  });
-
-  it('띄운 창이 toggle 이 오기 전에 닫혀도(이벤트가 하나로 합쳐짐) 본 것으로 기억하고 안내를 미루지 않는다', () => {
+  it('띄우는 그 자리에서 본 것으로 기억하고 안내를 미루며, 닫으면 안내를 풀어 준다', () => {
     const store = memoryStore();
     const { help, hints, guide } = visit(store);
     guide.welcome(camera);
+    expect(visit(store).guide.first).toBe(false);
+    expect(hints.held).toBe(true);
     help.toggle('closed');
     expect(hints.held).toBe(false);
-    expect(visit(store).guide.first).toBe(false);
   });
 
   it('저장소에 쓰지 못해도 이번 방문에는 한 번만 띄운다', () => {
     const { help, guide } = visit(lockedStore);
     guide.welcome(camera);
-    help.flush();
     help.toggle('closed');
     guide.welcome(camera);
     expect(help.shown).toBe(1);
@@ -150,7 +121,6 @@ describe('안내 토스트 미루기', () => {
     const { help, hints, guide } = visit(memoryStore());
     expect(hints.held).toBe(true);
     guide.welcome(camera);
-    help.flush();
     expect(hints.held).toBe(true);
     help.toggle('closed');
     expect(hints.held).toBe(false);
~~~~

## `src/ui/help-guide.ts`

~~~~diff
@@ -6,10 +6,17 @@ const SEEN_KEY = 'snow-on-me:help-seen';
 /** 본 적이 있는지 기억하는 곳. 기기에서는 localStorage 다. */
 export type SeenStore = Pick<Storage, 'getItem' | 'setItem'>;
 
-/** 도움말 창(popover)에서 이 모듈이 쓰는 부분. 열고 닫힌 뒤에 toggle 이벤트를 보내고, 열려 있으면 :popover-open 에 맞는다. */
+/**
+ * 도움말 창(popover)에서 이 모듈이 쓰는 부분.
+ * 열고 닫기 직전에 beforetoggle 이벤트(newState)를 그 자리에서 보낸다. showPopover() 안에서도 바로 온다.
+ */
 export interface Popover extends EventTarget {
   showPopover(): void;
-  matches(selector: ':popover-open'): boolean;
+}
+
+/** 이 beforetoggle 이 창을 여는 것인지 */
+function isOpening(event: Event): boolean {
+  return 'newState' in event && event.newState === 'open';
 }
 
 export interface HelpGuideParts {
@@ -31,12 +38,19 @@ export class HelpGuide {
   readonly first: boolean;
   /** 이번 방문에 도움말을 연 적이 있는지 */
   private opened = false;
+  /** 도움말 창이 떠 있는지. 창이 그 자리에서 보내는 beforetoggle 로만 바꾼다. */
+  private open = false;
 
   constructor(private readonly parts: HelpGuideParts) {
     this.first = !readSeen(parts.store);
-    // 열려 있는지는 따로 들고 있지 않고, 열고 닫힐 때마다 창에 묻는다.
-    parts.help.addEventListener('toggle', () => {
-      if (this.isOpen()) this.markOpened();
+    // toggle 은 나중에 오고 빠르게 열고 닫으면 하나로 합쳐지므로, 그 자리에서 오는 beforetoggle 을 듣는다.
+    // popover 를 모르는 브라우저에서는 이벤트가 오지 않을 뿐이라, 도움말 말고는 그대로 동작한다.
+    parts.help.addEventListener('beforetoggle', (event) => {
+      this.open = isOpening(event);
+      if (this.open && !this.opened) {
+        this.opened = true;
+        writeSeen(parts.store);
+      }
       this.hold();
     });
     this.hold();
@@ -50,23 +64,10 @@ export class HelpGuide {
     if (!this.first || this.opened) return;
     if (shown === null || shown.kind === 'file') return;
     this.parts.help.showPopover();
-    // toggle 이벤트는 나중에 오므로, 기다리지 않고 바로 적는다. 그 사이 다시 불리거나 안내가 뜨지 않게 하기 위해서다.
-    this.markOpened();
-    this.hold();
-  }
-
-  private isOpen(): boolean {
-    return this.parts.help.matches(':popover-open');
-  }
-
-  private markOpened(): void {
-    if (this.opened) return;
-    this.opened = true;
-    writeSeen(this.parts.store);
   }
 
   private hold(): void {
-    this.parts.hints.holdHints(this.isOpen() || (this.first && !this.opened));
+    this.parts.hints.holdHints(this.open || (this.first && !this.opened));
   }
 }
~~~~

## `src/ui/inputs.ts`

~~~~diff
@@ -241,9 +241,9 @@ export class Inputs extends EventTarget {
       this.apply('pick-ended');
       return;
     }
-    if (!this.claim(request, source)) return;
-    this.apply('file-shown');
-    this.present({ kind: 'file' });
+    this.show(request, source, { kind: 'file' }, () => {
+      this.apply('file-shown');
+    });
   }
 
   /**
@@ -254,7 +254,7 @@ export class Inputs extends EventTarget {
     this.apply('failed');
     switch (afterCameraFailure(this.state)) {
       case 'show-demo':
-        if (this.claim(request, new DemoSource())) this.present({ kind: 'demo', reason });
+        this.show(request, new DemoSource(), { kind: 'demo', reason });
         return;
       case 'update-demo':
         this.setShown({ kind: 'demo', reason });
@@ -269,9 +269,9 @@ export class Inputs extends EventTarget {
     return {
       onEnded: () => {
         // 같은 순번으로 바꿔, 그사이 요청한 다른 입력이 있으면 그 입력이 이기게 한다.
-        if (!this.claim(request, new DemoSource())) return;
-        this.apply('ended');
-        this.present({ kind: 'demo', reason: 'ended' });
+        this.show(request, new DemoSource(), { kind: 'demo', reason: 'ended' }, () => {
+          this.apply('ended');
+        });
       },
       onPaused: (paused) => {
         // 끄지 않은 카메라만 알리므로, 멈춤이 오는 카메라는 지금 보이는 카메라다.
@@ -282,33 +282,31 @@ export class Inputs extends EventTarget {
 
   /** 연 카메라를 보여 준다. 화면에 올렸으면 그 쪽을 쓰는 카메라로 정하고 전환 버튼을 붙인다. */
   private showCamera(request: number, { source, paused, facing }: OpenedCamera): boolean {
-    if (!this.claim(request, source)) return false;
-    this.facing = facing;
-    this.flip.attach(source, this.elements.focusFallback);
-    this.apply('opened');
-    this.present({ kind: 'camera', paused });
-    return true;
+    return this.show(request, source, { kind: 'camera', paused }, () => {
+      this.facing = facing;
+      this.flip.attach(source, this.elements.focusFallback);
+      this.apply('opened');
+    });
   }
 
   /**
    * 새 입력을 화면에 올린다. 지금 보이는 입력보다 나중에 요청한 입력만 올리고, 아니면 이 입력은 정리하고 false 를 돌려준다.
-   * 올렸으면 부른 쪽이 할 일(전환 버튼, 상태 전이)을 마친 뒤 present 로 마무리한다.
+   * 올리면 settle(부른 쪽이 할 일: 상태 전이, 전환 버튼)을 하고, Camera 버튼과 키보드 초점을 정리한 뒤 마지막에 보이는 입력이 바뀌었다고 알린다.
+   * 지켜보는 쪽(도움말 창 띄우기 등)이 정리 중인 화면을 보지 않게 하기 위해서다. 새 입력을 올리는 경로는 모두 이 메서드를 거친다.
    */
-  private claim(request: number, source: Source): boolean {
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
-    return true;
-  }
-
-  /**
-   * 올린 입력에 맞춰 Camera 버튼과 키보드 초점을 정리하고, 마지막에 보이는 입력이 바뀌었다고 알린다.
-   * 지켜보는 쪽(도움말 창 띄우기 등)이 정리 중인 화면을 보지 않게, 입력을 바꾸는 경로는 모두 이것으로 끝낸다.
-   */
-  private present(input: InputState): void {
+    settle();
     const onCamera = input.kind === 'camera';
     const { cameraButton, focusFallback } = this.elements;
     // 숨기면 초점을 잃으므로, 숨기기 전에 거기 있었는지 본다.
@@ -320,6 +318,7 @@ export class Inputs extends EventTarget {
       this.flip.leave(cameraButton);
     }
     this.setShown(input);
+    return true;
   }
 
   /** 지금 화면에 보이는 입력. 없으면 null. */
~~~~
