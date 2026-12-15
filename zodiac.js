const heavenlyStems = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const zodiacAnimals = [
  { branch:'Tý', animal:'Chuột', art:'mouse', call:'tiếng chuột chít chít', notes:[[0,.13,1250,1840,.05],[.19,.12,1450,2100,.04],[.39,.17,1210,1620,.05]] },
  { branch:'Sửu', animal:'Trâu', art:'buffalo', call:'tiếng trâu rống', notes:[[0,1.28,96,71,.22],[1.4,.4,80,59,.16]] },
  { branch:'Dần', animal:'Hổ', art:'tiger', call:'tiếng hổ gầm', notes:[[0,1.07,85,39,.82],[1.12,.54,60,34,.72]] },
  { branch:'Mão', animal:'Mèo', art:'cat', call:'tiếng mèo meo', notes:[[0,.67,470,275,.1],[.8,.49,520,315,.12]] },
  { branch:'Thìn', animal:'Rồng', art:'dragon', call:'tiếng rồng gầm tưởng tượng', notes:[[0,1.4,63,31,.9],[.11,1.1,110,46,.4],[1.47,.42,52,27,.75]] },
  { branch:'Tỵ', animal:'Rắn', art:'snake', call:'tiếng rắn rít', notes:[[0,1.37,2180,1460,1]] },
  { branch:'Ngọ', animal:'Ngựa', art:'horse', call:'tiếng ngựa hí', notes:[[0,.45,395,790,.18],[.45,.3,760,510,.2],[.74,.44,580,241,.25]] },
  { branch:'Mùi', animal:'Dê', art:'goat', call:'tiếng dê be be', notes:[[0,.67,306,248,.13],[.8,.55,345,266,.15]] },
  { branch:'Thân', animal:'Khỉ', art:'monkey', call:'tiếng khỉ kêu', notes:[[0,.19,374,520,.19],[.25,.2,427,648,.24],[.52,.13,560,369,.3],[.72,.35,690,421,.22]] },
  { branch:'Dậu', animal:'Gà', art:'rooster', call:'tiếng gà gáy', notes:[[0,.23,430,580,.12],[.24,.19,520,693,.13],[.44,.18,588,790,.14],[.62,.7,770,530,.12]] },
  { branch:'Tuất', animal:'Chó', art:'dog', call:'tiếng chó sủa', notes:[[0,.24,225,123,.64],[.36,.22,242,131,.65],[.73,.31,207,103,.64]] },
  { branch:'Hợi', animal:'Heo', art:'pig', call:'tiếng heo ụt ịt', notes:[[0,.24,123,74,.5],[.31,.21,153,92,.54],[.61,.4,190,89,.48]] }
];

function zodiacForYear(year) {
  const animal = zodiacAnimals[(year - 4) % zodiacAnimals.length];
  const yearName = `${heavenlyStems[(year - 4) % heavenlyStems.length]} ${animal.branch}`;
  return { animal, yearName };
}

function bindZodiacSound(button, status) {
  let animal;
  let stopSound;
  let playback = 0;
  button.addEventListener('click', async () => {
    if (!animal) return;
    const currentPlayback = ++playback;
    stopSound?.();
    try {
      const stop = await playZodiacCall(animal.notes, () => currentPlayback === playback);
      if (stop) {
        stopSound = stop;
        status.textContent = `Âm thanh mô phỏng · ${animal.call}.`;
      }
    } catch {
      if (currentPlayback === playback) status.textContent = 'Trình duyệt chưa phát được âm thanh. Bạn có thể thử lại.';
    }
  });
  return nextAnimal => {
    animal = nextAnimal;
    playback++;
    stopSound?.();
    stopSound = undefined;
    button.textContent = `▶ Nghe ${animal.call}`;
    status.textContent = 'Âm thanh mô phỏng.';
  };
}

function setupEventPicker(onDateChange) {
  const yearSelect = document.getElementById('event-year');
  const modeButtons = [...document.querySelectorAll('[data-holiday]')];
  const title = document.getElementById('event-title');
  const yearNumber = document.getElementById('event-number');
  const kicker = document.getElementById('event-kicker');
  const dateLabel = document.getElementById('event-date');
  const mascotTitle = document.getElementById('zodiac-title');
  const mascotImage = document.getElementById('zodiac-image');
  const mascotYear = document.getElementById('zodiac-year');
  const description = document.getElementById('zodiac-description');
  const calendarNote = document.getElementById('zodiac-calendar-note');
  const play = document.getElementById('zodiac-play');
  const status = document.getElementById('zodiac-audio-status');
  const footer = document.getElementById('footer-year');
  const hero = document.querySelector('.hero');
  const brandYear = document.querySelector('.brand-year');
  const years = Object.keys(lunarNewYears).map(Number).filter(year => year >= 2026);
  const vietnamDate = new Intl.DateTimeFormat('vi-VN', {
    timeZone:'Asia/Ho_Chi_Minh', weekday:'long', day:'2-digit', month:'2-digit', year:'numeric'
  });
  const params = new URLSearchParams(location.search);
  let mode = params.get('tet') === 'solar' ? 'solar' : 'lunar';
  const setSound = bindZodiacSound(play, status);

  function holidayTime(year, holiday) {
    const [month, day] = holiday === 'solar' ? [1, 1] : lunarNewYears[year];
    return Date.UTC(year, month - 1, day) - 7 * 3600000;
  }

  const requestedYear = Number(params.get('nam'));
  const upcomingYear = years.find(year => holidayTime(year, mode) + 86400000 > Date.now()) ?? years.at(-1);
  yearSelect.replaceChildren(...years.map(year => new Option(year, year)));
  yearSelect.value = years.includes(requestedYear) ? requestedYear : upcomingYear;

  function render(animate = false) {
    const year = Number(yearSelect.value);
    const solar = mode === 'solar';
    const { animal: selectedAnimal, yearName } = zodiacForYear(year);
    const holidayName = solar ? 'Tết Dương lịch' : 'Tết Nguyên Đán';
    const target = holidayTime(year, mode);
    modeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.holiday === mode)));
    hero.classList.toggle('solar', solar);
    brandYear.textContent = year;
    title.textContent = holidayName;
    kicker.textContent = solar ? 'CHÀO NĂM MỚI' : `MỪNG XUÂN ${yearName.toLocaleUpperCase('vi')}`;
    yearNumber.textContent = year;
    dateLabel.textContent = `${solar ? 'Ngày đầu năm' : 'Mùng 1 Tết'} · ${vietnamDate.format(target)}`;
    mascotYear.textContent = `LINH VẬT NĂM ${year}`;
    mascotTitle.replaceChildren(`${selectedAnimal.animal} đón xuân`, document.createElement('br'), ` ${yearName}`);
    const imagePath = `assets/${selectedAnimal.art}.webp`;
    const hasNewArt = mascotImage.getAttribute('src') !== imagePath;
    if (hasNewArt) mascotImage.src = imagePath;
    if (animate && hasNewArt) {
      mascotImage.decode().then(() => {
        if (mascotImage.getAttribute('src') === imagePath && mascotImage.getBoundingClientRect().top < innerHeight) {
          animateEffect(mascotImage, { distance: 7, duration: 460, opacity: .4 });
        }
      }).catch(() => {});
    }
    mascotImage.alt = `Tranh linh vật ${selectedAnimal.animal.toLocaleLowerCase('vi')} của năm ${yearName}`;
    description.textContent = `Trong 12 con giáp Việt Nam, chi ${selectedAnimal.branch} ứng với con ${selectedAnimal.animal.toLocaleLowerCase('vi')}.`;
    calendarNote.hidden = !solar;
    calendarNote.textContent = `Năm âm lịch ${yearName} bắt đầu vào ${vietnamDate.format(holidayTime(year, 'lunar'))}.`;
    footer.textContent = solar ? `Năm mới ${year}` : `Xuân ${yearName} ${year}`;
    document.title = `${holidayName} ${year} · Tết Việt`;
    setSound(selectedAnimal);
    onDateChange(target, { year, solar, yearName, animal: selectedAnimal });
    if (animate) {
      animateEffect(document.getElementById('hero-title'), { distance: 10, duration: 430 });
      animateEffect(dateLabel, { distance: 5, duration: 350 });
    }
  }

  function selectEvent() {
    const url = new URL(location.href);
    url.searchParams.set('tet', mode);
    url.searchParams.set('nam', yearSelect.value);
    history.replaceState(null, '', url);
    render(true);
  }
  for (const button of modeButtons) {
    button.addEventListener('click', () => {
      if (mode === button.dataset.holiday) return;
      mode = button.dataset.holiday;
      selectEvent();
    });
  }
  yearSelect.addEventListener('change', selectEvent);
  render();
}

let zodiacAudio;
let zodiacNoise;

async function playZodiacCall(notes, stillSelected) {
  zodiacAudio ??= new AudioContext();
  await zodiacAudio.resume();
  if (!stillSelected()) return;
  const audio = zodiacAudio;
  if (!zodiacNoise) {
    zodiacNoise = audio.createBuffer(1, 2 * audio.sampleRate, audio.sampleRate);
    const samples = zodiacNoise.getChannelData(0);
    for (let index = 0; index < samples.length; index++) samples[index] = 2 * Math.random() - 1;
  }
  const master = audio.createGain();
  const start = audio.currentTime + .025;
  const length = Math.max(...notes.map(([offset, duration]) => offset + duration));
  master.gain.value = .32;
  master.connect(audio.destination);
  for (const [offset, duration, from, to, breath] of notes) {
    const time = start + offset;
    const voice = audio.createOscillator();
    const noise = audio.createBufferSource();
    const tone = audio.createGain();
    const air = audio.createGain();
    const filter = audio.createBiquadFilter();
    const envelope = audio.createGain();
    const vibrato = audio.createOscillator();
    const depth = audio.createGain();
    voice.type = from < 700 ? 'sawtooth' : 'sine';
    voice.frequency.setValueAtTime(from, time);
    voice.frequency.exponentialRampToValueAtTime(to, time + duration);
    vibrato.frequency.value = from < 350 ? 17 : 8;
    depth.gain.value = from * .074;
    vibrato.connect(depth).connect(voice.frequency);
    noise.buffer = zodiacNoise;
    filter.type = 'bandpass';
    filter.frequency.value = breath === 1 ? 3000 : from < 300 ? 580 : 1400;
    filter.Q.value = .7;
    tone.gain.value = (1 - breath) * .67;
    air.gain.value = breath * 1.25;
    envelope.gain.setValueAtTime(.001, time);
    envelope.gain.exponentialRampToValueAtTime(1, time + Math.min(.12, duration * .24));
    envelope.gain.exponentialRampToValueAtTime(.001, time + duration);
    voice.connect(tone).connect(envelope);
    noise.connect(filter).connect(air).connect(envelope);
    envelope.connect(master);
    for (const source of [voice, noise, vibrato]) {
      source.start(time);
      source.stop(time + duration);
    }
  }
  const cleanup = setTimeout(() => master.disconnect(), (length + .15) * 1000);
  return () => {
    clearTimeout(cleanup);
    master.disconnect();
  };
}

function setupBirthZodiac() {
  const form = document.getElementById('birth-form');
  const dateInput = document.getElementById('birth-date');
  const result = document.getElementById('birth-result');
  const title = document.getElementById('birth-result-title');
  const image = document.getElementById('birth-image');
  const explanation = document.getElementById('birth-explanation');
  const setSound = bindZodiacSound(
    document.getElementById('birth-play'),
    document.getElementById('birth-audio-status')
  );
  const dateFormat = new Intl.DateTimeFormat('vi-VN', {
    timeZone:'UTC', day:'2-digit', month:'2-digit', year:'numeric'
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!dateInput.checkValidity()) return;
    const [year, month, day] = dateInput.value.split('-').map(Number);
    const [tetMonth, tetDay] = lunarNewYears[year];
    const birth = Date.UTC(year, month - 1, day);
    const tet = Date.UTC(year, tetMonth - 1, tetDay);
    const beforeTet = birth < tet;
    const lunarYear = beforeTet ? year - 1 : year;
    const { animal, yearName } = zodiacForYear(lunarYear);
    title.textContent = `Tuổi ${yearName} · ${animal.animal}`;
    image.src = `assets/${animal.art}.webp`;
    image.alt = `Tranh linh vật ${animal.animal.toLocaleLowerCase('vi')}`;
    const relation = beforeTet ? 'trước' : birth === tet ? 'đúng vào' : 'sau';
    explanation.textContent = `Bạn sinh ngày ${dateFormat.format(birth)}, ${relation} mùng 1 Tết ${year} (${dateFormat.format(tet)}), nên thuộc năm âm lịch ${yearName} ${lunarYear}.`;
    setSound(animal);
    result.hidden = false;
    animateEffect(result, { duration: 450 });
    title.focus();
  });
}
