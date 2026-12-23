import { cameraCount } from './camera';
import type { VideoSource } from './video-source';

/** 카메라 화면의 방향. 비율은 가로 16:9, 세로 9:16 한 가지다. */
export type Orientation = 'landscape' | 'portrait';

const LONG_SIDE = 16;
const SHORT_SIDE = 9;
const ASPECT: Record<Orientation, number> = {
  landscape: LONG_SIDE / SHORT_SIDE,
  portrait: SHORT_SIDE / LONG_SIDE,
};
const ROTATE_LABEL: Record<Orientation, string> = {
  landscape: '세로 화면으로 바꾸기',
  portrait: '가로 화면으로 바꾸기',
};

/** 처음 방향은 첫 카메라가 준 영상 모양을 따른다. */
export function initialOrientation(width: number, height: number): Orientation {
  return height > width ? 'portrait' : 'landscape';
}

export interface CameraToolElements {
  readonly tools: HTMLElement;
  readonly flip: HTMLButtonElement;
  readonly rotate: HTMLButtonElement;
}

/**
 * 카메라 화면 위의 전면·후면 전환과 가로·세로 전환 버튼.
 * 보이는 카메라가 있을 때만 붙고, 화면 방향은 여기서 정해 카메라에 적용한다.
 */
export class CameraTools {
  private camera: VideoSource | null = null;
  /** 화면 방향. 첫 카메라에서 정하고, 그 뒤로는 버튼으로만 바뀐다. */
  private orientation: Orientation | null = null;
  /** 반대쪽 카메라가 없다고 알게 됐는지. 그 뒤로는 전환 버튼을 보이지 않는다. */
  private noOtherSide = false;
  /** 숨길 때 버튼에 키보드 초점이 있었는지. 다시 보일 때 돌려주거나, 돌아오지 않으면 다른 곳으로 옮긴다. */
  private lostFocus = false;

  /** 전면·후면 전환 버튼은 카메라를 다시 여는 쪽(Inputs)이 듣는다. 여기서는 방향과 보이기만 맡는다. */
  constructor(private readonly elements: CameraToolElements) {
    elements.rotate.addEventListener('click', () => {
      this.rotate();
    });
  }

  /** 카메라가 화면에 올랐다. 방향을 적용하고 버튼을 보인다. 카메라가 하나뿐이면 전환 버튼은 숨긴다. */
  attach(camera: VideoSource): void {
    this.camera = camera;
    const { width, height } = camera.frame;
    this.orientation ??= initialOrientation(width, height);
    this.apply(camera, this.orientation);
    this.elements.tools.hidden = false;
    // 그사이 사용자가 초점을 다른 곳으로 옮겼으면 빼앗지 않는다.
    if (this.takeLostFocus() && document.activeElement === document.body) {
      const { flip, rotate } = this.elements;
      (flip.hidden ? rotate : flip).focus();
    }
    void cameraCount().then((count) => {
      // 그사이 다른 입력으로 바뀌었으면 반영하지 않는다.
      if (this.camera === camera) this.elements.flip.hidden = count < 2 || this.noOtherSide;
    });
  }

  /** 카메라가 화면에서 내려갔다. 버튼을 숨긴다. */
  detach(): void {
    if (this.elements.tools.contains(document.activeElement)) this.lostFocus = true;
    this.camera = null;
    this.elements.tools.hidden = true;
  }

  /** 숨기며 잃은 키보드 초점이 있었는지 알려 주고 잊는다. 버튼이 다시 보이지 않을 때 초점을 옮기는 데 쓴다. */
  takeLostFocus(): boolean {
    const lost = this.lostFocus;
    this.lostFocus = false;
    return lost;
  }

  /** 반대쪽 카메라가 없다. 전환 버튼을 더 보이지 않는다. */
  forgetOtherSide(): void {
    this.noOtherSide = true;
    this.elements.flip.hidden = true;
  }

  private rotate(): void {
    if (this.camera === null) return;
    this.orientation = this.orientation === 'portrait' ? 'landscape' : 'portrait';
    this.apply(this.camera, this.orientation);
  }

  private apply(camera: VideoSource, orientation: Orientation): void {
    camera.setAspect(ASPECT[orientation]);
    this.elements.rotate.ariaLabel = ROTATE_LABEL[orientation];
  }
}
