import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';

export interface ExamCardItem {
  participantNumber: string;
  fullName: string;
  className: string;
  photoUrl: string | null;
}

interface ExamCardSheetProps {
  open: boolean;
  schoolName: string;
  examName: string;
  logoUrl: string | null;
  items: ExamCardItem[];
}

const CARD_W = 90;
const CARD_H = 55;
const COLS = 2;
const ROWS = 5;

/** Kartu peserta ujian A4 (10 kartu per halaman) — hanya tampil saat dicetak. */
export function ExamCardSheet({ open, schoolName, examName, logoUrl, items }: ExamCardSheetProps) {
  if (!open || items.length === 0) return null;
  const perPage = COLS * ROWS;
  const pages: ExamCardItem[][] = [];
  for (let index = 0; index < items.length; index += perPage) {
    pages.push(items.slice(index, index + perPage));
  }

  return createPortal(
    <div className="print-sheet-root">
      <style>{'@page { size: A4 portrait; margin: 0; }'}</style>
      {pages.map((pageItems, pageIndex) => (
        <div
          key={pageIndex}
          className="print-page"
          style={{
            width: '210mm',
            height: '296mm',
            padding: '10mm',
            boxSizing: 'border-box',
            display: 'grid',
            gridTemplateColumns: `repeat(${COLS}, ${CARD_W}mm)`,
            gridTemplateRows: `repeat(${ROWS}, ${CARD_H}mm)`,
            gap: '6mm',
            alignContent: 'start',
            color: '#0f172a'
          }}
        >
          {pageItems.map((item) => (
            <div
              key={item.participantNumber}
              style={{
                width: `${CARD_W}mm`,
                height: `${CARD_H}mm`,
                borderRadius: '3mm',
                border: '0.5mm solid #1e4fd6',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                background: '#fff'
              }}
            >
              <div
                style={{
                  background: 'linear-gradient(90deg, #101e46, #1e4fd6)',
                  color: '#fff',
                  padding: '2mm 3mm',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '2mm'
                }}
              >
                {logoUrl ? (
                  <img src={logoUrl} alt="" style={{ width: '5mm', height: '5mm', objectFit: 'contain' }} />
                ) : null}
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '6.4pt', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {schoolName}
                  </div>
                  <div style={{ fontSize: '5.4pt', opacity: 0.85 }}>Kartu Peserta · {examName}</div>
                </div>
              </div>
              <div style={{ display: 'flex', flex: 1, padding: '2.5mm 3mm', gap: '3mm' }}>
                <div style={{ width: '18mm', flexShrink: 0 }}>
                  {item.photoUrl ? (
                    <img
                      src={item.photoUrl}
                      alt=""
                      style={{ width: '18mm', height: '24mm', objectFit: 'cover', borderRadius: '2mm', border: '0.3mm solid #cbd5e1' }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '18mm',
                        height: '24mm',
                        borderRadius: '2mm',
                        background: '#eef3ff',
                        border: '0.3mm dashed #94a3b8'
                      }}
                    />
                  )}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '8pt', fontWeight: 700, lineHeight: 1.15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.fullName}
                  </div>
                  <div style={{ fontSize: '6.2pt', color: '#475569', marginTop: '1mm' }}>Kelas {item.className}</div>
                  <div style={{ fontSize: '6.2pt', color: '#475569', marginTop: '0.6mm' }}>No. Peserta</div>
                  <div style={{ fontSize: '9pt', fontWeight: 700, color: '#1e4fd6', letterSpacing: '0.3pt' }}>
                    {item.participantNumber}
                  </div>
                </div>
                <div style={{ alignSelf: 'flex-end', flexShrink: 0 }}>
                  <QRCodeSVG value={item.participantNumber} size={44} level="M" fgColor="#101e46" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>,
    document.body
  );
}
