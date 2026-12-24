import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Crop, Maximize2, PenTool, RotateCcw, Trash2, X } from 'lucide-react';

interface SignatureCanvasProps {
  existingDataUrl: string | null;
  onChange: (dataUrl: string | null) => void;
  onOpenCropModal?: () => void;
}

const PEN_WIDTHS = [
  { label: 'Fine', value: 1.8 },
  { label: 'Medium', value: 2.8 },
  { label: 'Bold', value: 4.2 },
] as const;

interface PadSurfaceProps {
  existingDataUrl: string | null;
  penWidth: number;
  heightClass: string;
  onExport: (dataUrl: string | null) => void;
  lastSelfExportRef: React.MutableRefObject<string | null>;
}

function PadSurface({
  existingDataUrl,
  penWidth,
  heightClass,
  onExport,
  lastSelfExportRef,
}: PadSurfaceProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const hasInkRef = useRef(false);

  const drawDataUrlToCanvas = useCallback((url: string | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasInkRef.current = false;

    if (!url) return;

    const img = new Image();
    img.onload = () => {
      const target = canvasRef.current;
      if (!target) return;
      const tCtx = target.getContext('2d');
      if (!tCtx) return;

      tCtx.clearRect(0, 0, target.width, target.height);
      const scale = Math.min(
        (target.width - 24) / Math.max(1, img.width),
        (target.height - 20) / Math.max(1, img.height),
        1,
      );
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = (target.width - drawW) / 2;
      const dy = (target.height - drawH) / 2;
      tCtx.drawImage(img, dx, dy, drawW, drawH);
      hasInkRef.current = true;
    };
    img.src = url;
  }, []);

  useEffect(() => {
    // Only redraw external updates (e.g., Clear All, Crop & Resize modal, or initial load)
    if (existingDataUrl !== lastSelfExportRef.current) {
      drawDataUrlToCanvas(existingDataUrl);
      lastSelfExportRef.current = existingDataUrl;
    }
  }, [existingDataUrl, drawDataUrlToCanvas, lastSelfExportRef]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const exportTrimmed = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const { width, height } = canvas;
    const pixels = ctx.getImageData(0, 0, width, height).data;
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (pixels[(y * width + x) * 4 + 3] > 8) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY) {
      lastSelfExportRef.current = null;
      onExport(null);
      return;
    }

    const pad = 10;
    const cx = Math.max(0, minX - pad);
    const cy = Math.max(0, minY - pad);
    const cw = Math.min(width - cx, maxX - minX + 1 + pad * 2);
    const ch = Math.min(height - cy, maxY - minY + 1 + pad * 2);

    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    const outCtx = out.getContext('2d');
    if (!outCtx) return;
    outCtx.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);

    const url = out.toDataURL('image/png');
    lastSelfExportRef.current = url;
    onExport(url);
  }, [lastSelfExportRef, onExport]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);

    const pt = getCoords(e);
    isDrawingRef.current = true;
    lastPointRef.current = pt;
    hasInkRef.current = true;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, penWidth / 2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPointRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pt = getCoords(e);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = penWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    lastPointRef.current = pt;
  };

  const finishStroke = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    exportTrimmed();
  };

  return (
    <canvas
      ref={canvasRef}
      width={680}
      height={260}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishStroke}
      onPointerCancel={finishStroke}
      className={`w-full ${heightClass} rounded-lg border border-stone-300 bg-white touch-none cursor-crosshair`}
    />
  );
}

export function SignatureCanvas({
  existingDataUrl,
  onChange,
  onOpenCropModal,
}: SignatureCanvasProps) {
  const [penWidth, setPenWidth] = useState<number>(2.8);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const lastSelfExportRef = useRef<string | null>(existingDataUrl);

  const handleClear = () => {
    lastSelfExportRef.current = null;
    onChange(null);
  };

  return (
    <div className="space-y-3">
      <div className="p-3 rounded-lg bg-[#F7F5F0] border border-[#DFDBD2] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {PEN_WIDTHS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setPenWidth(preset.value)}
                className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  penWidth === preset.value
                    ? 'bg-[#13294B] text-white border-[#13294B]'
                    : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-800 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Open Drawing Modal
            </button>

            {existingDataUrl && onOpenCropModal && (
              <button
                type="button"
                onClick={onOpenCropModal}
                className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border border-[#13294B] bg-white text-[#13294B] hover:bg-[#13294B] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Crop className="w-3.5 h-3.5" />
                Crop & Resize
              </button>
            )}

            {existingDataUrl && (
              <button
                type="button"
                onClick={handleClear}
                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-stone-200 bg-white text-red-700 hover:bg-red-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="relative">
          <PadSurface
            existingDataUrl={existingDataUrl}
            penWidth={penWidth}
            heightClass="h-36"
            onExport={onChange}
            lastSelfExportRef={lastSelfExportRef}
          />
          {!existingDataUrl && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-stone-400">
              Sign inside the box with your mouse, stylus, or finger
            </div>
          )}
        </div>
      </div>

      {/* Expanded Drawing Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Draw candidate signature"
        >
          <div className="w-full max-w-2xl rounded-xl bg-white border border-[#DFDBD2] shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#EBE7DF] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <PenTool className="w-4 h-4 text-[#13294B]" />
                <h3 className="text-sm font-semibold text-stone-900">
                  Draw Candidate Signature
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
                aria-label="Close drawing modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 bg-[#F7F5F0]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-stone-600 mr-1">
                    Pen Weight:
                  </span>
                  {PEN_WIDTHS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setPenWidth(preset.value)}
                      className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        penWidth === preset.value
                          ? 'bg-[#13294B] text-white border-[#13294B]'
                          : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleClear}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Clear Pad
                  </button>

                  {existingDataUrl && onOpenCropModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsModalOpen(false);
                        onOpenCropModal();
                      }}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-[#13294B] bg-white text-[#13294B] hover:bg-[#13294B] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Crop className="w-3.5 h-3.5" />
                      Crop & Resize
                    </button>
                  )}
                </div>
              </div>

              <PadSurface
                existingDataUrl={existingDataUrl}
                penWidth={penWidth}
                heightClass="h-64"
                onExport={onChange}
                lastSelfExportRef={lastSelfExportRef}
              />

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[42px] px-5 py-2 text-xs font-semibold rounded-lg bg-[#13294B] text-white hover:bg-[#0F203C] transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
