import { SnowWorld } from '../domain/world';
import type { PersonSegmenter } from '../vision/segmenter';
import { drawScene } from './renderer';
import { DEFAULT_CELL, fitStage, type Stage } from './stage';

/**
 * 카메라 영상 위의 눈. 캔버스와 격자 크기는 언제나 지금 영상 크기에서 나온다.
 * 기기를 돌려 영상의 가로세로가 바뀌면 rebuild 로 새로 맞춘다.
 */
export class Scene {
  private stage: Stage;
  private world: SnowWorld;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly context: CanvasRenderingContext2D,
    private readonly video: HTMLVideoElement,
  ) {
    this.stage = this.fit();
    this.world = new SnowWorld(this.stage.grid);
  }

  /** 영상 크기에 맞춰 캔버스와 격자를 다시 만든다. 설정은 이어받는다. */
  rebuild(): void {
    this.stage = this.fit();
    this.world = new SnowWorld(this.stage.grid, Math.random, this.world.settings);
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
    drawScene(this.context, this.video, this.world, { stage: this.stage, mirrored: true });
  }

  private fit(): Stage {
    const stage = fitStage(this.video.videoWidth, this.video.videoHeight, DEFAULT_CELL);
    this.canvas.width = stage.width;
    this.canvas.height = stage.height;
    return stage;
  }
}
