const tetMusic = document.getElementById('music-track');
const musicToggle = document.getElementById('music-toggle');
const musicLabel = document.getElementById('music-label');
const musicVolume = document.getElementById('music-volume');
const musicStatus = document.getElementById('music-status');

try {
  const storedVolume = localStorage.getItem('tet-music-volume');
  if (storedVolume !== null && /^\d{1,3}$/.test(storedVolume) && Number(storedVolume) <= 100) {
    musicVolume.value = storedVolume;
  }
} catch {
  // Use the default volume when browser storage is unavailable.
}
tetMusic.volume = Number(musicVolume.value) / 100;
tetMusic.muted = musicVolume.value === '0';

function updateMusicButton() {
  const playing = !tetMusic.paused;
  musicToggle.setAttribute('aria-pressed', String(playing));
  musicLabel.textContent = playing ? 'Tắt nhạc Tết' : 'Bật nhạc Tết';
}

function showMusicMessage(message) {
  musicStatus.textContent = message;
  musicStatus.hidden = !message;
}

musicVolume.addEventListener('input', () => {
  tetMusic.volume = Number(musicVolume.value) / 100;
  tetMusic.muted = musicVolume.value === '0';
  try {
    localStorage.setItem('tet-music-volume', musicVolume.value);
  } catch {
    // The current volume still applies for this visit.
  }
});

musicToggle.addEventListener('click', async () => {
  showMusicMessage('');
  if (!tetMusic.paused) {
    tetMusic.pause();
    return;
  }
  try {
    await tetMusic.play();
  } catch (error) {
    if (error.name !== 'AbortError') showMusicMessage('Chưa phát được nhạc. Bạn có thể bấm bật lại.');
    updateMusicButton();
  }
});
tetMusic.addEventListener('play', updateMusicButton);
tetMusic.addEventListener('pause', updateMusicButton);
tetMusic.addEventListener('error', () => {
  updateMusicButton();
  showMusicMessage('Chưa tải được nhạc Tết.');
});
