import { describe, expect, it } from 'vitest';
import { failure } from './camera';

const error = (name: string) => new DOMException('', name);

describe('카메라를 열지 못한 이유', () => {
  it('권한을 거부하면 권한 문제로 본다', () => {
    expect(failure(error('NotAllowedError'))).toBe('denied');
    expect(failure(error('SecurityError'))).toBe('denied');
  });

  it('카메라가 없으면 카메라 없음으로 본다', () => {
    expect(failure(error('NotFoundError'))).toBe('missing');
    expect(failure(error('OverconstrainedError'))).toBe('missing');
  });

  it('다른 앱이 쓰고 있으면 사용 중으로 본다', () => {
    expect(failure(error('NotReadableError'))).toBe('busy');
    expect(failure(error('AbortError'))).toBe('busy');
  });

  it('그 밖의 오류는 지원하지 않는 환경으로 본다', () => {
    expect(failure(error('NotSupportedError'))).toBe('unsupported');
    expect(failure(new Error('x'))).toBe('unsupported');
  });
});
