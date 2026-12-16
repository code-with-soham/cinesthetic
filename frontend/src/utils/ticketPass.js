import QRCode from 'qrcode';

const WIDTH = 552;
const SCALE = 3;
const INK = '#1d1332';
const MUTED = '#6d647c';
const ORANGE = '#ff6329';
const FONT = '"Instrument Sans", Arial, sans-serif';
const MONO = '"IBM Plex Mono", Consolas, monospace';

const symbols = {
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M7 3v4 M17 3v4 M3 10h18 M8 15h3',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
  pin: 'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  seat: 'M5 10V7q0-3 3-3h8q3 0 3 3v3 M6 19v2 M18 19v2 M6 15h12v-3a2 2 0 0 1 4 0v4q0 3-3 3H5q-3 0-3-3v-4a2 2 0 0 1 4 0Z',
};

function wrap(ctx, text, width) {
  const lines = [];
  let line = '';
  for (const word of String(text).trim().split(/\s+/)) {
    const joined = line ? line + ' ' + word : word;
    if (ctx.measureText(joined).width <= width) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    for (const char of word) {
      if (ctx.measureText(line + char).width > width) {
        lines.push(line);
        line = '';
      }
      line += char;
    }
  }
  return [...lines, line];
}

async function loadArt() {
  const img = new Image();
  img.src = '/cinema-dusk.jpg';
  try {
    await img.decode();
    return img;
  } catch {
    return null;
  }
}

// One high-resolution master for the on-screen pass, PNG download and print sheet.
export async function renderTicket(ticket, holder) {
  const [art, qr] = await Promise.all([
    loadArt(),
    QRCode.toCanvas(ticket.bookingRef, { errorCorrectionLevel: 'M', scale: 14, margin: 4 }),
    document.fonts?.load('700 20px ' + FONT).catch(() => {}),
    document.fonts?.load('500 15px ' + MONO).catch(() => {}),
  ]);
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d');
  const font = (size, weight = 700, family = FONT) => { c.font = weight + ' ' + size + 'px ' + family; };
  const text = (value, x, y, color = INK, align = 'left') => {
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(value, x, y);
  };
  const box = (x, y, w, h, radius, color) => {
    c.beginPath();
    c.roundRect(x, y, w, h, radius);
    c.fillStyle = color;
    c.fill();
  };
  const label = (value, x, y, color = MUTED) => {
    font(12);
    c.letterSpacing = '1.4px';
    text(value, x, y, color);
    c.letterSpacing = '0px';
  };
  const icon = (key, x, y, fg, bg) => {
    box(x, y, 39, 39, 12, bg);
    c.save();
    c.translate(x + 9, y + 9);
    c.scale(0.875, 0.875);
    c.strokeStyle = fg;
    c.lineWidth = 2;
    c.lineJoin = c.lineCap = 'round';
    c.stroke(new Path2D(symbols[key]));
    c.restore();
  };

  // Measure before painting. Long names, show titles and extra seats extend the paper.
  let size = 44;
  font(size);
  while (size > 26 && c.measureText(ticket.title).width > 306) font(size -= 2);
  const title = wrap(c, ticket.title, 306);
  const header = Math.max(184, 112 + title.length * (size + 4));
  font(16, 500);
  const format = wrap(c, [ticket.type === 'movie' ? 'Cinema' : 'Event', ticket.format].filter(Boolean).join('  ·  '), 279);
  const top = header + (format.length - 1) * 20;
  font(21);
  const venue = wrap(c, [ticket.venue, ticket.city].filter(Boolean).join(', '), 435);
  font(17, 500);
  const hall = wrap(c, ticket.auditoriumOrHall, 435);
  const seatY = top + 158 + venue.length * 26 + hall.length * 22;
  let x = 86, y = seatY + 23;
  font(18);
  const seats = ticket.seats.map(value => {
    const width = Math.min(434, Math.max(48, Math.ceil(c.measureText(value).width) + 24));
    if (x + width > 522) { x = 86; y += 44; }
    const seat = { value, x, y, width };
    x += width + 8;
    return seat;
  });
  const tear = y + 65;
  font(20);
  const name = wrap(c, holder, 304);
  const bottom = tear + 196 + (name.length - 1) * 24;
  const height = bottom + 46;
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  c.scale(SCALE, SCALE);
  c.beginPath();
  c.roundRect(0, 0, WIDTH, height, 22);
  c.clip();
  c.fillStyle = '#fff';
  c.fillRect(0, 0, WIDTH, height);

  const sky = c.createLinearGradient(0, 0, WIDTH, top);
  sky.addColorStop(0, '#100922');
  sky.addColorStop(0.65, '#411450');
  sky.addColorStop(1, '#ff6329');
  c.fillStyle = sky;
  c.fillRect(0, 0, WIDTH, top);
  if (art) {
    c.drawImage(art, 0, top - 184, WIDTH, 184);
    if (top > 184) {
      const blend = c.createLinearGradient(0, top - 184, 0, top - 125);
      blend.addColorStop(0, '#160b2d');
      blend.addColorStop(1, '#160b2d00');
      c.fillStyle = blend;
      c.fillRect(0, 0, WIDTH, top - 125);
    }
  }
  const fade = c.createLinearGradient(0, 0, 390, 0);
  fade.addColorStop(0, '#15092d88');
  fade.addColorStop(0.7, '#15092d69');
  fade.addColorStop(1, '#15092d00');
  c.fillStyle = fade;
  c.fillRect(0, 0, WIDTH, top);
  box(30, 25, 29, 29, 8, ORANGE);
  font(20);
  text('C', 44.5, 47, INK, 'center');
  font(15);
  c.letterSpacing = '0.65px';
  text('CINESTHETIC', 68, 45, '#fff');
  c.letterSpacing = '0px';
  font(size);
  title.forEach((line, i) => text(line, 29, header - 59 - (title.length - i - 1) * (size + 4), '#fff'));
  font(16, 500);
  format.forEach((line, i) => text(line, 31, header - 28 + i * 20, '#ffcfad'));

  icon('calendar', 30, top + 28, '#ce400e', '#ffede2');
  icon('clock', 289, top + 28, '#6939ce', '#f0eaff');
  label('DATE', 86, top + 40);
  label('SHOWTIME', 345, top + 40);
  font(21);
  text(ticket.date, 86, top + 67);
  text(ticket.time + ' IST', 345, top + 67);
  box(267, top + 28, 1, 40, 0, '#e4e0ed');
  box(30, top + 93, 492, 1, 0, '#e4e0ed');

  icon('pin', 30, top + 117, '#bf226c', '#ffe8f1');
  label('VENUE', 86, top + 129);
  font(21);
  venue.forEach((line, i) => text(line, 86, top + 156 + i * 26));
  font(17, 500);
  hall.forEach((line, i) => text(line, 86, top + 154 + venue.length * 26 + i * 22, MUTED));

  icon('seat', 30, seatY, '#6939ce', '#f0eaff');
  label(seats.length === 1 ? 'SEAT' : 'SEATS  /  ' + seats.length, 86, seatY + 13);
  font(18);
  seats.forEach(seat => {
    box(seat.x, seat.y, seat.width, 36, 9, '#302049');
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.fillText(seat.value, seat.x + seat.width / 2, seat.y + 24, seat.width - 12);
  });

  c.fillStyle = '#f7f5fc';
  c.fillRect(0, tear, WIDTH, bottom - tear);
  c.beginPath();
  c.setLineDash([7, 6]);
  c.moveTo(20, tear);
  c.lineTo(WIDTH - 20, tear);
  c.strokeStyle = '#c5bdd5';
  c.lineWidth = 1.6;
  c.stroke();
  c.setLineDash([]);
  c.globalCompositeOperation = 'destination-out';
  for (const edge of [0, WIDTH]) {
    c.beginPath();
    c.arc(edge, tear, 14, 0, Math.PI * 2);
    c.fill();
  }
  c.globalCompositeOperation = 'source-over';

  label('PASS HOLDER', 30, tear + 36);
  font(20);
  name.forEach((line, i) => text(line, 30, tear + 62 + i * 24));
  label('BOOKING REF', 30, bottom - 103);
  font(17, 500, MONO);
  text(ticket.bookingRef, 30, bottom - 79);
  label('TOTAL', 30, bottom - 46);
  font(24);
  text('₹' + Number(ticket.totalPrice).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), 30, bottom - 19);

  // Preserve the white quiet zone and an integer number of pixels per QR module.
  const qrSize = qr.width / SCALE;
  const qx = 444 - qrSize / 2, qy = (tear + bottom - qrSize) / 2;
  box(qx - 3, qy - 3, qrSize + 6, qrSize + 6, 14, '#fff');
  c.drawImage(qr, qx, qy, qrSize, qrSize);

  box(0, bottom, WIDTH, 46, 0, INK);
  label('TEST PASS', 30, bottom + 28, '#ff9b5c');
  font(14, 500);
  text('Not valid for entry', 522, bottom + 28, '#fff', 'right');
  const stripe = c.createLinearGradient(0, 0, WIDTH, 0);
  stripe.addColorStop(0, ORANGE);
  stripe.addColorStop(0.5, '#ed3a79');
  stripe.addColorStop(1, '#8248ff');
  box(0, height - 5, WIDTH, 5, 0, stripe);

  const file = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!file) throw new Error('Ticket export failed');
  return { file, qr: qr.toDataURL() };
}
