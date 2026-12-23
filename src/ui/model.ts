import { PersonSegmenter, type SegmenterMode } from '../vision/segmenter';
import type { StatusBoard } from './status';

/**
 * 이 시간이 지나도 로딩 중이면 오래 걸린다고 알린다. 받는 일은 멈추지 않는다.
 * 모델 실행 파일이 gzip으로 4MB 남짓이라, 보통 회선에서는 이 안에 끝난다.
 */
const SLOW_AFTER_MS = 15_000;

/**
 * 사람 인식 모델을 한 번만 불러오고, 지금 입력에 맞는 모드로 맞춘다. 상태는 상태 문구에 알린다.
 * 다시 인식할 수 있게 되면(모델 준비, 모드 전환 끝) 'ready' 이벤트를 보낸다.
 */
export class ModelLoader extends EventTarget {
  current: PersonSegmenter | null = null;
  private mode: SegmenterMode = 'VIDEO';
  private loading = false;

  constructor(private readonly board: StatusBoard) {
    super();
    // 연결이 돌아오면 받기만 다시 한다. 모드 바꾸기는 기기 안의 일이라 연결과 관계없다.
    window.addEventListener('online', () => {
      void this.load();
    });
  }

  /** 모델을 처음 불러온다. 받은 뒤 지금 입력의 모드로 맞춘다. */
  async load(): Promise<void> {
    if (this.loading || this.current !== null) return;
    this.loading = true;
    this.board.setModel({ kind: 'loading' });
    const slow = setTimeout(() => {
      this.board.setModel({ kind: 'slow' });
    }, SLOW_AFTER_MS);
    try {
      this.current = await PersonSegmenter.load();
      this.switchTo(this.mode);
    } catch {
      this.board.setModel({ kind: 'failed', offline: !navigator.onLine });
    } finally {
      clearTimeout(slow);
      this.loading = false;
    }
  }

  /** 실패한 일을 다시 한다. 모델이 없으면 받기를, 있으면 모드 맞추기를. */
  retry(): void {
    if (this.current === null) void this.load();
    else this.switchTo(this.mode);
  }

  /** 지금 입력이 쓰는 모드로 맞춘다. 모델이 아직 없으면 받은 뒤에 맞춘다. */
  use(mode: SegmenterMode): void {
    this.mode = mode;
    if (this.current !== null) this.switchTo(mode);
  }

  private switchTo(mode: SegmenterMode): void {
    if (this.current === null) return;
    this.board.setModel({ kind: 'switching' });
    this.current.use(mode).then(
      () => {
        // 그사이 다른 모드를 요청했으면 그 전환이 끝났을 때 알린다.
        if (mode !== this.mode) return;
        this.board.setModel({ kind: 'ready' });
        this.dispatchEvent(new Event('ready'));
      },
      () => {
        if (mode === this.mode) this.board.setModel({ kind: 'switch-failed' });
      },
    );
  }
}
