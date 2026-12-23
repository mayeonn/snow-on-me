/** 토스트가 쓰는 요소의 부분. 문구와, 보이게 하는 shown 클래스다. */
export interface ToastElement {
  textContent: string | null;
  readonly classList: Pick<DOMTokenList, 'add' | 'remove' | 'contains'>;
}

/**
 * 화면 위에 잠깐 떴다 사라지는 안내. 새 안내가 뜨면 앞의 안내를 대신한다.
 * 이어서 띄울 안내(queue)는 지금 안내가 시간을 다 채워 닫힐 때만 뜬다. 지금 안내가 일찍 닫히거나 다른 안내에 밀리면 버린다.
 */
export class Toast {
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** 지금 떠 있는 안내의 순번. 앞서 띄운 쪽이 나중 안내를 닫지 않게 한다. */
  private shown = 0;
  private next: {
    readonly text: string;
    readonly ms: number;
    readonly when: () => boolean;
  } | null = null;

  constructor(private readonly element: ToastElement) {}

  /** 안내가 떠 있는지 */
  get showing(): boolean {
    return this.element.classList.contains('shown');
  }

  /** text 를 ms 동안 보여 준다. 돌려받은 함수는 이 안내가 아직 떠 있을 때만 일찍 닫는다. */
  show(text: string, ms: number): () => void {
    const shown = ++this.shown;
    clearTimeout(this.timer);
    this.next = null;
    this.element.textContent = text;
    this.element.classList.add('shown');
    const hide = (): boolean => {
      if (this.shown !== shown) return false;
      clearTimeout(this.timer);
      this.element.classList.remove('shown');
      return true;
    };
    this.timer = setTimeout(() => {
      const { next } = this;
      if (!hide()) return;
      this.next = null;
      if (next?.when()) this.show(next.text, next.ms);
    }, ms);
    return () => {
      if (hide()) this.next = null;
    };
  }

  /**
   * 지금 안내가 시간을 다 채워 닫히면 text 를 ms 동안 보여 준다. 떠 있는 안내가 없으면 바로 보여 준다.
   * when 은 띄울 차례가 왔을 때 보고, false 면 띄우지 않고 버린다.
   */
  queue(text: string, ms: number, when: () => boolean = () => true): void {
    if (this.showing) {
      this.next = { text, ms, when };
      return;
    }
    if (when()) this.show(text, ms);
  }
}
