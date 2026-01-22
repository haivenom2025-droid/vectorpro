
export interface VectorSettings {
  ltres: number; // Linear threshold
  qtres: number; // Quadratic threshold
  pathomit: number; // Small path omission
  colorsampling: number; // 0: no sampling, 1: sampling, 2: randomized sampling
  numberofcolors: number;
  mincolorratio: number;
  colorquantcycles: number;
  blurradius: number;
  blurdelta: number;
}

export interface VectorResult {
  svgString: string;
  originalWidth: number;
  originalHeight: number;
}

export type ProcessingStatus = 'idle' | 'uploading' | 'analyzing' | 'vectorizing' | 'done' | 'error';

declare global {
  interface Window {
    ImageTracer: any;
  }
}
