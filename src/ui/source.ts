import type { Grid } from '../domain/grid';
import type { Frame, PersonSegmenter, SegmenterMode } from '../vision/segmenter';

/** 새 프레임과 크기 변화를 알려 받을 곳 */
export interface SourceHandlers {
  readonly onFrame: () => void;
  readonly onResize: () => void;
}

/**
 * 화면에 그릴 그림과, 그 안에서 사람이 어디 있는지를 알려 주는 입력.
 * 카메라, 불러온 영상과 사진, 예시 실루엣이 모두 이 모양을 따른다.
 */
export interface Source {
  /** 화면에 그리고 사람을 찾을 그림의 부분. 카메라는 기기를 돌리거나 화면 방향을 바꾸면 바뀐다. */
  readonly frame: Frame;
  /** 셀카처럼 좌우를 뒤집어 보여 줄지 */
  readonly mirrored: boolean;
  /** 사람을 찾는 모델의 모드. 모델 없이 아는 입력은 null. */
  readonly mode: SegmenterMode | null;
  /** 새 프레임이 생길 때와 크기가 바뀔 때 알린다. */
  start(handlers: SourceHandlers): void;
  /** 화면을 그리기 직전에 부른다. 스스로 움직이는 입력(예시 실루엣)은 여기서 now(ms) 시각의 그림을 만든다. */
  advance(now: number): void;
  /** 격자나 모델이 바뀌었다. 저절로 새 프레임이 오지 않는 입력은 지금 그림으로 onFrame 을 다시 알린다. */
  refresh(): void;
  /** 지금 그림의 칸마다 사람일 신뢰도(0~1). 알 수 없으면 null. 돌려준 배열은 다음 호출에서 덮어쓸 수 있다. */
  presence(grid: Grid, segmenter: PersonSegmenter | null): Float32Array | null;
  /** 알림을 멈추고 붙잡고 있던 자원을 놓는다. */
  stop(): void;
}
