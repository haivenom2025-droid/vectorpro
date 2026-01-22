
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Upload, Download, Loader2, Sparkles, Image as ImageIcon, Maximize, Scissors } from 'lucide-react';
import { VectorSettings, VectorResult, ProcessingStatus } from './types';
import { DEFAULT_SETTINGS, vectorizeImage } from './services/vectorService';
import { analyzeImageForVectorization } from './services/geminiService';
import SettingsPanel from './components/SettingsPanel';

const App: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [vectorResult, setVectorResult] = useState<VectorResult | null>(null);
  const [settings, setSettings] = useState<VectorSettings>(DEFAULT_SETTINGS);
  const [status, setStatus] = useState<ProcessingStatus>('idle');
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setOriginalImage(result);
        setVectorResult(null);
        setStatus('idle');
      };
      reader.readAsDataURL(file);
    }
  };

  const runVectorization = useCallback(async (img: string, currentSettings: VectorSettings) => {
    setStatus('vectorizing');
    try {
      const result = await vectorizeImage(img, currentSettings);
      setVectorResult(result);
      setStatus('done');
    } catch (error) {
      console.error(error);
      setStatus('error');
    }
  }, []);

  const handleAutoOptimize = async () => {
    if (!originalImage) return;
    setIsOptimizing(true);
    setStatus('analyzing');
    try {
      const recommended = await analyzeImageForVectorization(originalImage);
      const newSettings = { ...settings, ...recommended };
      setSettings(newSettings);
      await runVectorization(originalImage, newSettings);
    } catch (error) {
      console.error(error);
    } finally {
      setIsOptimizing(false);
    }
  };

  useEffect(() => {
    if (originalImage && status === 'idle') {
      runVectorization(originalImage, settings);
    }
  }, [originalImage, status, settings, runVectorization]);

  // Debounced update for settings change
  useEffect(() => {
    if (!originalImage) return;
    const timeout = setTimeout(() => {
      runVectorization(originalImage, settings);
    }, 500);
    return () => clearTimeout(timeout);
  }, [settings, originalImage, runVectorization]);

  const downloadSvg = () => {
    if (!vectorResult) return;
    const blob = new Blob([vectorResult.svgString], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vectorized-image.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-screen bg-slate-950">
      {/* Header */}
      <header className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900/50 backdrop-blur-md z-10">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-lg">
            <Sparkles className="text-white w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
            VectorAI Pro
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-sm font-medium transition-all"
          >
            <Upload className="w-4 h-4" />
            Upload Image
          </button>
          
          {vectorResult && (
            <button
              onClick={downloadSvg}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium shadow-lg shadow-indigo-500/20 transition-all"
            >
              <Download className="w-4 h-4" />
              Download SVG
            </button>
          )}
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        {/* Main Preview Area */}
        <div className="flex-1 relative flex flex-col bg-slate-950 overflow-hidden">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept="image/*"
            className="hidden"
          />

          {!originalImage ? (
            <div 
              className="flex-1 flex flex-col items-center justify-center p-12 cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="w-64 h-64 border-2 border-dashed border-slate-800 rounded-3xl flex flex-col items-center justify-center gap-4 hover:border-indigo-500/50 hover:bg-slate-900/50 transition-all group">
                <Upload className="w-12 h-12 text-slate-600 group-hover:text-indigo-500 group-hover:scale-110 transition-all" />
                <div className="text-center">
                  <p className="text-slate-400 font-medium">Click to upload image</p>
                  <p className="text-slate-600 text-sm">PNG, JPG up to 10MB</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 relative flex flex-col">
              {/* View Toggles */}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 bg-slate-900/80 backdrop-blur rounded-full p-1 border border-slate-700 flex shadow-2xl">
                <button
                  onClick={() => setShowOriginal(false)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    !showOriginal ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Vector
                </button>
                <button
                  onClick={() => setShowOriginal(true)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    showOriginal ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Original
                </button>
              </div>

              {/* Loader Overlay */}
              {status === 'vectorizing' && (
                <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm z-30 flex items-center justify-center">
                  <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl flex flex-col items-center gap-4 shadow-2xl">
                    <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                    <p className="text-slate-300 font-medium animate-pulse">Processing vectors...</p>
                  </div>
                </div>
              )}

              {/* Processing Message */}
              {status === 'analyzing' && (
                <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm z-30 flex items-center justify-center">
                  <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl flex flex-col items-center gap-4 shadow-2xl">
                    <Sparkles className="w-8 h-8 text-indigo-400 animate-bounce" />
                    <div className="text-center">
                      <p className="text-slate-100 font-bold text-lg">AI is analyzing...</p>
                      <p className="text-slate-400 text-sm">Finding the perfect balance of paths and colors</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Canvas Area */}
              <div className="flex-1 flex items-center justify-center p-8 checkerboard">
                <div className="max-w-full max-h-full shadow-2xl overflow-hidden rounded-lg bg-white relative">
                  {showOriginal ? (
                    <img src={originalImage} className="max-w-full max-h-[70vh] block object-contain" alt="Original" />
                  ) : (
                    vectorResult ? (
                      <div 
                        dangerouslySetInnerHTML={{ __html: vectorResult.svgString }} 
                        className="max-w-full max-h-[70vh] flex items-center justify-center"
                        style={{ width: '100%', height: 'auto' }}
                      />
                    ) : (
                      <div className="p-24 flex flex-col items-center gap-4">
                        <Loader2 className="w-12 h-12 text-slate-300 animate-spin" />
                        <p className="text-slate-500 font-medium">Initializing...</p>
                      </div>
                    )
                  )}
                </div>
              </div>

              {/* Bottom Info Bar */}
              <div className="h-12 bg-slate-900/50 border-t border-slate-800 flex items-center justify-between px-6">
                <div className="flex items-center gap-6 text-[10px] uppercase tracking-widest font-bold text-slate-500">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-3 h-3" />
                    <span>Bitmap Source</span>
                  </div>
                  <div className="flex items-center gap-2 text-indigo-400">
                    <Scissors className="w-3 h-3" />
                    <span>SVG Path Tracing Active</span>
                  </div>
                </div>
                {vectorResult && (
                  <div className="text-xs text-slate-400">
                    {vectorResult.originalWidth} x {vectorResult.originalHeight} px
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Settings Panel */}
        {originalImage && (
          <SettingsPanel 
            settings={settings} 
            onChange={setSettings} 
            onAutoOptimize={handleAutoOptimize}
            isOptimizing={isOptimizing}
          />
        )}
      </main>
    </div>
  );
};

export default App;
