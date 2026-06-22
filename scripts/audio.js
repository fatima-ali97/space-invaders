const BASE = './assets/audio/';

const TRACKS = {
  menu:    { src: BASE + 'menu.wav',             loop: true,  volume: 0.50 },
  battle:  { src: BASE + 'battle.wav',            loop: true,  volume: 0.50 },
  loading: { src: BASE + 'loading.wav',           loop: true,  volume: 0.50 },
  pause:   { src: BASE + 'slow-travel.wav',       loop: true,  volume: 0.50 },
  win:     { src: BASE + 'meet-the-princess.wav', loop: false, volume: 0.50 },
  lose:    { src: BASE + 'in-the-wreckage.wav',   loop: false, volume: 0.50 },
};

const SFX = {
  startLevel: { src: BASE + 'fx/start-level.wav', volume: 0.50 },
};

const audioCache = {};
const sfxCache   = {};
let currentBGM   = null;
let masterVol    = 1.0;
let muted        = false;

function getOrCreate(name) {
  if (audioCache[name]) return audioCache[name];
  const def = TRACKS[name];
  if (!def) return null;

  const audio   = new Audio(def.src);
  audio.loop    = def.loop ?? false;
  audio.volume  = (def.volume ?? 0.5) * masterVol;
  audio.preload = 'auto';
  audioCache[name] = audio;
  return audio;
}

function trackVolume(name) {
  return (TRACKS[name]?.volume ?? 0.5) * masterVol;
}

function preload() {
  for (const name of Object.keys(TRACKS)) getOrCreate(name);
  for (const name of Object.keys(SFX)) {
    const def      = SFX[name];
    const a        = new Audio(def.src);
    a.preload      = 'auto';
    a.volume       = (def.volume ?? 0.5) * masterVol;
    sfxCache[name] = a;
  }
}

function playBGM(name) {
  if (muted) { currentBGM = name; return; }
  if (currentBGM === name) return;

  if (currentBGM && audioCache[currentBGM]) {
    audioCache[currentBGM].pause();
    audioCache[currentBGM].currentTime = 0;
  }

  const audio = getOrCreate(name);
  if (!audio) return;

  currentBGM        = name;
  audio.currentTime = 0;
  audio.volume      = trackVolume(name);
  audio.play().catch(() => {});
}

function stopBGM() {
  if (currentBGM && audioCache[currentBGM]) {
    audioCache[currentBGM].pause();
    audioCache[currentBGM].currentTime = 0;
  }
  currentBGM = null;
}

function pauseBGM() {
  if (currentBGM && audioCache[currentBGM]) {
    audioCache[currentBGM].pause();
  }
}

function resumeBGM() {
  if (muted) return;
  if (currentBGM && audioCache[currentBGM]) {
    const audio  = audioCache[currentBGM];
    audio.volume = trackVolume(currentBGM);
    audio.play().catch(() => {});
  }
}

function playSFX(name) {
  if (muted) return;
  const template = sfxCache[name];
  if (!template) return;

  const clone  = template.cloneNode();
  clone.volume = (SFX[name].volume ?? 0.5) * masterVol;
  clone.play().catch(() => {});
  clone.addEventListener('ended', () => clone.remove?.());
}

function toggleMute() {
  muted = !muted;

  if (muted) {
    Object.values(audioCache).forEach(a => { a.pause(); a.volume = 0; });
  } else if (currentBGM && audioCache[currentBGM]) {
    const audio  = audioCache[currentBGM];
    audio.volume = trackVolume(currentBGM);
    audio.play().catch(() => {});
  }

  return muted;
}

function isMuted() {
  return muted;
}

function setMasterVolume(v) {
  masterVol = Math.max(0, Math.min(1, v));
  if (currentBGM && audioCache[currentBGM]) {
    audioCache[currentBGM].volume = trackVolume(currentBGM);
  }
}
