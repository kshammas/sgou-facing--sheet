import React, { useEffect, useRef, useState } from 'react';
import { Check, Crop, RotateCcw, RotateCw, X } from 'lucide-react';
import {
  NormalizedCropRect,
  cropAndResizeImage,
  removeLightBackground,
  rotateImageDataUrl,
} from '../utils/imageProcessing';

interface SignatureCropModalProps {
  isOpen: boolean;
  sourceDataUrl: string | null;
  initialScale: number;
  removeLightBg: boolean;
  bgThreshold: number;
  onClose: () => void;
  onApply: (croppedUrl: string, newScale: number) => void;
}

type DragHandle =
  | 'move'
  | 'nw'
  | 'n'
  | 'ne'
  | 'e'
  | 'se'
  | 's'
  | 'sw'
  | 'w';

const DEFAULT_CROP: NormalizedCropRect = {
  x: 0.04,
  y: 0.06,
  width: 0.92,
  height: 0.88,
};

const MIN_CROP_SIZE = 0.08;

function clamp(val: number, min: number, max: number) {
  return Math.min(max, Math.max(min, val));
}

export function SignatureCropModal({
  isOpen,
  sourceDataUrl,
  initialScale,
  removeLightBg,
  bgThreshold,
  onClose,
  onApply,
}: SignatureCropModalProps) {
  const [workingRawUrl, setWorkingRawUrl] = useState<string | null>(sourceDataUrl);
  const [previewUrl, setPreviewUrl] = useState<string | null>(sourceDataUrl);
  const [crop, setCrop] = useState<NormalizedCropRect>(DEFAULT_CROP);
  const [scale, setScale] = useState<number>(initialScale);
  const [isApplying, setIsApplying] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    handle: DragHandle;
    startX: number;
    startY: number;
    startCrop: NormalizedCropRect;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setWorkingRawUrl(sourceDataUrl);
    setCrop({ x: 0, y: 0, width: 1, height: 1 });
    setScale(initialScale);
  }, [isOpen, sourceDataUrl, initialScale]);

  useEffect(() => {
    if (!isOpen || !workingRawUrl) {
      setPreviewUrl(null);
      return;
    }

    if (!removeLightBg) {
      setPreviewUrl(workingRawUrl);
      return;
    }

    let cancelled = false;
    removeLightBackground(workingRawUrl, bgThreshold, false)
      .then((cleaned) => {
        if (!cancelled) {
          setPreviewUrl(cleaned);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewUrl(workingRawUrl);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, workingRawUrl, removeLightBg, bgThreshold]);

  if (!isOpen || !workingRawUrl) {
    return null;
  }

  const startDrag = (
    e: React.PointerEvent<HTMLElement>,
    handle: DragHandle,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...crop },
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragStateRef.current;
    const stage = stageRef.current;
    if (!drag || !stage) return;

    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dx = (e.clientX - drag.startX) / rect.width;
    const dy = (e.clientY - drag.startY) / rect.height;
    const s = drag.startCrop;

    if (drag.handle === 'move') {
      const nextX = clamp(s.x + dx, 0, 1 - s.width);
      const nextY = clamp(s.y + dy, 0, 1 - s.height);
      setCrop({ ...s, x: nextX, y: nextY });
      return;
    }

    let left = s.x;
    let top = s.y;
    let right = s.x + s.width;
    let bottom = s.y + s.height;

    if (drag.handle.includes('w')) {
      left = clamp(s.x + dx, 0, right - MIN_CROP_SIZE);
    }
    if (drag.handle.includes('e')) {
      right = clamp(s.x + s.width + dx, left + MIN_CROP_SIZE, 1);
    }
    if (drag.handle.includes('n')) {
      top = clamp(s.y + dy, 0, bottom - MIN_CROP_SIZE);
    }
    if (drag.handle.includes('s')) {
      bottom = clamp(s.y + s.height + dy, top + MIN_CROP_SIZE, 1);
    }

    setCrop({
      x: left,
      y: top,
      width: right - left,
      height: bottom - top,
    });
  };

  const endDrag = () => {
    dragStateRef.current = null;
  };

  const handleRotate = async (direction: 'left' | 'right') => {
    if (!workingRawUrl) return;
    try {
      const rotated = await rotateImageDataUrl(workingRawUrl, direction);
      setWorkingRawUrl(rotated);
      setCrop({ x: 0, y: 0, width: 1, height: 1 });
    } catch {
      // Ignore rotation failure on invalid image
    }
  };

  const handleApply = async () => {
    if (!workingRawUrl || isApplying) return;
    setIsApplying(true);
    try {
      const cropped = await cropAndResizeImage(workingRawUrl, crop, 1);
      onApply(cropped, scale);
      onClose();
    } finally {
      setIsApplying(false);
    }
  };

  const handles: { id: DragHandle; posClass: string; cursorClass: string }[] = [
    { id: 'nw', posClass: '-top-1.5 -left-1.5', cursorClass: 'cursor-nwse-resize' },
    { id: 'n', posClass: '-top-1.5 left-1/2 -translate-x-1/2', cursorClass: 'cursor-ns-resize' },
    { id: 'ne', posClass: '-top-1.5 -right-1.5', cursorClass: 'cursor-nesw-resize' },
    { id: 'e', posClass: 'top-1/2 -translate-y-1/2 -right-1.5', cursorClass: 'cursor-ew-resize' },
    { id: 'se', posClass: '-bottom-1.5 -right-1.5', cursorClass: 'cursor-nwse-resize' },
    { id: 's', posClass: '-bottom-1.5 left-1/2 -translate-x-1/2', cursorClass: 'cursor-ns-resize' },
    { id: 'sw', posClass: '-bottom-1.5 -left-1.5', cursorClass: 'cursor-nesw-resize' },
    { id: 'w', posClass: 'top-1/2 -translate-y-1/2 -left-1.5', cursorClass: 'cursor-ew-resize' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Crop and resize signature"
    >
      <div className="w-full max-w-2xl rounded-xl bg-white border border-[#DFDBD2] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#EBE7DF] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <Crop className="w-4 h-4 text-[#13294B]" />
            <h3 className="text-sm font-semibold text-stone-900">
              Crop & Resize Signature
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
            aria-label="Close crop modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto bg-[#F7F5F0]">
          {/* Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-stone-600">
              Drag the corners or edges to trim excess space around your signature.
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleRotate('left')}
                className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Rotate Left
              </button>
              <button
                type="button"
                onClick={() => handleRotate('right')}
                className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                Rotate Right
              </button>
              <button
                type="button"
                onClick={() => setCrop({ x: 0, y: 0, width: 1, height: 1 })}
                className="min-h-[36px] px-2.5 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                Reset Crop
              </button>
            </div>
          </div>

          {/* Interactive Crop Stage */}
          <div className="flex justify-center rounded-lg border border-stone-300 bg-white p-3">
            <div
              ref={stageRef}
              className="relative inline-block max-w-full select-none touch-none overflow-hidden"
              style={{
                backgroundImage:
                  'linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)',
                backgroundSize: '14px 14px',
                backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0',
              }}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
              <img
                src={previewUrl || workingRawUrl}
                alt="Signature crop canvas"
                draggable={false}
                className="block max-h-[250px] max-w-full object-contain pointer-events-none"
              />

              {/* Dimmed Crop Outside Mask + Active Frame */}
              <div
                onPointerDown={(e) => startDrag(e, 'move')}
                style={{
                  left: `${crop.x * 100}%`,
                  top: `${crop.y * 100}%`,
                  width: `${crop.width * 100}%`,
                  height: `${crop.height * 100}%`,
                  boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.42)',
                }}
                className="absolute border-2 border-[#13294B] cursor-move"
              >
                {handles.map((h) => (
                  <div
                    key={h.id}
                    onPointerDown={(e) => startDrag(e, h.id)}
                    className={`absolute w-3.5 h-3.5 rounded-sm bg-white border-2 border-[#13294B] shadow ${h.posClass} ${h.cursorClass}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Sheet Size Slider + Live A4 Preview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center rounded-lg border border-[#DFDBD2] bg-white p-3.5">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-stone-700">
                <span>Signature Size on A4 Sheet</span>
                <span className="font-mono tabular-nums font-semibold text-[#13294B]">
                  {scale}%
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={150}
                step={5}
                value={scale}
                onChange={(e) => setScale(Number(e.target.value))}
                aria-label="Signature size on A4 sheet"
                className="w-full accent-[#13294B] cursor-pointer"
              />
              <div className="flex items-center gap-1.5">
                {[75, 100, 125].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setScale(preset)}
                    className={`min-h-[30px] px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                      scale === preset
                        ? 'bg-[#13294B] text-white border-[#13294B]'
                        : 'bg-[#F7F5F0] text-stone-700 border-[#DFDBD2] hover:bg-[#EFECE6]'
                    }`}
                  >
                    {preset}%
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-md border border-stone-200 bg-[#FAF9F6] p-3">
              <LiveCroppedPreview
                sourceUrl={previewUrl || workingRawUrl}
                crop={crop}
                scale={scale}
              />
              <div className="mt-1.5 pt-1 border-t border-stone-400 w-44 text-center text-[11px] font-semibold text-stone-700">
                Signature of the Candidate with date
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#EBE7DF] bg-white flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={isApplying}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#13294B] text-white hover:bg-[#0F203C] disabled:opacity-60 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            {isApplying ? 'Applying…' : 'Apply Crop & Size'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface LiveCroppedPreviewProps {
  sourceUrl: string;
  crop: NormalizedCropRect;
  scale: number;
}

function LiveCroppedPreview({ sourceUrl, crop, scale }: LiveCroppedPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const natW = img.naturalWidth || img.width;
      const natH = img.naturalHeight || img.height;
      const sx = Math.max(0, Math.round(crop.x * natW));
      const sy = Math.max(0, Math.round(crop.y * natH));
      const sw = Math.max(2, Math.round(crop.width * natW));
      const sh = Math.max(2, Math.round(crop.height * natH));

      const ratio = scale / 100;
      const maxH = Math.round(48 * ratio);
      const maxW = Math.min(200, Math.round(160 * ratio));
      const fit = Math.min(maxW / sw, maxH / sh);
      const dw = Math.max(2, Math.round(sw * fit));
      const dh = Math.max(2, Math.round(sh * fit));

      canvas.width = dw;
      canvas.height = dh;
      ctx.clearRect(0, 0, dw, dh);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
    };
    img.src = sourceUrl;
  }, [sourceUrl, crop, scale]);

  return (
    <div className="h-[58px] flex items-end justify-center overflow-visible">
      <canvas
        ref={canvasRef}
        aria-label="Live cropped and resized signature preview"
        className="max-w-full"
      />
    </div>
  );
}
