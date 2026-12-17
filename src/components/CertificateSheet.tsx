import { QRCodeSVG } from 'qrcode.react';
import {
  CERT_FONTS,
  CERT_SIZES,
  type CertBlockId,
  type CertificateSigner,
  type CertificateTemplate
} from '../lib/certificateTemplate';
import { cardTextVariables, formatCardDate, renderCardText } from '../lib/cardTemplate';
import type { Student } from '../lib/types';

export interface CertificateSheetProps {
  template: CertificateTemplate;
  schoolName: string;
  logoUrl: string | null;
  student: Student;
  classNameLabel: string;
  achievement: string;
  certNumber: string;
  certDate: string;
}

function signerQrValue(
  signer: CertificateSigner,
  input: { certNumber: string; certDate: string; studentName: string; achievement: string }
): string {
  return [
    'TTD ELEKTRONIK E-PRESENSI',
    `Nama: ${signer.name}`,
    `Jabatan: ${signer.title || '-'}`,
    `Nomor: ${input.certNumber.trim() || '-'}`,
    `Tanggal: ${formatCardDate(input.certDate, 'long')}`,
    `Siswa: ${input.studentName}`,
    `Prestasi: ${input.achievement.trim() || '-'}`
  ].join('\n');
}

/** Satu lembar piagam A4 (lanskap 297 × 210 mm atau potret 210 × 297 mm) untuk pratinjau dan cetak. */
export function CertificateSheet({
  template,
  schoolName,
  logoUrl,
  student,
  classNameLabel,
  achievement,
  certNumber,
  certDate
}: CertificateSheetProps) {
  const certSize = CERT_SIZES[template.sizeId] ?? CERT_SIZES['a4-landscape'];
  const widthMm = certSize.widthMm;
  const heightMm = certSize.heightMm;
  const landscape = widthMm >= heightMm;
  const signers = template.signers.length > 0 ? template.signers : [DEFAULT_SIGNER];
  const variables = {
    ...cardTextVariables({ schoolName, student, classNameLabel }),
    achievement: achievement.trim() || '-',
    number: certNumber.trim() || '-',
    nomor_sertifikat: certNumber.trim() || '-',
    date: formatCardDate(certDate, 'long'),
    tanggal: formatCardDate(certDate, 'long'),
    signer: signers[0]?.name ?? template.signerName,
    jabatan: signers[0]?.title ?? '',
    nama_sekolah: schoolName,
    nama_kepala_sekolah: signers[0]?.name ?? template.signerName,
    nama_kegiatan: achievement.trim() || '',
    peringkat: achievement.trim() || '',
    kelas: classNameLabel
  };
  // Placeholder tanpa data dihapus agar tidak tampil sebagai {kurung} mentah.
  const fillText = (text: string) => renderCardText(text, variables).replace(/\{\w+\}/g, '');
  const background =
    template.backgroundStyle === 'gradient'
      ? `linear-gradient(150deg, ${template.backgroundColor}, ${template.backgroundGradientTo})`
      : template.backgroundColor;
  const frameBorder = `${Math.max(0.5, template.borderWidth)}px solid ${template.borderColor}`;

  const logoItems: Array<{ key: string; src: string; sizeMm: number }> = [
    ...template.extraLogos.map((logo) => ({ key: logo.id, src: logo.dataUrl, sizeMm: logo.sizeMm })),
    ...(template.showLogo && logoUrl ? [{ key: 'sekolah', src: logoUrl, sizeMm: template.logoSizeMm }] : [])
  ];

  const bt = (id: CertBlockId) => template.blockTransforms[id];
  const blockStyle = (id: CertBlockId, origin: string) => ({
    transform: `translate(${bt(id).x}mm, ${bt(id).y}mm) rotate(${bt(id).rotation}deg) scale(${bt(id).scale})`,
    transformOrigin: origin
  });

  const kop = template.kopLayout;
  const logosNode =
    logoItems.length > 0 ? (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10mm',
          flexWrap: 'wrap',
          justifyContent: kop === 'center' ? 'center' : kop === 'left' ? 'flex-start' : 'flex-end'
        }}
      >
        {logoItems.map((logo) => (
          <img key={logo.key} src={logo.src} alt="" style={{ height: `${logo.sizeMm}mm`, objectFit: 'contain' }} />
        ))}
      </div>
    ) : null;
  const nameNode = (
    <div style={{ textAlign: kop }}>
      <div
        style={{
          fontSize: landscape ? '29px' : '25px',
          fontWeight: 700,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: template.headingColor,
          lineHeight: 1.2
        }}
      >
        {fillText('{school}')}
      </div>
      <div
        aria-hidden
        style={{
          width: '45mm',
          height: '1.2mm',
          borderRadius: '999px',
          background: `linear-gradient(90deg, ${template.borderColor}, #d9a521)`,
          marginTop: '3mm',
          marginLeft: kop === 'center' || kop === 'right' ? 'auto' : '0',
          marginRight: kop === 'center' ? 'auto' : '0'
        }}
      />
    </div>
  );
  const headerNode =
    kop === 'center' ? (
      <div
        data-obj="header"
        style={{
          marginTop: '4mm',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '3mm',
          ...blockStyle('header', 'top center')
        }}
      >
        {logosNode}
        {nameNode}
      </div>
    ) : (
      <div
        data-obj="header"
        style={{
          marginTop: '4mm',
          width: '100%',
          ...blockStyle('header', kop === 'left' ? 'top left' : 'top right'),
          display: 'flex',
          alignItems: 'center',
          justifyContent: kop === 'left' ? 'flex-start' : 'flex-end',
          flexDirection: kop === 'right' ? 'row-reverse' : 'row',
          gap: '8mm'
        }}
      >
        {logosNode}
        {nameNode}
      </div>
    );

  return (
    <div
      style={{
        boxSizing: 'border-box',
        position: 'relative',
        width: `${widthMm}mm`,
        height: `${heightMm}mm`,
        overflow: 'hidden',
        background,
        fontFamily: CERT_FONTS[template.fontKey].stack,
        color: template.textColor
      }}
    >
      {template.borderStyle !== 'none' && (
        <>
          <div aria-hidden style={{ position: 'absolute', inset: '5mm', border: frameBorder, pointerEvents: 'none' }} />
          {template.borderStyle === 'double' && (
            <div
              aria-hidden
              style={{
                position: 'absolute',
                inset: '7.5mm',
                border: `0.4mm solid ${template.borderColor}`,
                opacity: 0.65,
                pointerEvents: 'none'
              }}
            />
          )}
        </>
      )}

      <div
        style={{
          boxSizing: 'border-box',
          position: 'relative',
          zIndex: 1,
          width: '100%',
          height: '100%',
          padding: landscape ? '13mm 18mm' : '15mm 16mm',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center'
        }}
      >
        <div
          style={{
            width: '100%',
            display: 'flex',
            justifyContent: 'flex-end',
            fontSize: '11px',
            letterSpacing: '0.08em',
            color: template.mutedTextColor
          }}
        >
          <span>Nomor: {certNumber.trim() || '-'}</span>
        </div>

        {headerNode}

        <div
          data-obj="title"
          style={{
            marginTop: '7mm',
            ...blockStyle('title', 'top center'),
            fontSize: `${(landscape ? 38 : 34) * bt('title').scale}px`,
            fontWeight: 800,
            letterSpacing: '0.2em',
            lineHeight: 1.15,
            color: template.borderColor,
            textTransform: 'uppercase'
          }}
        >
          {fillText(template.titleText)}
        </div>

        {template.subtitleText.trim() && (
          <div
            data-obj="subtitle"
            style={{
              marginTop: '7mm',
              ...blockStyle('subtitle', 'top center'),
              fontSize: `${16 * bt('subtitle').scale}px`,
              fontStyle: 'italic',
              color: template.mutedTextColor
            }}
          >
            {fillText(template.subtitleText)}
          </div>
        )}

        <div
          data-obj="name"
          style={{
            marginTop: '3mm',
            ...blockStyle('name', 'top center'),
            fontSize: `${(landscape ? 33 : 30) * bt('name').scale}px`,
            fontWeight: 700,
            color: template.textColor,
            borderBottom: '0.8mm solid #d9a521',
            paddingBottom: '1.5mm',
            lineHeight: 1.2
          }}
        >
          {student.full_name}
        </div>

        <div
          data-obj="body"
          style={{
            marginTop: '7mm',
            ...blockStyle('body', 'top center'),
            maxWidth: landscape ? '195mm' : '150mm',
            fontSize: `${15.5 * bt('body').scale}px`,
            lineHeight: 1.75,
            color: template.textColor
          }}
        >
          {fillText(template.bodyText)}
        </div>

        <div
          style={{
            marginTop: 'auto',
            paddingTop: '8mm',
            width: '100%',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '14mm'
          }}
        >
          <div
            data-obj="closing"
            style={{
              textAlign: 'left',
              fontSize: '13px',
              color: template.mutedTextColor,
              lineHeight: 1.6,
              ...blockStyle('closing', 'top left')
            }}
          >
            {fillText(template.closingText)}
          </div>

          <div
            data-obj="signers"
            style={{
              display: 'flex',
              gap: '12mm',
              justifyContent: 'flex-end',
              flexWrap: 'wrap',
              ...blockStyle('signers', 'top center')
            }}
          >
            {signers.map((signer) => (
              <div key={signer.id} style={{ width: '62mm', textAlign: 'center' }}>
                <div
                  style={{
                    fontSize: '11px',
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: template.mutedTextColor
                  }}
                >
                  {fillText(signer.title)}
                </div>
                <div
                  style={{
                    height: '24mm',
                    margin: '2mm 0',
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center'
                  }}
                >
                  {signer.mode === 'qr' ? (
                    <span
                      style={{
                        background: '#ffffff',
                        padding: '1.2mm',
                        borderRadius: '1.5mm',
                        lineHeight: 0,
                        display: 'inline-block'
                      }}
                    >
                      <QRCodeSVG
                        value={signerQrValue(signer, {
                          certNumber,
                          certDate,
                          studentName: student.full_name,
                          achievement
                        })}
                        size={Math.round(20 * 3.7795)}
                        level="M"
                        bgColor="#ffffff"
                        fgColor="#0a1533"
                      />
                    </span>
                  ) : signer.mode === 'image' && signer.imageDataUrl ? (
                    <img src={signer.imageDataUrl} alt="" style={{ height: '100%', objectFit: 'contain' }} />
                  ) : (
                    <span
                      style={{
                        fontFamily: "'Caveat', cursive",
                        fontSize: '30px',
                        color: template.borderColor,
                        transform: 'rotate(-4deg)',
                        lineHeight: 1
                      }}
                    >
                      {signer.name}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    borderTop: `0.4mm solid ${template.textColor}`,
                    paddingTop: '1.5mm',
                    fontWeight: 700,
                    fontSize: '14px',
                    color: template.textColor
                  }}
                >
                  {fillText(signer.name)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const DEFAULT_SIGNER: CertificateSigner = {
  id: 'signer-utama',
  name: 'Kepala Sekolah',
  title: 'Kepala SMP Empat Lima 3 Kedungpring',
  mode: 'script',
  imageDataUrl: null
};
