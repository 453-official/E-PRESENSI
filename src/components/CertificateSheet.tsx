import { CERT_FONTS, type CertificateTemplate } from '../lib/certificateTemplate';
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

/** Satu lembar piagam A4 lanskap (297 × 210 mm), dipakai untuk pratinjau dan cetak. */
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
  const variables = {
    ...cardTextVariables({ schoolName, student, classNameLabel }),
    achievement: achievement.trim() || '-',
    number: certNumber.trim() || '-',
    date: formatCardDate(certDate, 'long'),
    signer: template.signerName
  };
  const background =
    template.backgroundStyle === 'gradient'
      ? `linear-gradient(150deg, ${template.backgroundColor}, ${template.backgroundGradientTo})`
      : template.backgroundColor;
  const frameBorder = `${Math.max(0.5, template.borderWidth)}px solid ${template.borderColor}`;

  return (
    <div
      style={{
        boxSizing: 'border-box',
        position: 'relative',
        width: '297mm',
        height: '210mm',
        overflow: 'hidden',
        background,
        fontFamily: CERT_FONTS[template.fontKey].stack,
        color: '#0f172a'
      }}
    >
      {template.borderStyle !== 'none' && (
        <>
          <div
            aria-hidden
            style={{ position: 'absolute', inset: '5mm', border: frameBorder, pointerEvents: 'none' }}
          />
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
          padding: '13mm 18mm',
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
            color: '#64748b'
          }}
        >
          <span>Nomor: {certNumber.trim() || '-'}</span>
        </div>

        {template.showLogo && logoUrl && (
          <img
            src={logoUrl}
            alt=""
            style={{ height: `${template.logoSizeMm}mm`, objectFit: 'contain', marginTop: '4mm' }}
          />
        )}

        <div
          style={{
            marginTop: '3mm',
            fontSize: '29px',
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: '#101e46',
            lineHeight: 1.2
          }}
        >
          {renderCardText('{school}', variables)}
        </div>

        <div
          aria-hidden
          style={{
            width: '45mm',
            height: '1.2mm',
            borderRadius: '999px',
            background: `linear-gradient(90deg, ${template.borderColor}, #d9a521)`,
            margin: '5mm 0 7mm'
          }}
        />

        <div
          style={{
            fontSize: '38px',
            fontWeight: 800,
            letterSpacing: '0.2em',
            lineHeight: 1.15,
            color: template.borderColor,
            textTransform: 'uppercase'
          }}
        >
          {renderCardText(template.titleText, variables)}
        </div>

        {template.subtitleText.trim() && (
          <div style={{ marginTop: '7mm', fontSize: '16px', fontStyle: 'italic', color: '#52607a' }}>
            {renderCardText(template.subtitleText, variables)}
          </div>
        )}

        <div
          style={{
            marginTop: '3mm',
            fontSize: '33px',
            fontWeight: 700,
            color: '#0f172a',
            borderBottom: '0.8mm solid #d9a521',
            paddingBottom: '1.5mm',
            lineHeight: 1.2
          }}
        >
          {student.full_name}
        </div>

        <div style={{ marginTop: '7mm', maxWidth: '195mm', fontSize: '15.5px', lineHeight: 1.75, color: '#334155' }}>
          {renderCardText(template.bodyText, variables)}
        </div>

        <div
          style={{
            marginTop: 'auto',
            paddingTop: '8mm',
            width: '100%',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '20mm'
          }}
        >
          <div style={{ textAlign: 'left', fontSize: '13px', color: '#475569', lineHeight: 1.6 }}>
            {renderCardText(template.closingText, variables)}
          </div>

          <div style={{ width: '68mm', textAlign: 'center' }}>
            <div style={{ fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#52607a' }}>
              {renderCardText(template.signerTitle, variables)}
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
              {template.signatureImageDataUrl ? (
                <img src={template.signatureImageDataUrl} alt="" style={{ height: '100%', objectFit: 'contain' }} />
              ) : (
                <span
                  style={{
                    fontFamily: "'Caveat', cursive",
                    fontSize: '30px',
                    color: '#1e3a8a',
                    transform: 'rotate(-4deg)',
                    lineHeight: 1
                  }}
                >
                  {template.signerName}
                </span>
              )}
            </div>
            <div
              style={{
                borderTop: '0.4mm solid #0f172a',
                paddingTop: '1.5mm',
                fontWeight: 700,
                fontSize: '14px',
                color: '#0f172a'
              }}
            >
              {renderCardText(template.signerName, variables)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
