import { memo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  calculateCodeLayout,
  calculateTextSpace,
  cardDimensions,
  cardFontStack,
  cardFontScale,
  cardPhotoFilter,
  cardImageFilter,
  shapePoints,
  SHAPE_PATHS,
  shadeColor,
  radialGradientCss,
  customTextEffectsStyle,
  objectEffectsStyle,
  buildPathD,
  cardTextColor,
  cardTextFontStack,
  cardTextStyle,
  cardTextVariables,
  customTextFontStack,
  effectiveCodeSize,
  freeObjectZ,
  frontGradientStops,
  linearGradientCss,
  isHorizontalCodePosition,
  renderCardText,
  resolveCodePosition,
  type CardTemplate
} from '../lib/cardTemplate';
import type { QrCodeRow, Student } from '../lib/types';
import { studentPhotoUrl } from '../lib/school';
import { CardBarcode } from './CardBarcode';
import { FittingText } from './FittingText';

export interface CardPrintItem {
  student: Student;
  qr: QrCodeRow;
  classNameLabel: string;
  /** Kelompok siswa efektif untuk variabel {group} pada teks kartu. */
  groupName?: string;
  groupDescription?: string;
  groupMemberCount?: number;
}

interface StudentCardProps extends CardPrintItem {
  template: CardTemplate;
  schoolName: string;
  logoUrl: string | null;
}

/** Gaya pola latar kartu: ubin CSS/SVG yang diulang di seluruh kartu. */
function cardPatternStyle(pattern: string, color: string): Record<string, string> {
  switch (pattern) {
    case 'dots':
      return {
        backgroundImage: `radial-gradient(circle, ${color} 1.4px, transparent 1.6px)`,
        backgroundSize: '7mm 7mm'
      };
    case 'stripes':
      return { backgroundImage: `repeating-linear-gradient(45deg, ${color} 0 1.8mm, transparent 1.8mm 5mm)` };
    case 'checker':
      return {
        backgroundImage: `repeating-conic-gradient(${color} 0% 25%, transparent 0% 50%)`,
        backgroundSize: '7mm 7mm'
      };
    case 'grid':
      return {
        backgroundImage: `linear-gradient(${color} 1px, transparent 1px), linear-gradient(90deg, ${color} 1px, transparent 1px)`,
        backgroundSize: '8mm 8mm'
      };
    case 'waves': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='56' height='28' viewBox='0 0 56 28'><path d='M0 14 Q 14 2 28 14 T 56 14' fill='none' stroke='${color}' stroke-width='2'/></svg>`;
      return { backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, backgroundSize: '14mm 7mm' };
    }
    case 'diamonds': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'><path d='M24 4 L44 24 L24 44 L4 24 Z' fill='none' stroke='${color}' stroke-width='2'/><circle cx='24' cy='24' r='3' fill='${color}'/></svg>`;
      return { backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, backgroundSize: '12mm 12mm' };
    }
    case 'sparkles': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'><path d='M12 3 L14.5 9.5 L21 12 L14.5 14.5 L12 21 L9.5 14.5 L3 12 L9.5 9.5 Z' fill='${color}'/><path d='M36 29 L37.8 34.2 L43 36 L37.8 37.8 L36 43 L34.2 37.8 L29 36 L34.2 34.2 Z' fill='${color}'/><circle cx='31' cy='9' r='1.8' fill='${color}'/><circle cx='8' cy='39' r='1.5' fill='${color}'/></svg>`;
      return { backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, backgroundSize: '12mm 12mm' };
    }
    case 'rings': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'><circle cx='24' cy='24' r='17' fill='none' stroke='${color}' stroke-width='2'/><circle cx='24' cy='24' r='9' fill='none' stroke='${color}' stroke-width='2'/><circle cx='24' cy='24' r='2.6' fill='${color}'/></svg>`;
      return { backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, backgroundSize: '12mm 12mm' };
    }
    case 'triangles': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'><path d='M24 7 L41 37 L7 37 Z' fill='none' stroke='${color}' stroke-width='2'/><circle cx='24' cy='42' r='1.8' fill='${color}'/></svg>`;
      return { backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, backgroundSize: '12mm 12mm' };
    }
    case 'hexagons': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'><polygon points='24,5 41,14.5 41,33.5 24,43 7,33.5 7,14.5' fill='none' stroke='${color}' stroke-width='2'/><polygon points='24,15 32.5,20 32.5,29 24,34 15.5,29 15.5,20' fill='none' stroke='${color}' stroke-width='1.6'/></svg>`;
      return { backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, backgroundSize: '12mm 12mm' };
    }
    case 'crosses': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'><path d='M22 8 H26 V22 H40 V26 H26 V40 H22 V26 H8 V22 H22 Z' fill='${color}'/><circle cx='6' cy='6' r='1.6' fill='${color}'/><circle cx='42' cy='42' r='1.6' fill='${color}'/></svg>`;
      return { backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, backgroundSize: '12mm 12mm' };
    }
    case 'chevrons': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'><polyline points='6,26 24,10 42,26' fill='none' stroke='${color}' stroke-width='3'/><polyline points='6,42 24,26 42,42' fill='none' stroke='${color}' stroke-width='3'/></svg>`;
      return { backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, backgroundSize: '12mm 12mm' };
    }
    case 'leaves': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'><path d='M8 26 C8 12 18 4 32 4 C32 18 22 28 8 26 Z' fill='${color}'/><path d='M36 60 C36 46 46 38 60 38 C60 52 50 62 36 60 Z' fill='${color}'/></svg>`;
      return { backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, backgroundSize: '16mm 16mm' };
    }
    case 'hearts': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'><path d='M24 40 C10 27 5 19 11 12 C16 6 23 9 24 16 C25 9 32 6 37 12 C43 19 38 27 24 40 Z' fill='${color}'/></svg>`;
      return { backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, backgroundSize: '12mm 12mm' };
    }
    case 'clouds': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='56' height='40' viewBox='0 0 56 40'><path d='M15 32 C7 32 3 24 8 19 C7 11 17 6 24 10 C28 3 39 4 42 11 C49 12 52 20 47 25 C47 30 41 33 35 32 Z' fill='${color}'/></svg>`;
      return { backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, backgroundSize: '15mm 11mm' };
    }
    case 'confetti': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'><rect x='6' y='10' width='11' height='4.5' fill='#f43f5e' transform='rotate(24 11.5 12)'/><circle cx='33' cy='13' r='3.6' fill='#f59e0b'/><path d='M50 8 L58 20 L42 20 Z' fill='#22c55e'/><rect x='44' y='32' width='11' height='4.5' fill='#3b82f6' transform='rotate(-28 49.5 34)'/><circle cx='14' cy='36' r='3.2' fill='#a855f7'/><path d='M8 52 L16 46 L24 52 L32 46' fill='none' stroke='#ec4899' stroke-width='2.6'/><circle cx='50' cy='54' r='3.4' fill='#f97316'/><rect x='28' y='50' width='10' height='4' fill='#06b6d4' transform='rotate(48 33 52)'/></svg>`;
      return { backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, backgroundSize: '16mm 16mm' };
    }
    case 'halftone': {
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'><circle cx='10' cy='10' r='2' fill='${color}'/><circle cx='24' cy='10' r='3.4' fill='${color}'/><circle cx='38' cy='10' r='4.8' fill='${color}'/><circle cx='10' cy='24' r='3.4' fill='${color}'/><circle cx='24' cy='24' r='4.8' fill='${color}'/><circle cx='38' cy='24' r='6.2' fill='${color}'/><circle cx='10' cy='38' r='4.8' fill='${color}'/><circle cx='24' cy='38' r='6.2' fill='${color}'/><circle cx='38' cy='38' r='7.6' fill='${color}'/></svg>`;
      return { backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, backgroundSize: '12mm 12mm' };
    }
    default:
      return {};
  }
}

/** Satu kartu siswa. Semua ukuran memakai mm agar hasil cetak sesuai pengaturan. */
function StudentCardInner({ student, qr, classNameLabel, groupName, groupDescription, groupMemberCount, template, schoolName, logoUrl }: StudentCardProps) {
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
  const photoUrl = studentPhotoUrl(student.photo_path);
  const photoInitials =
    student.full_name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join('') || '?';

  const background =
    template.backgroundStyle === 'gradient'
      ? linearGradientCss(template.backgroundGradientAngle ?? 135, frontGradientStops(template))
      : template.backgroundStyle === 'radial'
        ? radialGradientCss(frontGradientStops(template))
        : template.backgroundColor;

  const showCode = template.showCode;
  const position = showCode ? resolveCodePosition(template) : null;
  const horizontal = !position || isHorizontalCodePosition(position);
  const codeFirst = position === 'left' || position === 'top';

  // Satu perhitungan dipakai untuk pratinjau dan batas slider di UI.
  const layout = showCode ? calculateCodeLayout(template) : null;
  const codeSize = effectiveCodeSize(template);
  const codePaddingPx = layout?.paddingPx ?? 0;
  const codeLabelHeight = layout?.labelHeight ?? 0;
  const fontScale = cardFontScale(template);
  const detailLineHeight = Math.max(10, template.detailFontSize * fontScale * 1.35);

  // QR selalu kotak. Barcode boleh lebih lebar, tetapi tetap dibatasi ruang kartu.
  const codeWidthPx = layout
    ? template.codeType === 'qr'
      ? codeSize + codePaddingPx
      : Math.max(
          40,
          Math.min(
            layout.innerWidth - codePaddingPx - (horizontal ? 40 : 0),
            layout.innerWidth * (horizontal ? 0.6 : 1)
          )
        )
    : 0;
  const codeHeightPx = layout ? codeSize + codePaddingPx + codeLabelHeight : 0;

  const space = calculateTextSpace(
    template,
    horizontal && showCode ? codeWidthPx : 0,
    !horizontal && showCode ? codeHeightPx : 0
  );

  const showGroupLine = template.showGroup && !!groupName?.trim();
  const detailCount = [template.showNis, template.showNisn && !!student.nisn, template.showClass, showGroupLine].filter(
    Boolean
  ).length;
  const nameHeight = template.showName
    ? Math.max(detailLineHeight * 1.4, Math.min(space.middleHeight * 0.5, template.nameFontSize * fontScale * 2.6))
    : 0;
  const detailHeight = detailCount
    ? Math.max(9, Math.min(detailLineHeight, (space.middleHeight - nameHeight) / detailCount))
    : 0;
  const extraItems = [
    template.showExtra1 && template.extraText1.trim() ? { text: template.extraText1, font: 'extra1' as const } : null,
    template.showExtra2 && template.extraText2.trim() ? { text: template.extraText2, font: 'extra2' as const } : null,
    template.showExtra3 && template.extraText3.trim() ? { text: template.extraText3, font: 'extra3' as const } : null
  ].filter((item): item is { text: string; font: 'extra1' | 'extra2' | 'extra3' } => item !== null);
  const extraLineHeight = extraItems.length ? space.extraHeight / extraItems.length : 0;

  type TextElement = Parameters<typeof cardTextFontStack>[1];
  const font = (element: TextElement) => cardTextFontStack(template, element);
  const textColor = (element: TextElement) => cardTextColor(template, element);
  const styleOf = (element: TextElement) => cardTextStyle(template, element);
  const barcodeValue = student.nis || student.nisn || qr.payload;

  const codeBlock = showCode && layout ? (
    <div
      data-obj="code"
      style={{
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: horizontal ? undefined : 'center',
        width: `${codeWidthPx}px`,
        maxWidth: `${codeWidthPx}px`,
        textAlign: 'center'
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          maxWidth: '100%',
          padding: `${codePaddingPx / 2}px`,
          background: template.qrBackgroundColor,
          borderRadius: '1.5mm'
        }}
      >
        {template.codeType === 'qr' ? (
          <div style={{ position: 'relative', display: 'inline-flex' }}>
            <QRCodeSVG
              value={qr.payload}
              size={codeSize}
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
        ) : (
          <CardBarcode
            value={barcodeValue}
            maxWidth={Math.max(30, codeWidthPx - codePaddingPx)}
            maxHeight={Math.max(20, codeSize)}
            color={template.qrColor}
            background={template.qrBackgroundColor}
            format={template.barcodeFormat ?? 'CODE128'}
          />
        )}
      </div>
      {template.showQrLabel && (() => { const s = styleOf('codeLabel'); return (
        <FittingText
          text={renderCardText(template.qrLabelText, variables)}
          dataObj="codeLabel" wrap={false}
          boxWidthMm={s.widthMm} boxHeightMm={s.heightMm}
          baseSize={Math.max(7 * fontScale, (template.detailFontSize - 1) * fontScale)}
          fontFamily={font('codeLabel')}
          color={textColor('codeLabel')}
          maxHeight={codeLabelHeight}
          textAlign={s.align}
          rotation={s.rotation}
          offsetXmm={s.offsetX}
          offsetYmm={s.offsetY}
          sizeOverride={s.fontSize > 0 ? s.fontSize * fontScale : s.fontSize}
              lineHeight={s.lineHeight} textTransform={s.uppercase ? 'uppercase' : undefined} textDecoration={s.underline ? 'underline' : undefined} letterSpacing={s.letterSpacing ? `${s.letterSpacing}em` : undefined}
          fontWeight={s.bold ? 700 : undefined}
          italic={s.italic}
        />
      ); })()}
    </div>
  ) : null;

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
      {template.backgroundStyle === 'image' && template.backgroundImageDataUrl && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url("${template.backgroundImageDataUrl}")`,
            backgroundSize:
              template.backgroundImageFit === 'stretch'
                ? '100% 100%'
                : template.backgroundImageFit === 'contain'
                  ? 'contain'
                  : 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            opacity: template.backgroundImageOpacity,
            pointerEvents: 'none'
          }}
        />
      )}
      {template.backgroundPattern && template.backgroundPattern !== 'none' && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            opacity: template.backgroundPatternOpacity ?? 0.16,
            ...cardPatternStyle(template.backgroundPattern, template.backgroundPatternColor ?? '#ffffff')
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
          padding: `${Math.min(4, heightMm / 12)}mm ${Math.min(4, widthMm / 20)}mm`,
          display: 'flex',
          flexDirection: 'column',
          gap: `${space.gapPx}px`,
          color: template.textColor
        }}
      >
        {(template.showLogo || template.showSchoolName) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '2mm', height: `${space.headerHeight}px` }}>
            {template.showLogo && logoUrl && (
              <img
                data-obj="logo"
                src={logoUrl}
                alt=""
                style={{
                  width: `${template.logoWidthMm ?? 6}mm`,
                  height: `${template.logoWidthMm ?? 6}mm`,
                  objectFit: 'contain',
                  flexShrink: 0,
                  transform: `translate(${template.logoOffsetXmm ?? 0}mm, ${template.logoOffsetYmm ?? 0}mm) rotate(${template.logoRotation ?? 0}deg)`
                }}
              />
            )}
            {template.showSchoolName && (() => { const s = styleOf('schoolName'); return (
              <FittingText
                text={renderCardText(template.schoolNameText, variables)}
                dataObj="schoolName" wrap={false}
                boxWidthMm={s.widthMm} boxHeightMm={s.heightMm}
                baseSize={template.detailFontSize * fontScale}
                fontFamily={font('schoolName')}
                color={textColor('schoolName')}
                fontWeight={s.bold ? 700 : 600}
                italic={s.italic}
                maxHeight={space.headerHeight}
                textAlign={s.align}
                rotation={s.rotation}
                offsetXmm={s.offsetX}
                offsetYmm={s.offsetY}
                sizeOverride={s.fontSize > 0 ? s.fontSize * fontScale : s.fontSize}
              lineHeight={s.lineHeight} textTransform={s.uppercase ? 'uppercase' : undefined} textDecoration={s.underline ? 'underline' : undefined} letterSpacing={s.letterSpacing ? `${s.letterSpacing}em` : undefined}
              />
            ); })()}
          </div>
        )}

        {template.showTitle && (() => { const s = styleOf('title'); return (
          <FittingText
            text={renderCardText(template.titleText, variables)}
            dataObj="title"
            boxWidthMm={s.widthMm} boxHeightMm={s.heightMm}
            baseSize={template.titleFontSize * fontScale}
            fontFamily={font('title')}
            color={textColor('title')}
            fontWeight={s.bold ? 800 : 400}
            italic={s.italic}
            maxHeight={space.titleHeight}
            textAlign={s.align}
            rotation={s.rotation}
            offsetXmm={s.offsetX}
            offsetYmm={s.offsetY}
            sizeOverride={s.fontSize > 0 ? s.fontSize * fontScale : s.fontSize}
              lineHeight={s.lineHeight} textTransform={s.uppercase ? 'uppercase' : undefined} textDecoration={s.underline ? 'underline' : undefined} letterSpacing={s.letterSpacing ? `${s.letterSpacing}em` : undefined}
          />
        ); })()}

        <div
          style={{
            display: 'flex',
            flexDirection: horizontal ? 'row' : 'column',
            alignItems: horizontal ? 'center' : 'stretch',
            gap: `${space.gapPx}px`,
            height: `${space.middleHeight}px`,
            minHeight: 0
          }}
        >
          {codeFirst && codeBlock}

          <div
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: 0,
              width: horizontal ? `${space.textWidth}px` : '100%'
            }}
          >
            {template.showName && (() => { const s = styleOf('name'); return (
              <FittingText
                text={student.full_name}
                dataObj="name" wrap={false}
                boxWidthMm={s.widthMm} boxHeightMm={s.heightMm}
                baseSize={template.nameFontSize * fontScale}
                fontFamily={font('name')}
                color={textColor('name')}
                fontWeight={s.bold ? 700 : 400}
                italic={s.italic}
                maxHeight={nameHeight}
                textAlign={s.align}
                rotation={s.rotation}
                offsetXmm={s.offsetX}
                offsetYmm={s.offsetY}
                sizeOverride={s.fontSize > 0 ? s.fontSize * fontScale : s.fontSize}
              lineHeight={s.lineHeight} textTransform={s.uppercase ? 'uppercase' : undefined} textDecoration={s.underline ? 'underline' : undefined} letterSpacing={s.letterSpacing ? `${s.letterSpacing}em` : undefined}
              />
            ); })()}
            {template.showNis && student.nis && (() => { const s = styleOf('nis'); return (
              <FittingText
                text={`NIS: ${student.nis}`}
                dataObj="nis" wrap={false}
                boxWidthMm={s.widthMm} boxHeightMm={s.heightMm}
                baseSize={template.detailFontSize * fontScale}
                fontFamily={font('nis')}
                color={textColor('nis')}
                maxHeight={detailHeight}
                textAlign={s.align}
                rotation={s.rotation}
                offsetXmm={s.offsetX}
                offsetYmm={s.offsetY}
                sizeOverride={s.fontSize > 0 ? s.fontSize * fontScale : s.fontSize}
              lineHeight={s.lineHeight} textTransform={s.uppercase ? 'uppercase' : undefined} textDecoration={s.underline ? 'underline' : undefined} letterSpacing={s.letterSpacing ? `${s.letterSpacing}em` : undefined}
                fontWeight={s.bold ? 700 : undefined}
                italic={s.italic}
              />
            ); })()}
            {template.showNisn && student.nisn && (() => { const s = styleOf('nisn'); return (
              <FittingText
                text={`NISN: ${student.nisn}`}
                dataObj="nisn" wrap={false}
                boxWidthMm={s.widthMm} boxHeightMm={s.heightMm}
                baseSize={template.detailFontSize * fontScale}
                fontFamily={font('nisn')}
                color={textColor('nisn')}
                maxHeight={detailHeight}
                textAlign={s.align}
                rotation={s.rotation}
                offsetXmm={s.offsetX}
                offsetYmm={s.offsetY}
                sizeOverride={s.fontSize > 0 ? s.fontSize * fontScale : s.fontSize}
              lineHeight={s.lineHeight} textTransform={s.uppercase ? 'uppercase' : undefined} textDecoration={s.underline ? 'underline' : undefined} letterSpacing={s.letterSpacing ? `${s.letterSpacing}em` : undefined}
                fontWeight={s.bold ? 700 : undefined}
                italic={s.italic}
              />
            ); })()}
            {template.showClass && (() => { const s = styleOf('className'); return (
              <FittingText
                text={classNameLabel}
                dataObj="className" wrap={false}
                boxWidthMm={s.widthMm} boxHeightMm={s.heightMm}
                baseSize={template.detailFontSize * fontScale}
                fontFamily={font('className')}
                color={textColor('className')}
                fontWeight={s.bold ? 700 : 600}
                italic={s.italic}
                maxHeight={detailHeight}
                textAlign={s.align}
                rotation={s.rotation}
                offsetXmm={s.offsetX}
                offsetYmm={s.offsetY}
                sizeOverride={s.fontSize > 0 ? s.fontSize * fontScale : s.fontSize}
              lineHeight={s.lineHeight} textTransform={s.uppercase ? 'uppercase' : undefined} textDecoration={s.underline ? 'underline' : undefined} letterSpacing={s.letterSpacing ? `${s.letterSpacing}em` : undefined}
              />
            ); })()}
            {showGroupLine && (() => { const s = styleOf('group'); return (
              <FittingText
                text={`Kelompok: ${groupName}`}
                dataObj="group" wrap={false}
                boxWidthMm={s.widthMm} boxHeightMm={s.heightMm}
                baseSize={template.detailFontSize * fontScale}
                fontFamily={font('group')}
                color={textColor('group')}
                fontWeight={s.bold ? 700 : 600}
                italic={s.italic}
                maxHeight={detailHeight}
                textAlign={s.align}
                rotation={s.rotation}
                offsetXmm={s.offsetX}
                offsetYmm={s.offsetY}
                sizeOverride={s.fontSize > 0 ? s.fontSize * fontScale : s.fontSize}
                lineHeight={s.lineHeight} textTransform={s.uppercase ? 'uppercase' : undefined} textDecoration={s.underline ? 'underline' : undefined} letterSpacing={s.letterSpacing ? `${s.letterSpacing}em` : undefined}
              />
            ); })()}
          </div>

          {!codeFirst && codeBlock}
        </div>

        {template.showPayload && (() => { const s = styleOf('payload'); return (
          <FittingText
            text={qr.payload}
            dataObj="payload"
            boxWidthMm={s.widthMm} boxHeightMm={s.heightMm}
            baseSize={Math.max(6 * fontScale, (template.detailFontSize - 3) * fontScale)}
            fontFamily={font('payload')}
            color={textColor('payload')}
            maxHeight={space.payloadHeight}
            minSize={5}
            textAlign={s.align}
            rotation={s.rotation}
            offsetXmm={s.offsetX}
            offsetYmm={s.offsetY}
            sizeOverride={s.fontSize > 0 ? s.fontSize * fontScale : s.fontSize}
              lineHeight={s.lineHeight} textTransform={s.uppercase ? 'uppercase' : undefined} textDecoration={s.underline ? 'underline' : undefined} letterSpacing={s.letterSpacing ? `${s.letterSpacing}em` : undefined}
            fontWeight={s.bold ? 700 : undefined}
            italic={s.italic}
          />
        ); })()}

        {template.footerText.trim() && (() => { const s = styleOf('footer'); return (
          <FittingText
            text={renderCardText(template.footerText, variables)}
            dataObj="footer"
            boxWidthMm={s.widthMm} boxHeightMm={s.heightMm}
            baseSize={Math.max(7 * fontScale, (template.detailFontSize - 1) * fontScale)}
            fontFamily={font('footer')}
            color={textColor('footer')}
            maxHeight={space.footerHeight}
            minSize={5}
            textAlign={s.align}
            rotation={s.rotation}
            offsetXmm={s.offsetX}
            offsetYmm={s.offsetY}
            sizeOverride={s.fontSize > 0 ? s.fontSize * fontScale : s.fontSize}
              lineHeight={s.lineHeight} textTransform={s.uppercase ? 'uppercase' : undefined} textDecoration={s.underline ? 'underline' : undefined} letterSpacing={s.letterSpacing ? `${s.letterSpacing}em` : undefined}
            fontWeight={s.bold ? 700 : undefined}
            italic={s.italic}
          />
        ); })()}

        {extraItems.map((item) => { const s = styleOf(item.font); return (
          <FittingText
            key={item.font}
            dataObj={item.font}
            boxWidthMm={s.widthMm} boxHeightMm={s.heightMm}
            text={renderCardText(item.text, variables)}
            baseSize={template.detailFontSize * fontScale}
            fontFamily={font(item.font)}
            color={textColor(item.font)}
            maxHeight={extraLineHeight}
            minSize={5}
            textAlign={s.align}
            rotation={s.rotation}
            offsetXmm={s.offsetX}
            offsetYmm={s.offsetY}
            sizeOverride={s.fontSize > 0 ? s.fontSize * fontScale : s.fontSize}
              lineHeight={s.lineHeight} textTransform={s.uppercase ? 'uppercase' : undefined} textDecoration={s.underline ? 'underline' : undefined} letterSpacing={s.letterSpacing ? `${s.letterSpacing}em` : undefined}
            fontWeight={s.bold ? 700 : undefined}
            italic={s.italic}
          />
        ); })}
      </div>

      {/* Pas foto — diposisikan manual dari tepi kanan atas, rasio 3:4 */}
      {template.showPhoto && (
        <div
          data-obj="photo"
          style={{
            position: 'absolute',
            transform: `rotate(${template.photoRotation}deg)${template.photoFlipX || template.photoFlipY ? ` scale(${template.photoFlipX ? -1 : 1}, ${template.photoFlipY ? -1 : 1})` : ''}`,
            top: `${template.photoOffsetYmm}mm`,
            right: `${template.photoOffsetXmm}mm`,
            width: `${template.photoWidthMm}mm`,
            height: `${(template.photoWidthMm * 4) / 3}mm`,
            ...(template.photoShape === 'hexagon'
              ? { clipPath: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)' }
              : template.photoShape === 'diamond'
                ? { clipPath: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)' }
                : {
                    borderRadius:
                      template.photoShape === 'circle'
                        ? '50%'
                        : template.photoShape === 'arch'
                          ? '50% 50% 8% 8%'
                          : template.photoShape === 'rounded'
                            ? '12%'
                            : '0'
                  }),
            overflow: 'hidden',
            border: template.photoBorder ? `0.6mm solid ${template.accentColor}` : 'none',
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(160deg, #dbe7fd, #5cc8f2)',
            mixBlendMode: template.photoBlendMode && template.photoBlendMode !== 'normal' ? template.photoBlendMode : undefined,
            zIndex: 40
          }}
        >
          {photoUrl ? (
            <img
              src={photoUrl}
              alt=""
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: `${template.photoCropX}% ${template.photoCropY}%`,
                filter: cardPhotoFilter(template),
                opacity: template.photoOpacity
              }}
            />
          ) : (
            <span
              style={{
                fontFamily: cardFontStack(template),
                fontWeight: 700,
                color: template.accentColor,
                fontSize: `${Math.max(8, template.photoWidthMm * 0.55) * fontScale}px`
              }}
            >
              {photoInitials}
            </span>
          )}
        </div>
      )}

      {/* Bentuk bebas (persegi, lingkaran, garis, panah) — diposisikan manual */}
      {(template.shapes ?? [])
        .filter((shape) => shape.visible)
        .map((shape) => (
          <div
            key={shape.id}
            data-obj={`shape:${shape.id}`}
            style={{
              position: 'absolute',
              left: `${shape.x}mm`,
              top: `${shape.y}mm`,
              width: `${shape.widthMm}mm`,
              height: `${shape.heightMm}mm`,
              transform: `rotate(${shape.rotation}deg)${shape.flipX || shape.flipY ? ` scale(${shape.flipX ? -1 : 1}, ${shape.flipY ? -1 : 1})` : ''}`,
              opacity: shape.opacity,
              zIndex: freeObjectZ(shape.z, 30),
              ...objectEffectsStyle(shape),
              pointerEvents: 'none'
            }}
          >
            {shape.type === 'line' || shape.type === 'arrow' ? (
              <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                <line
                  x1="0"
                  y1="50"
                  x2="92"
                  y2="50"
                  stroke={shape.stroke}
                  strokeWidth={Math.max(1, shape.strokeWidth)}
                  vectorEffect="non-scaling-stroke"
                />
                {shape.type === 'arrow' && <polygon points="92,28 100,50 92,72" fill={shape.stroke} />}
              </svg>
            ) : shape.type === 'triangle' ||
              shape.type === 'diamond' ||
              shape.type === 'hexagon' ||
              shape.type === 'octagon' ||
              shape.type === 'polygon' ||
              shape.type === 'burst' ||
              shape.type === 'star' ? (
              <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                <polygon
                  points={shapePoints(shape.type, shape.sides)}
                  fill={shape.fill}
                  stroke={shape.strokeWidth > 0 ? shape.stroke : 'none'}
                  strokeWidth={Math.max(0.5, shape.strokeWidth)}
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            ) : shape.type === 'cube' || shape.type === 'pyramid' || shape.type === 'sphere' ? (
              <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                {shape.type === 'cube' && (
                  <>
                    <polygon points='50,6 90,29 50,52 10,29' fill={shadeColor(shape.fill, 34)} stroke={shape.strokeWidth > 0 ? shape.stroke : 'none'} strokeWidth={Math.max(0.5, shape.strokeWidth)} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                    <polygon points='10,29 50,52 50,94 10,71' fill={shape.fill} stroke={shape.strokeWidth > 0 ? shape.stroke : 'none'} strokeWidth={Math.max(0.5, shape.strokeWidth)} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                    <polygon points='50,52 90,29 90,71 50,94' fill={shadeColor(shape.fill, -24)} stroke={shape.strokeWidth > 0 ? shape.stroke : 'none'} strokeWidth={Math.max(0.5, shape.strokeWidth)} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                  </>
                )}
                {shape.type === 'pyramid' && (
                  <>
                    <polygon points='50,6 6,92 50,92' fill={shadeColor(shape.fill, -14)} stroke={shape.strokeWidth > 0 ? shape.stroke : 'none'} strokeWidth={Math.max(0.5, shape.strokeWidth)} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                    <polygon points='50,6 50,92 94,92' fill={shadeColor(shape.fill, 20)} stroke={shape.strokeWidth > 0 ? shape.stroke : 'none'} strokeWidth={Math.max(0.5, shape.strokeWidth)} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                  </>
                )}
                {shape.type === 'sphere' && (
                  <>
                    <defs>
                      <radialGradient id={`sphere-${shape.id}-${qr.id}`.replace(/[^a-zA-Z0-9_-]/g, '')} cx="35%" cy="30%" r="78%">
                        <stop offset="0%" stopColor={shadeColor(shape.fill, 58)} />
                        <stop offset="42%" stopColor={shadeColor(shape.fill, 14)} />
                        <stop offset="76%" stopColor={shape.fill} />
                        <stop offset="100%" stopColor={shadeColor(shape.fill, -34)} />
                      </radialGradient>
                    </defs>
                    <circle cx="50" cy="50" r="47" fill={`url(#${`sphere-${shape.id}-${qr.id}`.replace(/[^a-zA-Z0-9_-]/g, '')})`} stroke={shape.strokeWidth > 0 ? shape.stroke : 'none'} strokeWidth={Math.max(0.5, shape.strokeWidth)} vectorEffect="non-scaling-stroke" />
                  </>
                )}
              </svg>
            ) : SHAPE_PATHS[shape.type] ? (
              <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                <path
                  d={SHAPE_PATHS[shape.type]}
                  fill={shape.fill}
                  stroke={shape.strokeWidth > 0 ? shape.stroke : 'none'}
                  strokeWidth={Math.max(0.5, shape.strokeWidth)}
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  background: shape.fill,
                  border: `${shape.strokeWidth}px solid ${shape.stroke}`,
                  borderRadius: shape.type === 'circle' || shape.type === 'ellipse' ? '50%' : '2mm',
                  boxSizing: 'border-box'
                }}
              />
            )}
          </div>
        ))}

      {/* Objek gambar — diposisikan manual */}
      {(template.images ?? [])
        .filter((image) => image.visible)
        .map((image) => (
          <div
            key={image.id}
            data-obj={`image:${image.id}`}
            style={{
              position: 'absolute',
              left: `${image.x}mm`,
              top: `${image.y}mm`,
              width: `${image.widthMm}mm`,
              height: `${image.heightMm}mm`,
              transform: `rotate(${image.rotation}deg)${image.flipX || image.flipY ? ` scale(${image.flipX ? -1 : 1}, ${image.flipY ? -1 : 1})` : ''}`,
              opacity: image.opacity,
              border: image.border ? `0.5mm solid ${template.accentColor}` : 'none',
              boxSizing: 'border-box',
              overflow: 'hidden',
              zIndex: freeObjectZ(image.z, 30),
              ...objectEffectsStyle(image),
              pointerEvents: 'none'
            }}
          >
            <img
              src={image.assetId ? ((template.linkedAssets ?? []).find((a) => a.id === image.assetId)?.dataUrl ?? image.dataUrl) : image.dataUrl}
              alt=""
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: `${image.cropX}% ${image.cropY}%`,
                filter: cardImageFilter(image),
                ...(image.maskEnabled && image.maskDataUrl
                  ? {
                      WebkitMaskImage: `url(${image.maskDataUrl})`,
                      maskImage: `url(${image.maskDataUrl})`,
                      WebkitMaskSize: 'cover',
                      maskSize: 'cover',
                      WebkitMaskPosition: `${image.cropX}% ${image.cropY}%`,
                      maskPosition: `${image.cropX}% ${image.cropY}%`,
                      WebkitMaskRepeat: 'no-repeat',
                      maskRepeat: 'no-repeat'
                    }
                  : {})
              }}
            />
          </div>
        ))}

      {/* Goresan bebas (brush) */}
      {(template.strokes ?? [])
        .filter((stroke) => stroke.visible)
        .map((stroke) => (
          <svg
            key={stroke.id}
            aria-hidden
            className="absolute inset-0 h-full w-full"
            viewBox={`0 0 ${widthMm} ${heightMm}`}
            preserveAspectRatio="none"
            style={{ opacity: stroke.opacity, zIndex: freeObjectZ(stroke.z, 60), pointerEvents: 'none' }}
          >
            <polyline
              points={stroke.points.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke={stroke.color}
              strokeWidth={stroke.widthMm}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ))}

      {/* Jalur pena (path) — diposisikan manual */}
      {(template.paths ?? [])
        .filter((path) => path.visible && path.points.length >= 2)
        .map((path) => (
          <svg
            key={path.id}
            data-obj={`path:${path.id}`}
            className="absolute inset-0 h-full w-full"
            viewBox={`0 0 ${widthMm} ${heightMm}`}
            preserveAspectRatio="none"
            style={{ opacity: path.opacity, zIndex: freeObjectZ(path.z, 60), pointerEvents: 'none', ...objectEffectsStyle(path) }}
          >
            <path
              d={buildPathD(path)}
              fill={path.closed ? path.fill : 'none'}
              stroke={path.stroke}
              strokeWidth={path.strokeWidth}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
        ))}
      {/* Teks bebas (kustom) — diposisikan manual */}
      {(template.customTexts ?? []).filter((ct) => ct.visible && ct.text.trim()).map((ct) => (
        <div
          key={ct.id}
          data-obj={`custom:${ct.id}`}
          style={{
            position: 'absolute',
            left: `${ct.x}mm`,
            top: `${ct.y}mm`,
            color: ct.color,
            fontFamily: customTextFontStack(ct),
            fontSize: `${ct.fontSize * fontScale}px`,
            fontWeight: ct.bold ? 700 : 400,
            fontStyle: ct.italic ? 'italic' : 'normal',
            textAlign: ct.align,
            transform: `rotate(${ct.rotation}deg)${ct.flipX || ct.flipY ? ` scale(${ct.flipX ? -1 : 1}, ${ct.flipY ? -1 : 1})` : ''}`,
            transformOrigin: 'top left',
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
            wordBreak: 'break-word',
            lineHeight: 1.2,
            boxSizing: 'border-box',
            width: (ct.widthMm ?? 0) > 0 ? `${ct.widthMm}mm` : undefined,
            height: (ct.heightMm ?? 0) > 0 ? `${ct.heightMm}mm` : undefined,
            overflow: (ct.heightMm ?? 0) > 0 ? 'hidden' : undefined,
            maxWidth: `${Math.max(5, widthMm - ct.x - 2)}mm`,
            pointerEvents: 'none',
            zIndex: freeObjectZ(ct.z, 50),
            ...customTextEffectsStyle(ct)
          }}
        >
          {ct.bgColor ? (
            <span style={{ backgroundColor: ct.bgColor, padding: '0.08em 0.18em', borderRadius: '0.15em' }}>
              {renderCardText(ct.text, variables)}
            </span>
          ) : (
            renderCardText(ct.text, variables)
          )}
        </div>
      ))}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <filter id="ep-posterize">
            <feComponentTransfer>
              <feFuncR type="discrete" tableValues="0 0.33 0.66 1" />
              <feFuncG type="discrete" tableValues="0 0.33 0.66 1" />
              <feFuncB type="discrete" tableValues="0 0.33 0.66 1" />
            </feComponentTransfer>
          </filter>
          <filter id="ep-threshold">
            <feColorMatrix
              type="matrix"
              values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0"
            />
            <feComponentTransfer>
              <feFuncR type="discrete" tableValues="0 1" />
              <feFuncG type="discrete" tableValues="0 1" />
              <feFuncB type="discrete" tableValues="0 1" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>
    </div>
  );
}

export const StudentCard = memo(StudentCardInner);
