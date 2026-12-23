import { describe, expect, it } from 'vitest';
import { canRecord, formatElapsed, MAX_RECORD_MS } from './record-button';

describe('녹화한 시간 표시', () => {
  it('분:초로 쓰고 초는 두 자리로 채운다', () => {
    expect(formatElapsed(0)).toBe('0:00');
    expect(formatElapsed(9_999)).toBe('0:09');
    expect(formatElapsed(MAX_RECORD_MS)).toBe('1:00');
  });
});

describe('녹화할 수 있는지', () => {
  it('보이는 입력이 있고 카메라가 멈추지 않았으면 녹화할 수 있다', () => {
    expect(canRecord({ kind: 'camera', paused: false })).toBe(true);
    expect(canRecord({ kind: 'file' })).toBe(true);
    expect(canRecord({ kind: 'demo', reason: 'denied' })).toBe(true);
  });

  it('보이는 입력이 없거나 카메라가 멈췄으면 녹화할 수 없다', () => {
    expect(canRecord(null)).toBe(false);
    expect(canRecord({ kind: 'camera', paused: true })).toBe(false);
  });
});
