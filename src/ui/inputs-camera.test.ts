import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { openCamera, type OpenedCamera } from './camera';
import { Inputs } from './inputs';

// 카메라가 켜진 뒤의 흐름만 본다. 카메라를 여는 일은 camera.test.ts 가 지킨다.
vi.mock('./camera', () => ({ openCamera: vi.fn() }));
vi.mock('./demo-source', () => ({ DemoSource: vi.fn() }));

const open = vi.mocked(openCamera);
const opened = () =>
  ({ source: { stop: vi.fn() }, paused: false, facing: 'user' }) as unknown as OpenedCamera;
const RETRY_MS = 1000;

beforeEach(() => {
  vi.useFakeTimers();
  open.mockReset().mockImplementation(() => Promise.resolve(opened()));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function setup() {
  const page = { hidden: false, activeElement: null };
  vi.stubGlobal('document', page);
  const player = { freeze: vi.fn(), play: vi.fn() };
  const board = { setAsking: vi.fn(), setNote: vi.fn(), setInput: vi.fn() };
  const idle = Object.assign(new EventTarget(), { setCounting: vi.fn() });
  const flip = { attach: vi.fn(), detach: vi.fn(), leave: vi.fn() };
  const inputs = new Inputs(
    {
      player,
      board,
      toast: { show: vi.fn() },
      flip: Object.assign(new EventTarget(), flip),
      idle,
      policy: { yields: true, watchFrames: true },
    } as never,
    { file: new EventTarget(), cameraButton: new EventTarget() } as never,
  );
  const leave = () => {
    page.hidden = true;
    inputs.leave();
  };
  const comeBack = () => {
    page.hidden = false;
    inputs.comeBack();
  };
  return { inputs, board, player, idle, leave, comeBack };
}
const settle = () => vi.advanceTimersByTimeAsync(0);

it('켜진 카메라는 떠나면 놓고, 돌아오면 한 번만 다시 켠다', async () => {
  const { inputs, player, leave, comeBack } = setup();
  inputs.start();
  await settle();
  expect(inputs.shown).toEqual({ kind: 'camera', paused: false });
  leave();
  expect(player.freeze).toHaveBeenCalledOnce();
  expect(inputs.shown).toBeNull();
  comeBack();
  comeBack();
  await settle();
  expect(open).toHaveBeenCalledTimes(2);
  expect(inputs.shown).toEqual({ kind: 'camera', paused: false });
});

it('끊긴 카메라는 이유를 남기고, 돌아와도 켜지 않고, Camera를 누르면 켠다', async () => {
  const { inputs, board, leave, comeBack } = setup();
  inputs.start();
  await settle();
  open.mock.calls[0]?.[1].onEnded();
  const reason = { kind: 'camera-failed', reason: 'ended' };
  expect(board.setNote).toHaveBeenLastCalledWith(reason);
  leave();
  comeBack();
  expect(open).toHaveBeenCalledOnce();
  inputs.start();
  expect(open).toHaveBeenCalledTimes(2);
});

it('조작이 없어 꺼 둔 카메라도 돌아오면 켠다', async () => {
  const { inputs, idle, leave, comeBack } = setup();
  inputs.start();
  await settle();
  idle.dispatchEvent(new Event('idle'));
  leave();
  expect(open).toHaveBeenCalledOnce();
  comeBack();
  expect(open).toHaveBeenCalledTimes(2);
});

it('카메라가 사용 중이면 잠시 뒤 한 번만 다시 연다', async () => {
  const { inputs } = setup();
  open.mockResolvedValue('busy');
  inputs.start();
  await vi.advanceTimersByTimeAsync(RETRY_MS);
  expect(open).toHaveBeenCalledTimes(2);
  expect(inputs.shown).toEqual({ kind: 'demo', reason: 'busy' });
});

it('다시 열기를 기다리는 사이 떠나면 다시 열지 않는다', async () => {
  const { inputs, leave } = setup();
  open.mockResolvedValue('busy');
  inputs.start();
  await settle();
  leave();
  await vi.advanceTimersByTimeAsync(RETRY_MS);
  expect(open).toHaveBeenCalledOnce();
});

it('다른 브라우저로 안내하며 기다리는 동안에는 카메라를 요청하지 않는다', () => {
  const { inputs, board, leave, comeBack } = setup();
  inputs.wait();
  leave();
  comeBack();
  expect(open).not.toHaveBeenCalled();
  expect(board.setNote).toHaveBeenLastCalledWith({ kind: 'camera-off' });
  inputs.start();
  expect(open).toHaveBeenCalledOnce();
});
