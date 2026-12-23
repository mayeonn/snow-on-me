import { startCamera } from './camera';
import { ModelLoader } from './model';
import { Scene } from './scene';
import { StatusBoard } from './status';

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

/** 카메라에 새 프레임이 들어올 때만 onFrame(시각)을 부른다. 같은 프레임을 두 번 인식하지 않는다. */
function watchFrames(video: HTMLVideoElement, onFrame: (now: number) => void): void {
  const next = (now: number): void => {
    onFrame(now);
    video.requestVideoFrameCallback(next);
  };
  video.requestVideoFrameCallback(next);
}

/** 카메라 위에 눈이 쌓이는 화면을 시작한다. */
export async function startApp(root: Document): Promise<void> {
  const canvas = find(root, 'stage', HTMLCanvasElement);
  const video = find(root, 'camera', HTMLVideoElement);
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('캔버스를 만들 수 없습니다.');

  // 권한 안내 문구는 index.html 의 첫 화면에 이미 있다. 권한을 묻기 전에 그려져 있도록 하기 위해서다.
  const board = new StatusBoard(find(root, 'status', HTMLElement));
  const loader = new ModelLoader(board);
  board.onRetry = () => void loader.load();
  void loader.load();

  const camera = await startCamera(video);
  board.setCamera(camera);
  if (camera !== 'ready') return;

  const scene = new Scene(canvas, context, video);
  video.addEventListener('resize', () => {
    scene.rebuild();
  });
  watchFrames(video, (now) => {
    if (loader.current !== null) scene.sense(loader.current, now);
  });
  animate((dt) => {
    scene.draw(dt);
  });
}
