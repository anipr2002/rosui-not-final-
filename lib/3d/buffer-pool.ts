/**
 * Buffer Pool Manager for 3D Visualization
 *
 * Implements WebGPU-inspired buffer management patterns:
 * - Pre-allocation of typed arrays to avoid GC pressure
 * - Power-of-2 sizing for efficient pooling
 * - Ring buffer pattern for frequently updated data
 *
 * @see https://toji.dev/webgpu-best-practices/buffer-uploads
 */

type TypedArrayConstructor =
  | Float32ArrayConstructor
  | Float64ArrayConstructor
  | Uint8ArrayConstructor
  | Uint16ArrayConstructor
  | Uint32ArrayConstructor
  | Int8ArrayConstructor
  | Int16ArrayConstructor
  | Int32ArrayConstructor;

type TypedArray =
  | Float32Array
  | Float64Array
  | Uint8Array
  | Uint16Array
  | Uint32Array
  | Int8Array
  | Int16Array
  | Int32Array;

/**
 * Generic typed array buffer pool for efficient reuse
 */
export class BufferPool<T extends TypedArray> {
  private pools: Map<number, T[]> = new Map();
  private readonly ArrayConstructor: TypedArrayConstructor;
  private readonly maxPoolSize: number;

  /**
   * @param ArrayConstructor - The typed array constructor (e.g., Float32Array)
   * @param maxPoolSize - Maximum buffers to keep per size bucket (default: 4)
   */
  constructor(ArrayConstructor: TypedArrayConstructor, maxPoolSize = 4) {
    this.ArrayConstructor = ArrayConstructor;
    this.maxPoolSize = maxPoolSize;
  }

  /**
   * Get the next power of 2 >= the given size
   */
  private nextPowerOf2(size: number): number {
    if (size <= 0) return 1;
    return Math.pow(2, Math.ceil(Math.log2(size)));
  }

  /**
   * Acquire a buffer of at least the requested size
   * Returns a buffer that may be larger than requested (power of 2)
   */
  acquire(minSize: number): T {
    const size = this.nextPowerOf2(minSize);
    const pool = this.pools.get(size);

    if (pool && pool.length > 0) {
      return pool.pop()!;
    }

    // Create new buffer with the power-of-2 size
    return new this.ArrayConstructor(size) as T;
  }

  /**
   * Release a buffer back to the pool for reuse
   */
  release(buffer: T): void {
    const size = buffer.length;
    let pool = this.pools.get(size);

    if (!pool) {
      pool = [];
      this.pools.set(size, pool);
    }

    // Only keep up to maxPoolSize buffers per size bucket
    if (pool.length < this.maxPoolSize) {
      // Zero out the buffer before returning to pool (security best practice)
      buffer.fill(0);
      pool.push(buffer);
    }
    // If pool is full, let the buffer be garbage collected
  }

  /**
   * Clear all pooled buffers
   */
  clear(): void {
    this.pools.clear();
  }

  /**
   * Get pool statistics for debugging
   */
  getStats(): { totalBuffers: number; sizeBuckets: number[] } {
    let totalBuffers = 0;
    const sizeBuckets: number[] = [];

    this.pools.forEach((pool, size) => {
      totalBuffers += pool.length;
      sizeBuckets.push(size);
    });

    return { totalBuffers, sizeBuckets };
  }
}

/**
 * Reusable geometry buffer manager for THREE.js
 * Handles position, color, and other vertex attributes
 */
export interface GeometryBuffers {
  positions: Float32Array;
  colors: Float32Array;
  maxPoints: number;
  currentCount: number;
}

/**
 * Singleton pool instances for common use cases
 */
export const float32Pool = new BufferPool<Float32Array>(Float32Array, 4);
export const uint8Pool = new BufferPool<Uint8Array>(Uint8Array, 4);
export const uint32Pool = new BufferPool<Uint32Array>(Uint32Array, 4);

/**
 * Create a reusable geometry buffer set for point clouds
 */
export function createGeometryBuffers(maxPoints: number): GeometryBuffers {
  return {
    positions: float32Pool.acquire(maxPoints * 3),
    colors: float32Pool.acquire(maxPoints * 3),
    maxPoints,
    currentCount: 0,
  };
}

/**
 * Release geometry buffers back to the pool
 */
export function releaseGeometryBuffers(buffers: GeometryBuffers): void {
  float32Pool.release(buffers.positions);
  float32Pool.release(buffers.colors);
}

/**
 * Resize geometry buffers if needed
 * Returns the same buffers if they're large enough, or new larger ones
 */
export function ensureBufferCapacity(
  buffers: GeometryBuffers,
  requiredPoints: number
): GeometryBuffers {
  if (buffers.maxPoints >= requiredPoints) {
    return buffers;
  }

  // Release old buffers and get new larger ones
  releaseGeometryBuffers(buffers);
  return createGeometryBuffers(requiredPoints);
}
