import { PassengerRegistration, DEFAULT_EMERGENCY_PHONES, normalizeEmergencyPhones } from '../types';

export type BadgeTheme = 'saffron' | 'royal' | 'gold';
export type CardPrintMode = 'id_card' | 'luggage_tag';

const THEME_PALETTES: Record<
  BadgeTheme,
  {
    headerFrom: string;
    headerTo: string;
    border: string;
    accent: string;
  }
> = {
  saffron: {
    headerFrom: '#ea580c',
    headerTo: '#d97706',
    border: '#ea580c',
    accent: '#c2410c',
  },
  royal: {
    headerFrom: '#4338ca',
    headerTo: '#2563eb',
    border: '#4f46e5',
    accent: '#4338ca',
  },
  gold: {
    headerFrom: '#d97706',
    headerTo: '#ca8a04',
    border: '#d97706',
    accent: '#b45309',
  },
};

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTruncatedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  align: CanvasTextAlign = 'left'
) {
  ctx.textAlign = align;
  let output = text;
  if (ctx.measureText(output).width > maxWidth) {
    while (output.length > 1 && ctx.measureText(output + '…').width > maxWidth) {
      output = output.slice(0, -1);
    }
    output = output + '…';
  }
  ctx.fillText(output, x, y);
}

/**
 * Renders a pilgrim's ID card or Luggage Tag at exact 94mm x 64mm @ 300 DPI (1110 x 756 px)
 * as a crisp PNG Blob using the rendered QR SVG element.
 */
export async function renderIdCardToPngBlob(
  pilgrim: PassengerRegistration,
  theme: BadgeTheme,
  mode: CardPrintMode = 'id_card'
): Promise<Blob> {
  const isLuggage = mode === 'luggage_tag';
  // 94mm x 64mm @ 300 DPI: (94 / 25.4) * 300 = 1110px, (64 / 25.4) * 300 = 756px
  const W = 1110;
  const H = 756;
  const palette = THEME_PALETTES[theme];

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // Outer card clip
  ctx.save();
  roundRectPath(ctx, 4, 4, W - 8, H - 8, 34);
  ctx.clip();

  // Crisp white card background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Top Header Gradient
  const headerH = 136;
  const headerGrad = ctx.createLinearGradient(0, 0, W, 0);
  headerGrad.addColorStop(0, palette.headerFrom);
  headerGrad.addColorStop(1, palette.headerTo);
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, W, headerH);

  // Header Left Text: ISKCON DURGAPUR YATRA (or LUGGAGE TAG) + Tour Name
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 36px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  drawTruncatedText(
    ctx,
    isLuggage ? 'LUGGAGE TAG • ISKCON DURGAPUR' : 'ISKCON DURGAPUR YATRA',
    40,
    58,
    660,
    'left'
  );

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  drawTruncatedText(ctx, pilgrim.tourName || 'Yatra', 40, 102, 660, 'left');

  // Header Right Pill: PASS #REG-xxxx or REG #REG-xxxx
  const passText = `${isLuggage ? 'REG' : 'PASS'} #${pilgrim.registrationNumber}`;
  ctx.font = '700 26px ui-monospace, SFMono-Regular, Menlo, monospace';
  const passWidth = Math.min(310, ctx.measureText(passText).width + 38);
  const passX = W - 40 - passWidth;
  const passY = 42;
  const passH = 52;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  roundRectPath(ctx, passX, passY, passWidth, passH, 12);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  drawTruncatedText(ctx, passText, passX + passWidth / 2, passY + passH / 2 + 1, passWidth - 16, 'center');
  ctx.textBaseline = 'alphabetic';

  // Body Area
  const bodyTop = headerH + 26;
  const qrBoxSize = 376;
  const qrBoxX = W - 40 - qrBoxSize;
  const qrBoxY = bodyTop + 10;
  const qrBoxH = 446;

  // Left Column (Details Box containing Name, Age, Leader, Contact No)
  const leftX = 40;
  const leftW = qrBoxX - leftX - 30;

  const boxY = bodyTop + 10;
  const boxH = 446;
  ctx.fillStyle = '#f8fafc';
  roundRectPath(ctx, leftX, boxY, leftW, boxH, 24);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.stroke();

  const rowPadX = 26;
  const nameY = boxY + 74;
  const row1Y = boxY + 184;
  const row2Y = boxY + 294;
  const row3Y = boxY + 404;

  // Dividers
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(leftX + rowPadX, boxY + 112);
  ctx.lineTo(leftX + leftW - rowPadX, boxY + 112);
  ctx.moveTo(leftX + rowPadX, boxY + 222);
  ctx.lineTo(leftX + leftW - rowPadX, boxY + 222);
  ctx.moveTo(leftX + rowPadX, boxY + 332);
  ctx.lineTo(leftX + leftW - rowPadX, boxY + 332);
  ctx.stroke();

  // Row 0: Devotee Name inside the box
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  drawTruncatedText(ctx, pilgrim.fullName, leftX + rowPadX, nameY, leftW - rowPadX * 2, 'left');

  if (isLuggage) {
    // Luggage Tag Mode: Reg No + Leader Name (Contact row omitted for cleaner tag; Emerg phone in footer)
    ctx.fillStyle = '#475569';
    ctx.font = '700 25px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('REG NO:', leftX + rowPadX, row1Y);

    ctx.fillStyle = palette.accent;
    ctx.font = '800 30px ui-monospace, SFMono-Regular, Menlo, monospace';
    drawTruncatedText(ctx, pilgrim.registrationNumber || '—', leftX + leftW - rowPadX, row1Y, leftW - 180, 'right');

    ctx.fillStyle = '#475569';
    ctx.font = '700 25px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LEADER:', leftX + rowPadX, row2Y);

    ctx.fillStyle = palette.accent;
    ctx.font = '800 30px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    drawTruncatedText(ctx, pilgrim.leaderName || '—', leftX + leftW - rowPadX, row2Y, leftW - 180, 'right');

    ctx.fillStyle = '#475569';
    ctx.font = '700 24px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TAG TYPE:', leftX + rowPadX, row3Y);

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 28px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    drawTruncatedText(ctx, 'YATRA LUGGAGE', leftX + leftW - rowPadX, row3Y, leftW - 200, 'right');
  } else {
    // Row 1: Age
    ctx.fillStyle = '#475569';
    ctx.font = '700 25px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('AGE:', leftX + rowPadX, row1Y);

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 32px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    const ageLabel = pilgrim.age !== undefined ? `${pilgrim.age} yrs` : '—';
    drawTruncatedText(ctx, ageLabel, leftX + leftW - rowPadX, row1Y, leftW - 150, 'right');

    // Row 2: Leader
    ctx.fillStyle = '#475569';
    ctx.font = '700 25px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LEADER:', leftX + rowPadX, row2Y);

    ctx.fillStyle = palette.accent;
    ctx.font = '800 30px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    const leaderLabel = pilgrim.leaderName || '—';
    drawTruncatedText(ctx, leaderLabel, leftX + leftW - rowPadX, row2Y, leftW - 180, 'right');

    // Row 3: Contact No
    ctx.fillStyle = '#475569';
    ctx.font = '700 24px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CONTACT NO :', leftX + rowPadX, row3Y);

    ctx.fillStyle = palette.accent;
    ctx.font = '800 29px ui-monospace, SFMono-Regular, Menlo, monospace';
    const contactLabel = pilgrim.phoneNumber || '—';
    drawTruncatedText(ctx, contactLabel, leftX + leftW - rowPadX, row3Y, leftW - 220, 'right');
  }

  // Full-width Centered Emergency Footer above bottom bar
  const emergY = H - 44;
  const emergNumber = isLuggage
    ? normalizeEmergencyPhones(pilgrim.emergencyPhone) || DEFAULT_EMERGENCY_PHONES
    : DEFAULT_EMERGENCY_PHONES;
  ctx.fillStyle = '#be123c';
  ctx.font = '800 42px ui-monospace, SFMono-Regular, Menlo, monospace';
  drawTruncatedText(ctx, `EMERG: ${emergNumber}`, W / 2, emergY, W - 48, 'center');

  // Right Column: QR Box
  ctx.fillStyle = '#ffffff';
  roundRectPath(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxH, 24);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.stroke();

  const svgEl = document.getElementById(`qr-svg-${pilgrim.id}`);
  if (svgEl) {
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgEl);
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    await new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const qrDrawSize = 324;
        const qrDrawX = qrBoxX + (qrBoxSize - qrDrawSize) / 2;
        const qrDrawY = qrBoxY + 24;
        ctx.drawImage(img, qrDrawX, qrDrawY, qrDrawSize, qrDrawSize);
        URL.revokeObjectURL(url);
        resolve();
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load QR SVG for rendering'));
      };
      img.src = url;
    });
  }

  ctx.fillStyle = '#334155';
  ctx.font = '800 26px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(isLuggage ? 'SCAN TAG' : 'SCAN PASS', qrBoxX + qrBoxSize / 2, qrBoxY + qrBoxH - 28);

  // Bottom Colored Accent Bar
  const barH = 14;
  const barGrad = ctx.createLinearGradient(0, 0, W, 0);
  barGrad.addColorStop(0, '#f97316');
  barGrad.addColorStop(0.5, '#fbbf24');
  barGrad.addColorStop(1, '#ea580c');
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, H - barH, W, barH);

  ctx.restore();

  // Outer Border Stroke
  roundRectPath(ctx, 4, 4, W - 8, H - 8, 34);
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 6;
  ctx.stroke();

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode PNG'));
    }, 'image/png');
  });
}
