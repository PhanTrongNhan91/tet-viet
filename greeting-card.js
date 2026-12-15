function setupGreetingCard() {
  const form = document.getElementById('card-form');
  const canvas = document.getElementById('card-canvas');
  const context = canvas.getContext('2d');
  const recipient = document.getElementById('card-recipient');
  const sender = document.getElementById('card-sender');
  const wish = document.getElementById('card-wish');
  const download = document.getElementById('card-download');
  const status = document.getElementById('card-status');
  const eventLabel = document.getElementById('card-event');
  const categories = {
    family:'Gia đình', friends:'Bạn bè', love:'Người thương', work:'Công việc và đối tác',
    teachers:'Thầy cô', children:'Thiếu nhi', short:'Ngắn gọn', fun:'Vui nhộn'
  };
  for (const [category, messages] of Object.entries(tetWishes)) {
    const group = document.createElement('optgroup');
    group.label = categories[category];
    group.append(...messages.map(message => new Option(message, message)));
    wish.add(group);
  }

  let event;
  let artwork;
  let ready = false;
  let request = 0;
  const fonts = document.fonts.load('600 56px "Noto Serif"', 'Chúc mừng năm mới Đinh Mùi')
    .catch(() => []);

  function render() {
    if (!ready) return;
    const to = recipient.value.trim();
    const from = sender.value.trim();
    drawGreetingCard(context, event, artwork, to, from, wish.value);
    canvas.setAttribute('aria-label', [eventLabel.textContent, to && `Gửi ${to}`, wish.value, from && `Từ ${from}`].filter(Boolean).join('. '));
  }

  form.addEventListener('input', () => {
    if (ready) status.textContent = '';
    render();
  });

  document.querySelector('.card-jump').addEventListener('click', () => {
    const openedWish = document.getElementById('wish').textContent;
    if (Array.from(wish.options).some(option => option.value === openedWish)) {
      wish.value = openedWish;
      linkTools.hidden = true;
      render();
    }
  });

  const note = document.getElementById('card-note');
  const linkTools = document.getElementById('card-link-tools');
  const linkField = document.getElementById('card-link');
  const linkPreview = document.getElementById('card-link-preview');
  form.addEventListener('input', () => { linkTools.hidden = true; });

  document.getElementById('card-share').addEventListener('click', async () => {
    if (!event) return;
    const url = new URL(location.href);
    url.searchParams.set('tet', event.solar ? 'solar' : 'lunar');
    url.searchParams.set('nam', event.year);
    url.hash = 'thiep=' + encodeURIComponent(JSON.stringify({
      v: 1, year: event.year, solar: event.solar,
      to: recipient.value.trim(), from: sender.value.trim(), wish: wish.value, note: note.value.trim()
    }));
    linkField.value = url.href;
    linkPreview.href = url.href;
    linkTools.hidden = false;
    try {
      await navigator.clipboard.writeText(url.href);
      if (!linkTools.hidden && linkField.value === url.href) status.textContent = 'Đã sao chép liên kết thiệp.';
    } catch {
      if (linkTools.hidden || linkField.value !== url.href) return;
      linkField.select();
      status.textContent = 'Đã tạo liên kết. Bạn có thể sao chép từ ô bên dưới.';
    }
  });

  form.addEventListener('submit', submit => {
    submit.preventDefault();
    if (!ready) return;
    render();
    const filename = `thiep-tet-${event.solar ? 'duong-lich' : 'am-lich'}-${event.year}.png`;
    canvas.toBlob(blob => {
      if (!blob) {
        status.textContent = 'Chưa tạo được tệp PNG. Vui lòng thử lại.';
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      status.textContent = 'Đã tạo thiệp PNG.';
    }, 'image/png');
  });

  return async nextEvent => {
    const id = ++request;
    event = nextEvent;
    linkTools.hidden = true;
    eventLabel.textContent = event.solar ? `Tết Dương lịch · ${event.year}` : `Xuân ${event.yearName} · ${event.year}`;
    ready = false;
    download.disabled = true;
    if (!context) {
      status.textContent = 'Trình duyệt này chưa hỗ trợ tạo thiệp.';
      return;
    }
    status.textContent = 'Đang tải mẫu thiệp…';
    context.clearRect(0, 0, canvas.width, canvas.height);
    const image = event.solar ? null : new Image();
    try {
      if (image) {
        image.src = `assets/${event.animal.art}.webp`;
        await image.decode();
      }
      await fonts;
    } catch {
      if (id === request) status.textContent = 'Chưa tải được tranh linh vật. Vui lòng đổi năm hoặc tải lại trang.';
      return;
    }
    if (id !== request) return;
    artwork = image;
    ready = true;
    download.disabled = false;
    status.textContent = '';
    render();
  };
}

function drawGreetingCard(ctx, event, image, to, from, message) {
  const { width, height } = ctx.canvas;
  const center = width / 2;
  const gold = '#f3ca79';
  const cream = '#ffe9b3';
  const background = ctx.createRadialGradient(center, 420, 20, center, 590, 900);
  background.addColorStop(0, event.solar ? '#761e35' : '#741d22');
  background.addColorStop(1, '#26060e');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, width - 72, height - 72);
  ctx.lineWidth = 1;
  ctx.strokeRect(49, 49, width - 98, height - 98);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = gold;
  ctx.font = '600 32px Georgia, serif';
  for (const [x, y] of [[72,84],[1008,84],[72,1289],[1008,1289]]) ctx.fillText('✦', x, y);
  ctx.font = '700 27px system-ui, sans-serif';
  ctx.fillText(event.solar ? 'TẾT DƯƠNG LỊCH' : `XUÂN ${event.yearName.toLocaleUpperCase('vi')}`, center, 109);
  ctx.fillStyle = cream;
  ctx.font = '600 65px "Noto Serif", Georgia, serif';
  ctx.fillText('Chúc mừng năm mới', center, 199, 940);

  if (image) {
    const square = 450;
    const x = center - square / 2, y = 245;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, square, square, [95, 95, 16, 16]);
    ctx.clip();
    ctx.drawImage(image, x, y, square, square);
    ctx.restore();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = cream;
    ctx.font = '600 76px "Noto Serif", Georgia, serif';
    ctx.fillText(event.year, center, 783);
  } else {
    const bursts = [[285,412,172,25],[797,422,184,28],[545,357,196,28],[251,668,91,20],[830,666,99,18]];
    for (const [x,y,radius,rays] of bursts) {
      ctx.save();
      ctx.translate(x,y);
      for (let ray = 0; ray < rays; ray++) {
        const angle = ray / rays * 2 * Math.PI;
        const reach = radius * (.77 + .21 * Math.sin(ray * 13 + x));
        const dx = Math.cos(angle), dy = Math.sin(angle);
        ctx.globalAlpha = .42 + .34 * (ray % 3) / 2;
        ctx.strokeStyle = ray % 3 ? gold : '#ffab8d';
        ctx.lineWidth = 2.7;
        ctx.beginPath();
        ctx.moveTo(dx * reach * .2, dy * reach * .2);
        ctx.lineTo(dx * reach, dy * reach);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(dx * (reach + 13), dy * (reach + 13), 2.8, 0, Math.PI * 2);
        ctx.fillStyle = cream;
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.fillStyle = cream;
    ctx.shadowColor = '#26060e';
    ctx.shadowBlur = 22;
    ctx.font = '700 168px "Noto Serif", Georgia, serif';
    ctx.fillText(event.year, center, 692);
    ctx.shadowBlur = 0;
  }

  ctx.strokeStyle = gold;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(170, 831);
  ctx.lineTo(910, 831);
  ctx.stroke();
  ctx.fillStyle = gold;
  ctx.font = '600 32px system-ui, sans-serif';
  if (to) ctx.fillText(`Gửi ${to}`, center, 897, 870);

  ctx.fillStyle = cream;
  const words = message.split(/\s+/);
  let line = '';
  const lines = [];
  ctx.font = '500 40px "Noto Serif", Georgia, serif';
  for (const word of words) {
    const extended = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(extended).width > 850) {
      lines.push(line);
      line = word;
    } else {
      line = extended;
    }
  }
  if (line) lines.push(line);
  const lineHeight = Math.min(56, 243 / Math.max(lines.length, 1));
  lines.forEach((text, index) => ctx.fillText(text, center, (to ? 968 : 942) + index * lineHeight, 855));

  if (from) {
    ctx.fillStyle = gold;
    ctx.font = '600 31px system-ui, sans-serif';
    ctx.fillText(`Từ ${from}`, center, 1247, 870);
  }
}
