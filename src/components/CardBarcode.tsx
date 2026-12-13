import JsBarcode from 'jsbarcode';
import { memo, useEffect, useRef, useState } from 'react';

interface CardBarcodeProps {
  value: string;
  maxWidth: number;
  maxHeight: number;
  color: string;
  background: string;
  format?: string;
}

/** Barcode Code 128 yang otomatis menyusut mengikuti ruang kartu. */
function CardBarcodeInner({ value, maxWidth, maxHeight, color, background, format = 'CODE128' }: CardBarcodeProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    try {
      JsBarcode(svg, value, {
        format: format as never,
        width: 2,
        height: Math.max(30, Math.round(maxHeight)),
        displayValue: false,
        margin: 0,
        lineColor: color,
        background,
        flat: true
      });
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [value, maxHeight, color, background, format]);

  if (failed) {
    return (
      <span style={{ fontSize: 9, color, wordBreak: 'break-all', maxWidth }} aria-label={`Barcode ${value}`}>
        {value}
      </span>
    );
  }

  return (
    <svg
      ref={svgRef}
      role="img"
      aria-label={`Barcode ${value}`}
      style={{
        display: 'block',
        height: 'auto',
        maxWidth: `${maxWidth}px`,
        maxHeight: `${maxHeight}px`
      }}
    />
  );
}

export const CardBarcode = memo(CardBarcodeInner);
