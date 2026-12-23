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

  it('스크린 리더로 누르거나 슬라이더를 바꾸면(click, input) 조작으로 센다', () => {
    const { source, idle, fired } = watch();
    idle.setCounting(true);
    vi.advanceTimersByTime(LIMIT - 1000);
    source.dispatchEvent(new Event('click'));
    vi.advanceTimersByTime(LIMIT - 1000);
    source.dispatchEvent(new Event('input'));
    vi.advanceTimersByTime(LIMIT - 1);
    expect(fired()).toBe(0);
  });

  it('수정 키만 누른 것은 조작으로 세지 않는다', () => {
    const { source, idle, fired } = watch();
    let interactions = 0;
    idle.addEventListener('interact', () => {
      interactions += 1;
    });
    idle.setCounting(true);
    vi.advanceTimersByTime(LIMIT - 1000);
    for (const key of ['Shift', 'Control', 'Alt', 'Meta']) {
      source.dispatchEvent(Object.assign(new Event('keydown'), { key }));
    }
    vi.advanceTimersByTime(1000);
    expect(interactions).toBe(0);
    expect(fired()).toBe(1);
  });

  it('잠들었다 깨어 화면이 다시 보이면, 타이머보다 먼저 지난 시간을 잰다', () => {
    const { source, idle, fired } = watch();
    idle.setCounting(true);
    // 기기가 잠든 동안 시계만 흐르고 타이머는 오지 않았다.
    vi.setSystemTime(Date.now() + LIMIT + 60_000);
    source.dispatchEvent(new Event('visibilitychange'));
    expect(fired()).toBe(1);
  });

  it('화면이 다시 보여도 아직 시간이 남았으면 알리지 않는다', () => {
    const { source, idle, fired } = watch();
    idle.setCounting(true);
    vi.setSystemTime(Date.now() + 1000);
    source.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(LIMIT - 1001);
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
