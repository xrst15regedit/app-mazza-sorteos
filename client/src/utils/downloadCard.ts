import { formatShortDate } from './api';

interface DownloadCardOptions {
  groupName: string;
  organizer: string;
  participantName: string;
  assignedToName: string;
  assignedToWishlist?: string;
  budget: string;
  currency: string;
  exchangeDate: string;
  location?: string;
  additionalMessage?: string;
}

function drawRoundedRect(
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

export function downloadDetailsImage(opts: DownloadCardOptions) {
  const rows: Array<{ label: string; value: string }> = [];
  if (opts.budget) {
    rows.push({
      label: 'Presupuesto:',
      value: `${opts.currency || 'S/'} ${opts.budget}`,
    });
  }
  if (opts.exchangeDate) {
    rows.push({
      label: 'Fecha de Intercambio:',
      value: formatShortDate(opts.exchangeDate),
    });
  }
  if (opts.location && opts.location.trim()) {
    rows.push({
      label: 'Lugar / Modalidad:',
      value: opts.location.trim(),
    });
  }

  const hasWishlist = Boolean(opts.assignedToWishlist && opts.assignedToWishlist.trim());
  const hasMessage = Boolean(opts.additionalMessage && opts.additionalMessage.trim());

  const width = 920;
  const height =
    660 + rows.length * 76 + (hasWishlist ? 115 : 0) + (hasMessage ? 115 : 0);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep Midnight Aurora Background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#080D1A');
  bgGrad.addColorStop(0.5, '#0F172A');
  bgGrad.addColorStop(1, '#0B192C');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Glowing decorative orbs
  const orb1 = ctx.createRadialGradient(140, 120, 10, 140, 120, 260);
  orb1.addColorStop(0, 'rgba(79, 70, 229, 0.35)');
  orb1.addColorStop(1, 'rgba(79, 70, 229, 0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, width, height);

  const orb2 = ctx.createRadialGradient(width - 140, height - 140, 10, width - 140, height - 140, 280);
  orb2.addColorStop(0, 'rgba(6, 182, 212, 0.28)');
  orb2.addColorStop(1, 'rgba(6, 182, 212, 0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, width, height);

  // Brand Emblem (Squircle M + Gold Star)
  const badgeX = 305;
  const badgeY = 48;
  const badgeGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX + 48, badgeY + 48);
  badgeGrad.addColorStop(0, '#4F46E5');
  badgeGrad.addColorStop(0.55, '#06B6D4');
  badgeGrad.addColorStop(1, '#10B981');
  ctx.fillStyle = badgeGrad;
  drawRoundedRect(ctx, badgeX, badgeY, 48, 48, 13);
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(badgeX + 12, badgeY + 35);
  ctx.lineTo(badgeX + 12, badgeY + 18);
  ctx.lineTo(badgeX + 24, badgeY + 28);
  ctx.lineTo(badgeX + 36, badgeY + 18);
  ctx.lineTo(badgeX + 36, badgeY + 35);
  ctx.stroke();

  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(badgeX + 24, badgeY + 12, 4, 0, Math.PI * 2);
  ctx.fill();

  // Brand Text
  ctx.textAlign = 'left';
  ctx.font = '800 34px Inter, Segoe UI, sans-serif';
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText('Mazza', badgeX + 62, badgeY + 36);
  const mazzaW = ctx.measureText('Mazza').width;
  ctx.fillStyle = '#38BDF8';
  ctx.fillText('Sorteos', badgeX + 62 + mazzaW, badgeY + 36);

  // Header Event Box
  ctx.fillStyle = 'rgba(17, 25, 44, 0.92)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 64, 124, width - 128, 126, 20);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 31px Inter, Segoe UI, sans-serif';
  ctx.fillText(opts.groupName, 102, 180);

  ctx.font = '600 21px Inter, Segoe UI, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(`Organizador: ${opts.organizer}`, 102, 220);

  // Main Card
  const mainCardY = 272;
  const mainCardH = height - mainCardY - 68;
  ctx.fillStyle = 'rgba(17, 25, 44, 0.95)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 64, mainCardY, width - 128, mainCardH, 22);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '800 30px Inter, Segoe UI, sans-serif';
  ctx.fillText(`¡Hola, ${opts.participantName}!`, 102, mainCardY + 62);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 21px Inter, Segoe UI, sans-serif';
  ctx.fillText('Tu Amigo Secreto asignado es:', 102, mainCardY + 100);

  // Winner Capsule
  const slotGrad = ctx.createLinearGradient(102, mainCardY + 126, width - 102, mainCardY + 246);
  slotGrad.addColorStop(0, 'rgba(79, 70, 229, 0.25)');
  slotGrad.addColorStop(1, 'rgba(16, 185, 129, 0.25)');
  ctx.fillStyle = slotGrad;
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, 102, mainCardY + 126, width - 204, 118, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 46px Inter, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(opts.assignedToName, width / 2, mainCardY + 201);

  let nextY = mainCardY + 272;
  for (const row of rows) {
    ctx.fillStyle = 'rgba(30, 41, 69, 0.78)';
    drawRoundedRect(ctx, 102, nextY, width - 204, 62, 12);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 21px Inter, Segoe UI, sans-serif';
    ctx.fillText(row.label, 130, nextY + 39);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#38BDF8';
    ctx.font = '700 21px Inter, Segoe UI, sans-serif';
    ctx.fillText(row.value, width - 130, nextY + 39);
    nextY += 76;
  }

  if (hasWishlist && opts.assignedToWishlist) {
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.35)';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, 102, nextY, width - 204, 98, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#34D399';
    ctx.font = '700 19px Inter, Segoe UI, sans-serif';
    ctx.fillText(`Pistas de regalo de ${opts.assignedToName}:`, 130, nextY + 34);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '400 19px Inter, Segoe UI, sans-serif';
    const trimmed =
      opts.assignedToWishlist.length > 92
        ? `${opts.assignedToWishlist.slice(0, 89)}...`
        : opts.assignedToWishlist;
    ctx.fillText(trimmed, 130, nextY + 68);
    nextY += 115;
  }

  if (hasMessage && opts.additionalMessage) {
    ctx.fillStyle = 'rgba(30, 41, 69, 0.78)';
    drawRoundedRect(ctx, 102, nextY, width - 204, 98, 12);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 19px Inter, Segoe UI, sans-serif';
    ctx.fillText('Nota del Organizador:', 130, nextY + 34);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '400 19px Inter, Segoe UI, sans-serif';
    const trimmed =
      opts.additionalMessage.length > 92
        ? `${opts.additionalMessage.slice(0, 89)}...`
        : opts.additionalMessage;
    ctx.fillText(trimmed, 130, nextY + 68);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#38BDF8';
  ctx.font = '700 18px Inter, Segoe UI, sans-serif';
  ctx.fillText('MazzaSorteos — Plataforma de Sorteos Inteligentes', width / 2, height - 24);

  const link = document.createElement('a');
  const safeName = opts.participantName.replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ_-]/g, '_');
  link.download = `MazzaSorteos_${safeName}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
