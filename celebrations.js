function setupHolidayCalendar() {
  const list = document.getElementById('calendar-milestones');
  const title = document.getElementById('calendar-event');
  const addAll = document.getElementById('calendar-all');
  const formatter = new Intl.DateTimeFormat('vi-VN', {
    timeZone:'Asia/Ho_Chi_Minh', weekday:'long', day:'2-digit', month:'2-digit', year:'numeric'
  });
  const day = 86400000;
  let milestones = [];
  addAll.addEventListener('click', () => downloadTetCalendar(milestones, 'lich-don-tet'));

  return (target, event) => {
    const { year, solar, yearName } = event;
    const entry = (id, name, time, timed = false) => ({
      id: `${id}-${solar ? 'solar' : 'lunar'}-${year}`, name, time, timed
    });
    milestones = [
      entry('giao-thua', solar ? 'Giao thừa Dương lịch' : 'Giao thừa Âm lịch', target, true),
      entry('mong-mot', solar ? 'Ngày đầu năm Dương lịch' : 'Mùng 1 Tết Nguyên Đán', target)
    ];
    if (!solar) {
      const daysBeforeTet = longLastLunarMonths.has(year) ? 8 : 7;
      milestones.unshift(entry('ong-cong-ong-tao', '23 tháng Chạp · Ông Công Ông Táo', target - daysBeforeTet * day));
      milestones.push(entry('ram-thang-gieng', 'Rằm tháng Giêng', target + 14 * day));
    }
    title.textContent = solar ? `Tết Dương lịch ${year}` : `Tết Âm lịch ${yearName} ${year}`;
    list.replaceChildren(...milestones.map(milestone => {
      const item = document.createElement('li');
      const details = document.createElement('div');
      const name = document.createElement('strong');
      const date = document.createElement('time');
      const add = document.createElement('button');
      name.textContent = milestone.name;
      date.textContent = `${milestone.timed ? '00:00 · ' : ''}${formatter.format(milestone.time)}`;
      date.dateTime = milestone.timed ? new Date(milestone.time).toISOString() : vietnamDay(milestone.time);
      add.type = 'button';
      add.className = 'outline-button';
      add.textContent = 'Thêm vào lịch';
      add.setAttribute('aria-label', `Thêm ${milestone.name} vào lịch`);
      add.addEventListener('click', () => downloadTetCalendar([milestone], milestone.id));
      details.append(name, date);
      item.append(details, add);
      return item;
    }));
  };
}

function vietnamDay(time) {
  return new Date(time + 7 * 3600000).toISOString().slice(0, 10);
}

function downloadTetCalendar(milestones, filename) {
  const stamp = time => new Date(time).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const date = time => vietnamDay(time).replaceAll('-', '');
  const events = milestones.flatMap(milestone => {
    const { id, name, time, timed } = milestone;
    return [
      'BEGIN:VEVENT',
      `UID:${id}@tet-viet`,
      `DTSTAMP:${stamp(Date.now())}`,
      timed ? `DTSTART:${stamp(time)}` : `DTSTART;VALUE=DATE:${date(time)}`,
      timed ? `DTEND:${stamp(time + 15 * 60000)}` : `DTEND;VALUE=DATE:${date(time + 86400000)}`,
      `SUMMARY:${name}`,
      'BEGIN:VALARM',
      timed ? 'TRIGGER:-PT30M' : 'TRIGGER:-P1D',
      'ACTION:DISPLAY',
      `DESCRIPTION:${name}`,
      'END:VALARM',
      'END:VEVENT'
    ];
  });
  const output = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Tet Viet//Lich don Tet//VI','CALSCALE:GREGORIAN',...events,'END:VCALENDAR',''].join('\r\n');
  const link = document.createElement('a');
  const url = URL.createObjectURL(new Blob([output], {type:'text/calendar;charset=utf-8'}));
  link.href = url;
  link.download = `${filename}.ics`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function setupFullscreenCountdown() {
  const hero = document.querySelector('.hero');
  const open = document.getElementById('fullscreen-open');
  const close = document.getElementById('fullscreen-exit');
  const outside = [...document.querySelectorAll('body > header, body > footer, main > :not(.hero)')];
  let active = false;

  function display(enable) {
    active = enable;
    hero.classList.toggle('countdown-stage', enable);
    document.body.classList.toggle('countdown-stage-open', enable);
    for (const element of outside) element.inert = enable;
    close.hidden = !enable;
    (enable ? close : open).focus();
  }

  open.addEventListener('click', async () => {
    try {
      await hero.requestFullscreen?.();
    } catch {
      // The fixed presentation view also works when fullscreen is blocked.
    }
    display(true);
  });
  close.addEventListener('click', async () => {
    if (document.fullscreenElement === hero) {
      try { await document.exitFullscreen(); } catch { return; }
    }
    if (active) display(false);
  });
  document.addEventListener('fullscreenchange', () => {
    if (active && document.fullscreenElement !== hero) display(false);
  });
  document.addEventListener('keydown', event => {
    if (active && event.key === 'Escape' && !document.fullscreenElement) display(false);
  });
}

async function openSharedGreetingCard() {
  const hash = location.hash;
  if (!hash.startsWith('#thiep=')) return;
  const dialog = document.getElementById('shared-card');
  const flip = document.getElementById('shared-card-flip');
  const open = document.getElementById('shared-card-open');
  const cover = document.getElementById('shared-card-cover');
  const front = document.getElementById('shared-card-front');
  const back = document.getElementById('shared-card-back');
  let data;
  try {
    if (hash.length > 6500) throw new Error('Invalid card');
    data = JSON.parse(decodeURIComponent(hash.slice(7)));
    if (data.v !== 1 || !Number.isInteger(data.year) || data.year < 2026 || !lunarNewYears[data.year] ||
        typeof data.solar !== 'boolean' ||
        ![data.to,data.from,data.wish,data.note].every(item => typeof item === 'string') ||
        data.to.length > 48 || data.from.length > 48 || data.wish.length > 250 || data.note.length > 300) {
      throw new Error('Invalid card');
    }
  } catch {
    document.getElementById('card-status').textContent = 'Liên kết thiệp không hợp lệ.';
    location.hash = 'thiep-tet';
    return;
  }

  const { animal, yearName } = zodiacForYear(data.year);
  document.getElementById('shared-card-title').textContent = data.solar ? `Thiệp năm mới ${data.year}` : `Thiệp xuân ${yearName} ${data.year}`;
  document.getElementById('shared-card-to').textContent = data.to ? `Gửi ${data.to}` : 'Chúc mừng năm mới!';
  document.getElementById('shared-card-wish').textContent = data.wish;
  document.getElementById('shared-card-note').textContent = data.note;
  document.getElementById('shared-card-from').textContent = data.from ? `Từ ${data.from}` : '';
  open.addEventListener('click', () => {
    const turned = flip.classList.toggle('is-open');
    open.setAttribute('aria-expanded', String(turned));
    front.setAttribute('aria-hidden', String(turned));
    back.setAttribute('aria-hidden', String(!turned));
    open.textContent = turned ? 'Xem mặt trước' : 'Mở thiệp';
  });
  document.getElementById('shared-card-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    const url = new URL(location.href);
    url.hash = 'thiep-tet';
    history.replaceState(null, '', url);
    document.getElementById('thiep-tet').scrollIntoView();
  });
  dialog.showModal();
  let image = null;
  if (!data.solar) {
    image = new Image();
    image.src = `assets/${animal.art}.webp`;
    try { await image.decode(); } catch { image = null; }
  }
  await document.fonts.ready;
  const ctx = cover.getContext('2d');
  if (ctx) drawGreetingCard(ctx, { ...data, yearName }, image, data.to, '', '');
}
