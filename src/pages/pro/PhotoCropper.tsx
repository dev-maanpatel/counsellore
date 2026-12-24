import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Dialog, DialogBody, DialogFoot } from '@/components/ui/Dialog';

/** Width and height of the saved photo, in pixels. */
const SIZE = 320;
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [8, 0],
  ArrowRight: [-8, 0],
  ArrowUp: [0, 8],
  ArrowDown: [0, -8],
};

interface Props {
  image: HTMLImageElement;
  onClose: () => void;
  /** JPEG data URL. */
  onDone: (dataUrl: string) => void;
}

/** Zoom and position a photo inside a circle. */
export function PhotoCropper({ image, onClose, onDone }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  /** Pointer and photo position when the drag began. */
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const cover = Math.max(SIZE / image.width, SIZE / image.height);
  const [view, setView] = useState({
    zoom: 1,
    x: (SIZE - image.width * cover) / 2,
    y: (SIZE - image.height * cover) / 2,
  });
  const { zoom, x, y } = view;
  const width = image.width * cover * zoom;
  const height = image.height * cover * zoom;

  /** Keep the photo covering the whole frame. */
  const place = (nextX: number, nextY: number, nextZoom = zoom) =>
    setView({
      zoom: nextZoom,
      x: Math.min(0, Math.max(SIZE - image.width * cover * nextZoom, nextX)),
      y: Math.min(0, Math.max(SIZE - image.height * cover * nextZoom, nextY)),
    });

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.drawImage(image, x, y, width, height);
  }, [image, x, y, width, height]);

  const zoomTo = (next: number) => {
    const middle = SIZE / 2;
    place(middle - ((middle - x) * next) / zoom, middle - ((middle - y) * next) / zoom, next);
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    drag.current = { px: e.clientX, py: e.clientY, x, y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start) return;
    const scale = SIZE / e.currentTarget.getBoundingClientRect().width;
    place(start.x + (e.clientX - start.px) * scale, start.y + (e.clientY - start.py) * scale);
  };
  const endDrag = () => {
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const step = ARROWS[e.key];
    if (!step) return;
    e.preventDefault();
    place(x + step[0], y + step[1]);
  };

  return (
    <Dialog
      title="Adjust your photo"
      sub="Drag to position your face in the circle. Use the slider to zoom."
      onClose={onClose}
    >
      <DialogBody className="crop">
        <div
          className="crop-frame"
          tabIndex={0}
          role="group"
          aria-label="Photo position. Use the arrow keys to move it."
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={onKeyDown}
        >
          <canvas ref={canvas} width={SIZE} height={SIZE} role="img" aria-label="Photo crop area" />
        </div>
        <label className="crop-zoom">
          Zoom{' '}
          <input
            type="range"
            min="1"
            max="3"
            step="0.01"
            value={zoom}
            onChange={(e) => zoomTo(Number(e.target.value))}
          />
        </label>
      </DialogBody>
      <DialogFoot>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => canvas.current && onDone(canvas.current.toDataURL('image/jpeg', 0.85))}
        >
          Use this photo
        </button>
      </DialogFoot>
    </Dialog>
  );
}
