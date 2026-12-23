import { ImageSegmenter, type ImageSegmenterResult } from '@mediapipe/tasks-vision';
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url';
import modelAssetPath from './selfie_segmenter.tflite?url';
import { sampleGrid } from './sample';

/**
 * 모델에 넣기 전에 프레임을 줄이는 너비(px).
 * MediaPipe는 결과 마스크를 입력 크기 그대로 돌려준다. 1280x720 영상을 그대로 넣으면 매 프레임
 * 92만 개의 값을 GPU에서 읽어 와야 하지만, 256px로 줄이면 3만 7천 개로 충분하다.
 * 모델 자체의 입력이 256x256 이라 이보다 크게 넣어도 정확도는 오르지 않는다.
 */
const INPUT_WIDTH = 256;

type Delegate = 'GPU' | 'CPU';

/** MediaPipe의 GPU 실행은 WebGL2가 필요하다. 없는 기기에서는 처음부터 CPU로 돌린다. */
function pickDelegate(): Delegate {
  const probe = document.createElement('canvas').getContext('webgl2');
  if (probe === null) return 'CPU';
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  return 'GPU';
}

/**
 * 영상 모드는 앞 프레임을 이어 보므로 프레임 시각이 늘 커져야 하고, 사진 모드는 그림을 한 장씩 따로 본다.
 * 같은 모델이 두 모드를 오가며 쓴다.
 */
export type SegmenterMode = 'VIDEO' | 'IMAGE';

function create(delegate: Delegate): Promise<ImageSegmenter> {
  return ImageSegmenter.createFromOptions(
    { wasmLoaderPath, wasmBinaryPath },
    {
      baseOptions: { modelAssetPath, delegate },
      runningMode: 'VIDEO',
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    },
  );
}

/** 그림에서 쓸 부분. 화면에 그리는 부분과 사람을 찾는 부분이 같아야 하므로 둘 다 이것을 쓴다. */
export interface Frame {
  readonly source: CanvasImageSource;
  /** 그림 안에서 쓸 부분의 왼쪽 위와 크기(px) */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface GridSize {
  readonly cols: number;
  readonly rows: number;
}

/** 결과 마스크를 격자로 줄인다. 마스크가 없으면 null. */
function toGrid(result: ImageSegmenterResult, grid: GridSize): Float32Array | null {
  const mask = result.confidenceMasks?.[0];
  if (mask === undefined) return null;
  return sampleGrid(
    { data: mask.getAsFloat32Array(), width: mask.width, height: mask.height },
    grid.cols,
    grid.rows,
  );
}

/** 영상과 사진에서 사람이 있는 곳을 찾는다. 모든 계산은 기기 안에서 한다. */
export class PersonSegmenter {
  private readonly input = document.createElement('canvas');
  private readonly context: CanvasRenderingContext2D;
  /** 지금 모드. 바꾸는 중에는 null 이고, 그동안은 인식하지 않는다. */
  private mode: SegmenterMode | null = 'VIDEO';
  private wanted: SegmenterMode = 'VIDEO';
  /** 모드 바꾸기를 한 번에 하나씩 차례로 한다. */
  private switching: Promise<void> = Promise.resolve();

  private constructor(private readonly segmenter: ImageSegmenter) {
    const context = this.input.getContext('2d');
    if (context === null) throw new Error('캔버스를 만들 수 없습니다.');
    this.context = context;
  }

  /** 모델을 영상 모드로 불러온다. GPU로 만들지 못하면 CPU로 만든다. */
  static async load(): Promise<PersonSegmenter> {
    const delegate = pickDelegate();
    try {
      return new PersonSegmenter(await create(delegate));
    } catch (error) {
      // WebGL2가 있어도 GPU 실행을 지원하지 않는 기기가 있다. 연결이 끊겨 받지 못한 것이면 다시 받아도 같다.
      if (delegate === 'CPU' || !navigator.onLine) throw error;
      return new PersonSegmenter(await create('CPU'));
    }
  }

  /** 모드를 바꾼다. 모델은 그래프를 다시 만들어야 해서 비동기다. 실패하면 거부된다. */
  use(mode: SegmenterMode): Promise<void> {
    this.wanted = mode;
    this.switching = this.switching.catch(() => undefined).then(() => this.apply());
    return this.switching;
  }

  /**
   * 영상 프레임의 칸마다 사람일 신뢰도(0~1)를 cols x rows 격자로 돌려준다. timestamp 는 그 프레임의 시각이다.
   * 결과가 없거나 영상 모드가 아니면 null 이다. "사람 없음"과 구분하기 위해서다.
   */
  measure(frame: Frame, grid: GridSize, timestamp: number): Float32Array | null {
    if (this.mode !== 'VIDEO') return null;
    let confidence: Float32Array | null = null;
    this.segmenter.segmentForVideo(this.fit(frame), timestamp, (result) => {
      confidence = toGrid(result, grid);
    });
    return confidence;
  }

  /** 사진 한 장에서 measure 와 같은 격자를 돌려준다. 사진 모드가 아니면 null 이다. */
  measureStill(frame: Frame, grid: GridSize): Float32Array | null {
    if (this.mode !== 'IMAGE') return null;
    let confidence: Float32Array | null = null;
    this.segmenter.segment(this.fit(frame), (result) => {
      confidence = toGrid(result, grid);
    });
    return confidence;
  }

  private async apply(): Promise<void> {
    const mode = this.wanted;
    if (this.mode === mode) return;
    this.mode = null;
    await this.segmenter.setOptions({ runningMode: mode });
    this.mode = mode;
  }

  /** 프레임을 모델 입력 크기로 줄여 그린다. 크기가 바뀔 때만 캔버스를 다시 잡는다. */
  private fit(frame: Frame): HTMLCanvasElement {
    const height = Math.round((INPUT_WIDTH * frame.height) / frame.width);
    if (this.input.width !== INPUT_WIDTH || this.input.height !== height) {
      this.input.width = INPUT_WIDTH;
      this.input.height = height;
    }
    this.context.drawImage(
      frame.source,
      frame.x,
      frame.y,
      frame.width,
      frame.height,
      0,
      0,
      this.input.width,
      this.input.height,
    );
    return this.input;
  }
}
