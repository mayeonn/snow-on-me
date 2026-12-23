import type { Grid } from '../domain/grid';
import type { Frame, PersonSegmenter } from '../vision/segmenter';
import { centerCrop } from './crop';
import { FramePacer } from './pacer';
import { FRAME_RATE } from './frame-rate';
import type { Source, SourceHandlers } from './source';

/**
 * 사람을 찾는 횟수의 상한(초당). 카메라가 초당 FRAME_RATE 장을 줘도 한 장 건너 한 장만 본다.
 * 사람 인식이 페이지에서 가장 무거운 일이라, 횟수를 줄여 발열을 줄인다.
 */
const SENSE_PER_SECOND = FRAME_RATE / 2;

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

/**
 * 영상 요소(카메라, 불러온 영상)를 입력으로 쓴다. 새 프레임이 들어올 때만, 초당 SENSE_PER_SECOND 번까지 사람을 찾는다.
 * 비율(aspect)을 정하면 영상의 가운데를 그 비율로 잘라 쓴다.
 */
export class VideoSource implements Source {
  readonly mode = 'VIDEO';
  private frameRequest = 0;
  /** 마지막으로 사람을 찾은 프레임의 시각. 영상 모드의 모델이 프레임을 이어 보는 데 쓴다. */
  private sensedAt = 0;
  private onResize: () => void = () => undefined;
  private aspect: number | null = null;
  /** 쓸 부분. 매 프레임 읽으므로, 영상 크기나 비율이 바뀔 때만 다시 계산한다. */
  private region: Frame;

  /** release 는 이 입력이 연 것(스트림, 주소, 영상 요소)만 정리한다. */
  constructor(
    private readonly video: HTMLVideoElement,
    readonly mirrored: boolean,
    private readonly release: () => void,
  ) {
    this.region = this.measure();
  }

  get frame(): Frame {
    return this.region;
  }

  /** 잘라 쓸 비율을 바꾼다. 보이는 크기가 바뀌므로 크기 변화로 알린다. */
  setAspect(aspect: number): void {
    this.aspect = aspect;
    this.resized();
  }

  start(handlers: SourceHandlers): void {
    this.onResize = handlers.onResize;
    this.video.addEventListener('resize', this.resized);
    const pacer = new FramePacer(performance.now(), SENSE_PER_SECOND);
    const next = (now: number): void => {
      // 다음 프레임을 먼저 요청한다. onFrame 안에서 이 입력을 멈추더라도 그 요청이 함께 취소되게 하기 위해서다.
      this.frameRequest = this.video.requestVideoFrameCallback(next);
      if (!pacer.tick(now)) return;
      this.sensedAt = now;
      handlers.onFrame();
    };
    this.frameRequest = this.video.requestVideoFrameCallback(next);
  }

  /** 그림은 영상이 정하므로 할 일이 없다. */
  advance(): void {
    return;
  }

  /** 다음 프레임이 곧 오므로 따로 할 일이 없다. */
  refresh(): void {
    return;
  }

  presence(grid: Grid, segmenter: PersonSegmenter | null): Float32Array | null {
    return segmenter?.measure(this.frame, grid, this.sensedAt) ?? null;
  }

  stop(): void {
    this.video.cancelVideoFrameCallback(this.frameRequest);
    this.video.removeEventListener('resize', this.resized);
    this.release();
  }

  private readonly resized = (): void => {
    this.region = this.measure();
    this.onResize();
  };

  private measure(): Frame {
    const { video, aspect } = this;
    const { videoWidth: width, videoHeight: height } = video;
    const region =
      aspect === null ? { x: 0, y: 0, width, height } : centerCrop(width, height, aspect);
    return { source: video, ...region };
  }
}
