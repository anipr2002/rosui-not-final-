// lib/mcap/decompressHandlers.ts
// Decompression handlers for MCAP files
// Manually loads LZ4 WASM to avoid bundler issues with @foxglove/wasm-lz4
// Also includes ZSTD support via fzstd

import type { McapTypes } from "@mcap/core";
import { decompress as decompressZstd } from "fzstd";

type DecompressHandlers = McapTypes.DecompressHandlers;

// Cache for loaded handlers
let cachedHandlers: DecompressHandlers | null = null;
let loadingPromise: Promise<DecompressHandlers> | null = null;

// WASM state
let wasmMemory: WebAssembly.Memory | null = null;
let wasmExports: {
  e: (size: number) => number; // malloc
  f: (ptr: number) => void; // free
  h: (ctx: number, dest: number, destSize: number, src: number, srcSize: number) => number; // decompressFrame
  i: () => number; // createDecompressionContext
} | null = null;
let decompressionContext: number | null = null;

/**
 * Get current heap view (must be called after any potential memory growth)
 */
function getHeap(): Uint8Array {
  return new Uint8Array(wasmMemory!.buffer);
}

/**
 * Manually load the LZ4 WASM module from the public folder
 */
async function loadLz4Wasm(): Promise<void> {
  if (wasmExports) {
    return;
  }

  // Determine the correct base URL for the WASM file
  // In web workers, self.location gives us the worker script location
  // We need to construct the path relative to the origin
  let wasmUrl: string;

  if (typeof self !== "undefined" && "location" in self) {
    // We're in a web worker or main thread with location
    const origin =
      typeof self.location === "object" && self.location.origin
        ? self.location.origin
        : "";
    wasmUrl = origin ? `${origin}/wasm/wasm-lz4.wasm` : "/wasm/wasm-lz4.wasm";
  } else {
    wasmUrl = "/wasm/wasm-lz4.wasm";
  }

  console.log("[MCAP] Loading LZ4 WASM from:", wasmUrl);

  // Fetch the WASM file
  const wasmResponse = await fetch(wasmUrl);
  if (!wasmResponse.ok) {
    throw new Error(
      `Failed to fetch LZ4 WASM from ${wasmUrl}: ${wasmResponse.status} ${wasmResponse.statusText}`
    );
  }
  const wasmBytes = await wasmResponse.arrayBuffer();
  console.log(`[MCAP] LZ4 WASM fetched, size: ${wasmBytes.byteLength} bytes`);

  // Emscripten imports - the WASM will provide its own memory
  const imports = {
    a: {
      // _emscripten_resize_heap (import "a" from module "a")
      a: (requestedSize: number): number => {
        try {
          const oldSize = wasmMemory!.buffer.byteLength;
          const maxSize = 2147483648; // 2GB
          if (requestedSize > maxSize) return 0;
          
          // Calculate pages needed (64KB per page)
          const pagesToAdd = Math.ceil((requestedSize - oldSize + 65535) / 65536);
          if (pagesToAdd > 0) {
            wasmMemory!.grow(pagesToAdd);
          }
          return 1;
        } catch {
          return 0;
        }
      },
      // _emscripten_memcpy_big (import "b" from module "a")
      b: (dest: number, src: number, num: number) => {
        getHeap().copyWithin(dest, src, src + num);
      },
    },
  };

  // Instantiate
  const result = await WebAssembly.instantiate(wasmBytes, imports);
  const rawExports = result.instance.exports;

  // Log available exports for debugging
  const exportNames = Object.keys(rawExports);
  console.log("[MCAP] WASM module exports:", exportNames.join(", "));

  const exports = rawExports as {
    c: WebAssembly.Memory; // memory export
    d: () => void; // __wasm_call_ctors
    e: (size: number) => number; // malloc
    f: (ptr: number) => void; // free
    g: WebAssembly.Table; // function table
    h: (ctx: number, dest: number, destSize: number, src: number, srcSize: number) => number;
    i: () => number;
  };

  // Validate required exports exist
  const requiredExports = ["c", "e", "f", "h", "i"];
  const missingExports = requiredExports.filter(
    (name) => !(name in rawExports)
  );
  if (missingExports.length > 0) {
    throw new Error(
      `LZ4 WASM module missing required exports: ${missingExports.join(", ")}. ` +
        `Available exports: ${exportNames.join(", ")}`
    );
  }

  // Validate memory export is actually Memory
  if (!(exports.c instanceof WebAssembly.Memory)) {
    throw new Error(
      "LZ4 WASM export 'c' is not a WebAssembly.Memory instance"
    );
  }

  // Use the WASM's exported memory
  wasmMemory = exports.c;
  wasmExports = {
    e: exports.e,
    f: exports.f,
    h: exports.h,
    i: exports.i,
  };

  // Call constructors if present
  if (exports.d) {
    exports.d();
  }

  console.log("[MCAP] LZ4 WASM loaded successfully, memory buffer size:", wasmMemory.buffer.byteLength);
}

// Track decompression calls for debugging (only log first few)
let decompressCallCount = 0;
const MAX_DECOMPRESS_LOGS = 3;

/**
 * Decompress LZ4 data using the WASM module
 */
function decompressLz4(src: Uint8Array, destSize: number): Uint8Array {
  if (!wasmExports || !wasmMemory) {
    throw new Error("WASM not loaded - ensure loadLz4Wasm() completed successfully");
  }

  const srcSize = src.byteLength;
  decompressCallCount++;

  // Log first few decompressions for debugging
  if (decompressCallCount <= MAX_DECOMPRESS_LOGS) {
    console.log(
      `[MCAP] LZ4 decompress call #${decompressCallCount}: srcSize=${srcSize}, destSize=${destSize}`
    );
  }

  // Allocate memory for source and destination
  const srcPtr = wasmExports.e(srcSize);
  const destPtr = wasmExports.e(destSize);

  if (srcPtr === 0 || destPtr === 0) {
    throw new Error(
      `Failed to allocate WASM memory: srcPtr=${srcPtr}, destPtr=${destPtr}, ` +
        `srcSize=${srcSize}, destSize=${destSize}`
    );
  }

  try {
    // Copy source data into WASM memory
    // Get fresh heap view in case memory was grown during allocation
    const heap = getHeap();
    heap.set(src, srcPtr);

    // Create decompression context if needed (reusable)
    if (decompressionContext === null) {
      decompressionContext = wasmExports.i();
      if (decompressCallCount <= MAX_DECOMPRESS_LOGS) {
        console.log(`[MCAP] Created decompression context: ${decompressionContext}`);
      }
    }

    // Decompress
    const resultSize = wasmExports.h(
      decompressionContext,
      destPtr,
      destSize,
      srcPtr,
      srcSize
    );

    if (resultSize === -1) {
      throw new Error(
        `LZ4 decompression failed (invalid data or format): srcSize=${srcSize}, destSize=${destSize}`
      );
    }

    if (decompressCallCount <= MAX_DECOMPRESS_LOGS) {
      console.log(`[MCAP] LZ4 decompress success: resultSize=${resultSize}`);
    }

    // Copy result out of WASM memory
    // Get fresh heap view again in case decompression grew memory
    const outputHeap = getHeap();
    const output = new Uint8Array(resultSize);
    output.set(outputHeap.subarray(destPtr, destPtr + resultSize));

    return output;
  } finally {
    // Free allocated memory
    wasmExports.f(srcPtr);
    wasmExports.f(destPtr);
  }
}

/**
 * Loads decompression handlers with LZ4 WASM support
 */
export async function loadDecompressHandlers(): Promise<DecompressHandlers> {
  if (cachedHandlers) {
    return cachedHandlers;
  }

  if (loadingPromise) {
    return loadingPromise;
  }

  loadingPromise = (async () => {
    try {
      await loadLz4Wasm();

      const handlers: DecompressHandlers = {
        lz4: (buffer: Uint8Array, decompressedSize: bigint): Uint8Array => {
          return decompressLz4(buffer, Number(decompressedSize));
        },
        zstd: (buffer: Uint8Array, _decompressedSize: bigint): Uint8Array => {
          // Use fzstd for ZSTD decompression
          try {
            const result = decompressZstd(buffer);
            console.log(`[MCAP] ZSTD decompressed: ${buffer.byteLength} -> ${result.byteLength} bytes`);
            return result;
          } catch (error) {
            throw new Error(
              `ZSTD decompression failed: ${error instanceof Error ? error.message : String(error)}`
            );
          }
        },
        bz2: (): Uint8Array => {
          throw new Error(
            "BZ2 compression is not supported. " +
              "Convert using: mcap convert --compression lz4 input.mcap output.mcap"
          );
        },
      };

      cachedHandlers = handlers;
      return handlers;
    } catch (error) {
      console.error("[MCAP] Failed to load LZ4 WASM:", error);

      const fallback: DecompressHandlers = {
        lz4: (): Uint8Array => {
          throw new Error(
            `LZ4 WASM failed: ${error instanceof Error ? error.message : String(error)}. ` +
              "Convert using: mcap convert --compression none input.mcap output.mcap"
          );
        },
        zstd: (buffer: Uint8Array, _decompressedSize: bigint): Uint8Array => {
          // ZSTD can still work even if LZ4 WASM failed
          try {
            const result = decompressZstd(buffer);
            console.log(`[MCAP] ZSTD decompressed: ${buffer.byteLength} -> ${result.byteLength} bytes`);
            return result;
          } catch (zstdError) {
            throw new Error(
              `ZSTD decompression failed: ${zstdError instanceof Error ? zstdError.message : String(zstdError)}`
            );
          }
        },
        bz2: (): Uint8Array => {
          throw new Error("BZ2 compression is not supported.");
        },
      };

      cachedHandlers = fallback;
      return fallback;
    }
  })();

  return loadingPromise;
}

/**
 * Synchronous version - returns cached handlers or throws
 */
export function createDecompressHandlers(): DecompressHandlers {
  if (cachedHandlers) {
    return cachedHandlers;
  }

  throw new Error(
    "Decompression handlers not initialized. Call loadDecompressHandlers() first."
  );
}
