import { FramePacer } from './pacer';
import { FRAME_RATE } from './frame-rate';
import { screenDefaults } from './defaults';
import type { Scene } from './scene';

/** 한 프레임에 흘려보낼 시간의 상한(초). 다른 탭에 다녀온 사이의 시간은 건너뛴다. */
const MAX_FRAME_SECONDS = 0.25;
const MS_PER_SECOND = 1000;

/**
 * 화면이 갱신될 때, 초당 FRAME_RATE 번까지 frame(dt, now)를 부른다. dt 는 앞 그리기에서 지난 초다.
 * 카메라와 녹화가 초당 FRAME_RATE 장이라 더 자주 그려도 영상에 담기지 않으므로, 주사율이 높은 화면(120Hz)에서 그리기를 줄여 발열을 줄인다.
 */
export function animate(frame: (dt: number, now: number) => void): void {
  let drawn = performance.now();
  const pacer = new FramePacer(drawn, FRAME_RATE);
  const tick = (now: number): void => {
    requestAnimationFrame(tick);
    if (!pacer.tick(now)) return;
    frame(Math.min((now - drawn) / MS_PER_SECOND, MAX_FRAME_SECONDS), now);
    drawn = now;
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

/** 화면 배치가 넓은 화면(촬영 화면 옆에 슬라이더 열)인지. 배치는 style.css 가 정하고 --layout 으로 알린다. */
function wideLayout(): boolean {
  return getComputedStyle(document.documentElement).getPropertyValue('--layout').trim() === 'wide';
}

/**
 * 캔버스가 화면에 보이는 크기가 바뀔 때(회전, 창 크기, 입력 비율) 장면을 다시 맞추고, 그 화면에 맞춘 기본값을 넘긴다.
 * 보이는 크기는 CSS가 입력 비율로 정한다. 화면 배치가 바뀌면 캔버스 크기도 바뀌므로 그때 배치도 다시 읽는다.
 */
export function fitToScreen(canvas: HTMLCanvasElement, scene: Scene): void {
  const fit = (): void => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const defaults = screenDefaults({ width, height, wide: wideLayout() });
    scene.resize(width, height, window.devicePixelRatio, defaults);
  };
  new ResizeObserver(fit).observe(canvas);
  watchPixelRatio(fit);
}
