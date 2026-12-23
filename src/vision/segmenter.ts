import { ImageSegmenter } from '@mediapipe/tasks-vision';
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

/** 영상 프레임에서 사람이 있는 곳을 찾는다. 모든 계산은 기기 안에서 한다. */
export class PersonSegmenter {
  private readonly input = document.createElement('canvas');
  private readonly context: CanvasRenderingContext2D;

  private constructor(private readonly segmenter: ImageSegmenter) {
    const context = this.input.getContext('2d');
    if (context === null) throw new Error('캔버스를 만들 수 없습니다.');
    this.context = context;
  }

  /** 모델을 불러온다. */
  static async load(): Promise<PersonSegmenter> {
    return new PersonSegmenter(await create(pickDelegate()));
  }

  /**
   * 프레임의 칸마다 사람일 신뢰도(0~1)를 cols x rows 격자로 돌려준다.
   * 이번 프레임에 결과가 없으면 null 이다. "사람 없음"과 구분하기 위해서다.
   */
  measure(
    frame: { readonly source: CanvasImageSource; readonly width: number; readonly height: number },
    grid: { readonly cols: number; readonly rows: number },
    timestamp: number,
  ): Float32Array | null {
    this.fit(frame);
    let confidence: Float32Array | null = null;
    this.segmenter.segmentForVideo(this.input, timestamp, (result) => {
      const mask = result.confidenceMasks?.[0];
      if (mask === undefined) return;
      confidence = sampleGrid(
        { data: mask.getAsFloat32Array(), width: mask.width, height: mask.height },
        grid.cols,
        grid.rows,
      );
    });
    return confidence;
  }

  /** 프레임을 모델 입력 크기로 줄여 그린다. 크기가 바뀔 때만 캔버스를 다시 잡는다. */
  private fit(frame: { readonly source: CanvasImageSource; width: number; height: number }): void {
    const height = Math.round((INPUT_WIDTH * frame.height) / frame.width);
    if (this.input.width !== INPUT_WIDTH || this.input.height !== height) {
      this.input.width = INPUT_WIDTH;
      this.input.height = height;
    }
    this.context.drawImage(frame.source, 0, 0, this.input.width, this.input.height);
  }
}
