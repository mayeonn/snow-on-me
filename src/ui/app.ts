import { renderControls } from './controls';
import { Inputs } from './inputs';
import { ModelLoader } from './model';
import { Player } from './player';
import { Scene } from './scene';
import { StatusBoard } from './status';
import { Toast } from './toast';

/** 한 프레임에 흘려보낼 시간의 상한(초). 다른 탭에 다녀온 사이의 시간은 건너뛴다. */
const MAX_FRAME_SECONDS = 0.25;
const MS_PER_SECOND = 1000;

function find<T extends HTMLElement>(root: Document, id: string, type: new () => T): T {
  const element = root.getElementById(id);
  if (!(element instanceof type)) throw new Error(`#${id} 요소가 없습니다.`);
  return element;
}

/** 화면을 그릴 때마다 frame(dt)를 부른다. */
function animate(frame: (dt: number) => void): void {
  let last = performance.now();
  const tick = (now: number): void => {
    frame(Math.min((now - last) / MS_PER_SECOND, MAX_FRAME_SECONDS));
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** 크기는 그대로인데 화면 배율만 바뀔 때(다른 배율의 모니터로 창을 옮길 때) onChange 를 부른다. */
function watchPixelRatio(onChange: () => void): void {
  const query = matchMedia(`(resolution: ${String(window.devicePixelRatio)}dppx)`);
  query.addEventListener(
    'change',
    () => {
      onChange();
      watchPixelRatio(onChange);
    },
    { once: true },
  );
}

/**
 * 캔버스가 화면에 보이는 크기가 바뀔 때(회전, 창 크기, 입력 비율) 장면을 다시 맞춘다.
 * 보이는 크기는 CSS가 입력 비율로 정한다.
 */
function fitToScreen(canvas: HTMLCanvasElement, scene: Scene): void {
  const fit = (): void => {
    scene.resize(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio);
  };
  new ResizeObserver(fit).observe(canvas);
  watchPixelRatio(fit);
}

function createScene(root: Document): { scene: Scene; canvas: HTMLCanvasElement } {
  const canvas = find(root, 'stage', HTMLCanvasElement);
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('캔버스를 만들 수 없습니다.');
  const scene = new Scene(canvas, context);
  fitToScreen(canvas, scene);
  return { scene, canvas };
}

/** 입력 영상 위에 눈이 쌓이는 화면을 시작한다. */
export async function startApp(root: Document): Promise<void> {
  // 권한 안내 문구는 index.html 의 첫 화면에 이미 있다. 권한을 묻기 전에 그려져 있도록 하기 위해서다.
  const toast = new Toast(find(root, 'toast', HTMLElement));
  const board = new StatusBoard(find(root, 'status', HTMLElement), toast);
  const loader = new ModelLoader(board);
  board.onRetry = () => void loader.load();
  void loader.load();

  const { scene, canvas } = createScene(root);
  const player = new Player(scene, canvas, loader);
  loader.onReady = () => {
    player.refresh();
  };

  // 카메라 권한을 기다리는 동안에도 파일을 불러오고 조절할 수 있게, 도구를 먼저 보여 준다.
  renderControls(find(root, 'sliders', HTMLElement), scene);
  find(root, 'controls', HTMLElement).hidden = false;
  find(root, 'shake', HTMLButtonElement).addEventListener('click', () => {
    scene.shake();
  });
  animate((dt) => {
    scene.draw(dt);
  });

  const inputs = new Inputs(player, board, toast, {
    file: find(root, 'file', HTMLInputElement),
    cameraButton: find(root, 'use-camera', HTMLButtonElement),
  });
  await inputs.useCamera();
}
