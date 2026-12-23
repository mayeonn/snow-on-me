import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IdleWatch, InteractEvent } from './idle';

const LIMIT = 120_000;

function watch(): { source: EventTarget; idle: IdleWatch; fired: () => number } {
  const source = new EventTarget();
  const idle = new IdleWatch(source, LIMIT);
  let count = 0;
  idle.addEventListener('idle', () => {
    count += 1;
  });
  return { source, idle, fired: () => count };
}

describe('조작 없음 감시', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('세기 시작하고 2분 동안 조작이 없으면 한 번 알린다', () => {
    const { idle, fired } = watch();
    idle.setCounting(true);
    vi.advanceTimersByTime(LIMIT - 1);
    expect(fired()).toBe(0);
    vi.advanceTimersByTime(1);
    expect(fired()).toBe(1);
    vi.advanceTimersByTime(LIMIT * 2);
    expect(fired()).toBe(1);
  });

  it('누르거나 키를 누르면 그때부터 다시 센다', () => {
    const { source, idle, fired } = watch();
    idle.setCounting(true);
    vi.advanceTimersByTime(LIMIT - 1000);
    source.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(LIMIT - 1000);
    source.dispatchEvent(new Event('keydown'));
    vi.advanceTimersByTime(LIMIT - 1);
    expect(fired()).toBe(0);
    vi.advanceTimersByTime(1);
    expect(fired()).toBe(1);
  });

  it('마우스 움직임은 조작으로 세지 않는다', () => {
    const { source, idle, fired } = watch();
    idle.setCounting(true);
    vi.advanceTimersByTime(LIMIT - 1000);
    source.dispatchEvent(new Event('pointermove'));
    vi.advanceTimersByTime(1000);
    expect(fired()).toBe(1);
  });

  it('세지 않는 동안에는 알리지 않고, 이미 세는 중에 다시 세라고 해도 처음부터 세지 않는다', () => {
    const { idle, fired } = watch();
    idle.setCounting(true);
    vi.advanceTimersByTime(LIMIT - 1000);
    idle.setCounting(true);
    vi.advanceTimersByTime(1000);
    expect(fired()).toBe(1);
    idle.setCounting(true);
    idle.setCounting(false);
    vi.advanceTimersByTime(LIMIT * 2);
    expect(fired()).toBe(1);
  });

  it('조작마다 누른 곳과 누른 키(누르기면 없음)를 함께 알린다', () => {
    const { source, idle } = watch();
    const seen: [EventTarget | null, string | null][] = [];
    idle.addEventListener('interact', (event) => {
      if (event instanceof InteractEvent) seen.push([event.origin, event.key]);
    });
    source.dispatchEvent(new Event('pointerdown'));
    source.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Tab' }));
    expect(seen).toEqual([
      [source, null],
      [source, 'Tab'],
    ]);
  });
});
