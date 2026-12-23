import { describe, expect, it } from 'vitest';
import { RequestOrder } from './order';

describe('입력 요청의 순서', () => {
  it('차례대로 도착하면 모두 보여 준다', () => {
    const order = new RequestOrder();
    expect(order.claim(order.next())).toBe(true);
    expect(order.claim(order.next())).toBe(true);
  });

  it('늦게 도착한 앞 요청은 그 뒤에 보인 입력을 덮지 않는다', () => {
    const order = new RequestOrder();
    const camera = order.next();
    const file = order.next();
    expect(order.claim(file)).toBe(true);
    expect(order.claim(camera)).toBe(false);
  });

  it('열지 못한 요청은 앞서 기다리던 요청을 막지 않는다', () => {
    const order = new RequestOrder();
    const camera = order.next();
    order.next(); // 열지 못해 claim 하지 않은 파일
    expect(order.claim(camera)).toBe(true);
  });
});
