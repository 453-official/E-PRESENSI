import { useLayoutEffect, useRef, useState } from 'react';

interface FittingTextProps {
  text: string;
  baseSize: number;
  fontFamily: string;
  color: string;
  maxHeight: number;
  minSize?: number;
  fontWeight?: number;
  italic?: boolean;
  letterSpacing?: string;
  textAlign?: 'left' | 'center' | 'right';
  rotation?: number;
  offsetXmm?: number;
  offsetYmm?: number;
  /** Jika > 0, pakai ukuran ini (tetap diperkecil bila kepanjangan) alih-alih baseSize. */
  sizeOverride?: number;
  /** Penanda objek untuk editor visual. */
  dataObj?: string;
  lineHeight?: number;
  textTransform?: string;
  textDecoration?: string;
}

/**
 * Teks yang diperkecil dan dibungkus otomatis sampai muat di ruang yang tersedia.
 * Mendukung rotasi, perataan, geser posisi (offset mm), dan ukuran font kustom.
 */
export function FittingText({
  text,
  baseSize,
  fontFamily,
  color,
  maxHeight,
  minSize = 6,
  fontWeight,
  italic,
  letterSpacing,
  textAlign = 'left',
  rotation = 0,
  offsetXmm = 0,
  offsetYmm = 0,
  sizeOverride = 0,
  dataObj,
  lineHeight,
  textTransform,
  textDecoration
}: FittingTextProps) {
  const innerRef = useRef<HTMLDivElement>(null);
  const base = sizeOverride > 0 ? sizeOverride : baseSize;
  const [size, setSize] = useState(base);
  const limit = Math.max(6, maxHeight);

  useLayoutEffect(() => {
    const element = innerRef.current;
    if (!element) return;

    const smallest = Math.max(5, minSize);
    const hardFloor = 2; // Rela sangat kecil daripada memotong huruf pada kartu ekstrem.
    let candidate = Math.max(smallest, base);
    element.style.fontSize = `${candidate}px`;

    while (element.scrollHeight > limit && candidate > hardFloor) {
      candidate = Math.max(hardFloor, candidate - 0.5);
      element.style.fontSize = `${candidate}px`;
    }
    setSize(candidate);
  }, [text, base, fontFamily, limit, minSize]);

  const hasTransform = rotation !== 0 || offsetXmm !== 0 || offsetYmm !== 0;

  return (
    <div style={{ width: '100%', height: `${limit}px`, overflow: 'visible', position: 'relative' }}>
      <div
        ref={innerRef}
        data-obj={dataObj}
        style={{
          fontFamily,
          fontSize: `${size}px`,
          color,
          fontWeight,
          fontStyle: italic ? 'italic' : undefined,
          letterSpacing,
          textAlign,
          lineHeight: lineHeight ?? 1.2,
          textTransform,
          textDecoration,
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          wordBreak: 'break-word',
          transform: hasTransform ? `translate(${offsetXmm}mm, ${offsetYmm}mm) rotate(${rotation}deg)` : undefined,
          transformOrigin: textAlign === 'center' ? 'top center' : textAlign === 'right' ? 'top right' : 'top left'
        }}
      >
        {text}
      </div>
    </div>
  );
}
