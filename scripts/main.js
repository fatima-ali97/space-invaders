
const KEYS = {
  LEFT: "ArrowLeft",
  RIGHT: "ArrowRight",
  UP: "ArrowUp",
  DOWN: "ArrowDown",
  SPACE: " ",
  ESCAPE: "Escape",
};

const GAME_WIDTH = 800;
const GAME_HEIGHT = 600;


function updateGameScale() {
  const scale = Math.min(window.innerWidth / GAME_WIDTH, window.innerHeight / GAME_HEIGHT, 1);
  document.documentElement.style.setProperty('--game-scale', scale);
}
window.addEventListener('resize', updateGameScale);
updateGameScale();

const gameState = {
  isPaused: false,
  isGameOver: false,


  score: 0,    
  lives: 3, 
  elapsed: 0,  
  lastTimestamp: 0,  

  input: {
    moveLeft: false,
    moveRight: false,
    moveUp: false,
    moveDown: false,
    shoot: false,
  },
};

let rafId = 0;

// dt is computed every frame and capped to prevent long GC pause.
const MAX_DT = 50; 


const _callbacks = {
  onScore: null,
  onDeath: null,
  onPause: null,
  onResume: null,
  onRestart: null,
  onGameOver: null,
  onWin: null,
};

function on(event, fn) {
  if (event in _callbacks) _callbacks[event] = fn;
}

function addScore(points) {
  gameState.score += points;
  if (_callbacks.onScore) _callbacks.onScore(gameState.score);
}

function loseLife() {
  gameState.lives--;
  if (_callbacks.onDeath) _callbacks.onDeath(gameState.lives);
  if (gameState.lives <= 0)
    triggerGameOver();
}

//added won = false so i can flag when its a win/lose 
function triggerGameOver(won = false) {
  gameState.isGameOver = true;
  if (won) {
    if (_callbacks.onWin) _callbacks.onWin();
  } else {
    if (_callbacks.onGameOver) _callbacks.onGameOver();
  }
  cancelAnimationFrame(rafId);
}


let _update = null;
let _render = null;

function registerUpdate(fn) { _update = fn; }
function registerRender(fn) { _render = fn; }


function gameLoop(t) {
  // calc delta time
  if (gameState.lastTimestamp === 0) gameState.lastTimestamp = t;
  const dt = Math.min(t - gameState.lastTimestamp, MAX_DT);
  gameState.lastTimestamp = t;



  const fps = sampleFPS(t);
  if (Math.floor(t / 1000) !== Math.floor((t - dt) / 1000)) {
    console.log(`FPS: ${fps}`); 
  }

  if (!gameState.isPaused && !gameState.isGameOver) {
    gameState.elapsed += dt;
  }

  if (_update && !gameState.isPaused && !gameState.isGameOver) {
    _update(dt);
  }

  if (_render) {
    _render(dt);
  }

  if (!gameState.isGameOver) {
    rafId = requestAnimationFrame(gameLoop);
  }
}


function pause() { // call or use RAF on pause
  if (gameState.isPaused || gameState.isGameOver) return;
  gameState.isPaused = true;
  cancelAnimationFrame(rafId);
  rafId = 0;
  if (_callbacks.onPause) _callbacks.onPause();
}

function resume() {
  if (!gameState.isPaused || gameState.isGameOver) return;
  gameState.isPaused = false;
  gameState.lastTimestamp = 0;           // reset so dt doesn't spike after a long pause
  rafId = requestAnimationFrame(gameLoop);
  if (_callbacks.onResume) _callbacks.onResume();
}

function restart() {
  cancelAnimationFrame(rafId);
  rafId = 0;

  // reset all state vars
  gameState.isPaused = false;
  gameState.isGameOver = false;
  gameState.score = 0;
  gameState.lives = 3;
  gameState.elapsed = 0;
  gameState.lastTimestamp = 0;

  Object.keys(gameState.input).forEach(k => gameState.input[k] = false);

  if (_callbacks.onRestart) _callbacks.onRestart();

  rafId = requestAnimationFrame(gameLoop);
}



function onKeyDown(e) {
  if (e.key === KEYS.ESCAPE) {
    if (gameState.isGameOver) return;
    gameState.isPaused ? resume() : pause();
    return;
  }


  if (e.repeat) return;
  if (gameState.isPaused || gameState.isGameOver) return;

  switch (e.key) {
    case KEYS.LEFT: gameState.input.moveLeft = true; break;
    case KEYS.RIGHT: gameState.input.moveRight = true; break;
    case KEYS.UP: gameState.input.moveUp = true; break;
    case KEYS.DOWN: gameState.input.moveDown = true; break;
    case KEYS.SPACE: gameState.input.shoot = true; break;
  }
}

function onKeyUp(e) {
  switch (e.key) {
    case KEYS.LEFT: gameState.input.moveLeft = false; break;
    case KEYS.RIGHT: gameState.input.moveRight = false; break;
    case KEYS.UP: gameState.input.moveUp = false; break;
    case KEYS.DOWN: gameState.input.moveDown = false; break;
    case KEYS.SPACE: gameState.input.shoot = false; break;
  }
}

window.addEventListener("keydown", onKeyDown);
window.addEventListener("keyup", onKeyUp);


function setPosition($el, x, y) { //for static/slow elements
  $el.style.transform = `translate(${x}px, ${y}px)`;
}

function setPositionFast($el, x, y) { // for bullets/projectiles that move every frame
  $el.style.transform = `translate(${x}px, ${y}px)`;
}

function setSize($el, width, height = "auto") {
  $el.style.width = `${width}px`;
  $el.style.height = height === "auto" ? "auto" : `${height}px`;
}


// JUST FOR TESTING DON'T USE IT IN GAME!
let _fpsSamples = [];
let _lastFpsTime = 0;

function sampleFPS(t) {
  _fpsSamples.push(t);
  _fpsSamples = _fpsSamples.filter(s => t - s < 1000);
  return _fpsSamples.length;
}

function clamp(value, min, max) {// to keep the player inside the game area
  return Math.max(min, Math.min(max, value));
}

function startEngine() {
  gameState.lastTimestamp = 0;
  rafId = requestAnimationFrame(gameLoop);
}





document.addEventListener('DOMContentLoaded', () => {
  preload();

  // Restore mute preference from previous page
  if (localStorage.getItem('audioMuted') === 'true') {
    toggleMute();
  }

  const audioToggle = document.getElementById('audio-toggle');
  const audioIcon   = document.getElementById('audio-icon');
  if (audioToggle) {
    if (isMuted()) audioIcon.textContent = 'volume_off';

    audioToggle.addEventListener('click', (e) => {
      e.preventDefault();
      const muted = toggleMute();
      audioIcon.textContent = muted ? 'volume_off' : 'volume_up';
      localStorage.setItem('audioMuted', muted);
    });
  }

  // Detect which page we're on
  const isGamePage = !!document.querySelector('.entities');

  if (isGamePage) {
    playSFX('startLevel');
    setTimeout(() => playBGM('battle'), 800);
  } else {
    playBGM('menu');
  }

 
  function unlockAudio() {
    if (isGamePage) {
      playBGM('battle');
    } else {
      playBGM('menu');
    }
    document.removeEventListener('click', unlockAudio);
    document.removeEventListener('keydown', unlockAudio);
  }
  document.addEventListener('click', unlockAudio, { once: true });
  document.addEventListener('keydown', unlockAudio, { once: true });

  startEngine();
  const pauseBtn = document.querySelector('.pause-btn');
  const pauseMenu = document.getElementById('pause-menu');
  const timerel = document.querySelector('.timer p');
  const scoreEl = document.getElementById('score-value');

  pauseBtn.addEventListener('click', () => {
    pause();
  });

  document.getElementById('btn-continue').addEventListener('click', () => {
    resume();
    pauseMenu.style.display = 'none';
  });

  document.getElementById('btn-mainmenu').addEventListener('click', () => {
    window.location.href = 'index.html';
  });

  document.getElementById('btn-restart').addEventListener('click', () => {
    pauseMenu.style.display = 'none';
    doRestart();
  });


  on('onPause', () => {
    pauseMenu.style.display = 'flex';
    pauseBGM();
    playBGM('pause');
  });

  on('onResume', () => {
    pauseMenu.style.display = 'none';
    playBGM('battle');
  });

  on('onDeath', (livesRemaining) => {
    const lifeIndex = livesRemaining + 1;
    const heart = document.getElementById(`life${lifeIndex}`);
    if (heart) heart.classList.add('lost');
  });
  on('onScore', (score) => {
    scoreEl.textContent = score;
  });

  on('onGameOver', () => {
    document.getElementById('loseScore').textContent = 'Final score : ' + gameState.score;
    document.querySelector('.lose').style.display = 'flex';
    playBGM('lose');
  });

  on('onWin', () => {
    document.getElementById('winScore').textContent = 'Final score : ' + gameState.score;
    document.querySelector('.win').style.display = 'flex';
    playBGM('win');
  });

  // restarts page with lives and scores restarted too
  function doRestart() {
    document.querySelector('.win').style.display = 'none';
    document.querySelector('.lose').style.display = 'none';
    document.querySelectorAll('.life').forEach(l => l.classList.remove('lost'));
    scoreEl.textContent = '0';
    playSFX('startLevel');
    setTimeout(() => playBGM('battle'), 800);
    restart();
  }

  document.getElementById('btn-win-restart').addEventListener('click', doRestart);
  document.getElementById('btn-lose-restart').addEventListener('click', doRestart);

  function updateTimer() {
    const totalSeconds = Math.floor(gameState.elapsed / 1000);

    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    timerel.textContent =
      `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    requestAnimationFrame(updateTimer);
  }
  requestAnimationFrame(updateTimer);
});

