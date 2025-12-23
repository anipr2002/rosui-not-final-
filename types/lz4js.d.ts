// types/lz4js.d.ts
// Type declarations for lz4js - a pure JavaScript LZ4 implementation

declare module "lz4js" {
  /**
   * Compresses data using LZ4 frame format
   * @param data - Input data to compress
   * @returns Compressed data
   */
  export function compress(data: Uint8Array | number[]): Uint8Array;

  /**
   * Decompresses LZ4 frame format data
   * @param data - Compressed data
   * @param maxSize - Optional maximum size hint for the output buffer
   * @returns Decompressed data
   */
  export function decompress(
    data: Uint8Array | number[],
    maxSize?: number
  ): Uint8Array;

  /**
   * Compresses a single LZ4 block (raw block, not framed)
   * @param src - Source data to compress
   * @param dst - Destination buffer
   * @param sIndex - Start index in source
   * @returns Number of bytes written to destination
   */
  export function compressBlock(
    src: Uint8Array | number[],
    dst: Uint8Array | number[],
    sIndex: number
  ): number;

  /**
   * Decompresses a single LZ4 block (raw block, not framed)
   * @param src - Compressed source data
   * @param dst - Destination buffer for decompressed data
   * @param sIndex - Start index in source
   * @param sLength - Length of compressed data in source
   * @param dIndex - Start index in destination
   * @returns Number of bytes written to destination
   */
  export function decompressBlock(
    src: Uint8Array | number[],
    dst: Uint8Array | number[],
    sIndex: number,
    sLength: number,
    dIndex: number
  ): number;

  /**
   * Calculates the upper bound for decompressed size
   * @param src - Compressed data
   * @returns Maximum possible decompressed size
   */
  export function decompressBound(src: Uint8Array | number[]): number;
}

