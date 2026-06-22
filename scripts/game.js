const PLAYER_SPEED = 250;
const PLAYER_W = 80;
const PLAYER_H = 80;

const ENEMY_ROWS = 4;
const ENEMY_COLS = 10;
const ENEMY_W = 40;
const ENEMY_H = 40;
const ENEMY_GAP_X = 14;
const ENEMY_GAP_Y = 14;
const ENEMY_BASE_SPEED = 35;

const PBULLET_SPEED = 520;
const EBULLET_SPEED = 180;
const SHOOT_COOLDOWN_MS = 420;
const ENEMY_SHOOT_MS = 1300;

const ROW_POINTS = [60, 30, 10, 10];

const ROW_CLASS = ['enemy-hard', 'enemy-mid', 'enemy-easy', 'enemy-easy'];

let player = null;

let enemies = [];
let dirX = 1;
let needsDrop = false;
let enemySpeed = ENEMY_BASE_SPEED;

let playerBullets = [];
let enemyBullets = [];
let shootCooldown = 0;
let enemyShootTimer = 0;

let isInvincible = false;

function getContainer() {
  return document.querySelector('.entities');         
}

function aabb(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function makeEl(className, w, h) {
  const el = document.createElement('div');
  el.className = className;
  el.style.cssText = `
    position: absolute;
    width:  ${w}px;
    height: ${h}px;
    top: 0;
    left: 0;
  `;
  return el;
}

function initPlayer() {
  const x = GAME_WIDTH / 2 - PLAYER_W / 2;
  const y = GAME_HEIGHT - PLAYER_H - 20;

  const el = makeEl('player', PLAYER_W, PLAYER_H);
  getContainer().appendChild(el);
  setPosition(el, x, y);

  player = { x, y, width: PLAYER_W, height: PLAYER_H, el };
}

function updatePlayer(dtSec) {
  if (gameState.input.moveLeft) player.x -= PLAYER_SPEED * dtSec;
  if (gameState.input.moveRight) player.x += PLAYER_SPEED * dtSec;

  player.x = clamp(player.x, 0, GAME_WIDTH - player.width);

  setPosition(player.el, player.x, player.y);
}

function resetPlayer() {
  player.x = GAME_WIDTH / 2 - PLAYER_W / 2;
  player.y = GAME_HEIGHT - PLAYER_H - 20;
  setPosition(player.el, player.x, player.y);
  isInvincible = false;
}

function spawnEnemyGrid() {
  enemies = [];
  dirX = 1;
  needsDrop = false;
  enemySpeed = ENEMY_BASE_SPEED;

  const gridW = ENEMY_COLS * (ENEMY_W + ENEMY_GAP_X) - ENEMY_GAP_X;
  const startX = Math.round((GAME_WIDTH - gridW) / 2);
  const startY = 60;

  const container = getContainer();

  for (let row = 0; row < ENEMY_ROWS; row++) {
    for (let col = 0; col < ENEMY_COLS; col++) {
      const x = startX + col * (ENEMY_W + ENEMY_GAP_X);
      const y = startY + row * (ENEMY_H + ENEMY_GAP_Y);

      const el = makeEl(ROW_CLASS[row], ENEMY_W, ENEMY_H);
      container.appendChild(el);
      setPosition(el, x, y);

      enemies.push({
        x, y,
        width: ENEMY_W,
        height: ENEMY_H,
        el,
        alive: true,
        points: ROW_POINTS[row] ?? 10,
      });
    }
  }
}

function updateEnemies(dtSec) {
  const alive = enemies.filter(e => e.alive);
  if (alive.length === 0) return;

  const killed = enemies.length - alive.length;
  enemySpeed = ENEMY_BASE_SPEED + killed * 2.5;

  if (needsDrop) {
    for (const e of alive) {
      e.y += ENEMY_H + ENEMY_GAP_Y / 2;
    }
    dirX *= -1;
    needsDrop = false;
  } else {
    for (const e of alive) {
      e.x += dirX * enemySpeed * dtSec;
    }

    const hitWall = alive.some(
      e => e.x <= 0 || e.x + e.width >= GAME_WIDTH
    );

    if (hitWall) needsDrop = true;
  }

  for (const e of alive) {
    setPosition(e.el, e.x, e.y);
  }
}

function killEnemy(enemy) {
  enemy.alive = false;
  enemy.el.style.display = 'none';
  addScore(enemy.points);
}

function resetEnemies() {
  enemies.forEach(e => e.el.remove());
  spawnEnemyGrid();
}

function getAliveEnemies() {
  return enemies.filter(e => e.alive);
}

function tryPlayerShoot() {
  if (!gameState.input.shoot) return;
  if (shootCooldown > 0) return;

  const x = player.x + player.width / 2 - 2;
  const y = player.y - 16;
  const el = makeEl('bullet-player', 4, 16);

  getContainer().appendChild(el);
  setPositionFast(el, x, y);

  playerBullets.push({ x, y, width: 4, height: 16, el });
  shootCooldown = SHOOT_COOLDOWN_MS;
}

function spawnEnemyBullet() {
  const alive = getAliveEnemies();
  if (alive.length === 0) return;

  const shooter = alive[Math.floor(Math.random() * alive.length)];

  const x = shooter.x + shooter.width / 2 - 2;
  const y = shooter.y + shooter.height;
  const el = makeEl('bullet-enemy', 4, 16);

  getContainer().appendChild(el);
  setPositionFast(el, x, y);

  enemyBullets.push({ x, y, width: 4, height: 16, el });
}

function updateBullets(dt, dtSec) {
  if (shootCooldown > 0) shootCooldown -= dt;

  enemyShootTimer += dt;

  if (enemyShootTimer >= ENEMY_SHOOT_MS) {
    spawnEnemyBullet();
    enemyShootTimer = 0;
  }

  for (let i = playerBullets.length - 1; i >= 0; i--) {
    const b = playerBullets[i];

    b.y -= PBULLET_SPEED * dtSec;
    setPositionFast(b.el, b.x, b.y);

    if (b.y + b.height < 0) {
      b.el.remove();
      playerBullets.splice(i, 1);
    }
  }

  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const b = enemyBullets[i];

    b.y += EBULLET_SPEED * dtSec;
    setPositionFast(b.el, b.x, b.y);

    if (b.y > GAME_HEIGHT) {
      b.el.remove();
      enemyBullets.splice(i, 1);
    }
  }
}

function resetBullets() {
  [...playerBullets, ...enemyBullets].forEach(b => b.el.remove());

  playerBullets = [];
  enemyBullets = [];
  shootCooldown = 0;
  enemyShootTimer = 0;
}

function checkCollisions() {
  const alive = getAliveEnemies();

  for (let bi = playerBullets.length - 1; bi >= 0; bi--) {
    let hit = false;

    for (let ei = alive.length - 1; ei >= 0; ei--) {
      if (aabb(playerBullets[bi], alive[ei])) {
        playerBullets[bi].el.remove();
        playerBullets.splice(bi, 1);
        killEnemy(alive[ei]);
        hit = true;
        break;
      }
    }

    if (hit) continue;
  }

  if (!isInvincible) {
    for (let bi = enemyBullets.length - 1; bi >= 0; bi--) {
      if (aabb(enemyBullets[bi], player)) {
        enemyBullets[bi].el.remove();
        enemyBullets.splice(bi, 1);
        handlePlayerHit();
        break;
      }
    }
  }

  const invaded = alive.some(
    e => e.y + e.height >= GAME_HEIGHT - 50
  );

  if (invaded) {
    gameState.lives = 0;
    triggerGameOver();
  }

  if (alive.length === 0 && !gameState.isGameOver) {
    addScore(500);
    triggerGameOver(true);
  }
}

function handlePlayerHit() {
  loseLife();

  isInvincible = true;
  player.el.style.opacity = '0.4';

  setTimeout(() => {
    isInvincible = false;
    player.el.style.opacity = '1';
  }, 1000); /*changed invincibility sec from 2000ms to 1000ms 
            since 2000 is too slow during game play*/
}

function setup() {
  initPlayer();
  spawnEnemyGrid();
}

function teardown() {
  if (player && player.el) player.el.remove();

  resetBullets();

  enemies.forEach(e => e.el.remove());
  enemies = [];
}

registerUpdate(function (dt) {
  const dtSec = dt / 1000;

  updatePlayer(dtSec);
  tryPlayerShoot();
  updateEnemies(dtSec);
  updateBullets(dt, dtSec);
  checkCollisions();
});

registerRender(function (_dt) {
});

on('onRestart', function () {
  teardown();
  setup();
});

setup();