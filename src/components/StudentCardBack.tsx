import { memo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  cardDimensions,
  cardFontScale,
  cardFontStack,
  backGradientStops,
  cardTextVariables,
  linearGradientCss,
  radialGradientCss,
  renderCardText,
  type CardTemplate
} from '../lib/cardTemplate';
import type { QrCodeRow, Student } from '../lib/types';
import { FittingText } from './FittingText';

interface StudentCardBackProps {
  student: Student;
  qr: QrCodeRow;
  classNameLabel: string;
  groupName?: string;
  groupDescription?: string;
  groupMemberCount?: number;
  template: CardTemplate;
  schoolName: string;
  logoUrl: string | null;
}

/** Sisi belakang kartu: identitas sekolah, teks penjelasan, dan identitas siswa. */
function StudentCardBackInner({ student, qr, classNameLabel, groupName, groupDescription, groupMemberCount, template, schoolName, logoUrl }: StudentCardBackProps) {
  const { widthMm, heightMm } = cardDimensions(template);
  const variables = cardTextVariables({
    schoolName,
    student,
    classNameLabel,
    startDate: template.startDate,
    endDate: template.endDate,
    startTime: template.startTime,
    endTime: template.endTime,
    dateFormat: template.dateFormat,
    groupName,
    groupDescription,
    groupMemberCount
  });
  const background =
    template.backBackgroundStyle === 'gradient'
      ? linearGradientCss(template.backBackgroundGradientAngle ?? 135, backGradientStops(template))
      : template.backBackgroundStyle === 'radial'
        ? radialGradientCss(backGradientStops(template))
        : template.backBackgroundColor;
  const heightPx = heightMm * 3.7795;
  const fontScale = cardFontScale(template);

  return (
    <div
      style={{
        boxSizing: 'border-box',
        position: 'relative',
        width: `${widthMm}mm`,
        height: `${heightMm}mm`,
        overflow: 'hidden',
        background,
        border: `${template.borderWidth}px solid ${template.borderColor}`,
        borderRadius: `${template.borderRadius}px`,
        fontFamily: cardFontStack(template)
      }}
    >
      {template.backBackgroundStyle === 'image' && template.backBackgroundImageDataUrl && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url("${template.backBackgroundImageDataUrl}")`,
            backgroundSize:
              template.backBackgroundImageFit === 'stretch'
                ? '100% 100%'
                : template.backBackgroundImageFit === 'contain'
                  ? 'contain'
                  : 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            opacity: template.backBackgroundImageOpacity,
            pointerEvents: 'none'
          }}
        />
      )}

      <div
        style={{
          boxSizing: 'border-box',
          position: 'relative',
          zIndex: 1,
          width: '100%',
          height: '100%',
          padding: `${Math.min(4, heightMm / 12)}mm ${Math.min(4, widthMm / 16)}mm`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '2.5mm',
          textAlign: 'center',
          color: template.textColor
        }}
      >
        {template.showBackLogo && logoUrl && (
          <img
            src={logoUrl}
            alt=""
            style={{
              width: '12mm',
              height: '12mm',
              objectFit: 'contain',
              background: '#fff',
              borderRadius: '2mm',
              padding: '1mm',
              boxSizing: 'border-box',
              flexShrink: 0
            }}
          />
        )}

        {template.showBackSchoolName && (
          <div
            style={{
              fontSize: `${Math.max(9, template.titleFontSize) * fontScale}px`,
              fontWeight: 700,
              color: template.textColor,
              lineHeight: 1.25
            }}
          >
            {renderCardText(template.schoolNameText, variables)}
          </div>
        )}

        {template.backTitleText.trim() && (
          <div
            style={{
              fontSize: `${Math.max(8, template.detailFontSize) * fontScale}px`,
              fontWeight: 700,
              letterSpacing: '0.12em',
              color: template.accentColor,
              textTransform: 'uppercase'
            }}
          >
            {renderCardText(template.backTitleText, variables)}
          </div>
        )}

        {template.backBodyText.trim() && (
          <FittingText
            text={renderCardText(template.backBodyText, variables)}
            baseSize={template.detailFontSize * fontScale}
            fontFamily={cardFontStack(template)}
            color={template.mutedTextColor}
            maxHeight={Math.max(24, heightPx * 0.34)}
            minSize={6}
            textAlign="center"
          />
        )}

        {template.showBackCode && (
          <div
            style={{
              background: template.qrBackgroundColor,
              padding: '1.2mm',
              borderRadius: '1.5mm',
              lineHeight: 0,
              flexShrink: 0
            }}
          >
            <div style={{ position: 'relative', display: 'inline-flex' }}>
              <QRCodeSVG
              value={qr.payload}
              size={Math.round(template.backCodeSizeMm * 3.7795)}
              level={template.qrErrorCorrection}
              bgColor={template.qrBackgroundColor}
              fgColor={template.qrColor}
            />
              {template.qrLogoEnabled && logoUrl && (
                <img
                  src={logoUrl}
                  alt=""
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '50%',
                    width: '22%',
                    height: '22%',
                    objectFit: 'contain',
                    transform: 'translate(-50%, -50%)',
                    background: '#ffffff',
                    borderRadius: '12%',
                    padding: '2%'
                  }}
                />
              )}
            </div>
          </div>
        )}

        {template.showBackIdentity && (
          <div style={{ marginTop: 'auto', width: '100%', borderTop: `0.3mm solid ${template.borderColor}`, paddingTop: '2mm' }}>
            <div style={{ fontSize: `${Math.max(9, template.detailFontSize + 1) * fontScale}px`, fontWeight: 700, color: template.textColor }}>
              {student.full_name}
            </div>
            <div style={{ fontSize: `${Math.max(7, template.detailFontSize - 1) * fontScale}px`, color: template.mutedTextColor }}>
              {student.nis ? `NIS ${student.nis}` : ''}
              {student.nis && classNameLabel ? ' · ' : ''}
              {classNameLabel}
            </div>
            {template.showGroup && groupName?.trim() && (
              <div style={{ fontSize: `${Math.max(7, template.detailFontSize - 1) * fontScale}px`, color: template.mutedTextColor }}>
                Kelompok: {groupName}
              </div>
            )}
            <div
              style={{
                fontFamily: "'Courier New', monospace",
                fontSize: '6px',
                color: template.mutedTextColor,
                wordBreak: 'break-all',
                marginTop: '1mm'
              }}
            >
              {qr.payload}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export const StudentCardBack = memo(StudentCardBackInner);
