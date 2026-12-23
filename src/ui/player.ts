import type { ModelLoader } from './model';
import type { Scene } from './scene';
import type { Source } from './source';

/**
 * 지금 재생 중인 입력을 하나만 둔다. 바꿀 때 이전 입력을 멈추고, 모델을 새 입력의 모드로 맞추고,
 * 캔버스 비율을 새 입력에 맞춘다. 새 프레임마다 사람을 찾아 눈에 넘긴다.
 */
export class Player {
  private current: Source | null = null;

  constructor(
    private readonly scene: Scene,
    private readonly canvas: HTMLCanvasElement,
    private readonly models: ModelLoader,
  ) {
    // 격자나 모델이 바뀌면 새 프레임이 오지 않는 입력도 다시 인식되게 한다.
    const refresh = (): void => {
      this.current?.refresh();
    };
    scene.addEventListener('regrid', refresh);
    models.addEventListener('ready', refresh);
  }

  play(source: Source): void {
    this.current?.stop();
    this.current = source;
    this.scene.use(source);
    if (source.mode !== null) this.models.use(source.mode);
    this.matchRatio(source);
    source.start({
      onFrame: () => {
        this.sense(source);
      },
      onResize: () => {
        this.matchRatio(source);
      },
    });
  }

  private sense(source: Source): void {
    const confidence = source.presence(this.scene.grid, this.models.current);
    if (confidence !== null) this.scene.sense(confidence);
  }

  /** 캔버스의 보이는 비율을 입력 비율에 맞춘다. 실제 크기는 CSS가 정한다. */
  private matchRatio(source: Source): void {
    this.canvas.style.setProperty('--ratio', `${String(source.width)} / ${String(source.height)}`);
  }
}
