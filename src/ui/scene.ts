import { SnowWorld, type SnowSettings } from '../domain/world';
import type { PersonSegmenter } from '../vision/segmenter';
import { DEFAULT_FLAKE_OPACITY, drawScene } from './renderer';
import { DEFAULT_CELL, fitStage, type Stage } from './stage';

/**
 * 카메라 영상 위의 눈.
 * 크기의 기준은 캔버스가 화면에 보이는 크기 하나다. 그 크기가 바뀌면 resize 로 다시 맞춘다.
 */
export class Scene {
  private stage: Stage = fitStage(1, 1, DEFAULT_CELL);
  private world = new SnowWorld(this.stage.grid);
  private pixelRatio = 1;
  /** 눈송이 진하기(0~1). 그리기에만 쓰는 값이라 눈 설정과 따로 둔다. */
  flakeOpacity = DEFAULT_FLAKE_OPACITY;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly context: CanvasRenderingContext2D,
    private readonly video: HTMLVideoElement,
  ) {}

  /** 슬라이더가 바꾸는 눈 설정 */
  get settings(): SnowSettings {
    return this.world.settings;
  }

  get cell(): number {
    return this.stage.cell;
  }

  /** 캔버스가 화면에 보이는 크기(CSS px)와 화면 배율에 맞춘다. 선명하게 그리려고 실제 픽셀 수로 잡는다. */
  resize(width: number, height: number, pixelRatio: number): void {
    this.canvas.width = Math.round(width * pixelRatio);
    this.canvas.height = Math.round(height * pixelRatio);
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

  /** 새 카메라 프레임에서 사람을 찾아 눈에 반영한다. */
  sense(segmenter: PersonSegmenter, timestamp: number): void {
    const { video } = this;
    const frame = { source: video, width: video.videoWidth, height: video.videoHeight };
    const confidence = segmenter.measure(frame, this.stage.grid, timestamp);
    if (confidence !== null) this.world.sense(confidence);
  }

  /** dt 초만큼 눈을 움직이고 그린다. */
  draw(dt: number): void {
    this.world.step(dt);
    const ratio = this.pixelRatio;
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawScene(this.context, this.video, this.world, {
      stage: this.stage,
      mirrored: true,
      flakeOpacity: this.flakeOpacity,
    });
  }

  /** 격자 크기가 바뀔 때만 눈을 새로 시작한다. 설정은 이어받는다. */
  private layout(next: Stage): void {
    const { grid } = this.stage;
    this.stage = next;
    if (next.grid.cols === grid.cols && next.grid.rows === grid.rows) return;
    this.world = new SnowWorld(next.grid, Math.random, this.world.settings);
  }
}
