import { describe, expect, it } from 'vitest';
import { FramePacer } from './pacer';

/** 주사율 hz 인 화면에서 1초 동안, 초당 perSecond 번까지 하게 하면 몇 번 하는지 센다. */
function drawsPerSecond(hz: number, perSecond = 30): number {
  const interval = 1000 / hz;
  const pacer = new FramePacer(0, perSecond);
  let draws = 0;
  for (let tick = 1; tick <= hz; tick += 1) {
    if (pacer.tick(tick * interval)) draws += 1;
  }
  return draws;
}

describe('그리기 간격', () => {
  it.each([60, 75, 90, 100, 120, 144])('%iHz 화면에서도 초당 30번 안팎으로 그린다', (hz) => {
    expect(Math.abs(drawsPerSecond(hz) - 30)).toBeLessThanOrEqual(1);
  });

  it('30Hz보다 느린 화면에서는 갱신될 때마다 그린다', () => {
    expect(drawsPerSecond(24)).toBe(24);
  });

  it('갱신 시각이 조금씩 흔들려도 60Hz 화면에서 초당 30번 안팎으로 그린다', () => {
    const pacer = new FramePacer(0, 30);
    let draws = 0;
    for (let tick = 1; tick <= 60; tick += 1) {
      const jitter = tick % 2 === 0 ? -0.5 : 0.5;
      if (pacer.tick((tick * 1000) / 60 + jitter)) draws += 1;
    }
    expect(Math.abs(draws - 30)).toBeLessThanOrEqual(1);
  });

  it('오래 멈췄다 돌아오면 밀린 만큼 몰아서 그리지 않는다', () => {
    const pacer = new FramePacer(0, 30);
    const frame = 1000 / 60;
    expect(pacer.tick(1000)).toBe(true);
    expect(pacer.tick(1000 + frame)).toBe(false);
    expect(pacer.tick(1000 + 2 * frame)).toBe(true);
  });
});

describe('사람 인식 간격', () => {
  it('초당 30장 영상에서는 한 장 건너 한 장, 초당 15번 찾는다', () => {
    expect(drawsPerSecond(30, 15)).toBe(15);
  });

  it.each([50, 60])('초당 %i장 영상에서도 초당 15번 안팎으로 찾는다', (fps) => {
    expect(Math.abs(drawsPerSecond(fps, 15) - 15)).toBeLessThanOrEqual(1);
  });
});
