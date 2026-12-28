import { afterEach, describe, expect, it, vi } from 'vitest';
import { afterCameraFailure, Inputs, pressesControl } from './inputs';

// 예시 실루엣은 캔버스에 그린다. 여기서는 무엇을 보여 주는지만 본다.
vi.mock('./demo-source', () => ({ DemoSource: vi.fn() }));

describe('카메라를 열지 못했을 때', () => {
  it('보던 것이 없으면 예시 실루엣을 보여 준다', () => {
    expect(afterCameraFailure(null)).toBe('show-demo');
  });

  it('예시 실루엣을 보던 중이면 그대로 두고 이유만 바꾼다', () => {
    expect(afterCameraFailure({ kind: 'demo', reason: 'denied' })).toBe('update-demo');
  });

  it('영상·사진을 보던 중이면 그대로 두고 이유를 상태 줄에 남긴다', () => {
    expect(afterCameraFailure({ kind: 'file' })).toBe('note');
  });
});

describe('카메라 버튼을 누르는 조작', () => {
  const inside = { name: 'inside' };
  const outside = { name: 'outside' };
  const button = { contains: (node: object): boolean => node === inside };

  it('버튼 안을 누르면 버튼을 누른 것이다', () => {
    expect(pressesControl(inside, null, [button])).toBe(true);
    expect(pressesControl(outside, null, [button])).toBe(false);
  });

  it('초점이 버튼에 있을 때 Enter와 스페이스만 버튼을 누른 것이다', () => {
    expect(pressesControl(inside, 'Enter', [button])).toBe(true);
    expect(pressesControl(inside, ' ', [button])).toBe(true);
    expect(pressesControl(inside, 'Tab', [button])).toBe(false);
    expect(pressesControl(inside, 'ArrowDown', [button])).toBe(false);
  });

  it('누른 곳을 모르면 버튼을 누른 것이 아니다', () => {
    expect(pressesControl(null, null, [button])).toBe(false);
  });
});

describe('화면을 떠나고 돌아오기', () => {
  afterEach(() => vi.unstubAllGlobals());

  /** 카메라 요청마다 응답을 직접 정할 수 있는 입력. 요청한 순서대로 requests 에 쌓인다. */
  function setup(yields: boolean) {
    const requests: { grant: () => void; deny: () => void; stop: () => void }[] = [];
    const getUserMedia = () =>
      new Promise((resolve, reject) => {
        const stop = vi.fn();
        requests.push({
          grant: () => {
            resolve({ getTracks: () => [{ stop }] });
          },
          deny: () => {
            reject(new DOMException('', 'NotAllowedError'));
          },
          stop,
        });
      });
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    const page = { hidden: false, activeElement: null };
    vi.stubGlobal('document', page);
    const board = { setAsking: vi.fn(), setNote: vi.fn(), setInput: vi.fn() };
    const player = { freeze: vi.fn(), play: vi.fn() };
    const file = Object.assign(new EventTarget(), { files: [], value: '' });
    const inputs = new Inputs(
      {
        player,
        board,
        toast: { show: vi.fn() },
        flip: Object.assign(new EventTarget(), { detach: vi.fn(), leave: vi.fn() }),
        idle: Object.assign(new EventTarget(), { setCounting: vi.fn() }),
        policy: { yields, watchFrames: yields },
      } as never,
      { file, cameraButton: new EventTarget() } as never,
    );
    const leave = () => {
      page.hidden = true;
      inputs.leave();
    };
    const comeBack = () => {
      page.hidden = false;
      inputs.comeBack();
    };
    return { inputs, board, player, file, page, requests, leave, comeBack };
  }
  const settle = () => new Promise((resolve) => setTimeout(resolve));

  it('여는 중에 떠나면 늦게 허용된 카메라를 놓고, 돌아오면 한 번만 다시 연다', async () => {
    const { inputs, player, requests, leave, comeBack } = setup(true);
    inputs.start();
    leave();
    requests[0]?.grant();
    await settle();
    expect(requests[0]?.stop).toHaveBeenCalledOnce();
    expect(player.play).not.toHaveBeenCalled();
    comeBack();
    comeBack();
    expect(requests).toHaveLength(2);
  });

  it('빠르게 오가도 앞선 요청의 카메라는 모두 놓는다', async () => {
    const { inputs, requests, leave, comeBack } = setup(true);
    inputs.start();
    for (let turn = 0; turn < 3; turn += 1) {
      leave();
      comeBack();
    }
    const stale = requests.slice(0, -1);
    expect(stale).toHaveLength(3);
    for (const request of stale) request.grant();
    await settle();
    for (const request of stale) expect(request.stop).toHaveBeenCalledOnce();
  });

  it('떠난 사이 권한을 거부하면 이유를 알리고, 돌아와도 다시 묻지 않는다', async () => {
    const { inputs, board, requests, leave, comeBack } = setup(true);
    inputs.start();
    leave();
    requests[0]?.deny();
    await settle();
    expect(board.setInput).toHaveBeenLastCalledWith({ kind: 'demo', reason: 'denied' });
    comeBack();
    expect(requests).toHaveLength(1);
  });

  it('다른 브라우저로 옮겼으면 돌아와도 켜지 않는다', () => {
    const { inputs, board, requests, leave, comeBack } = setup(true);
    inputs.start();
    inputs.handOver();
    expect(board.setNote).toHaveBeenLastCalledWith({ kind: 'camera-off' });
    leave();
    comeBack();
    expect(requests).toHaveLength(1);
  });

  it('가려진 동안에는 카메라를 요청하지 않고, 돌아오면 한 번 켠다', () => {
    const { inputs, file, page, requests, leave, comeBack } = setup(true);
    inputs.start();
    file.dispatchEvent(new Event('click'));
    leave();
    comeBack();
    expect(requests).toHaveLength(1);
    page.hidden = true;
    file.dispatchEvent(new Event('cancel'));
    expect(requests).toHaveLength(1);
    comeBack();
    expect(requests).toHaveLength(2);
  });

  it('놓지 않는 기기에서는 떠나고 돌아와도 그대로 두고, 옮길 때만 놓는다', () => {
    const { inputs, player, requests, leave, comeBack } = setup(false);
    inputs.start();
    leave();
    comeBack();
    expect(player.freeze).not.toHaveBeenCalled();
    expect(requests).toHaveLength(1);
    inputs.handOver();
    expect(player.freeze).toHaveBeenCalledOnce();
  });
});
