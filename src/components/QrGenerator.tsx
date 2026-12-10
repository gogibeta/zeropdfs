import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCodeStyling, { type CornerDotType, type CornerSquareType, type DotType, type ErrorCorrectionLevel } from 'qr-code-styling';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { downloadBlob } from '../lib/sanitize';
import { CaptionControls, CaptionDragChip, burnCaptionIntoBlob, drawCaptionOnCanvas, preloadCaptionDrawing, defaultCaption, type CaptionState } from './CaptionOverlay';

// QR Generator rebuild (TOP TO-DO #2, 2026-12-05) — top-level rebuild on
// qr-code-styling (the proven standard): types, error correction, dot +
// corner styles, colours + gradients, quiet zone, size, logo upload with
// auto error-correction bump to H, frame/border templates, live
// version/modules readout, SVG + PNG downloads, scan-safety check (real
// jsQR decode of the rendered code + contrast + quiet-zone + logo checks).

type QrType = 'link' | 'text' | 'wifi' | 'email' | 'phone' | 'sms' | 'vcard' | 'location';
type FrameKind = 'none' | 'border' | 'card' | 'label';

const DOT_TYPES: { value: DotType; label: string }[] = [
  { value: 'square', label: 'Square' },
  { value: 'dots', label: 'Dots' },
  { value: 'rounded', label: 'Rounded' },
  { value: 'extra-rounded', label: 'Extra rounded' },
  { value: 'classy', label: 'Classy' },
  { value: 'classy-rounded', label: 'Classy rounded' },
];
const CORNER_SQUARE_TYPES: { value: CornerSquareType; label: string }[] = [
  { value: 'square', label: 'Square' },
  { value: 'extra-rounded', label: 'Rounded' },
  { value: 'dot', label: 'Dot' },
];
const CORNER_DOT_TYPES: { value: CornerDotType; label: string }[] = [
  { value: 'square', label: 'Square' },
  { value: 'dot', label: 'Dot' },
];
const EC_LEVELS: { value: ErrorCorrectionLevel; label: string; pct: string }[] = [
  { value: 'L', label: 'L — Low', pct: 'recovers ~7% damage' },
  { value: 'M', label: 'M — Medium', pct: 'recovers ~15% damage' },
  { value: 'Q', label: 'Q — Quartile', pct: 'recovers ~25% damage' },
  { value: 'H', label: 'H — High', pct: 'recovers ~30% damage' },
];

const escWifi = (v: string) => v.replace(/([\\;,":])/g, '\\$1');

function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(full.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export default function QrGenerator() {
  const containerRef = useRef<HTMLDivElement>(null);
  const qrRef = useRef<QRCodeStyling | null>(null);
  // Caption / signature overlay (user order 2026-12-05): OFF by default.
  // Burned into the PNG download (plain and framed); the SVG export stays
  // the plain code, as documented on the page. The chip floats over the
  // live preview so the caption can be dragged to any position.
  const [caption, setCaption] = useState<CaptionState>(defaultCaption());
  const qrWrapRef = useRef<HTMLDivElement>(null);
  const [qrType, setQrType] = useState<QrType>('link');
  const [link, setLink] = useState('https://zeropdfs.pages.dev');
  const [text, setText] = useState('');
  const [ssid, setSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [wifiAuth, setWifiAuth] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);
  const [email, setEmail] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [phone, setPhone] = useState('');
  const [smsNumber, setSmsNumber] = useState('');
  const [smsBody, setSmsBody] = useState('');
  const [vcFirst, setVcFirst] = useState('');
  const [vcLast, setVcLast] = useState('');
  const [vcPhone, setVcPhone] = useState('');
  const [vcEmail, setVcEmail] = useState('');
  const [vcOrg, setVcOrg] = useState('');
  const [vcUrl, setVcUrl] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [locLabel, setLocLabel] = useState('');

  const [ec, setEc] = useState<ErrorCorrectionLevel>('M');
  const [dotType, setDotType] = useState<DotType>('rounded');
  const [cornerSquare, setCornerSquare] = useState<CornerSquareType>('extra-rounded');
  const [cornerDot, setCornerDot] = useState<CornerDotType>('dot');
  const [fg, setFg] = useState('#111827');
  const [bg, setBg] = useState('#ffffff');
  const [useGradient, setUseGradient] = useState(false);
  const [gradColor2, setGradColor2] = useState('#2563eb');
  const [gradType, setGradType] = useState<'linear' | 'radial'>('linear');
  const [gradRotation, setGradRotation] = useState(0);
  const [margin, setMargin] = useState(90);
  const [size, setSize] = useState(512);
  const [logo, setLogo] = useState('');
  const [logoSize, setLogoSize] = useState(0.4);
  const [hideBgDots, setHideBgDots] = useState(true);
  const [frame, setFrame] = useState<FrameKind>('none');
  const [frameLabel, setFrameLabel] = useState('Scan me');
  const [ecBumpedNote, setEcBumpedNote] = useState('');

  const [error, setError] = useState('');
  const [versionInfo, setVersionInfo] = useState<{ version: number; modules: number } | null>(null);
  const [scan, setScan] = useState<{ decoded: boolean; contrast: number; quietModules: number; logoCoverage: number } | null>(null);
  const [copied, setCopied] = useState(false);

  const payload = useMemo(() => {
    switch (qrType) {
      case 'link': {
        const v = link.trim();
        if (!v) return '';
        if (/^https?:\/\//i.test(v) || /^[a-z][a-z0-9+.-]*:/i.test(v)) return v;
        if (/^[^\s]+\.[^\s]{2,}$/.test(v)) return `https://${v}`;
        return v;
      }
      case 'text': return text;
      case 'wifi': {
        if (!ssid.trim()) return '';
        const auth = wifiAuth === 'nopass' ? 'nopass' : wifiAuth;
        const pass = wifiAuth === 'nopass' ? '' : `P:${escWifi(wifiPass)};`;
        return `WIFI:T:${auth};S:${escWifi(ssid)};${pass}${wifiHidden ? 'H:true;' : ''};`;
      }
      case 'email': {
        if (!email.trim()) return '';
        const q = new URLSearchParams();
        if (emailSubject) q.set('subject', emailSubject);
        if (emailBody) q.set('body', emailBody);
        const qs = q.toString();
        return `mailto:${email.trim()}${qs ? `?${qs}` : ''}`;
      }
      case 'phone': return phone.trim() ? `tel:${phone.trim()}` : '';
      case 'sms': return smsNumber.trim() ? `SMSTO:${smsNumber.trim()}${smsBody ? `:${smsBody}` : ''}` : '';
      case 'vcard': {
        if (!vcFirst.trim() && !vcLast.trim()) return '';
        const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vcLast};${vcFirst};;;`, `FN:${[vcFirst, vcLast].filter(Boolean).join(' ')}`];
        if (vcOrg) lines.push(`ORG:${vcOrg}`);
        if (vcPhone) lines.push(`TEL:${vcPhone}`);
        if (vcEmail) lines.push(`EMAIL:${vcEmail}`);
        if (vcUrl) lines.push(`URL:${vcUrl}`);
        lines.push('END:VCARD');
        return lines.join('\n');
      }
      case 'location': {
        if (!lat.trim() || !lng.trim()) return '';
        const q = locLabel ? `?q=${lat.trim()},${lng.trim()}(${encodeURIComponent(locLabel)})` : '';
        return `geo:${lat.trim()},${lng.trim()}${q}`;
      }
      default: return '';
    }
  }, [qrType, link, text, ssid, wifiPass, wifiAuth, wifiHidden, email, emailSubject, emailBody, phone, smsNumber, smsBody, vcFirst, vcLast, vcPhone, vcEmail, vcOrg, vcUrl, lat, lng, locLabel]);

  const buildOptions = (): ConstructorParameters<typeof QRCodeStyling>[0] => ({
    type: 'canvas',
    width: size,
    height: size,
    margin,
    data: payload || 'ZeroPDF',
    image: logo || undefined,
    qrOptions: { typeNumber: 0, mode: 'Byte', errorCorrectionLevel: ec },
    imageOptions: { hideBackgroundDots: hideBgDots, imageSize: logoSize, margin: 8 },
    dotsOptions: {
      type: dotType,
      color: fg,
      gradient: useGradient
        ? { type: gradType, rotation: gradType === 'linear' ? gradRotation : undefined, colorStops: [{ offset: 0, color: fg }, { offset: 1, color: gradColor2 }] }
        : undefined,
    },
    cornersSquareOptions: { type: cornerSquare, color: fg },
    cornersDotOptions: { type: cornerDot, color: fg },
    backgroundOptions: { color: bg },
  });

  // Create the instance once, append to the preview container.
  useEffect(() => {
    if (!containerRef.current || qrRef.current) return;
    const qr = new QRCodeStyling(buildOptions());
    qr.append(containerRef.current);
    qrRef.current = qr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live update on any option change (debounced) + version readout + scan check.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const qr = qrRef.current;
      if (!qr) return;
      if (!payload) {
        setError('Enter something to encode — pick a type above and fill in the fields.');
        setVersionInfo(null);
        setScan(null);
        return;
      }
      try {
        const created = QRCode.create(payload, { errorCorrectionLevel: ec });
        setVersionInfo({ version: created.version, modules: created.modules.size });
        setError('');
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Content is too long for a QR code.');
        setVersionInfo(null);
        setScan(null);
        return;
      }
      qr.update(buildOptions());
      // Scan-safety check after the canvas repaints.
      window.setTimeout(() => {
        const canvas = containerRef.current?.querySelector('canvas');
        if (!canvas) return;
        const off = document.createElement('canvas');
        off.width = 480; off.height = 480;
        const ctx = off.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(canvas, 0, 0, 480, 480);
        const img = ctx.getImageData(0, 0, 480, 480);
        const code = jsQR(img.data, img.width, img.height);
        const l1 = luminance(fg) + 0.05;
        const l2 = luminance(bg) + 0.05;
        const contrast = Math.max(l1, l2) / Math.min(l1, l2);
        const modules = versionInfo?.modules ?? 25;
        const modulePx = size / modules;
        setScan({
          decoded: code?.data === payload,
          contrast,
          quietModules: margin / modulePx,
          logoCoverage: logo ? logoSize * logoSize : 0,
        });
      }, 400);
    }, 150);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload, ec, dotType, cornerSquare, cornerDot, fg, bg, useGradient, gradColor2, gradType, gradRotation, margin, size, logo, logoSize, hideBgDots]);

  const onLogoFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setLogo(String(reader.result));
      if (ec !== 'H') {
        setEc('H');
        setEcBumpedNote('Logo added — error correction raised to H automatically so the code still scans.');
      }
    };
    reader.readAsDataURL(file);
  };

  const downloadPng = async () => {
    const qr = qrRef.current;
    if (!qr || !payload) return;
    const blob = await qr.getRawData('png');
    if (!blob) return;
    if (frame === 'none') {
      const out = await burnCaptionIntoBlob(blob as Blob, caption);
      downloadBlob(out, 'qr-code.png');
      return;
    }
    // Composite the frame on a canvas so the PNG matches the preview.
    const img = new Image();
    img.onload = async () => {
      const pad = Math.round(size * 0.04);
      const labelH = frame === 'label' ? Math.round(size * 0.1) : 0;
      const c = document.createElement('canvas');
      c.width = size + pad * 2;
      c.height = size + pad * 2 + labelH;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, pad, pad, size, size);
      ctx.strokeStyle = fg;
      ctx.lineWidth = Math.max(2, Math.round(size * 0.006));
      if (frame === 'border') {
        ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, c.width - ctx.lineWidth, c.height - labelH - ctx.lineWidth);
      } else if (frame === 'card' || frame === 'label') {
        const r = Math.round(size * 0.03);
        ctx.beginPath();
        ctx.roundRect(ctx.lineWidth / 2, ctx.lineWidth / 2, c.width - ctx.lineWidth, c.height - labelH - ctx.lineWidth, r);
        ctx.stroke();
      }
      if (frame === 'label' && frameLabel.trim()) {
        ctx.fillStyle = fg;
        ctx.font = `bold ${Math.round(size * 0.045)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(frameLabel.trim(), c.width / 2, size + pad * 2 + labelH / 2);
      }
      await preloadCaptionDrawing(caption);
      drawCaptionOnCanvas(ctx, caption, c.width, c.height);
      c.toBlob((b) => b && downloadBlob(b, 'qr-code.png'), 'image/png');
    };
    img.src = URL.createObjectURL(blob as Blob);
  };

  const downloadSvg = async () => {
    if (!payload) return;
    const svgQr = new QRCodeStyling({ ...buildOptions(), type: 'svg' });
    const blob = await svgQr.getRawData('svg');
    if (blob) downloadBlob(blob as Blob, 'qr-code.svg');
  };

  const frameWrapStyle: React.CSSProperties =
    frame === 'none'
      ? {}
      : frame === 'border'
        ? { border: `3px solid ${fg}`, background: bg, padding: 12 }
        : { border: `3px solid ${fg}`, background: bg, padding: 12, borderRadius: 18 };

  const typeTab = (value: QrType, label: string) => (
    <button
      key={value}
      type="button"
      onClick={() => setQrType(value)}
      className={qrType === value ? 'btn-primary !px-3 !py-1.5' : 'btn-secondary !px-3 !py-1.5'}
    >
      {label}
    </button>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap gap-2">
          {typeTab('link', 'Link')}
          {typeTab('text', 'Text')}
          {typeTab('wifi', 'Wi-Fi')}
          {typeTab('email', 'Email')}
          {typeTab('phone', 'Phone')}
          {typeTab('sms', 'SMS')}
          {typeTab('vcard', 'Contact')}
          {typeTab('location', 'Location')}
        </div>

        {qrType === 'link' && (
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://example.com" className="input-field font-mono" aria-label="Link URL" />
        )}
        {qrType === 'text' && (
          <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Any text…" className="input-field font-mono" aria-label="Text content" />
        )}
        {qrType === 'wifi' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={ssid} onChange={(e) => setSsid(e.target.value)} placeholder="Network name (SSID)" className="input-field" aria-label="Wi-Fi SSID" />
            <input value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} placeholder="Password" className="input-field" aria-label="Wi-Fi password" />
            <select value={wifiAuth} onChange={(e) => setWifiAuth(e.target.value as 'WPA' | 'WEP' | 'nopass')} className="input-field" aria-label="Wi-Fi security">
              <option value="WPA">WPA / WPA2</option>
              <option value="WEP">WEP</option>
              <option value="nopass">Open (no password)</option>
            </select>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={wifiHidden} onChange={(e) => setWifiHidden(e.target.checked)} /> Hidden network
            </label>
          </div>
        )}
        {qrType === 'email' && (
          <div className="grid gap-3">
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="input-field" aria-label="Email address" />
            <input value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} placeholder="Subject (optional)" className="input-field" aria-label="Email subject" />
            <textarea rows={2} value={emailBody} onChange={(e) => setEmailBody(e.target.value)} placeholder="Message (optional)" className="input-field" aria-label="Email body" />
          </div>
        )}
        {qrType === 'phone' && (
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" className="input-field font-mono" aria-label="Phone number" />
        )}
        {qrType === 'sms' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={smsNumber} onChange={(e) => setSmsNumber(e.target.value)} placeholder="+91 98765 43210" className="input-field font-mono" aria-label="SMS number" />
            <input value={smsBody} onChange={(e) => setSmsBody(e.target.value)} placeholder="Message (optional)" className="input-field" aria-label="SMS message" />
          </div>
        )}
        {qrType === 'vcard' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={vcFirst} onChange={(e) => setVcFirst(e.target.value)} placeholder="First name" className="input-field" aria-label="First name" />
            <input value={vcLast} onChange={(e) => setVcLast(e.target.value)} placeholder="Last name" className="input-field" aria-label="Last name" />
            <input value={vcPhone} onChange={(e) => setVcPhone(e.target.value)} placeholder="Phone" className="input-field" aria-label="Contact phone" />
            <input value={vcEmail} onChange={(e) => setVcEmail(e.target.value)} placeholder="Email" className="input-field" aria-label="Contact email" />
            <input value={vcOrg} onChange={(e) => setVcOrg(e.target.value)} placeholder="Organisation (optional)" className="input-field" aria-label="Organisation" />
            <input value={vcUrl} onChange={(e) => setVcUrl(e.target.value)} placeholder="Website (optional)" className="input-field" aria-label="Website" />
          </div>
        )}
        {qrType === 'location' && (
          <div className="grid gap-3 sm:grid-cols-3">
            <input value={lat} onChange={(e) => setLat(e.target.value)} placeholder="Latitude, e.g. 19.0760" className="input-field font-mono" aria-label="Latitude" />
            <input value={lng} onChange={(e) => setLng(e.target.value)} placeholder="Longitude, e.g. 72.8777" className="input-field font-mono" aria-label="Longitude" />
            <input value={locLabel} onChange={(e) => setLocLabel(e.target.value)} placeholder="Label (optional)" className="input-field" aria-label="Location label" />
          </div>
        )}

        {error && <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-red-700">{error}</p>}

        <div className="rounded-xl border p-3">
          <p className="mb-2 font-semibold">Style</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">Dot style
              <select value={dotType} onChange={(e) => setDotType(e.target.value as DotType)} className="input-field mt-1">
                {DOT_TYPES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </label>
            <label className="block">Corner squares
              <select value={cornerSquare} onChange={(e) => setCornerSquare(e.target.value as CornerSquareType)} className="input-field mt-1">
                {CORNER_SQUARE_TYPES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </label>
            <label className="block">Corner dots
              <select value={cornerDot} onChange={(e) => setCornerDot(e.target.value as CornerDotType)} className="input-field mt-1">
                {CORNER_DOT_TYPES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </label>
            <label className="block">Error correction
              <select value={ec} onChange={(e) => { setEc(e.target.value as ErrorCorrectionLevel); setEcBumpedNote(''); }} className="input-field mt-1">
                {EC_LEVELS.map((d) => <option key={d.value} value={d.value}>{d.label} — {d.pct}</option>)}
              </select>
            </label>
          </div>
          {ecBumpedNote && <p className="mt-2 text-amber-700">{ecBumpedNote}</p>}
        </div>

        <div className="rounded-xl border p-3">
          <p className="mb-2 font-semibold">Colours</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">Code colour
              <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="mt-1 h-9 w-full rounded border" aria-label="Code colour" />
              <span className="font-mono">{fg}</span>
            </label>
            <label className="block">Background
              <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="mt-1 h-9 w-full rounded border" aria-label="Background colour" />
              <span className="font-mono">{bg}</span>
            </label>
            <label className="flex items-end gap-2 pb-1">
              <input type="checkbox" checked={useGradient} onChange={(e) => setUseGradient(e.target.checked)} /> Gradient dots
            </label>
          </div>
          {useGradient && (
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <label className="block">Gradient end
                <input type="color" value={gradColor2} onChange={(e) => setGradColor2(e.target.value)} className="mt-1 h-9 w-full rounded border" aria-label="Gradient end colour" />
                <span className="font-mono">{gradColor2}</span>
              </label>
              <label className="block">Gradient type
                <select value={gradType} onChange={(e) => setGradType(e.target.value as 'linear' | 'radial')} className="input-field mt-1">
                  <option value="linear">Linear</option>
                  <option value="radial">Radial</option>
                </select>
              </label>
              {gradType === 'linear' && (
                <label className="block">Rotation: {gradRotation}°
                  <input type="range" min={0} max={360} step={15} value={gradRotation} onChange={(e) => setGradRotation(Number(e.target.value))} className="mt-1 w-full" aria-label="Gradient rotation" />
                </label>
              )}
            </div>
          )}
        </div>

        <div className="rounded-xl border p-3">
          <p className="mb-2 font-semibold">Size &amp; quiet zone</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">Export size
              <select value={size} onChange={(e) => setSize(Number(e.target.value))} className="input-field mt-1">
                <option value={256}>256 × 256</option>
                <option value={512}>512 × 512</option>
                <option value={1024}>1024 × 1024</option>
                <option value={2048}>2048 × 2048</option>
              </select>
            </label>
            <label className="block">Quiet zone (margin): {margin}px
              <input type="range" min={0} max={160} step={4} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="mt-1 w-full" aria-label="Quiet zone margin" />
            </label>
          </div>
        </div>

        <div className="rounded-xl border p-3">
          <p className="mb-2 font-semibold">Logo</p>
          <div className="flex flex-wrap items-center gap-3">
            <label className="btn-secondary cursor-pointer">
              {logo ? 'Change logo' : 'Upload logo'}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => onLogoFile(e.target.files?.[0])} />
            </label>
            {logo && (
              <>
                <img src={logo} alt="Logo preview" className="h-10 w-10 rounded border object-contain bg-white" />
                <button type="button" className="btn-secondary" onClick={() => { setLogo(''); setEcBumpedNote(''); }}>Remove logo</button>
              </>
            )}
          </div>
          {logo && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block">Logo size: {Math.round(logoSize * 100)}% of width
                <input type="range" min={0.2} max={0.5} step={0.05} value={logoSize} onChange={(e) => setLogoSize(Number(e.target.value))} className="mt-1 w-full" aria-label="Logo size" />
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={hideBgDots} onChange={(e) => setHideBgDots(e.target.checked)} /> Clear dots behind logo
              </label>
            </div>
          )}
          <p className="mt-2 text-neutral-500">Adding a logo needs error correction H — it is raised automatically. Keep the logo under ~30% of the code area.</p>
        </div>

        <div className="rounded-xl border p-3">
          <p className="mb-2 font-semibold">Frame</p>
          <div className="flex flex-wrap gap-2">
            {(['none', 'border', 'card', 'label'] as FrameKind[]).map((f) => (
              <button key={f} type="button" onClick={() => setFrame(f)} className={frame === f ? 'btn-primary !px-3 !py-1.5' : 'btn-secondary !px-3 !py-1.5'}>
                {f === 'none' ? 'No frame' : f === 'border' ? 'Border' : f === 'card' ? 'Rounded card' : 'Label below'}
              </button>
            ))}
          </div>
          {frame === 'label' && (
            <input value={frameLabel} onChange={(e) => setFrameLabel(e.target.value)} placeholder="Scan me" className="input-field mt-3 max-w-xs" aria-label="Frame label text" />
          )}
          <p className="mt-2 text-neutral-500">Frames are baked into the PNG download. SVG export is always the plain code.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={downloadPng} disabled={!payload || !!error}>Download PNG</button>
          <button type="button" className="btn-secondary" onClick={downloadSvg} disabled={!payload || !!error}>Download SVG</button>
          <button
            type="button"
            className="btn-secondary"
            disabled={!payload}
            onClick={async () => { await navigator.clipboard.writeText(payload); setCopied(true); window.setTimeout(() => setCopied(false), 1500); }}
          >
            {copied ? 'Copied!' : 'Copy encoded text'}
          </button>
        </div>
        {payload && !error && <CaptionControls caption={caption} onChange={setCaption} />}
      </div>

      <div className="space-y-4 text-xs">
        <div className="rounded-xl border p-3">
          <p className="mb-2 font-semibold">Live preview</p>
          <div style={frameWrapStyle} className="mx-auto w-fit max-w-full">
            <div ref={qrWrapRef} className="relative mx-auto w-fit max-w-full">
              <div style={{ display: payload ? undefined : 'none' }}>
                <div ref={containerRef} className="qr-preview mx-auto w-full max-w-[320px] bg-white" />
              </div>
              <CaptionDragChip caption={caption} onChange={setCaption} containerRef={qrWrapRef} />
            </div>
            {!payload && (
              <div className="flex h-64 w-64 max-w-[320px] items-center justify-center rounded-xl border border-dashed bg-white p-4 text-center text-neutral-500">
                Enter content to preview the QR code.
              </div>
            )}
            {frame === 'label' && frameLabel.trim() && (
              <p className="mt-2 text-center text-sm font-bold" style={{ color: fg }}>{frameLabel.trim()}</p>
            )}
          </div>
        </div>

        <div className="rounded-xl border p-3">
          <p className="mb-2 font-semibold">Code details</p>
          {versionInfo ? (
            <ul className="space-y-1">
              <li>Version: <b>{versionInfo.version}</b> ({versionInfo.modules} × {versionInfo.modules} modules)</li>
              <li>Error correction: <b>{ec}</b> ({EC_LEVELS.find((l) => l.value === ec)?.pct})</li>
              <li>Content: <b>{payload.length} characters</b> · Byte mode</li>
              <li>Export size: <b>{size} × {size}px</b>{frame !== 'none' ? ' + frame' : ''}</li>
            </ul>
          ) : (
            <p className="text-neutral-500">Enter content to see the code details.</p>
          )}
        </div>

        <div className="rounded-xl border p-3">
          <p className="mb-2 font-semibold">Scan-safety check</p>
          {scan ? (
            <ul className="space-y-1">
              <li>{scan.decoded ? '✓' : '⚠'} Decodes back to the exact content{scan.decoded ? '' : ' — the rendered code did NOT decode; try higher error correction or plainer colours'}</li>
              <li>{scan.contrast >= 4.5 ? '✓' : '⚠'} Contrast {scan.contrast.toFixed(1)}:1 {scan.contrast >= 4.5 ? '(good)' : '(below 4.5:1 — dark code on a light background scans best)'}</li>
              <li>{scan.quietModules >= 4 ? '✓' : '⚠'} Quiet zone {scan.quietModules.toFixed(1)} modules {scan.quietModules >= 4 ? '(≥ 4, good)' : '(under 4 — raise the margin slider)'}</li>
              {logo && <li>{scan.logoCoverage <= 0.3 ? '✓' : '⚠'} Logo covers ~{Math.round(scan.logoCoverage * 100)}% of the area {scan.logoCoverage <= 0.3 ? '(within the safe ~30%)' : '(over ~30% — shrink the logo or it may not scan)'}</li>}
            </ul>
          ) : (
            <p className="text-neutral-500">The check runs automatically once the code renders.</p>
          )}
        </div>

        <p className="text-neutral-500">Everything runs in your browser — the code and any logo never leave this device. Payload: <span className="break-all font-mono">{payload || '—'}</span></p>
      </div>
    </div>
  );
}
