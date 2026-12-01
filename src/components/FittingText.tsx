import { useLayoutEffect, useRef, useState } from 'react';

interface FittingTextProps {
  text: string;
  baseSize: number;
  fontFamily: string;
  color: string;
  maxHeight: number;
  minSize?: number;
  fontWeight?: number;
  letterSpacing?: string;
  textAlign?: 'left' | 'center' | 'right';
}

/**
 * Teks yang diperkecil dan dibungkus otomatis sampai muat di ruang yang tersedia.
 * Tidak memakai ellipsis, jadi semua huruf tetap tampil pada kartu kecil maupun besar.
 */
export function FittingText({
  text,
  baseSize,
  fontFamily,
  color,
  maxHeight,
  minSize = 6,
  fontWeight,
  letterSpacing,
  textAlign = 'left'
}: FittingTextProps) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(baseSize);
  const limit = Math.max(6, maxHeight);

  useLayoutEffect(() => {
    const element = innerRef.current;
    if (!element) return;

    const smallest = Math.max(5, minSize);
    const hardFloor = 2; // Rela sangat kecil daripada memotong huruf pada kartu ekstrem.
    let candidate = Math.max(smallest, baseSize);
    element.style.fontSize = `${candidate}px`;

    while (element.scrollHeight > limit && candidate > hardFloor) {
      candidate = Math.max(hardFloor, candidate - 0.5);
      element.style.fontSize = `${candidate}px`;
    }
    setSize(candidate);
  }, [text, baseSize, fontFamily, limit, minSize]);

  return (
    <div style={{ width: '100%', height: `${limit}px`, overflow: 'hidden' }}>
      <div
        ref={innerRef}
        style={{
          fontFamily,
          fontSize: `${size}px`,
          color,
          fontWeight,
          letterSpacing,
          textAlign,
          lineHeight: 1.2,
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          wordBreak: 'break-word'
        }}
      >
        {text}
      </div>
    </div>
  );
}
