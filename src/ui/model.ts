import { PersonSegmenter } from '../vision/segmenter';
import type { StatusBoard } from './status';

/**
 * 이 시간이 지나도 로딩 중이면 오래 걸린다고 알린다. 받는 일은 멈추지 않는다.
 * 모델 실행 파일이 gzip으로 4MB 남짓이라, 보통 회선에서는 이 안에 끝난다.
 */
const SLOW_AFTER_MS = 15_000;

/** 사람 인식 모델을 한 번만 불러오고, 상태를 상태 문구에 알린다. */
export class ModelLoader {
  current: PersonSegmenter | null = null;
  private loading = false;

  constructor(private readonly board: StatusBoard) {
    window.addEventListener('online', () => {
      void this.load();
    });
  }

  async load(): Promise<void> {
    if (this.loading || this.current !== null) return;
    this.loading = true;
    this.board.setModel({ kind: 'loading' });
    const slow = setTimeout(() => {
      this.board.setModel({ kind: 'slow' });
    }, SLOW_AFTER_MS);
    try {
      this.current = await PersonSegmenter.load();
      this.board.setModel({ kind: 'ready' });
    } catch {
      this.board.setModel({ kind: 'failed', offline: !navigator.onLine });
    } finally {
      clearTimeout(slow);
      this.loading = false;
    }
  }
}
