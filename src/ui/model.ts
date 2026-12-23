import { PersonSegmenter, type SegmenterMode } from '../vision/segmenter';
import type { StatusBoard } from './status';

/**
 * 이 시간이 지나도 로딩 중이면 오래 걸린다고 알린다. 받는 일은 멈추지 않는다.
 * 모델 실행 파일이 gzip으로 4MB 남짓이라, 보통 회선에서는 이 안에 끝난다.
 */
const SLOW_AFTER_MS = 15_000;

/** 사람 인식 모델을 한 번만 불러오고, 지금 입력에 맞는 모드로 맞춘다. 상태는 상태 문구에 알린다. */
export class ModelLoader {
  current: PersonSegmenter | null = null;
  /** 모델이 준비되거나 모드가 바뀌어 다시 인식할 수 있게 되면 부른다. */
  onReady: () => void = () => undefined;
  private mode: SegmenterMode = 'VIDEO';
  private loading = false;

  constructor(private readonly board: StatusBoard) {
    window.addEventListener('online', () => {
      void this.load();
    });
  }

  /** 모델을 불러온다. 이미 있으면 지금 모드로 다시 맞춰 본다. */
  async load(): Promise<void> {
    if (this.current !== null) {
      this.use(this.mode);
      return;
    }
    if (this.loading) return;
    this.loading = true;
    this.board.setModel({ kind: 'loading' });
    const slow = setTimeout(() => {
      this.board.setModel({ kind: 'slow' });
    }, SLOW_AFTER_MS);
    try {
      this.current = await PersonSegmenter.load();
      this.use(this.mode);
    } catch {
      this.board.setModel({ kind: 'failed', offline: !navigator.onLine });
    } finally {
      clearTimeout(slow);
      this.loading = false;
    }
  }

  /** 지금 입력이 쓰는 모드로 맞춘다. 모델이 아직 없으면 불러온 뒤에 맞춘다. */
  use(mode: SegmenterMode): void {
    this.mode = mode;
    const segmenter = this.current;
    if (segmenter === null) return;
    segmenter.use(mode).then(
      () => {
        this.board.setModel({ kind: 'ready' });
        this.onReady();
      },
      () => {
        this.board.setModel({ kind: 'failed', offline: !navigator.onLine });
      },
    );
  }
}
