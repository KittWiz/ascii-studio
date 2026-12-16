export type StyleId =
  // ASCII & Text
  | 'characters'
  | 'block'
  | 'dots'
  | 'braille'
  | 'mixed'
  | 'matrix'
  // Pixel & Blocks
  | 'pixel'
  | 'mosaic'
  | 'lego'
  | 'voxel'
  | 'led'
  // Print & Paper
  | 'halftone'
  | 'dither'
  | 'stippling'
  | 'crosshatch'
  | 'posterize'
  // Geometric & Signal
  | 'lines'
  | 'cross'
  | 'crt'
  | 'edge';

export type StyleCategory =
  | 'All'
  | 'ASCII & Text'
  | 'Pixel & Blocks'
  | 'Print & Paper'
  | 'Geometric & Signal';

export type CharsetId =
  | 'standard'
  | 'classic'
  | 'ink'
  | 'minimal'
  | 'forensic'
  | 'blocks'
  | 'bars'
  | 'quadrants'
  | 'braille'
  | 'numeric'
  | 'binary'
  | 'hacker'
  | 'alpha'
  | 'dots'
  | 'geometric'
  | 'math'
  | 'katakana';

export type BackdropMode = 'blurred' | 'black' | 'original' | 'transparent';
export type BlendModeType = 'source-over' | 'overlay' | 'color-dodge' | 'screen' | 'lighter';
export type ColorPresetId = 'none' | 'bw' | 'sepia' | 'warm' | 'cool' | 'vintage' | 'fade' | 'cyber';
export type GradientMapId = 'none' | 'mono' | 'fire' | 'ice' | 'sepia' | 'viridis' | 'magma' | 'sunset' | 'matrix';
export type AspectRatioId = 'free' | '1:1' | '4:5' | '3:4' | '9:16' | '16:9' | '4:3' | '3:2';
export type AnimationMode = 'shimmer' | 'wave' | 'pulse' | 'matrix';

export interface PostFxSettings {
  vignette: boolean;
  vignetteAmount: number;
  scanlines: boolean;
  scanlinesAmount: number;
  crtCurvature: boolean;
  chromatic: boolean;
  chromaticAmount: number;
  bloom: boolean;
  bloomAmount: number;
  filmGrain: boolean;
  filmGrainAmount: number;
  glitch: boolean;
  glitchAmount: number;
  sharpen: boolean;
}

export interface TextOverlaySettings {
  enabled: boolean;
  text: string;
  fontSize: number;
  x: number; // 0..100%
  y: number; // 0..100%
  color: string;
  opacity: number; // 0..100
}

export interface CropSettings {
  rotation: 0 | 90 | 180 | 270;
  aspectRatio: AspectRatioId;
}

export interface EditorState {
  style: StyleId;

  // Backdrop
  backdropMode: BackdropMode;
  backdropSoftness: number; // 0..60
  backdropOpacity: number; // 0..100

  // Style / Characters
  cellSize: number; // 4..48
  charset: CharsetId;
  customChars: string;
  blendMode: BlendModeType;
  charOpacity: number; // 0..100
  invertMapping: boolean;
  dotGridOverlay: boolean;
  randomizeChars: boolean;
  monoColor: boolean;
  fgColor: string;
  bgColor: string;

  // Intensity
  coverage: number; // 0..100
  hideShadows: number; // 0..60
  brightness: number; // -100..100
  contrast: number; // -100..100

  // Color
  colorPreset: ColorPresetId;
  tintColor: string;
  tintOpacity: number; // 0..100
  saturation: number; // 0..200
  hue: number; // -180..180
  grayscale: number; // 0..100
  invertImage: boolean;
  gradientMap: GradientMapId;

  // Post FX
  postFx: PostFxSettings;

  // Animation
  animated: boolean;
  animationMode: AnimationMode;
  animationSpeed: number; // 0.2..3.0

  // Text Overlay
  textOverlay: TextOverlaySettings;

  // Crop & Rotate
  crop: CropSettings;
}

export interface MediaSource {
  kind: 'sample' | 'image' | 'video' | 'gif';
  name: string;
  sampleId?: string;
  image?: HTMLImageElement;
  video?: HTMLVideoElement;
  gifFrames?: { bitmap: ImageBitmap; durationMs: number }[];
  gifTotalMs?: number;
  width: number;
  height: number;
}

export const DEFAULT_EDITOR_STATE: EditorState = {
  style: 'halftone',
  backdropMode: 'black',
  backdropSoftness: 14,
  backdropOpacity: 100,

  cellSize: 10,
  charset: 'standard',
  customChars: '@#S08Xx+=-;:. ',
  blendMode: 'source-over',
  charOpacity: 100,
  invertMapping: false,
  dotGridOverlay: false,
  randomizeChars: false,
  monoColor: false,
  fgColor: '#ffffff',
  bgColor: '#050507',

  coverage: 100,
  hideShadows: 5,
  brightness: 0,
  contrast: 12,

  colorPreset: 'none',
  tintColor: '#38bdf8',
  tintOpacity: 0,
  saturation: 100,
  hue: 0,
  grayscale: 0,
  invertImage: false,
  gradientMap: 'none',

  postFx: {
    vignette: false,
    vignetteAmount: 45,
    scanlines: false,
    scanlinesAmount: 35,
    crtCurvature: false,
    chromatic: false,
    chromaticAmount: 3,
    bloom: false,
    bloomAmount: 40,
    filmGrain: false,
    filmGrainAmount: 20,
    glitch: false,
    glitchAmount: 30,
    sharpen: false,
  },

  animated: true,
  animationMode: 'shimmer',
  animationSpeed: 1.0,

  textOverlay: {
    enabled: false,
    text: 'ASCII STUDIO',
    fontSize: 48,
    x: 50,
    y: 50,
    color: '#ffffff',
    opacity: 90,
  },

  crop: {
    rotation: 0,
    aspectRatio: 'free',
  },
};

declare global {
  interface Window {
    electronAPI?: {
      isElectron: boolean;
      saveTextFile: (options: {
        defaultPath: string;
        filters: { name: string; extensions: string[] }[];
        content: string;
      }) => Promise<{ saved: boolean; filePath?: string }>;
      saveBinaryFile: (options: {
        defaultPath: string;
        filters: { name: string; extensions: string[] }[];
        base64: string;
      }) => Promise<{ saved: boolean; filePath?: string }>;
    };
  }
}
