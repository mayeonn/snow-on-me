import type { Grid } from '../domain/grid';
import type { PersonSegmenter } from '../vision/segmenter';
import type { Source, SourceHandlers } from './source';

/** 화면에 보이지 않는 입력용 영상 요소를 만든다. 입력마다 하나씩 쓰고, 다 쓰면 지운다. */
export function offscreenVideo(): HTMLVideoElement {
  const video = document.createElement('video');
  video.className = 'offscreen';
  video.muted = true;
  video.playsInline = true;
  // 화면에는 캔버스로 그리므로, 보조 기술이 이 영상을 따로 읽지 않게 한다.
  video.ariaHidden = 'true';
  document.body.append(video);
  return video;
}

/** 영상 요소(카메라, 불러온 영상)를 입력으로 쓴다. 새 프레임이 들어올 때만 사람을 찾는다. */
export class VideoSource implements Source {
  readonly mode = 'VIDEO';
  private frameRequest = 0;
  /** 마지막 프레임의 시각. 영상 모드의 모델이 프레임을 이어 보는 데 쓴다. */
  private frameTime = 0;
  private onResize: () => void = () => undefined;

  /** release 는 이 입력이 연 것(스트림, 주소, 영상 요소)만 정리한다. */
  constructor(
    private readonly video: HTMLVideoElement,
    readonly mirrored: boolean,
    private readonly release: () => void,
  ) {}

  get image(): CanvasImageSource {
    return this.video;
  }

  get width(): number {
    return this.video.videoWidth;
  }

  get height(): number {
    return this.video.videoHeight;
  }

  start(handlers: SourceHandlers): void {
    this.onResize = handlers.onResize;
    this.video.addEventListener('resize', this.onResize);
    const next = (now: number): void => {
      this.frameTime = now;
      handlers.onFrame();
      this.frameRequest = this.video.requestVideoFrameCallback(next);
    };
    this.frameRequest = this.video.requestVideoFrameCallback(next);
  }

  /** 다음 프레임이 곧 오므로 따로 할 일이 없다. */
  refresh(): void {
    return;
  }

  presence(grid: Grid, segmenter: PersonSegmenter | null): Float32Array | null {
    const frame = { source: this.video, width: this.width, height: this.height };
    return segmenter?.measure(frame, grid, this.frameTime) ?? null;
  }

  stop(): void {
    this.video.cancelVideoFrameCallback(this.frameRequest);
    this.video.removeEventListener('resize', this.onResize);
    this.release();
  }
}
