import { createFlake, isGone, moveFlake, type Flake } from './flake';
import { cellAt, cellCount, type Grid, type Random } from './grid';
import { Presence } from './presence';
import { Snowpack, type Fallen } from './snowpack';

export interface SnowSettings {
  /** 내리는 눈의 양. 1 이면 기본 양이다. */
  density: number;
  /** 눈송이가 사람 칸을 지날 때 달라붙을 확률(0~1) */
  stickiness: number;
  /** 녹는 빠르기. 0 이면 녹지 않는다. */
  meltRate: number;
}

export const DEFAULT_SETTINGS: Readonly<SnowSettings> = {
  density: 0.8,
  stickiness: 0.2,
  meltRate: 0.2,
};

/** 사람에게서 떨어져 내리는 눈 덩어리. 좌표는 칸 단위다. */
export interface Chunk {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 남은 눈 양(0~1). 떨어지는 동안 흩어지며 줄어든다. */
  amount: number;
}

/** density 1 일 때의 눈송이 수 */
const FLAKES_AT_DENSITY_ONE = 540;
/** meltRate 1 일 때 1초에 줄어드는 눈 양 */
const MELT_PER_SECOND = 0.15;
/** 덩어리가 떨어지는 가속도(화면 높이/초²) */
const GRAVITY = 1.7;
/** 덩어리가 떨어지며 초당 흩어지는 눈 양 */
const CHUNK_SCATTER = 0.6;
/** 덩어리가 떨어질 때 옆으로 튀는 속도의 최대값(화면 너비/초) */
const CHUNK_KICK = 0.03;
/**
 * 한 번에 계산하는 시간의 최대값(초). 프레임이 느려도 눈송이가 한 번에 한 칸 넘게 움직이지 않아,
 * 얇은 팔 같은 곳을 건너뛰지 않는다. 가장 빠른 눈송이도 이 시간에 화면 높이의 1% 미만을 움직인다.
 */
const TICKS_PER_SECOND = 30;
const MAX_TICK = 1 / TICKS_PER_SECOND;

/** 눈 시뮬레이션 전체. 브라우저와 무관하게 숫자만 다룬다. */
export class SnowWorld {
  readonly settings: SnowSettings;
  private readonly presence: Presence;
  private readonly pack: Snowpack;
  private flakeList: Flake[] = [];
  private chunkList: Chunk[] = [];
  private time = 0;

  constructor(
    readonly grid: Grid,
    private readonly random: Random = Math.random,
    settings: Readonly<SnowSettings> = DEFAULT_SETTINGS,
  ) {
    this.settings = { ...settings };
    this.presence = new Presence(cellCount(grid));
    this.pack = new Snowpack(grid, random);
  }

  get flakes(): readonly Readonly<Flake>[] {
    return this.flakeList;
  }

  get chunks(): readonly Readonly<Chunk>[] {
    return this.chunkList;
  }

  /** 칸마다 쌓인 눈 양(0~1) */
  get depth(): Readonly<Float32Array> {
    return this.pack.depth;
  }

  /** 칸마다의 사람 인식 신뢰도(0~1)를 반영한다. 사람이 벗어난 칸의 눈은 떨어진다. */
  sense(confidence: ArrayLike<number>): void {
    this.presence.update(confidence);
    this.drop(this.pack.release(this.presence.occupied));
  }

  /** 쌓인 눈을 한 번에 모두 떨어뜨린다. */
  shake(): void {
    this.drop(this.pack.shake());
  }

  /** dt 초만큼 시간을 흘린다. 긴 시간은 잘게 나눠 계산한다. */
  step(dt: number): void {
    this.fitFlakeCount();
    for (let left = dt; left > 0; left -= MAX_TICK) this.tick(Math.min(left, MAX_TICK));
  }

  private tick(dt: number): void {
    this.time += dt;
    this.pack.melt(this.settings.meltRate * MELT_PER_SECOND * dt);
    this.moveFlakes(dt);
    this.moveChunks(dt);
  }

  private fitFlakeCount(): void {
    const target = Math.round(this.settings.density * FLAKES_AT_DENSITY_ONE);
    while (this.flakeList.length < target) {
      this.flakeList.push(createFlake(this.grid, this.random, false));
    }
    this.flakeList.length = Math.min(this.flakeList.length, target);
  }

  private moveFlakes(dt: number): void {
    const occupied = this.presence.occupied;
    for (const flake of this.flakeList) {
      moveFlake(flake, dt, this.time);
      if (isGone(flake, this.grid)) {
        this.respawn(flake);
        continue;
      }
      const cell = cellAt(this.grid, flake.x, flake.y);
      if (cell < 0 || occupied[cell] !== 1 || cell === flake.lastCell) continue;
      flake.lastCell = cell;
      if (this.random() < this.settings.stickiness) {
        this.pack.land(cell, occupied);
        this.respawn(flake);
      }
    }
  }

  private respawn(flake: Flake): void {
    Object.assign(flake, createFlake(this.grid, this.random, true));
  }

  private drop(fallen: Fallen[]): void {
    for (const { index, amount } of fallen) {
      this.chunkList.push({
        x: index % this.grid.cols,
        y: Math.floor(index / this.grid.cols),
        vx: (this.random() * 2 - 1) * CHUNK_KICK * this.grid.cols,
        vy: 0,
        amount,
      });
    }
  }

  private moveChunks(dt: number): void {
    const gravity = GRAVITY * this.grid.rows;
    for (const chunk of this.chunkList) {
      chunk.vy += gravity * dt;
      chunk.x += chunk.vx * dt;
      chunk.y += chunk.vy * dt;
      chunk.amount -= CHUNK_SCATTER * dt;
    }
    this.chunkList = this.chunkList.filter((c) => c.y < this.grid.rows && c.amount > 0);
  }
}
