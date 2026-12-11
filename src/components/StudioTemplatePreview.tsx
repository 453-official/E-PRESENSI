import { QRCodeSVG } from 'qrcode.react';
import { BookOpen, GraduationCap, ShieldCheck, Sparkles, Star, type LucideIcon } from 'lucide-react';
import { CARD_FONTS } from '../lib/cardTemplate';
import {
  studioTheme,
  type DesignTheme,
  type StudioData,
  type StudioTemplateSpec
} from '../lib/designStudio';

export interface StudioOverrides {
  backgroundMode?: 'theme' | 'white' | 'transparent';
  textAlign?: 'left' | 'center' | 'right';
  icon?: string | null;
}

const STUDIO_ICONS: Record<string, LucideIcon> = {
  star: Star,
  book: BookOpen,
  cap: GraduationCap,
  shield: ShieldCheck,
  sparkles: Sparkles
};

interface StudioTemplatePreviewProps {
  spec: StudioTemplateSpec;
  data: StudioData;
  theme?: DesignTheme;
  overrides?: StudioOverrides;
}

/** Render satu template studio pada ukuran fisik aslinya (mm), berbasis CSS murni. */
export function StudioTemplatePreview(props: StudioTemplatePreviewProps) {
  const Icon = props.overrides?.icon ? STUDIO_ICONS[props.overrides.icon] : null;
  return (
    <div style={{ position: 'relative', width: 'fit-content' }}>
      <StudioTemplateInner {...props} />
      {Icon && (
        <Icon
          aria-hidden
          className="pointer-events-none absolute top-[4%] right-[5%] h-[10%] w-auto"
          style={{ color: studioTheme(props.spec).accent }}
        />
      )}
    </div>
  );
}

function StudioTemplateInner({ spec, data, theme: themeProp, overrides }: StudioTemplatePreviewProps) {
  const theme = themeProp ?? studioTheme(spec);
  const W = spec.widthMm;
  const H = spec.heightMm;
  const hPx = H * 3.7795;
  const isGradient = spec.layout === 'modern' || theme.id === 'glassmorphism' || theme.id === 'gradientModern' || theme.id === 'contemporaryCreative';
  const themedBackground =
    theme.id === 'glassmorphism'
      ? `radial-gradient(circle at 85% 12%, rgba(255,255,255,0.35), transparent 42%), radial-gradient(circle at 8% 90%, rgba(92,200,242,0.45), transparent 45%), linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`
      : theme.id === 'islamicModern'
        ? `repeating-conic-gradient(from 45deg, transparent 0deg 18deg, rgba(212,175,55,0.08) 18deg 19deg), ${theme.background}`
        : theme.id === 'futuristicDigital'
          ? `repeating-linear-gradient(0deg, transparent 0px, transparent 3px, rgba(92,200,242,0.05) 3px, rgba(92,200,242,0.05) 4px), linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`
          : isGradient
            ? `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`
            : theme.background;
  const background =
    overrides?.backgroundMode === 'white'
      ? '#ffffff'
      : overrides?.backgroundMode === 'transparent'
        ? 'transparent'
        : themedBackground;
  const lightText = isGradient || theme.id === 'luxuryGold' || theme.id === 'futuristicDigital';
  const ink = lightText && spec.layout !== 'modern' ? theme.text : theme.text;
  const muted = lightText && spec.layout !== 'modern' ? theme.muted : theme.muted;

  const rootStyle: React.CSSProperties = {
    width: `${W}mm`,
    height: `${H}mm`,
    boxSizing: 'border-box',
    position: 'relative',
    overflow: 'hidden',
    background,
    color: ink,
    fontFamily: CARD_FONTS[theme.font].stack,
    borderRadius: `${theme.radius}px`,
    border: `0.4mm solid ${theme.border}`,
    textAlign: overrides?.textAlign,
    boxShadow: theme.id === 'luxuryGold' ? `inset 0 0 0 1.2mm ${theme.accent}` : undefined,
    backgroundImage:
      overrides?.backgroundMode === 'transparent'
        ? 'repeating-conic-gradient(#e2e8f0 0% 25%, #ffffff 0% 50%)'
        : undefined,
    backgroundSize: overrides?.backgroundMode === 'transparent' ? '6mm 6mm' : undefined
  };

  const qrSize = Math.round(Math.min(W, H) * 3.7795 * 0.34);
  const qr =
    data.qrValue.trim() !== '' ? (
      <span
        style={{
          display: 'inline-flex',
          background: '#ffffff',
          padding: '1.2mm',
          borderRadius: '1.5mm',
          lineHeight: 0,
          flexShrink: 0
        }}
      >
        <QRCodeSVG value={data.qrValue} size={qrSize} level="M" bgColor="#ffffff" fgColor="#0a1533" />
      </span>
    ) : null;

  const photo =
    data.photoUrl !== null ? (
      <img
        src={data.photoUrl}
        alt=""
        style={{
          width: `${Math.min(W, H) * 0.62}mm`,
          height: `${Math.min(W, H) * 0.62}mm`,
          objectFit: 'cover',
          borderRadius: '50%',
          border: `0.5mm solid ${theme.accent}`,
          background: '#dbe7fd'
        }}
      />
    ) : null;

  const idChip = (
    <span
      style={{
        fontFamily: "'Roboto Mono', monospace",
        fontSize: hPx * 0.052,
        background: lightText ? 'rgba(255,255,255,0.14)' : theme.background === '#ffffff' ? '#eef3fe' : 'rgba(255,255,255,0.12)',
        color: lightText ? '#ffffff' : theme.primary,
        border: `0.3mm solid ${theme.border}`,
        borderRadius: '999px',
        padding: '0.8mm 2.5mm',
        whiteSpace: 'nowrap'
      }}
    >
      {data.idLabel}: {data.idNumber}
    </span>
  );

  if (spec.layout === 'label') {
    return (
      <div style={rootStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '3mm', height: '100%', padding: '3mm 4mm', boxSizing: 'border-box' }}>
          <span style={{ width: '1.6mm', alignSelf: 'stretch', borderRadius: '1mm', background: theme.accent, flexShrink: 0 }} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: hPx * 0.17, fontWeight: 700, lineHeight: 1.15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {data.name}
            </div>
            {(data.subInfo || data.org) && (
              <div style={{ fontSize: hPx * 0.105, color: muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {data.subInfo || data.org}
              </div>
            )}
          </div>
          {qr}
        </div>
      </div>
    );
  }

  if (spec.layout === 'minimal') {
    return (
      <div style={rootStyle}>
        <div style={{ display: 'flex', height: '100%', flexDirection: 'column', padding: '5mm 6mm', boxSizing: 'border-box' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '3mm' }}>
            <span style={{ fontSize: hPx * 0.05, letterSpacing: '0.14em', textTransform: 'uppercase', color: muted, fontWeight: 600 }}>
              {data.org}
            </span>
            {data.validUntil && (
              <span style={{ fontSize: hPx * 0.048, color: muted }}>Berlaku s.d. {data.validUntil}</span>
            )}
          </div>
          <div style={{ marginTop: '4mm', display: 'flex', alignItems: 'flex-start', gap: '4mm' }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: hPx * 0.055, letterSpacing: '0.1em', textTransform: 'uppercase', color: theme.accent, fontWeight: 700 }}>
                {data.title}
              </div>
              <div style={{ fontSize: hPx * 0.105, fontWeight: 700, lineHeight: 1.15, marginTop: '1mm' }}>{data.name}</div>
              {data.subInfo && <div style={{ fontSize: hPx * 0.062, color: muted, marginTop: '1mm' }}>{data.subInfo}</div>}
            </div>
            {photo}
          </div>
          <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '3mm' }}>
            {idChip}
            {qr}
          </div>
        </div>
      </div>
    );
  }

  if (spec.layout === 'band') {
    return (
      <div style={rootStyle}>
        <div
          style={{
            height: '27%',
            background: `linear-gradient(90deg, ${theme.primary}, ${theme.secondary})`,
            color: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '0 6mm',
            boxSizing: 'border-box'
          }}
        >
          <div style={{ fontSize: hPx * 0.068, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', lineHeight: 1.15 }}>
            {data.org}
          </div>
          <div style={{ fontSize: hPx * 0.052, opacity: 0.85, letterSpacing: '0.12em', textTransform: 'uppercase' }}>{data.title}</div>
        </div>
        <div style={{ display: 'flex', height: '73%', alignItems: 'center', gap: '4mm', padding: '4mm 6mm', boxSizing: 'border-box' }}>
          {photo}
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: hPx * 0.115, fontWeight: 700, lineHeight: 1.15 }}>{data.name}</div>
            {data.subInfo && <div style={{ fontSize: hPx * 0.065, color: muted, marginTop: '1mm' }}>{data.subInfo}</div>}
            <div style={{ marginTop: '3mm' }}>{idChip}</div>
          </div>
          {qr}
        </div>
      </div>
    );
  }

  if (spec.layout === 'split') {
    return (
      <div style={{ ...rootStyle, display: 'flex' }}>
        <div
          style={{
            width: '33%',
            background: `linear-gradient(180deg, ${theme.primary}, ${theme.secondary})`,
            color: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '3mm',
            padding: '4mm 2mm',
            boxSizing: 'border-box',
            textAlign: 'center'
          }}
        >
          {photo ?? (
            <span
              style={{
                display: 'flex',
                width: `${Math.min(W, H) * 0.5}mm`,
                height: `${Math.min(W, H) * 0.5}mm`,
                borderRadius: '50%',
                background: theme.accent,
                color: '#ffffff',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: hPx * 0.09,
                fontWeight: 700
              }}
            >
              {data.name.trim().charAt(0).toUpperCase() || '?'}
            </span>
          )}
          <span style={{ fontSize: hPx * 0.048, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', lineHeight: 1.3 }}>
            {data.org}
          </span>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '5mm 6mm', boxSizing: 'border-box', minWidth: 0 }}>
          <div style={{ fontSize: hPx * 0.055, letterSpacing: '0.12em', textTransform: 'uppercase', color: theme.accent, fontWeight: 700 }}>
            {data.title}
          </div>
          <div style={{ fontSize: hPx * 0.105, fontWeight: 700, lineHeight: 1.2, marginTop: '2mm' }}>{data.name}</div>
          {data.subInfo && <div style={{ fontSize: hPx * 0.062, color: muted, marginTop: '1mm' }}>{data.subInfo}</div>}
          <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '3mm' }}>
            {idChip}
            {qr}
          </div>
        </div>
      </div>
    );
  }

  if (spec.layout === 'centered' || spec.layout === 'classic') {
    const classic = spec.layout === 'classic';
    return (
      <div style={rootStyle}>
        <div
          aria-hidden
          style={{ position: 'absolute', inset: '3mm', border: `0.5mm solid ${theme.border}`, pointerEvents: 'none' }}
        />
        {classic && (
          <div
            aria-hidden
            style={{ position: 'absolute', inset: '4.6mm', border: `0.25mm solid ${theme.accent}`, pointerEvents: 'none' }}
          />
        )}
        {classic &&
          (['top:4mm;left:4mm', 'top:4mm;right:4mm', 'bottom:4mm;left:4mm', 'bottom:4mm;right:4mm'] as const).map((pos) => {
            const [top, leftRight] = pos.split(';');
            const [side, val] = leftRight.split(':');
            return (
              <span
                key={pos}
                aria-hidden
                style={{
                  position: 'absolute',
                  [top.split(':')[0]]: top.split(':')[1],
                  [side]: val,
                  width: '3mm',
                  height: '3mm',
                  background: theme.accent,
                  transform: 'rotate(45deg)'
                } as React.CSSProperties}
              />
            );
          })}
        <div
          style={{
            position: 'relative',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '8%',
            boxSizing: 'border-box',
            gap: '2.5mm'
          }}
        >
          {photo}
          <div style={{ fontSize: hPx * 0.042, letterSpacing: '0.22em', textTransform: 'uppercase', color: theme.primary, fontWeight: 700 }}>
            {data.org}
          </div>
          <div aria-hidden style={{ width: '22%', height: '0.7mm', background: theme.accent, borderRadius: '999px' }} />
          <div style={{ fontSize: hPx * 0.058, fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: theme.primary, lineHeight: 1.25 }}>
            {data.title}
          </div>
          <div style={{ fontSize: hPx * 0.052, fontWeight: 700 }}>{data.name}</div>
          {data.subInfo && <div style={{ fontSize: hPx * 0.038, color: muted }}>{data.subInfo}</div>}
          {data.idNumber && <div style={{ fontSize: hPx * 0.036, color: muted, fontFamily: "'Roboto Mono', monospace" }}>{data.idLabel}: {data.idNumber}</div>}
          {qr}
          {data.footer && <div style={{ fontSize: hPx * 0.034, color: muted }}>{data.footer}</div>}
        </div>
      </div>
    );
  }

  if (spec.layout === 'modern') {
    return (
      <div style={rootStyle}>
        <div style={{ display: 'flex', height: '100%', flexDirection: 'column', padding: '6%', boxSizing: 'border-box' }}>
          <span
            style={{
              alignSelf: 'flex-start',
              background: 'rgba(255,255,255,0.16)',
              border: '0.3mm solid rgba(255,255,255,0.4)',
              borderRadius: '999px',
              padding: '1mm 3mm',
              fontSize: hPx * 0.05,
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase'
            }}
          >
            {data.org}
          </span>
          <div style={{ marginTop: '5%', fontSize: hPx * 0.055, letterSpacing: '0.14em', textTransform: 'uppercase', opacity: 0.85 }}>
            {data.title}
          </div>
          <div style={{ fontSize: hPx * 0.115, fontWeight: 800, lineHeight: 1.15, marginTop: '1.5mm' }}>{data.name}</div>
          {data.subInfo && <div style={{ fontSize: hPx * 0.062, opacity: 0.85, marginTop: '1mm' }}>{data.subInfo}</div>}
          <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '3mm' }}>
            {idChip}
            {qr}
          </div>
        </div>
      </div>
    );
  }

  if (spec.layout === 'document') {
    const rows =
      data.rows.length > 0
        ? data.rows
        : [
            [data.name, data.idNumber, data.subInfo]
          ];
    return (
      <div style={rootStyle}>
        <div style={{ display: 'flex', height: '100%', flexDirection: 'column', padding: '8% 7%', boxSizing: 'border-box' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: hPx * 0.034, fontWeight: 800, letterSpacing: '0.04em', textTransform: 'uppercase', color: theme.primary }}>
              {data.org}
            </div>
            <div aria-hidden style={{ height: '0.6mm', background: theme.primary, marginTop: '2mm' }} />
          </div>
          <div
            style={{
              marginTop: '5mm',
              textAlign: 'center',
              fontSize: hPx * 0.032,
              fontWeight: 800,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              textDecoration: 'underline',
              textUnderlineOffset: '1.5mm',
              textDecorationColor: theme.accent
            }}
          >
            {data.title}
          </div>
          {data.number && (
            <div style={{ marginTop: '2mm', textAlign: 'center', fontSize: hPx * 0.022, color: muted }}>
              Nomor: {data.number}
            </div>
          )}
          <table style={{ marginTop: '6mm', width: '100%', borderCollapse: 'collapse', fontSize: hPx * 0.024 }}>
            <thead>
              <tr>
                {([data.rows.length ? 'Nama' : 'Uraian', 'Nomor/ID', 'Keterangan'] as const).map((head) => (
                  <th
                    key={head}
                    style={{
                      border: `0.3mm solid ${theme.border}`,
                      background: theme.primary,
                      color: '#ffffff',
                      padding: '1.6mm 2mm',
                      textAlign: 'left',
                      fontWeight: 700
                    }}
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>
                  {[row[0] ?? '-', row[1] ?? '-', row[2] ?? '-'].map((cell, j) => (
                    <td key={j} style={{ border: `0.3mm solid ${theme.border}`, padding: '1.4mm 2mm' }}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {data.footer && <p style={{ marginTop: '5mm', fontSize: hPx * 0.024, lineHeight: 1.6, color: theme.text }}>{data.footer}</p>}
          <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'flex-end' }}>
            <div style={{ width: '38%', textAlign: 'center' }}>
              <div style={{ fontSize: hPx * 0.022, color: muted }}>{data.signerTitle}</div>
              <div style={{ height: '18mm' }} />
              <div style={{ borderTop: `0.3mm solid ${theme.text}`, paddingTop: '1.5mm', fontSize: hPx * 0.024, fontWeight: 700 }}>
                {data.signerName}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // dashboard
  const stats =
    data.stats.length > 0
      ? data.stats
      : [
          { label: data.title || 'Statistik', value: data.idNumber || '-' },
          { label: data.subInfo || 'Keterangan', value: data.name || '-' }
        ];
  return (
    <div style={rootStyle}>
      <div style={{ display: 'flex', height: '100%', flexDirection: 'column', padding: '6%', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '3mm' }}>
          <span style={{ fontSize: hPx * 0.055, fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: theme.primary }}>
            {data.title}
          </span>
          {qr}
        </div>
        <p style={{ fontSize: hPx * 0.045, color: muted, marginTop: '1mm' }}>{data.org}</p>
        <div style={{ marginTop: '4mm', display: 'grid', flex: 1, gridTemplateColumns: '1fr 1fr', gap: '3mm' }}>
          {stats.slice(0, 4).map((stat) => (
            <div
              key={stat.label}
              style={{
                background: '#ffffff',
                border: `0.3mm solid ${theme.border}`,
                borderRadius: `${theme.radius}px`,
                padding: '3mm',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                boxShadow: '0 2mm 5mm rgba(16,24,70,0.08)'
              }}
            >
              <div style={{ fontSize: hPx * 0.042, textTransform: 'uppercase', letterSpacing: '0.08em', color: muted, fontWeight: 600 }}>
                {stat.label}
              </div>
              <div style={{ fontSize: hPx * 0.11, fontWeight: 800, color: theme.primary, lineHeight: 1.15, marginTop: '1mm' }}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>
        {data.footer && <p style={{ marginTop: '3mm', fontSize: hPx * 0.045, color: muted }}>{data.footer}</p>}
      </div>
    </div>
  );
}
