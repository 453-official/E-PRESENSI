import { createPortal } from 'react-dom';
import { formatDisplayDate } from '../lib/time';

export interface AttendanceRow {
  participantNumber: string;
  fullName: string;
}

interface ExamAttendanceSheetProps {
  open: boolean;
  schoolName: string;
  examName: string;
  subjectName: string;
  className: string;
  examDate: string;
  startTime: string;
  endTime: string;
  room: string;
  supervisorName: string;
  participants: AttendanceRow[];
}

/** Daftar hadir ujian (A4 potret) — hanya tampil saat dicetak. */
export function ExamAttendanceSheet({
  open,
  schoolName,
  examName,
  subjectName,
  className,
  examDate,
  startTime,
  endTime,
  room,
  supervisorName,
  participants
}: ExamAttendanceSheetProps) {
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
          <div style={{ fontSize: '10pt', marginTop: '1mm' }}>Daftar Hadir Peserta Ujian</div>
        </div>

        <table style={{ width: '100%', marginTop: '6mm', fontSize: '10pt', borderCollapse: 'collapse' }}>
          <tbody>
            <tr>
              <td style={{ width: '30mm', padding: '0.6mm 0' }}>Ujian</td>
              <td style={{ padding: '0.6mm 0' }}>: {examName}</td>
              <td style={{ width: '26mm', padding: '0.6mm 0' }}>Kelas</td>
              <td style={{ padding: '0.6mm 0' }}>: {className}</td>
            </tr>
            <tr>
              <td style={{ padding: '0.6mm 0' }}>Mata pelajaran</td>
              <td style={{ padding: '0.6mm 0' }}>: {subjectName}</td>
              <td style={{ padding: '0.6mm 0' }}>Ruang</td>
              <td style={{ padding: '0.6mm 0' }}>: {room || '–'}</td>
            </tr>
            <tr>
              <td style={{ padding: '0.6mm 0' }}>Tanggal</td>
              <td style={{ padding: '0.6mm 0' }}>: {formatDisplayDate(examDate)}</td>
              <td style={{ padding: '0.6mm 0' }}>Waktu</td>
              <td style={{ padding: '0.6mm 0' }}>: {startTime} – {endTime} WIB</td>
            </tr>
            <tr>
              <td style={{ padding: '0.6mm 0' }}>Pengawas</td>
              <td style={{ padding: '0.6mm 0' }} colSpan={3}>: {supervisorName || '–'}</td>
            </tr>
          </tbody>
        </table>

        <table style={{ width: '100%', marginTop: '6mm', fontSize: '10pt', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {['No', 'No. Peserta', 'Nama Peserta', 'Tanda Tangan'].map((label, index) => (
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
            {participants.map((row, index) => (
              <tr key={row.participantNumber + index}>
                <td style={{ border: '1px solid #334155', padding: '2mm 2.5mm', textAlign: 'center', width: '12mm' }}>
                  {index + 1}
                </td>
                <td style={{ border: '1px solid #334155', padding: '2mm 2.5mm', textAlign: 'center', width: '34mm' }}>
                  {row.participantNumber}
                </td>
                <td style={{ border: '1px solid #334155', padding: '2mm 2.5mm' }}>{row.fullName}</td>
                <td style={{ border: '1px solid #334155', padding: '2mm 2.5mm', width: '50mm' }} />
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10mm', fontSize: '10pt' }}>
          <div>
            <div>Pengawas Ruang</div>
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
