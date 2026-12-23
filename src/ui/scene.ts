import { SnowWorld, type SnowSettings } from '../domain/world';
import { DEFAULT_FLAKE_OPACITY, drawScene } from './renderer';
import { sameGrid, type Grid } from '../domain/grid';
import type { Source } from './source';
import { DEFAULT_CELL, fitStage, type Stage } from './stage';

/**
 * 입력 영상 위의 눈.
 * 크기의 기준은 캔버스가 화면에 보이는 크기 하나다. 그 크기가 바뀌면 resize 로 다시 맞춘다.
 * 격자가 새로 만들어지면 'regrid', 캔버스의 픽셀 크기를 바꾸기 직전에 'resizing' 이벤트를 보낸다.
 */
export class Scene extends EventTarget {
  private stage: Stage = fitStage(1, 1, DEFAULT_CELL);
  private world = new SnowWorld(this.stage.grid);
  private pixelRatio = 1;
  /** 눈송이 진하기(0~1). 그리기에만 쓰는 값이라 눈 설정과 따로 둔다. */
  flakeOpacity = DEFAULT_FLAKE_OPACITY;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly context: CanvasRenderingContext2D,
  ) {
    super();
  }

  /** 다른 장면이 되었다. 쌓인 눈을 지우고 새로 시작한다. */
  restart(): void {
    this.world = new SnowWorld(this.stage.grid, Math.random, this.world.settings);
  }

  /** 슬라이더가 바꾸는 눈 설정 */
  get settings(): SnowSettings {
    return this.world.settings;
  }

  get grid(): Grid {
    return this.stage.grid;
  }

  get cell(): number {
    return this.stage.cell;
  }

  /** 캔버스가 화면에 보이는 크기(CSS px)와 화면 배율에 맞춘다. 선명하게 그리려고 실제 픽셀 수로 잡는다. */
  resize(width: number, height: number, pixelRatio: number): void {
    const { canvas } = this;
    const pixelWidth = Math.round(width * pixelRatio);
    const pixelHeight = Math.round(height * pixelRatio);
    if (pixelWidth !== canvas.width || pixelHeight !== canvas.height) {
      this.dispatchEvent(new Event('resizing'));
    }
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    this.pixelRatio = pixelRatio;
    this.layout(fitStage(width, height, this.stage.cell));
  }

  /** 블록 크기(CSS px)를 바꾼다. */
  setCell(cell: number): void {
    this.layout(fitStage(this.stage.width, this.stage.height, cell));
  }

  shake(): void {
    this.world.shake();
  }

  /** 칸마다 사람일 신뢰도를 눈에 반영한다. */
  sense(confidence: ArrayLike<number>): void {
    this.world.sense(confidence);
  }

  /** dt 초만큼 눈을 움직이고 source 위에 그린다. 입력이 없으면 그리지 않는다. */
  draw(dt: number, source: Source | null): void {
    if (source === null) return;
    this.world.step(dt);
    const ratio = this.pixelRatio;
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawScene(this.context, source.frame, this.world, {
      stage: this.stage,
      mirrored: source.mirrored,
      flakeOpacity: this.flakeOpacity,
    });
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
