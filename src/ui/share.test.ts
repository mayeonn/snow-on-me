import { describe, expect, it } from 'vitest';
import { fallsBackAfter } from './share';

describe('공유가 실패한 뒤', () => {
  it('사용자가 공유 시트를 닫았으면 대신할 일을 하지 않는다', () => {
    expect(fallsBackAfter(new DOMException('', 'AbortError'))).toBe(false);
  });

  it('그 밖의 실패는 대신할 일로 넘어간다', () => {
    expect(fallsBackAfter(new DOMException('', 'NotAllowedError'))).toBe(true);
    expect(fallsBackAfter(new DOMException('', 'DataError'))).toBe(true);
    expect(fallsBackAfter(new DOMException('', 'InvalidStateError'))).toBe(true);
    expect(fallsBackAfter(new TypeError('x'))).toBe(true);
  });
});
