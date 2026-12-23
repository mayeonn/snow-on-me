import type { SnowWorld } from '../domain/world';
import type { Stage } from './stage';

const SNOW = '255, 255, 255';
/** 눈송이의 가장 작은 크기와, 크기 차이의 폭(CSS px) */
const FLAKE_MIN = 1;
const FLAKE_RANGE = 1.8;
/** 눈송이 진하기의 기본값(0~1) */
export const DEFAULT_FLAKE_OPACITY = 0.9;

/** 한 프레임을 그린다. mirrored 면 거울처럼 좌우를 뒤집는다. */
export function drawScene(
  context: CanvasRenderingContext2D,
  source: CanvasImageSource,
  world: SnowWorld,
  view: { readonly stage: Stage; readonly mirrored: boolean; readonly flakeOpacity: number },
): void {
  const { stage, mirrored } = view;
  context.save();
  if (mirrored) {
    context.translate(stage.width, 0);
    context.scale(-1, 1);
  }
  context.drawImage(source, 0, 0, stage.width, stage.height);
  drawPack(context, world, stage);
  drawChunks(context, world, stage.cell);
  drawFlakes(context, world, stage.cell, view.flakeOpacity);
  context.restore();
}

/** 쌓인 눈. 녹는 중인 칸은 남은 양만큼 옅게 그린다. */
function drawPack(context: CanvasRenderingContext2D, world: SnowWorld, stage: Stage): void {
  const { cols } = world.grid;
  const { cell } = stage;
  world.depth.forEach((depth, index) => {
    if (depth <= 0) return;
    context.fillStyle = `rgba(${SNOW}, ${String(depth)})`;
    context.fillRect((index % cols) * cell, Math.floor(index / cols) * cell, cell, cell);
  });
}

function drawChunks(context: CanvasRenderingContext2D, world: SnowWorld, cell: number): void {
  for (const chunk of world.chunks) {
    context.fillStyle = `rgba(${SNOW}, ${String(chunk.amount)})`;
    context.fillRect(chunk.x * cell, chunk.y * cell, cell, cell);
  }
}

function drawFlakes(
  context: CanvasRenderingContext2D,
  world: SnowWorld,
  cell: number,
  opacity: number,
): void {
  context.fillStyle = `rgba(${SNOW}, ${String(opacity)})`;
  for (const flake of world.flakes) {
    const size = FLAKE_MIN + flake.size * FLAKE_RANGE;
    context.fillRect(flake.x * cell, flake.y * cell, size, size);
  }
}
