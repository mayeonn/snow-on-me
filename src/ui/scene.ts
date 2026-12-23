import { SnowWorld, type SnowSettings } from '../domain/world';
import { DEFAULT_FLAKE_OPACITY, drawScene } from './renderer';
import { sameGrid, type Grid } from '../domain/grid';
import { followScreen, MIN_CELL, type ScreenDefaults } from './defaults';
import { recordingSize } from './recording';
import type { Source } from './source';
import { fitStage, type PixelSize, type Stage } from './stage';

/**
 * 입력 영상 위의 눈.
 * 눈과 격자의 기준은 캔버스가 화면에 보이는 크기 하나다. 그 크기가 바뀌면 resize 로 다시 맞춘다.
 * 캔버스의 픽셀 수는 늘 녹화할 크기(recordingSize)다. 녹화를 시작하고 멈출 때 크기를 바꾸지 않으므로,
 * 그림이 지워지지 않고 녹화 첫 장부터 같은 크기다. 픽셀 수는 보이는 크기, 화면 배율, 입력의 화소 크기가 바뀔 때만 바뀐다.
 * 격자가 새로 만들어지면 'regrid', 고르지 않은 블록 크기나 눈 양의 기본값이 바뀌면 'defaultschange', 보이는 크기나 화면 배율이나 캔버스의 픽셀 수가 바뀌면 캔버스를 바꾸기 직전에 'resizing',
 * 캔버스의 픽셀 수를 바꿔 그림이 지워진 직후에 'resized' 이벤트를 보낸다.
 * 카메라를 끄면(hold) 마지막 화면을 떠 두고, 다음 입력이 올라오기 전에 캔버스가 지워지면 그것으로 다시 채운다.
 */
export class Scene extends EventTarget {
  /** 보이는 크기를 받기 전의 자리 표시. 처음 resize 에서 화면에 맞춘다. */
  private stage: Stage = fitStage(1, 1, MIN_CELL);
  private world = new SnowWorld(this.stage.grid);
  private pixelRatio = 1;
  /** 지금 입력의 화소 크기. 입력이 아직 크기를 모르면 0이다. */
  private input: PixelSize = { width: 0, height: 0 };
  /** 카메라를 끄며 떠 둔 마지막 화면. 다음 입력이 올라오면(restart) 놓는다. */
  private still: HTMLCanvasElement | null = null;
  /** 사용자가 슬라이더로 직접 고른 값. 고르기 전까지는 화면에 맞춘 기본값(defaults.ts)을 따른다. */
  private readonly chosen = { cell: false, density: false };
  /** 눈송이 진하기(0~1). 그리기에만 쓰는 값이라 눈 설정과 따로 둔다. */
  private opacity = DEFAULT_FLAKE_OPACITY;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly context: CanvasRenderingContext2D,
  ) {
    super();
  }

  /** 다른 장면이 되었다. 쌓인 눈을 지우고 새로 시작한다. 떠 둔 마지막 화면은 놓는다. */
  restart(): void {
    this.still = null;
    this.world = new SnowWorld(this.stage.grid, Math.random, this.world.settings);
  }

  /** 슬라이더가 바꾸는 눈 설정. 바꾸는 것은 아래 setter 로만 한다(눈 양은 직접 고른 것을 기록해야 하므로). */
  get settings(): Readonly<SnowSettings> {
    return this.world.settings;
  }

  get flakeOpacity(): number {
    return this.opacity;
  }

  get grid(): Grid {
    return this.stage.grid;
  }

  get cell(): number {
    return this.stage.cell;
  }

  /**
   * 캔버스가 화면에 보이는 크기(CSS px)와 화면 배율에 맞춘다.
   * 고르지 않은 블록 크기와 눈 양은 defaults(화면에 맞춘 기본값)로 바꾸고, 바뀌면 'defaultschange' 를 보낸다.
   */
  resize(width: number, height: number, pixelRatio: number, defaults: ScreenDefaults): void {
    const { stage, settings, chosen } = this;
    const reshaped =
      width !== stage.width || height !== stage.height || pixelRatio !== this.pixelRatio;
    const { cell, density } = followScreen(
      chosen,
      { cell: stage.cell, density: settings.density },
      defaults,
    );
    const defaultsChanged = cell !== stage.cell || density !== settings.density;
    this.pixelRatio = pixelRatio;
    this.world.settings.density = density;
    this.layout(fitStage(width, height, cell));
    this.fitCanvas(reshaped);
    if (defaultsChanged) this.dispatchEvent(new Event('defaultschange'));
  }

  /** 지금 입력의 화소 크기에 맞춘다. 입력이 바뀌거나 입력의 크기가 바뀌면 부른다. */
  setInput({ width, height }: PixelSize): void {
    this.input = { width, height };
    this.fitCanvas(false);
  }

  /** 사용자가 고른 블록 크기(CSS px). 이후로는 화면이 바뀌어도 이 값을 지킨다. */
  setCell(cell: number): void {
    this.chosen.cell = true;
    this.layout(fitStage(this.stage.width, this.stage.height, cell));
  }

  /** 사용자가 고른 눈 양. 이후로는 화면이 바뀌어도 이 값을 지킨다. */
  setDensity(density: number): void {
    this.chosen.density = true;
    this.world.settings.density = density;
  }

  setStickiness(stickiness: number): void {
    this.world.settings.stickiness = stickiness;
  }

  setMeltRate(meltRate: number): void {
    this.world.settings.meltRate = meltRate;
  }

  setFlakeOpacity(opacity: number): void {
    this.opacity = opacity;
  }

  /** 보이는 크기가 0이다(창이 아주 낮을 때). 그동안은 그릴 곳도, 사람을 찾을 격자도 없다. */
  get empty(): boolean {
    return this.stage.width === 0 || this.stage.height === 0;
  }

  shake(): void {
    this.world.shake();
  }

  /** 지금 화면을 마지막 화면으로 떠 둔다. 입력이 없는 동안 캔버스가 지워지면 이것으로 다시 채운다. */
  hold(): void {
    const { canvas } = this;
    const still = document.createElement('canvas');
    still.width = canvas.width;
    still.height = canvas.height;
    still.getContext('2d')?.drawImage(canvas, 0, 0);
    this.still = still;
  }

  /** 칸마다 사람일 신뢰도를 눈에 반영한다. */
  sense(confidence: ArrayLike<number>): void {
    this.world.sense(confidence);
  }

  /**
   * dt 초만큼 눈을 움직이고 source 위에 그린다. 보이는 크기가 0이면 그리지 않는다.
   * 입력이 없으면 떠 둔 마지막 화면을 캔버스 크기에 맞춰 그린다. 눈은 움직이지 않는다.
   */
  draw(dt: number, source: Source | null): void {
    const { canvas, stage } = this;
    if (this.empty) return;
    if (source === null) {
      this.drawStill();
      return;
    }
    this.world.step(dt);
    // 보이는 크기(CSS px)로 그린 것을 캔버스의 픽셀 수에 맞춰 늘린다.
    this.context.setTransform(canvas.width / stage.width, 0, 0, canvas.height / stage.height, 0, 0);
    drawScene(this.context, source.frame, this.world, {
      stage: this.stage,
      mirrored: source.mirrored,
      flakeOpacity: this.opacity,
    });
  }

  private drawStill(): void {
    const { canvas, context, still } = this;
    if (still === null) return;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.drawImage(still, 0, 0, canvas.width, canvas.height);
  }

  /**
   * 캔버스의 픽셀 수를 녹화할 크기로 맞춘다. 크기를 넣으면 캔버스가 지워지므로, 바뀔 때만 넣는다.
   * 보이는 크기나 화면 배율이 바뀌었거나(reshaped) 픽셀 수가 바뀌면 그 전에 'resizing' 을 보낸다.
   */
  private fitCanvas(reshaped: boolean): void {
    const { canvas, stage, pixelRatio } = this;
    const screen = {
      width: Math.round(stage.width * pixelRatio),
      height: Math.round(stage.height * pixelRatio),
    };
    const { width, height } = recordingSize(this.input, screen);
    const resized = width !== canvas.width || height !== canvas.height;
    if (!reshaped && !resized) return;
    this.dispatchEvent(new Event('resizing'));
    if (!resized) return;
    canvas.width = width;
    canvas.height = height;
    this.dispatchEvent(new Event('resized'));
  }

  /** 격자 크기가 바뀔 때만 눈을 새로 시작한다. 설정은 이어받는다. */
  private layout(next: Stage): void {
    const { grid } = this.stage;
    this.stage = next;
    if (sameGrid(next.grid, grid)) return;
    this.world = new SnowWorld(next.grid, Math.random, this.world.settings);
    // 새 격자로 사람을 다시 찾아야 한다.
    this.dispatchEvent(new Event('regrid'));
  }
}
