const tetMusic = document.getElementById('music-track');
const musicToggle = document.getElementById('music-toggle');
const musicLabel = document.getElementById('music-label');
const musicVolume = document.getElementById('music-volume');
const musicSong = document.getElementById('music-song');
const musicStatus = document.getElementById('music-status');
let autoPlay = true;
let playRequest = 0;
const backgroundSongs = [...document.getElementById('music-background').children];
const artistDialog = document.getElementById('artist-music');
const artistSong = document.getElementById('artist-music-song');
const artistPlayer = document.getElementById('artist-music-player');
const artistLink = document.getElementById('artist-music-link');
const catalogGroup = document.getElementById('music-catalog');
const catalogOptions = [...artistSong.options].map(option => option.cloneNode(true));
catalogGroup.append(...catalogOptions);
let catalogRequest;

function selectedCatalogIndex() {
  return catalogOptions.indexOf(musicSong.selectedOptions[0]);
}

try {
  const storedVolume = localStorage.getItem('tet-music-volume');
  if (storedVolume !== null && /^\d{1,3}$/.test(storedVolume) && Number(storedVolume) <= 100) {
    musicVolume.value = storedVolume;
  }
  autoPlay = localStorage.getItem('tet-music-autoplay') !== 'off';
} catch {
  // Use the default preferences when browser storage is unavailable.
}

function saveMusicPreference(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The setting still applies for this visit.
  }
}

function setMusicVolume() {
  tetMusic.volume = Number(musicVolume.value) / 100;
  tetMusic.muted = musicVolume.value === '0';
}
setMusicVolume();

function updateMusicButton() {
  const playing = artistDialog.open || (!tetMusic.paused && !tetMusic.ended);
  musicToggle.setAttribute('aria-pressed', String(playing));
  musicLabel.textContent = playing ? 'Tắt nhạc Tết' : 'Bật nhạc Tết';
}

function showMusicMessage(message) {
  musicStatus.textContent = message;
  musicStatus.hidden = !message;
}

async function playTetMusic() {
  const request = ++playRequest;
  showMusicMessage('');
  try {
    await tetMusic.play();
  } catch (error) {
    if (request !== playRequest || error.name === 'AbortError') return;
    showMusicMessage(error.name === 'NotAllowedError'
      ? 'Bấm Bật nhạc Tết để phát danh sách.'
      : 'Chưa phát được bản nhạc. Hãy thử chọn bài khác.');
    updateMusicButton();
  }
}

function loadSelectedSong(shouldPlay) {
  playRequest++;
  tetMusic.src = `assets/${musicSong.value}.mp3`;
  showMusicMessage('');
  if (shouldPlay) playTetMusic();
}

musicVolume.addEventListener('input', () => {
  setMusicVolume();
  saveMusicPreference('tet-music-volume', musicVolume.value);
});

musicToggle.addEventListener('click', () => {
  const catalogIndex = selectedCatalogIndex();
  if (catalogIndex >= 0) {
    playRequest++;
    tetMusic.pause();
    showMusicMessage('');
    artistSong.selectedIndex = catalogIndex;
    artistDialog.showModal();
    loadArtistSong();
    updateMusicButton();
    refreshMusicCatalog();
    return;
  }
  if (!tetMusic.paused && !tetMusic.ended) {
    playRequest++;
    tetMusic.pause();
    saveMusicPreference('tet-music-autoplay', 'off');
    showMusicMessage('');
  } else {
    saveMusicPreference('tet-music-autoplay', 'on');
    playTetMusic();
  }
});

musicSong.addEventListener('change', () => {
  if (selectedCatalogIndex() >= 0) {
    playRequest++;
    tetMusic.pause();
    showMusicMessage('Bấm Bật nhạc Tết để mở bài đã chọn.');
    updateMusicButton();
    return;
  }
  loadSelectedSong(!tetMusic.paused && !tetMusic.ended);
});

tetMusic.addEventListener('ended', () => {
  if (selectedCatalogIndex() >= 0) return;
  const position = backgroundSongs.findIndex(option => option.selected);
  musicSong.value = backgroundSongs[(position + 1) % backgroundSongs.length].value;
  loadSelectedSong(true);
});
tetMusic.addEventListener('play', updateMusicButton);
tetMusic.addEventListener('pause', updateMusicButton);
tetMusic.addEventListener('error', () => {
  updateMusicButton();
  showMusicMessage('Chưa tải được bản nhạc. Hãy thử chọn bài khác.');
});

function refreshMusicCatalog() {
  if (catalogRequest) return catalogRequest;
  const options = [...artistSong.options];
  const ids = options.map(option => Number(option.value.split('?i=')[1]));
  const lookup = new URL('https://itunes.apple.com/lookup');
  lookup.search = new URLSearchParams({ id: ids.join(','), country: 'vn', entity: 'song' });
  catalogRequest = fetch(lookup, { signal: AbortSignal.timeout(5000) })
    .then(response => {
      if (!response.ok) throw new Error('Unable to load the music catalog');
      return response.json();
    })
    .then(({ results }) => {
      const catalog = new Map(results.map(track => [track.trackId, track]));
      options.forEach((option, index) => {
        const track = catalog.get(ids[index]);
        if (typeof track?.trackName !== 'string' || typeof track.artistName !== 'string' ||
            !Number.isSafeInteger(track.collectionId)) return;
        option.textContent = `${track.trackName} · ${track.artistName}`;
        option.value = `${track.collectionId}?i=${ids[index]}`;
        catalogOptions[index].textContent = option.textContent;
        catalogOptions[index].value = option.value;
      });
    })
    .catch(() => {
      // The verified built-in list remains usable if the catalog is unavailable.
      catalogRequest = undefined;
    });
  return catalogRequest;
}

function loadArtistSong() {
  const album = artistSong.value;
  artistPlayer.src = `https://embed.music.apple.com/vn/album/${album}`;
  artistLink.href = `https://music.apple.com/vn/album/${album}`;
}

artistSong.addEventListener('change', () => {
  catalogOptions[artistSong.selectedIndex].selected = true;
  loadArtistSong();
});
document.getElementById('artist-music-close').addEventListener('click', () => artistDialog.close());
document.getElementById('artist-music-stop').addEventListener('click', () => artistDialog.close());
artistDialog.addEventListener('close', () => {
  artistPlayer.removeAttribute('src');
  updateMusicButton();
});

if (autoPlay) playTetMusic();
