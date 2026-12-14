import { createPortal } from 'react-dom';
import {
  cardDimensions,
  chunkCards,
  effectiveGrid,
  pageDimensions,
  printMargins,
  printScaleOf,
  printUsableSize,
  scaledCardDimensions,
  withPrintFontSettings,
  type CardTemplate
} from '../lib/cardTemplate';
import { StudentCard, type CardPrintItem } from './StudentCard';
import { StudentCardBack } from './StudentCardBack';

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
  const printTemplate = withPrintFontSettings(template);
  const userScale = printScaleOf(template);
  const scaledCard = scaledCardDimensions(template);
  const page = pageDimensions(template);
  const grid = effectiveGrid(template);
  const usable = printUsableSize(template);
  const margins = printMargins(template);
  const usableWidth = usable.widthMm;
  const usableHeight = usable.heightMm;
  const gridWidth = grid.columns * scaledCard.widthMm + (grid.columns - 1) * template.gapMm;
  const gridHeight = grid.rows * scaledCard.heightMm + (grid.rows - 1) * template.gapMm;
  const fitScale = Math.min(1, usableWidth / gridWidth, usableHeight / gridHeight);
  const scale = fitScale * userScale;
  const slotWidth = scaledCard.widthMm * fitScale;
  const slotHeight = scaledCard.heightMm * fitScale;
  const chunks = chunkCards(items, grid.count);
  const sheetPages =
    template.printMode === 'front-back'
      ? chunks.flatMap((chunk) => [
          { items: chunk, side: 'front' as const },
          { items: chunk, side: 'back' as const }
        ])
      : chunks.map((chunk) => ({ items: chunk, side: template.printMode === 'back' ? ('back' as const) : ('front' as const) }));
  const fontFaceCss = template.customFontFace
    ? `@font-face{font-family:'KartuCustom';src:url("${template.customFontFace.dataUrl}") format("${template.customFontFace.format}");font-weight:400;font-style:normal;}`
    : '';

  return createPortal(
    <div className="print-sheet-root">
      <style>{`@page { size: ${page.widthMm}mm ${page.heightMm}mm; margin: 0; }${fontFaceCss}`}</style>
      {sheetPages.map((sheetPage, pageIndex) => {
        const pageItems = sheetPage.items;
        return (
        <div
          key={pageIndex}
          className="print-page"
          style={{
            boxSizing: 'border-box',
            width: `${page.widthMm}mm`,
            height: `${Math.max(10, page.heightMm - 0.2)}mm`,
            padding: `${margins.topMm + margins.headerMm}mm ${margins.rightMm}mm ${margins.bottomMm + margins.footerMm}mm ${margins.leftMm}mm`,
            borderRadius: margins.cornerRadiusMm > 0 ? `${margins.cornerRadiusMm}mm` : undefined,
            display: 'grid',
            gridTemplateColumns: `repeat(${grid.columns}, ${slotWidth}mm)`,
            gridTemplateRows: `repeat(${grid.rows}, ${slotHeight}mm)`,
            gap: `${template.gapMm * fitScale}mm`,
            justifyContent: 'center',
            alignContent: 'start',
            breakAfter: pageIndex === sheetPages.length - 1 ? 'auto' : 'page'
          }}
        >
          {pageItems.map((item) => (
            <div
              key={`${item.qr.id}-${sheetPage.side}-${pageIndex}`}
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
                {sheetPage.side === 'back' ? (
                  <StudentCardBack
                    student={item.student}
                    qr={item.qr}
                    classNameLabel={item.classNameLabel}
                    groupName={item.groupName}
                    groupDescription={item.groupDescription}
                    groupMemberCount={item.groupMemberCount}
                    template={printTemplate}
                    schoolName={schoolName}
                    logoUrl={logoUrl}
                  />
                ) : (
                  <StudentCard
                    student={item.student}
                    qr={item.qr}
                    classNameLabel={item.classNameLabel}
                    groupName={item.groupName}
                    groupDescription={item.groupDescription}
                    groupMemberCount={item.groupMemberCount}
                    template={printTemplate}
                    schoolName={schoolName}
                    logoUrl={logoUrl}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
        );
      })}
    </div>,
    document.body
  );
}
