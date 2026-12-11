import { createPortal } from 'react-dom';
import { formatDisplayDate } from '../lib/time';

export interface ActivityAttendanceRow {
  participantNumber: string;
  fullName: string;
  origin: string;
  status?: string;
}

const STATUS_LABEL: Record<string, string> = {
  present: 'Hadir',
  late: 'Terlambat',
  absent: 'Tidak hadir',
  sick: 'Sakit',
  excused: 'Izin'
};

interface ActivityAttendanceSheetProps {
  open: boolean;
  schoolName: string;
  activityName: string;
  date: string;
  location: string;
  rows: ActivityAttendanceRow[];
  withStatus?: boolean;
}

/** Daftar hadir kegiatan (A4 potret) — hanya tampil saat dicetak. */
export function ActivityAttendanceSheet({
  open,
  schoolName,
  activityName,
  date,
  location,
  rows,
  withStatus = false
}: ActivityAttendanceSheetProps) {
  if (!open) return null;
  return createPortal(
    <div className="print-sheet-root">
      <style>{'@page { size: A4 portrait; margin: 0; }'}</style>
      <div
        className="print-page"
        style={{ width: '210mm', minHeight: '296mm', padding: '14mm', boxSizing: 'border-box', color: '#0f172a' }}
      >
        <div style={{ textAlign: 'center', borderBottom: '2px solid #1e4fd6', paddingBottom: '4mm' }}>
          <div style={{ fontSize: '13pt', fontWeight: 700, textTransform: 'uppercase' }}>{schoolName}</div>
          <div style={{ fontSize: '10pt', marginTop: '1mm' }}>Daftar Hadir Peserta Kegiatan</div>
        </div>

        <div style={{ marginTop: '6mm', fontSize: '10pt' }}>
          <div>Kegiatan : <strong>{activityName}</strong></div>
          <div style={{ marginTop: '1mm' }}>Tanggal : {formatDisplayDate(date)}</div>
          <div style={{ marginTop: '1mm' }}>Tempat : {location || '–'}</div>
        </div>

        <table style={{ width: '100%', marginTop: '5mm', fontSize: '10pt', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {['No', 'No. Peserta', 'Nama', 'Asal', ...(withStatus ? ['Status'] : []), 'Tanda Tangan'].map((label, index) => (
                <th
                  key={label}
                  style={{
                    border: '1px solid #334155',
                    padding: '2mm 2.5mm',
                    textAlign: index === 0 || index === 1 ? 'center' : 'left',
                    background: '#eef3ff'
                  }}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.participantNumber + index}>
                <td style={{ border: '1px solid #334155', padding: '2mm 2.5mm', textAlign: 'center', width: '12mm' }}>
                  {index + 1}
                </td>
                <td style={{ border: '1px solid #334155', padding: '2mm 2.5mm', textAlign: 'center', width: '32mm' }}>
                  {row.participantNumber}
                </td>
                <td style={{ border: '1px solid #334155', padding: '2mm 2.5mm' }}>{row.fullName}</td>
                <td style={{ border: '1px solid #334155', padding: '2mm 2.5mm', width: '38mm' }}>{row.origin || '–'}</td>
                {withStatus && (
                  <td style={{ border: '1px solid #334155', padding: '2mm 2.5mm', width: '24mm' }}>
                    {row.status ? STATUS_LABEL[row.status] ?? row.status : '–'}
                  </td>
                )}
                <td style={{ border: '1px solid #334155', padding: '2mm 2.5mm', width: '42mm' }} />
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10mm', fontSize: '10pt' }}>
          <div>
            <div>Panitia</div>
            <div style={{ height: '20mm' }} />
            <div>(............................................)</div>
          </div>
          <div>
            <div>Kepala Sekolah</div>
            <div style={{ height: '20mm' }} />
            <div>(............................................)</div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
