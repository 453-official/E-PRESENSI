import { createPortal } from 'react-dom';
import {
  cardDimensions,
  chunkCards,
  gridForCount,
  pageDimensions,
  type CardTemplate
} from '../lib/cardTemplate';
import { StudentCard, type CardPrintItem } from './StudentCard';

interface CardPrintSheetProps {
  items: CardPrintItem[];
  template: CardTemplate;
  schoolName: string;
  logoUrl: string | null;
}

/**
 * Lembar cetak khusus: disembunyikan di layar, dipakai saat window.print().
 * Kartu otomatis diperkecil bila jumlah per halaman tidak muat pada ukuran kertas.
 */
export function CardPrintSheet({ items, template, schoolName, logoUrl }: CardPrintSheetProps) {
  if (items.length === 0) return null;

  const card = cardDimensions(template);
  const page = pageDimensions(template);
  const grid = gridForCount(template.cardsPerPage);
  const usableWidth = Math.max(10, page.widthMm - 2 * template.pageMarginMm);
  const usableHeight = Math.max(10, page.heightMm - 2 * template.pageMarginMm);
  const gridWidth = grid.columns * card.widthMm + (grid.columns - 1) * template.gapMm;
  const gridHeight = grid.rows * card.heightMm + (grid.rows - 1) * template.gapMm;
  const scale = Math.min(1, usableWidth / gridWidth, usableHeight / gridHeight);
  const slotWidth = card.widthMm * scale;
  const slotHeight = card.heightMm * scale;
  const pages = chunkCards(items, template.cardsPerPage);

  return createPortal(
    <div className="print-sheet-root">
      <style>{`@page { size: ${page.widthMm}mm ${page.heightMm}mm; margin: 0; }`}</style>
      {pages.map((pageItems, pageIndex) => (
        <div
          key={pageIndex}
          className="print-page"
          style={{
            boxSizing: 'border-box',
            width: `${page.widthMm}mm`,
            height: `${page.heightMm}mm`,
            padding: `${template.pageMarginMm}mm`,
            display: 'grid',
            gridTemplateColumns: `repeat(${grid.columns}, ${slotWidth}mm)`,
            gridAutoRows: `${slotHeight}mm`,
            gap: `${template.gapMm * scale}mm`,
            justifyContent: 'center',
            alignContent: 'start',
            breakAfter: pageIndex === pages.length - 1 ? 'auto' : 'page'
          }}
        >
          {pageItems.map((item) => (
            <div
              key={`${item.qr.id}-${pageIndex}`}
              className="print-card-slot"
              style={{
                boxSizing: 'border-box',
                width: `${slotWidth}mm`,
                height: `${slotHeight}mm`,
                position: 'relative',
                overflow: 'hidden',
                breakInside: 'avoid',
                outline: template.cutMarks ? '1px dashed #94a3b8' : undefined,
                outlineOffset: template.cutMarks ? '0.5mm' : undefined
              }}
            >
              <div
                style={{
                  width: `${card.widthMm}mm`,
                  height: `${card.heightMm}mm`,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left'
                }}
              >
                <StudentCard
                  student={item.student}
                  qr={item.qr}
                  classNameLabel={item.classNameLabel}
                  template={template}
                  schoolName={schoolName}
                  logoUrl={logoUrl}
                />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>,
    document.body
  );
}
