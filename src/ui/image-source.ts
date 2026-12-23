import type { Grid } from '../domain/grid';
import type { Frame, PersonSegmenter } from '../vision/segmenter';
import type { Source, SourceHandlers } from './source';

/**
 * 불러온 사진을 입력으로 쓴다. 바뀌지 않는 그림이라 시작할 때 한 번만 알린다.
 * 격자나 모델이 바뀌면 같은 그림을 다시 알린다.
 */
export class ImageSource implements Source {
  readonly mirrored = false;
  readonly mode = 'IMAGE';
  private onFrame: () => void = () => undefined;

  /** 쓸 부분. 바뀌지 않는 그림이라 한 번만 정한다. */
  readonly frame: Frame;

  constructor(
    picture: HTMLImageElement,
    private readonly release: () => void,
  ) {
    const { naturalWidth: width, naturalHeight: height } = picture;
    this.frame = { source: picture, x: 0, y: 0, width, height };
  }

  start(handlers: SourceHandlers): void {
    this.onFrame = handlers.onFrame;
    this.onFrame();
  }

  /** 그림은 사진이 정하므로 할 일이 없다. */
  advance(): void {
    return;
  }

  refresh(): void {
    this.onFrame();
  }

  presence(grid: Grid, segmenter: PersonSegmenter | null): Float32Array | null {
    return segmenter?.measureStill(this.frame, grid) ?? null;
  }

  stop(): void {
    this.release();
  }
}
