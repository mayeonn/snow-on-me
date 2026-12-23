import { describe, expect, it } from 'vitest';
import { downloadsAfter } from './capture-sheet';

describe('공유가 실패한 뒤', () => {
  it('사용자가 공유 시트를 닫았으면 내려받지 않는다', () => {
    expect(downloadsAfter(new DOMException('', 'AbortError'))).toBe(false);
  });

  it('그 밖의 실패는 내려받는다', () => {
    expect(downloadsAfter(new DOMException('', 'NotAllowedError'))).toBe(true);
    expect(downloadsAfter(new DOMException('', 'DataError'))).toBe(true);
    expect(downloadsAfter(new DOMException('', 'InvalidStateError'))).toBe(true);
    expect(downloadsAfter(new TypeError('x'))).toBe(true);
  });
});
