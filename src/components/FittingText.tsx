import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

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
  /** Lebar area teks yang ditentukan pengguna (mm). 0/tidak ada = selebar blok induk. */
  boxWidthMm?: number;
  /** Tinggi area teks yang ditentukan pengguna (mm). 0/tidak ada = maxHeight blok bawaan. */
  boxHeightMm?: number;
  /** false = satu baris; huruf mengecil sampai seluruh teks muat secara mendatar. */
  wrap?: boolean;
}

const MM_TO_PX = 3.779527559;

/**
 * Teks yang hurufnya menyesuaikan dengan panjang isi dan luas areanya:
 * diukur terhadap lebar DAN tinggi areanya, lalu diperkecil bertahap sampai
 * muat. Mode bungkus membungkus baris, mode satu baris mengecilkan huruf.
 * Bila sampai batas terkecil tetap tidak muat, sisanya terpotong rapi di
 * dalam areanya (dan di batas kartu oleh overflow induk) tanpa pernah
 * menggeser tata letak kartu.
 */
function FittingTextInner({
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
  textDecoration,
  boxWidthMm = 0,
  boxHeightMm = 0,
  wrap = true
}: FittingTextProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const base = sizeOverride > 0 ? sizeOverride : baseSize;
  const [size, setSize] = useState(base);
  const limitHeight = Math.max(4, boxHeightMm > 0 ? boxHeightMm * MM_TO_PX : maxHeight);
  const hasBox = boxWidthMm > 0;

  const runMeasure = useCallback(() => {
    const element = innerRef.current;
    const box = wrapRef.current;
    if (!element || !box) return;

    const hardFloor = 2; // Rela sangat kecil daripada memotong huruf pada kartu ekstrem.
    const widest = Math.max(8, box.clientWidth);
    const fits = () => {
      let neededHeight = element.scrollHeight;
      if (rotation === 0) {
        // Tinggi tinta huruf bisa lebih besar dari kotak garis (line-height
        // kecil / font display); ikut diukur agar huruf tidak terpotong.
        try {
          const range = document.createRange();
          range.selectNodeContents(element);
          neededHeight = Math.max(neededHeight, range.getBoundingClientRect().height);
        } catch {
          // abaikan, memakai scrollHeight saja
        }
      }
      return neededHeight <= limitHeight + 1 && element.scrollWidth <= widest + 1;
    };

    const measure = (candidate: number) => {
      element.style.fontSize = `${candidate}px`;
      return fits();
    };
    // Pencarian biner: ~7 kali ukur untuk 40 langkah 0,5 px. Setiap kali ukur
    // memaksa reflow, jadi ini yang membuat kanvas dan cetak terasa ringan.
    let candidate = Math.max(hardFloor, base);
    if (!measure(candidate)) {
      let low = hardFloor;
      let high = candidate;
      while (high - low > 0.5) {
        const mid = Math.round(((low + high) / 2) * 2) / 2;
        if (measure(mid)) low = mid;
        else high = mid;
      }
      candidate = low;
      measure(candidate);
    }
    setSize(candidate);
  }, [
    text,
    base,
    fontFamily,
    fontWeight,
    italic,
    letterSpacing,
    lineHeight,
    textTransform,
    textDecoration,
    limitHeight,
    boxWidthMm,
    minSize,
    wrap,
    rotation
  ]);

  useLayoutEffect(() => {
    runMeasure();
  }, [runMeasure]);

  const runMeasureRef = useRef(runMeasure);
  runMeasureRef.current = runMeasure;

  // Lembar cetak/PDF dimount tersembunyi (display:none) lalu ditampilkan di
  // luar layar atau untuk pencetakan. Saat tersembunyi lebar kotak 0 dan
  // pengukuran pertama menganggap semua teks muat, sehingga huruf tidak
  // pernah diperkecil dan meluber di kertas. Pantau ukuran kotak: begitu
  // lebar nyata tersedia (0 -> nyata, atau berubah karena resize), ukur ulang.
  useEffect(() => {
    const box = wrapRef.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    let lastW = box.clientWidth;
    const observer = new ResizeObserver(() => {
      const w = box.clientWidth;
      if (w > 0 && w !== lastW) {
        lastW = w;
        runMeasureRef.current();
      }
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const hasTransform = rotation !== 0 || offsetXmm !== 0 || offsetYmm !== 0;

  return (
    <div
      ref={wrapRef}
      style={{
        width: hasBox ? `${boxWidthMm}mm` : '100%',
        height: `${limitHeight}px`,
        // Jejak di layout aliran selalu selebar alokasi awalnya: membesarkan
        // kotak teks ini tidak menggeser teks lain di atas/bawahnya.
        marginBottom: `${maxHeight - limitHeight}px`,
        maxWidth: hasBox ? undefined : '100%',
        minWidth: 0,
        overflow: 'visible',
        position: 'relative',
        marginLeft: hasBox && textAlign === 'right' ? 'auto' : undefined,
        marginInline: hasBox && textAlign === 'center' ? 'auto' : undefined
      }}
    >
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
          whiteSpace: wrap ? 'pre-wrap' : 'nowrap',
          overflowWrap: wrap ? 'anywhere' : undefined,
          wordBreak: wrap ? 'break-word' : undefined,
          transform: hasTransform ? `translate(${offsetXmm}mm, ${offsetYmm}mm) rotate(${rotation}deg)` : undefined,
          transformOrigin: textAlign === 'center' ? 'top center' : textAlign === 'right' ? 'top right' : 'top left'
        }}
      >
        {text}
      </div>
    </div>
  );
}

export const FittingText = memo(FittingTextInner);
