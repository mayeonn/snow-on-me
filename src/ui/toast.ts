/** 화면 위에 잠깐 떴다 사라지는 안내 */
export class Toast {
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly element: HTMLElement) {}

  /** text 를 ms 동안 보여 준다. 이미 떠 있으면 내용과 시간을 새로 잡는다. */
  show(text: string, ms: number): void {
    clearTimeout(this.timer);
    this.element.textContent = text;
    this.element.classList.add('shown');
    this.timer = setTimeout(() => {
      this.hide();
    }, ms);
  }

  hide(): void {
    clearTimeout(this.timer);
    this.element.classList.remove('shown');
  }
}
