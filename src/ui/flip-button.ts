import { cameraCount } from './camera';
import type { VideoSource } from './video-source';

/**
 * 카메라 화면 오른쪽 위의 전면·후면 전환 버튼. 보이는 카메라가 있고 반대쪽 카메라가 있을 때만 보인다.
 * 누르면 'flip' 이벤트를 보낸다. 카메라를 다시 여는 일은 그 이벤트를 듣는 쪽(Inputs)이 맡고, 여기서는 보이기와 키보드 초점만 맡는다.
 * 숨기며 잃은 초점은 다시 보이면 돌려주고, 카메라가 돌아왔는데 보이지 않으면 fallback 으로,
 * 카메라가 돌아오지 않으면(leave) 부른 쪽이 넘긴 곳으로 옮긴다.
 */
export class FlipButton extends EventTarget {
  private camera: VideoSource | null = null;
  /** 반대쪽 카메라가 없다고 알게 됐는지. 그 뒤로는 보이지 않는다. */
  private noOtherSide = false;
  /** 숨길 때 키보드 초점이 이 버튼에 있었는지 */
  private lostFocus = false;

  constructor(
    private readonly button: HTMLButtonElement,
    private readonly fallback: HTMLElement,
  ) {
    super();
    button.addEventListener('click', () => {
      this.dispatchEvent(new Event('flip'));
    });
  }

  /** 카메라가 화면에 올랐다. 카메라가 둘 이상이면 보인다. */
  attach(camera: VideoSource): void {
    this.camera = camera;
    void cameraCount().then((count) => {
      // 그사이 다른 입력으로 바뀌었으면 반영하지 않는다.
      if (this.camera === camera) this.show(count >= 2 && !this.noOtherSide);
    });
  }

  /** 카메라가 화면에서 내려갔다(전면·후면 전환, 쉬기, Open). 숨기고, 잃은 초점은 카메라가 돌아올 때 정한다. */
  detach(): void {
    if (document.activeElement === this.button) this.lostFocus = true;
    this.camera = null;
    this.button.hidden = true;
  }

  /** 다른 입력으로 바뀌어 카메라가 돌아오지 않는다. 숨기고, 잃은 초점은 target 으로 옮긴다. */
  leave(target: HTMLElement): void {
    this.detach();
    this.restoreFocus(target);
  }

  /** node 가 이 버튼(이나 그 안)인지 */
  contains(node: Node): boolean {
    return this.button.contains(node);
  }

  /** 반대쪽 카메라가 없다. 다음에 카메라가 올라와도 보이지 않는다. */
  forgetOtherSide(): void {
    this.noOtherSide = true;
  }

  private show(visible: boolean): void {
    this.button.hidden = !visible;
    this.restoreFocus(visible ? this.button : this.fallback);
  }

  /** 잃은 초점이 있으면 target 으로 옮긴다. 그사이 사용자가 초점을 다른 곳으로 옮겼으면 빼앗지 않는다. */
  private restoreFocus(target: HTMLElement): void {
    if (!this.lostFocus) return;
    this.lostFocus = false;
    if (document.activeElement === document.body) target.focus();
  }
}
