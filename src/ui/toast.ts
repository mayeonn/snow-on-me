/** 화면 위에 잠깐 떴다 사라지는 안내. 새 안내가 뜨면 앞의 안내를 대신한다. */
export class Toast {
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** 지금 떠 있는 안내의 순번. 앞서 띄운 쪽이 나중 안내를 닫지 않게 한다. */
  private shown = 0;

  constructor(private readonly element: HTMLElement) {}

  /** 안내가 떠 있는지 */
  get showing(): boolean {
    return this.element.classList.contains('shown');
  }

  /** text 를 ms 동안 보여 준다. 돌려받은 함수는 이 안내가 아직 떠 있을 때만 닫는다. */
  show(text: string, ms: number): () => void {
    const shown = ++this.shown;
    clearTimeout(this.timer);
    this.element.textContent = text;
    this.element.classList.add('shown');
    const close = (): void => {
      if (this.shown !== shown) return;
      clearTimeout(this.timer);
      this.element.classList.remove('shown');
    };
    this.timer = setTimeout(close, ms);
    return close;
  }
}
