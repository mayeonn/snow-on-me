import type { Grid } from '../domain/grid';
import type { PersonSegmenter } from '../vision/segmenter';
import type { Source, SourceHandlers } from './source';

/**
 * 불러온 사진을 입력으로 쓴다. 바뀌지 않는 그림이라 시작할 때 한 번만 알린다.
 * 격자나 모델이 바뀌면 같은 그림을 다시 알린다.
 */
export class ImageSource implements Source {
  readonly mirrored = false;
  readonly mode = 'IMAGE';
  private onFrame: () => void = () => undefined;

  constructor(
    private readonly picture: HTMLImageElement,
    private readonly release: () => void,
  ) {}

  get image(): CanvasImageSource {
    return this.picture;
  }

  get width(): number {
    return this.picture.naturalWidth;
  }

  get height(): number {
    return this.picture.naturalHeight;
  }

  start(handlers: SourceHandlers): void {
    this.onFrame = handlers.onFrame;
    this.onFrame();
  }

  refresh(): void {
    this.onFrame();
  }

  presence(grid: Grid, segmenter: PersonSegmenter | null): Float32Array | null {
    const frame = { source: this.picture, width: this.width, height: this.height };
    return segmenter?.measureStill(frame, grid) ?? null;
  }

  stop(): void {
    this.release();
  }
}
