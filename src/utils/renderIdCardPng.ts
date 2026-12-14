import { PassengerRegistration } from '../types';

export type BadgeTheme = 'saffron' | 'royal' | 'gold';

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
 * Renders a pilgrim's ID card at exact 106mm x 82mm @ 300 DPI (1252 x 969 px)
 * as a crisp PNG Blob using the rendered QR SVG element.
 */
export async function renderIdCardToPngBlob(
  pilgrim: PassengerRegistration,
  theme: BadgeTheme
): Promise<Blob> {
  // 106mm x 82mm @ 300 DPI: (106 / 25.4) * 300 = 1252px, (82 / 25.4) * 300 = 969px
  const W = 1252;
  const H = 969;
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
  roundRectPath(ctx, 4, 4, W - 8, H - 8, 40);
  ctx.clip();

  // Crisp white card background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Top Header Gradient
  const headerH = 178;
  const headerGrad = ctx.createLinearGradient(0, 0, W, 0);
  headerGrad.addColorStop(0, palette.headerFrom);
  headerGrad.addColorStop(1, palette.headerTo);
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, W, headerH);

  // Header Left Text: ISKCON DURGAPUR YATRA + Tour Name
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 36px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  drawTruncatedText(ctx, 'ISKCON DURGAPUR YATRA', 48, 76, 760, 'left');

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  drawTruncatedText(ctx, pilgrim.tourName || 'Yatra', 48, 126, 760, 'left');

  // Header Right Pill: PASS #REG-xxxx
  const passText = `PASS #${pilgrim.registrationNumber}`;
  ctx.font = '700 26px ui-monospace, SFMono-Regular, Menlo, monospace';
  const passWidth = Math.min(340, ctx.measureText(passText).width + 44);
  const passX = W - 48 - passWidth;
  const passY = 58;
  const passH = 60;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  roundRectPath(ctx, passX, passY, passWidth, passH, 14);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  drawTruncatedText(ctx, passText, passX + passWidth / 2, passY + passH / 2 + 1, passWidth - 20, 'center');
  ctx.textBaseline = 'alphabetic';

  // Body Area
  const bodyTop = headerH + 44;
  const qrBoxSize = 420;
  const qrBoxX = W - 48 - qrBoxSize;
  const qrBoxY = bodyTop + 14;
  const qrBoxH = 490;

  // Left Column (Name + Details Box)
  const leftX = 48;
  const leftW = qrBoxX - leftX - 40;

  ctx.fillStyle = '#64748b';
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PILGRIM NAME', leftX, bodyTop + 28);

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 50px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  drawTruncatedText(ctx, pilgrim.fullName, leftX, bodyTop + 92, leftW, 'left');

  // Details Box
  const boxY = bodyTop + 132;
  const boxH = 372;
  ctx.fillStyle = '#f8fafc';
  roundRectPath(ctx, leftX, boxY, leftW, boxH, 28);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.stroke();

  const rowPadX = 32;
  const row1Y = boxY + 86;
  const row2Y = boxY + 206;
  const row3Y = boxY + 324;

  // Dividers
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(leftX + rowPadX, boxY + 132);
  ctx.lineTo(leftX + leftW - rowPadX, boxY + 132);
  ctx.moveTo(leftX + rowPadX, boxY + 252);
  ctx.lineTo(leftX + leftW - rowPadX, boxY + 252);
  ctx.stroke();

  // Row 1: Age
  ctx.fillStyle = '#475569';
  ctx.font = '700 26px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('AGE:', leftX + rowPadX, row1Y);

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 32px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  const ageLabel = pilgrim.age !== undefined ? `${pilgrim.age} yrs` : '—';
  drawTruncatedText(ctx, ageLabel, leftX + leftW - rowPadX, row1Y, leftW - 180, 'right');

  // Row 2: Leader
  ctx.fillStyle = '#475569';
  ctx.font = '700 26px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LEADER:', leftX + rowPadX, row2Y);

  ctx.fillStyle = palette.accent;
  ctx.font = '800 30px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  const leaderLabel = pilgrim.leaderName || '—';
  drawTruncatedText(ctx, leaderLabel, leftX + leftW - rowPadX, row2Y, leftW - 210, 'right');

  // Row 3: Emergency
  ctx.fillStyle = '#be123c';
  ctx.font = '700 26px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('EMERGENCY:', leftX + rowPadX, row3Y);

  ctx.fillStyle = '#9f1239';
  ctx.font = '800 34px ui-monospace, SFMono-Regular, Menlo, monospace';
  const emergLabel = pilgrim.emergencyPhone || pilgrim.phoneNumber || '—';
  drawTruncatedText(ctx, emergLabel, leftX + leftW - rowPadX, row3Y, leftW - 260, 'right');

  // Right Column: QR Box
  ctx.fillStyle = '#ffffff';
  roundRectPath(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxH, 28);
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
        const qrDrawSize = 360;
        const qrDrawX = qrBoxX + (qrBoxSize - qrDrawSize) / 2;
        const qrDrawY = qrBoxY + 28;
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
  ctx.font = '800 24px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SCAN PASS', qrBoxX + qrBoxSize / 2, qrBoxY + qrBoxH - 34);

  // Bottom Colored Accent Bar
  const barH = 18;
  const barGrad = ctx.createLinearGradient(0, 0, W, 0);
  barGrad.addColorStop(0, '#f97316');
  barGrad.addColorStop(0.5, '#fbbf24');
  barGrad.addColorStop(1, '#ea580c');
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, H - barH, W, barH);

  ctx.restore();

  // Outer Border Stroke
  roundRectPath(ctx, 4, 4, W - 8, H - 8, 40);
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
