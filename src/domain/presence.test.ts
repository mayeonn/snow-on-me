import { describe, expect, it } from 'vitest';
import { Presence } from './presence';

describe('Presence', () => {
  it('한 번 인식되면 바로 사람 칸이 된다', () => {
    const presence = new Presence(2);
    presence.update([1, 0]);
    expect([...presence.occupied]).toEqual([1, 0]);
  });

  it('한 프레임 깜빡여도 사람 칸으로 남는다', () => {
    const presence = new Presence(1);
    presence.update([1]);
    presence.update([1]);
    presence.update([0]);
    expect(presence.occupied[0]).toBe(1);
  });

  it('여러 프레임 연속으로 빠지면 빈 칸이 된다', () => {
    const presence = new Presence(1);
    presence.update([1]);
    for (let i = 0; i < 3; i++) presence.update([0]);
    expect(presence.occupied[0]).toBe(0);
  });

  it('신뢰도가 기준보다 낮으면 사람으로 보지 않는다', () => {
    const presence = new Presence(1);
    presence.update([0.3]);
    expect(presence.occupied[0]).toBe(0);
  });

  it('칸 수가 격자와 다르면 예외를 던진다', () => {
    const presence = new Presence(2);
    expect(() => {
      presence.update([1]);
    }).toThrow(RangeError);
  });
});
