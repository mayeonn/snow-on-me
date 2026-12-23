import type { ModelLoader } from './model';
import type { Scene } from './scene';
import type { Source } from './source';

/**
 * 지금 재생 중인 입력을 하나만 둔다. 바꿀 때 이전 입력을 멈추고, 모델을 새 입력의 모드로 맞추고,
 * 캔버스의 비율과 픽셀 수를 새 입력에 맞춘다. 새 프레임마다 사람을 찾아 눈에 넘기고, 그릴 때도 이 입력을 쓴다.
 */
export class Player {
  private current: Source | null = null;

  constructor(
    private readonly scene: Scene,
    /** 캔버스와 그 위에 겹친 버튼·안내를 담는 틀. 입력 비율을 여기에 맞춘다. */
    private readonly viewer: HTMLElement,
    private readonly models: ModelLoader,
  ) {
    // 격자나 모델이 바뀌면 새 프레임이 오지 않는 입력도 다시 인식되게 한다.
    const refresh = (): void => {
      this.current?.refresh();
    };
    scene.addEventListener('regrid', refresh);
    // 캔버스 크기가 바뀌면 그림이 지워진다. 다음 그리기를 기다리지 않고 바로 다시 그려, 빈 화면이 보이지 않게 한다.
    scene.addEventListener('resized', () => {
      scene.draw(0, this.current);
    });
    models.addEventListener('ready', refresh);
  }

  /**
   * 지금 입력을 멈추고(카메라를 끌 때) 마지막 화면을 멈춘 채 둔다. 다음 입력이 올라올 때까지 눈은 움직이지 않고,
   * 캔버스가 지워질 때('resized')만 멈춘 화면으로 다시 채운다.
   */
  freeze(): void {
    if (this.current === null) return;
    this.current.stop();
    this.current = null;
    this.scene.hold();
  }

  /** now(ms) 시각에, dt 초만큼 눈을 움직이고 지금 입력 위에 그린다. 멈춘 동안은 그리지 않는다. */
  draw(dt: number, now: number): void {
    if (this.current === null) return;
    this.current.advance(now);
    this.scene.draw(dt, this.current);
  }

  play(source: Source): void {
    this.current?.stop();
    this.current = source;
    this.scene.restart();
    if (source.mode !== null) this.models.use(source.mode);
    this.fit(source);
    source.start({
      onFrame: () => {
        this.sense(source);
      },
      onResize: () => {
        this.fit(source);
      },
    });
  }

  private sense(source: Source): void {
    const { scene } = this;
    if (scene.empty) return;
    const confidence = source.presence(scene.grid, this.models.current);
    if (confidence !== null) this.scene.sense(confidence);
  }

  /** 보이는 비율을 입력 비율에, 캔버스의 픽셀 수를 입력의 화소 크기에 맞춘다. 보이는 크기는 CSS가 정한다. */
  private fit(source: Source): void {
    const { width, height } = source.frame;
    this.viewer.style.setProperty('--ratio', `${String(width)} / ${String(height)}`);
    this.scene.setInput(source.frame);
  }
}
