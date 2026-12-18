import { createPortal } from 'react-dom';
import { formatDisplayDate, todayInJakarta } from '../lib/time';
import { schoolLevelLabel } from '../lib/siasDocuments';

/** Identitas sekolah untuk lembar cetak administrasi kegiatan. */
export interface ActivityAdminIdentity {
  schoolName: string;
  foundationName: string;
  address: string;
  principalName: string;
  logoUrl: string | null;
}

export interface AdminPrintRequest {
  title: string;
  headers: string[];
  rows: Array<Array<string | number>>;
}

/** Lembar cetak A4 potret berkop sekolah untuk dokumen administrasi kegiatan. */
export function ActivityAdminPrintSheet({
  open,
  request,
  activityName,
  activityCode,
  identity
}: {
  open: boolean;
  request: AdminPrintRequest | null;
  activityName: string;
  activityCode: string;
  identity: ActivityAdminIdentity;
}) {
  if (!open || !request) return null;
  return createPortal(
    <div className="print-sheet-root">
      <style>{'@page { size: A4 portrait; margin: 0; }'}</style>
      <div
        className="print-page"
        style={{
          width: '210mm',
          minHeight: '296mm',
          padding: '14mm',
          boxSizing: 'border-box',
          color: '#0f172a',
          fontFamily: 'Inter, Arial, sans-serif',
          fontSize: '9pt'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6mm', borderBottom: '2.5px double #111', paddingBottom: '3mm' }}>
          {identity.logoUrl && <img src={identity.logoUrl} alt="" style={{ height: '20mm', objectFit: 'contain' }} />}
          <div style={{ flex: 1, textAlign: 'center' }}>
            {identity.foundationName && <div style={{ fontSize: '9pt' }}>{identity.foundationName}</div>}
            {schoolLevelLabel(identity.schoolName) && (
              <div style={{ fontSize: '8.5pt', fontWeight: 600, letterSpacing: '0.12em' }}>
                {schoolLevelLabel(identity.schoolName)}
              </div>
            )}
            <div style={{ fontSize: '15pt', fontWeight: 800, textTransform: 'uppercase' }}>{identity.schoolName}</div>
            {identity.address && <div style={{ fontSize: '8pt' }}>{identity.address}</div>}
          </div>
          {identity.logoUrl && <div style={{ width: '20mm' }} aria-hidden />}
        </div>

        <div style={{ marginTop: '6mm', textAlign: 'center', fontWeight: 800, fontSize: '12pt', letterSpacing: '0.04em' }}>
          {request.title}
        </div>
        <div style={{ textAlign: 'center', fontSize: '9pt', color: '#475569', marginBottom: '4mm' }}>
          {activityName}
          {activityCode ? ` · Kode ${activityCode}` : ''}
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '8.5pt' }}>
          <thead>
            <tr style={{ background: '#eef2ff' }}>
              {request.headers.map((head, index) => (
                <th
                  key={`${head}-${index}`}
                  style={{ border: '1px solid #94a3b8', padding: '1.2mm', textAlign: index === 0 ? 'center' : 'left' }}
                >
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {request.rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    style={{
                      border: '1px solid #cbd5e1',
                      padding: '1mm',
                      verticalAlign: 'top',
                      textAlign: cellIndex === 0 ? 'center' : 'left',
                      whiteSpace: 'pre-line'
                    }}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8mm', fontSize: '9pt' }}>
          <div style={{ width: '75mm', textAlign: 'center' }}>
            <div>Lamongan, {formatDisplayDate(todayInJakarta())}</div>
            <div style={{ marginTop: '1mm' }}>Kepala Sekolah,</div>
            <div style={{ height: '18mm' }} />
            <div style={{ borderTop: '1px solid #111', paddingTop: '1mm', fontWeight: 700 }}>
              {identity.principalName || '(……………………………………)'}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
