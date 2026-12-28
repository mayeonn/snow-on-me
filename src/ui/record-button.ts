import { canTakeOut, exportRoute, webmWarning } from './export-route';
import type { CaptureSheet } from './capture-sheet';
import type { Inputs } from './inputs';
import { captureName, Recording } from './recording';
import type { Scene } from './scene';
import type { InputState } from './status';
import type { Toast } from './toast';

/** 녹화는 길어도 이 시간에서 멈춘다(ms). */
export const MAX_RECORD_MS = 60_000;
/** 녹화한 시간 표시를 고치는 간격(ms) */
const TICK_MS = 250;
const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const FAILED_MS = 4000;

const START_LABEL = '녹화 시작';
const STOP_LABEL = '녹화 멈추기';
const VIDEO_FAILED = '영상을 녹화하지 못했어요. 다시 눌러 주세요.';
const NO_RECORDING = '이 브라우저에서는 영상을 녹화할 수 없어요.';

/** 녹화 버튼이 쓰는 것. 캔버스를 녹화하고, 녹화한 영상은 sheet 에, 실패는 toast 에 띄운다. */
export interface RecordParts {
  readonly button: HTMLButtonElement;
  readonly time: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  readonly sheet: CaptureSheet;
  readonly toast: Toast;
  /** 찍어도 꺼낼 방법이 없을 때 띄우는 다른 브라우저 안내 */
  readonly exit: { show(): void };
}

/**
 * 녹화 버튼이 지켜보는 것. 새 입력이 올라오거나(inputs 'replaced'), 찍을 것이 없어지거나(inputs 'shown'),
 * 보이는 크기나 캔버스의 픽셀 수가 바뀌어 캔버스를 다시 그리기 전(scene 'resizing') 녹화를 멈춘다.
 */
export interface RecordWatch {
  readonly inputs: Inputs;
  readonly scene: Scene;
}

/** 찍을 것이 있다. 보이는 입력이 없거나(카메라를 꺼 둔 동안 포함) 카메라가 멈춰 있으면 찍을 것이 없다. */
export function canRecord(input: InputState | null): boolean {
  return input !== null && !(input.kind === 'camera' && input.paused);
}

/** 녹화한 시간을 "분:초"로 쓴다. */
export function formatElapsed(ms: number): string {
  const seconds = Math.floor(ms / MS_PER_SECOND);
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);
  return `${String(minutes)}:${String(seconds % SECONDS_PER_MINUTE).padStart(2, '0')}`;
}

/** 녹화하는 동안만 있는 것 */
interface Take {
  readonly recording: Recording;
  readonly limit: ReturnType<typeof setTimeout>;
  readonly ticker: ReturnType<typeof setInterval>;
}

/** 녹화 버튼의 단계. finishing 은 녹화를 멈추고 영상을 만드는 중이다. */
type Phase =
  | { readonly kind: 'idle' }
  | { readonly kind: 'recording'; readonly take: Take }
  | { readonly kind: 'finishing' };

/**
 * 화면 아래 가운데의 녹화 버튼. 누르면 캔버스 녹화를 시작하고, 다시 누르면 멈춰 녹화한 영상을 띄운다.
 * 녹화하는 동안 녹화한 시간을 보여 준다. 찍을 것이 없거나(canRecord) 영상을 만드는 동안은 누를 수 없다.
 * 녹화는 한 장면, 한 해상도로, 보이는 동안만 한다. 녹화 하나에 해상도가 바뀌면 영상이 깨지고,
 * 가려지면 그리기가 멈춰 멈춘 화면이 녹화되기 때문이다.
 * 누를 수 없을 때도 disabled 대신 aria-disabled 로 둔다. 초점이 빠지지 않아, 띄운 창을 닫으면 이 버튼으로 돌아온다.
 * 단계에 따른 버튼의 모습은 render 에서만 바꾼다. 녹화 중 흐르는 시간만 타이머가 고친다.
 */
export class RecordButton {
  private phase: Phase = { kind: 'idle' };
  private readonly inputs: Inputs;

  constructor(
    private readonly parts: RecordParts,
    { inputs, scene }: RecordWatch,
  ) {
    this.inputs = inputs;
    this.render();
    parts.button.addEventListener('click', () => {
      if (this.phase.kind === 'recording') void this.stop();
      else if (this.phase.kind === 'idle' && this.available) this.start();
    });
    inputs.addEventListener('shown', () => {
      if (!this.available) void this.stop();
      this.render();
    });
    inputs.addEventListener('replaced', () => void this.stop());
    scene.addEventListener('resizing', () => void this.stop());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void this.stop();
    });
  }

  private start(): void {
    const route = exportRoute(this.parts.canvas);
    if (route === 'unsupported') {
      this.parts.toast.show(NO_RECORDING, FAILED_MS);
      return;
    }
    if (route === 'leave') {
      // 카메라는 옮기기를 고를 때 놓는다. 안내만 닫으면 보던 화면이 이어진다.
      this.parts.exit.show();
      return;
    }
    const recording = Recording.start(this.parts.canvas, canTakeOut);
    if (recording === null) {
      this.parts.toast.show(NO_RECORDING, FAILED_MS);
      return;
    }
    // 녹화가 도중에 실패해 스스로 끝나도 버튼이 녹화 중으로 남지 않게 한다. 이 녹화일 때만 멈춘다.
    void recording.finished.then(() => {
      if (this.phase.kind === 'recording' && this.phase.take.recording === recording) {
        void this.stop();
      }
    });
    const warning = webmWarning(recording.format);
    if (warning !== null) this.parts.toast.show(warning, FAILED_MS);
    this.trackRecording(recording);
  }

  /** 녹화 중으로 바꾸고, 녹화한 시간을 보여 주며 길이 상한에서 멈추게 한다. */
  private trackRecording(recording: Recording) {
    const startedAt = performance.now();
    this.phase = {
      kind: 'recording',
      take: {
        recording,
        limit: setTimeout(() => void this.stop(), MAX_RECORD_MS),
        ticker: setInterval(() => {
          this.parts.time.textContent = formatElapsed(performance.now() - startedAt);
        }, TICK_MS),
      },
    };
    this.render();
  }

  /** 녹화 중이면 멈추고 찍은 데까지 보여 준다. */
  private async stop(): Promise<void> {
    if (this.phase.kind !== 'recording') return;
    const { take } = this.phase;
    clearTimeout(take.limit);
    clearInterval(take.ticker);
    this.phase = { kind: 'finishing' };
    this.render();
    const blob = await take.recording.stop();
    this.phase = { kind: 'idle' };
    this.render();
    if (blob === null) {
      this.parts.toast.show(VIDEO_FAILED, FAILED_MS);
      return;
    }
    const { type } = blob;
    this.parts.sheet.show(new File([blob], captureName(type, new Date()), { type }));
  }

  private get available(): boolean {
    return canRecord(this.inputs.shown);
  }

  private render(): void {
    const { button, time } = this.parts;
    const recording = this.phase.kind === 'recording';
    const blocked = this.phase.kind === 'finishing' || (!recording && !this.available);
    button.classList.toggle('recording', recording);
    button.ariaLabel = recording ? STOP_LABEL : START_LABEL;
    button.ariaDisabled = blocked ? 'true' : null;
    if (!recording) time.textContent = formatElapsed(0);
  }
}
