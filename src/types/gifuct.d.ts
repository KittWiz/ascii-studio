declare module 'gifuct-js' {
  export interface ParsedFrame {
    dims: { width: number; height: number; top: number; left: number };
    delay: number;
    disposalType: number;
    patch: Uint8ClampedArray;
    pixels: number[];
    transparentIndex?: number;
  }
  export interface ParsedGif {
    lsd: { width: number; height: number };
  }
  export function parseGIF(buffer: ArrayBuffer): ParsedGif;
  export function decompressFrames(gif: ParsedGif, buildPatch: boolean): ParsedFrame[];
}
