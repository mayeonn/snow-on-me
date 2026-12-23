/** 녹화하는 초당 프레임 수 */
const FRAME_RATE = 30;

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
        const blob = new Blob(this.chunks, { type: baseType(recorder.mimeType) });
        resolve(this.failed || blob.size === 0 ? null : blob);
      });
    });
  }

  /** 녹화를 시작한다. 이 브라우저가 녹화하지 못하면 null. */
  static start(canvas: HTMLCanvasElement): Recording | null {
    if (!('MediaRecorder' in window)) return null;
    const stream = canvas.captureStream(FRAME_RATE);
    // 형식을 지원한다고 해도 만들거나 시작하다 실패하는 브라우저가 있어, 실패하면 다음 형식으로 넘어간다.
    for (const type of videoTypes((candidate) => MediaRecorder.isTypeSupported(candidate))) {
      const recording = Recording.open(stream, type);
      if (recording !== null) return recording;
    }
    for (const track of stream.getTracks()) track.stop();
    return null;
  }

  /** 이 형식으로 녹화를 시작한다. 브라우저가 거부하면(DOMException) null. 그 밖의 예외는 코드 결함이므로 그대로 던진다. */
  private static open(stream: MediaStream, type: string): Recording | null {
    try {
      // 녹화기의 이벤트를 받을 준비를 마친 뒤에 시작한다.
      const recording = new Recording(new MediaRecorder(stream, { mimeType: type }), stream);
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
