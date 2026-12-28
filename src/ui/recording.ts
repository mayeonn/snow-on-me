import { FRAME_RATE } from './frame-rate';
import type { PixelSize } from './stage';
/**
 * 녹화 영상의 긴 변 상한(px). 폰 카메라의 기본 녹화(1080p)와 같다.
 * 큰 사진을 불러와도 녹화기가 감당할 수 있는 크기로 줄인다.
 */
const MAX_LONG_SIDE = 1920;
/**
 * 화소 하나가 한 프레임에 쓰는 비트 수. 1080p 30fps에서 약 12Mbps로, 폰 카메라 앱의 H.264 녹화와 비슷한 화질이다.
 * 화질을 해상도에 맞추기 위해 영상 전체 크기가 아니라 화소당 양으로 정한다.
 */
const BITS_PER_PIXEL = 0.2;
/**
 * Android 의 초당 비트 수 상한. 60초를 찍어도 약 45 MB 라 Chrome 의 공유 한도(50 MiB)를 넘지 않는다.
 * 요청하는 값이라, 실제 크기는 인코더에 따라 달라진다.
 */
const ANDROID_BPS = 6_000_000;

/**
 * 녹화할 크기를 정한다. 입력의 화소 크기와 화면에 그리는 픽셀 수 중 큰 쪽을 쓴다.
 * 입력이 작아도(예시 실루엣, 720p 웹캠) 눈은 화면만큼 선명하게 찍기 위해서다.
 * 긴 변이 MAX_LONG_SIDE 를 넘으면 비율대로 줄이고, 영상 부호화기가 홀수 크기를 받지 못하는 경우가 있어 짝수로 맞춘다.
 */
export function recordingSize(input: PixelSize, screen: PixelSize): PixelSize {
  const { width, height } =
    input.width * input.height >= screen.width * screen.height ? input : screen;
  const scale = Math.min(1, MAX_LONG_SIDE / Math.max(width, height));
  const even = (value: number): number => Math.max(2, Math.round((value * scale) / 2) * 2);
  return { width: even(width), height: even(height) };
}

/** 이 크기로 녹화할 때의 초당 비트 수 */
export function bitrate({ width, height }: PixelSize): number {
  return Math.round(width * height * FRAME_RATE * BITS_PER_PIXEL);
}

/**
 * 녹화 형식의 우선순위. MP4를 먼저 고른다. 갤러리 앱과 공유할 곳 대부분이 그대로 열 수 있기 때문이다.
 * MP4를 녹화하지 못하는 브라우저는 WebM으로 녹화한다.
 */
const VIDEO_TYPES = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];

/** 녹화할 수 있는 형식을 우선순위대로 고른다. */
export function videoTypes(supported: (type: string) => boolean): string[] {
  return VIDEO_TYPES.filter(supported);
}

/** 저장할 파일 이름. 찍은 시각과 형식에 맞는 확장자를 넣는다. */
export function captureName(type: string, at: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  const date = `${String(at.getFullYear())}${pad(at.getMonth() + 1)}${pad(at.getDate())}`;
  const time = `${pad(at.getHours())}${pad(at.getMinutes())}${pad(at.getSeconds())}`;
  return `snow-on-me-${date}-${time}.${extension(type)}`;
}

/** 형식에 맞는 확장자("video/mp4;codecs=avc1" → "mp4") */
function extension(type: string): string {
  const base = baseType(type);
  return base.slice(base.indexOf('/') + 1);
}

/** 캔버스를 영상으로 녹화한다. 소리는 녹음하지 않는다. */
export class Recording {
  private readonly chunks: Blob[] = [];
  private failed = false;
  /** 녹화가 끝나면 영상을, 녹화하지 못했으면 null 을 준다. 멈추게 했을 때도, 오류로 스스로 멈췄을 때도 끝난다. */
  readonly finished: Promise<Blob | null>;

  private constructor(
    private readonly recorder: MediaRecorder,
    private readonly stream: MediaStream,
  ) {
    recorder.addEventListener('dataavailable', (event) => {
      if (event.data.size > 0) this.chunks.push(event.data);
    });
    recorder.addEventListener('error', () => {
      this.failed = true;
    });
    this.finished = new Promise((resolve) => {
      recorder.addEventListener('stop', () => {
        const blob = new Blob(this.chunks, {
          type: baseType(this.chunks.find((chunk) => chunk.type !== '')?.type ?? recorder.mimeType),
        });
        resolve(this.failed || blob.size === 0 ? null : blob);
      });
    });
  }

  /** 녹화할 수 있는 형식 중 accept 를 통과한 첫 번째. 없으면 null. */
  static preferredType(accept: (type: string) => boolean = () => true): string | null {
    if (
      typeof window.MediaRecorder === 'undefined' ||
      typeof window.MediaRecorder.isTypeSupported !== 'function'
    )
      return null;
    return (
      videoTypes((type) => MediaRecorder.isTypeSupported(type)).find((type) =>
        accept(baseType(type)),
      ) ?? null
    );
  }

  /** 실제로 녹화하는 형식 */
  get format(): string {
    return this.recorder.mimeType;
  }

  /** accept 를 통과한 형식으로 캔버스를 녹화한다. 녹화할 수 없으면 null. */
  static start(
    canvas: HTMLCanvasElement,
    accept: (type: string) => boolean = () => true,
  ): Recording | null {
    if (typeof canvas.captureStream !== 'function' || !('MediaRecorder' in window)) return null;
    const videoBitsPerSecond = targetBitrate(canvas);
    // 장수를 정하지 않아, 화면을 그릴 때마다 한 장씩 담는다. 따로 정하면 그리기와 맞지 않는 시계로 담아 장이 빠진다.
    const stream = canvasStream(canvas);
    if (!stream) return null;
    // 형식을 지원한다고 해도 만들거나 시작하다 실패하는 브라우저가 있어, 실패하면 다음 형식으로 넘어간다.
    for (const type of videoTypes((candidate) => MediaRecorder.isTypeSupported(candidate))) {
      if (!accept(baseType(type))) continue;
      const recording = Recording.open(stream, { mimeType: type, videoBitsPerSecond });
      if (recording !== null) return recording;
    }
    for (const track of stream.getTracks()) track.stop();
    return null;
  }

  /** 이 형식으로 녹화를 시작한다. 브라우저가 거부하면(DOMException) null. 그 밖의 예외는 코드 결함이므로 그대로 던진다. */
  private static open(stream: MediaStream, options: MediaRecorderOptions): Recording | null {
    try {
      // 녹화기의 이벤트를 받을 준비를 마친 뒤에 시작한다.
      const recording = new Recording(new MediaRecorder(stream, options), stream);
      recording.recorder.start();
      return recording;
    } catch (error) {
      if (error instanceof DOMException) return null;
      for (const track of stream.getTracks()) track.stop();
      throw error;
    }
  }

  /** 녹화를 멈추고 영상을 돌려준다. 녹화하지 못했으면 null. */
  stop(): Promise<Blob | null> {
    if (this.recorder.state !== 'inactive') this.recorder.stop();
    for (const track of this.stream.getTracks()) track.stop();
    return this.finished;
  }
}

/** 형식 이름에서 매개변수를 뺀다("video/mp4;codecs=avc1" → "video/mp4"). 공유할 곳이 거르지 않게 하기 위해서다. */
export function baseType(type: string): string {
  return type.split(';')[0]?.trim() ?? type;
}

function targetBitrate(canvas: HTMLCanvasElement) {
  const target = bitrate({ width: canvas.width, height: canvas.height });
  return /Android/i.test(navigator.userAgent) ? Math.min(target, ANDROID_BPS) : target;
}

/** 캔버스의 화면 흐름. 브라우저가 거부하면 null. */
function canvasStream(canvas: HTMLCanvasElement) {
  try {
    return canvas.captureStream();
  } catch {
    return null;
  }
}
