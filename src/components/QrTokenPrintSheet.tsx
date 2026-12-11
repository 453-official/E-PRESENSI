import { createPortal } from 'react-dom';
import { formatDateJakarta } from '../lib/time';
import { QRCodeSVG } from 'qrcode.react';

export interface QrTokenItem {
  payload: string;
  name: string;
  idNumber: string;
  classLabel: string;
  category: string;
}

interface QrTokenPrintSheetProps {
  items: QrTokenItem[];
  columns: number;
  qrSizeMm: number;
  title: string;
  schoolName: string;
}

/** Lembar cetak QR-only (A4) dengan layout kolom dan ukuran QR yang bisa diatur. */
export function QrTokenPrintSheet({ items, columns, qrSizeMm, title, schoolName }: QrTokenPrintSheetProps) {
  if (items.length === 0) return null;
  const qrPx = Math.max(48, Math.round(qrSizeMm * 3.7795));
  const cols = Math.min(8, Math.max(1, Math.round(columns)));

  return createPortal(
    <div className="print-sheet-root">
      <style>{`@page { size: A4 portrait; margin: 10mm; }`}</style>
      <div className="print-page">
        <div style={{ marginBottom: '4mm', borderBottom: '0.4mm solid #1e4fd6', paddingBottom: '2mm' }}>
          <div style={{ fontSize: '13px', fontWeight: 800, letterSpacing: '0.04em' }}>{schoolName}</div>
          <div style={{ fontSize: '10px', color: '#475569' }}>
            {title} · dicetak {formatDateJakarta(new Date().toISOString())}
          </div>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gap: '3mm'
          }}
        >
          {items.map((item) => (
            <div
              key={item.payload}
              style={{
                breakInside: 'avoid',
                border: '0.3mm solid #cbd5e1',
                borderRadius: '2mm',
                padding: '2mm',
                textAlign: 'center'
              }}
            >
              <QRCodeSVG
                value={item.payload}
                size={qrPx}
                level="M"
                bgColor="#ffffff"
                fgColor="#0a1533"
                style={{ width: '100%', height: 'auto' }}
              />
              <div style={{ marginTop: '1.2mm', fontSize: '8px', fontWeight: 700, lineHeight: 1.2 }}>{item.name}</div>
              <div style={{ fontSize: '7px', color: '#475569', lineHeight: 1.3 }}>
                {item.idNumber}
                {item.classLabel ? ` · ${item.classLabel}` : ''}
              </div>
              <div style={{ fontSize: '6px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#1e4fd6' }}>
                {item.category}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
