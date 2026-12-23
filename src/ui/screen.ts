import type { Scene } from './scene';

/** 한 프레임에 흘려보낼 시간의 상한(초). 다른 탭에 다녀온 사이의 시간은 건너뛴다. */
const MAX_FRAME_SECONDS = 0.25;
const MS_PER_SECOND = 1000;

/** 화면을 그릴 때마다 frame(dt)를 부른다. */
export function animate(frame: (dt: number) => void): void {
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
export function fitToScreen(canvas: HTMLCanvasElement, scene: Scene): void {
  const fit = (): void => {
    scene.resize(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio);
  };
  new ResizeObserver(fit).observe(canvas);
  watchPixelRatio(fit);
}
