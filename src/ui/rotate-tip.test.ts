import { describe, expect, it } from 'vitest';
import { chainRotateTip, ROTATE_TEXT } from './rotate-tip';

describe('회전 안내', () => {
  it('처음 뜬 안내 뒤에 한 번만 잇고, 돌려 찍을 수 있는지는 띄울 차례에 본다', () => {
    const hints = new EventTarget();
    const queued: { text: string; when: (() => boolean) | undefined }[] = [];
    const canRotate = (): boolean => true;
    chainRotateTip(hints, { queue: (text, _ms, when) => queued.push({ text, when }) }, canRotate);
    hints.dispatchEvent(new Event('hint'));
    hints.dispatchEvent(new Event('hint'));
    expect(queued).toEqual([{ text: ROTATE_TEXT, when: canRotate }]);
  });
});
