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

  it('뒤에 요청한 입력이 보이면 앞 요청은 지난 것이다', () => {
    const order = new RequestOrder();
    const camera = order.next();
    expect(order.stale(camera)).toBe(false);
    order.claim(order.next());
    expect(order.stale(camera)).toBe(true);
  });

  it('카메라를 다시 요청하면 앞선 카메라 요청은 대체된다. 파일 요청은 카메라 요청을 대체하지 않는다', () => {
    const order = new RequestOrder();
    const first = order.nextCamera();
    order.next();
    expect(order.replaced(first)).toBe(false);
    const second = order.nextCamera();
    expect(order.replaced(first)).toBe(true);
    expect(order.replaced(second)).toBe(false);
  });

  it('기다리던 카메라 요청을 버리면 그 결과는 대체된 것이다', () => {
    const order = new RequestOrder();
    const camera = order.nextCamera();
    order.dropCamera();
    expect(order.replaced(camera)).toBe(true);
  });
});
