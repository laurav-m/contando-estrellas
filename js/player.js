// =======================================
// PLAYER.JS
// Gestiona al jugador y sus movimientos
// =======================================

let player = null;

function createPlayer(startX, startY) {

    player = {
        x: startX,
        y: startY,

        velocityX: 0,
        velocityY: 0,

        width: 18,

        direction: 1,

        currentPlatform: null,

        walkAnimation: 0
    };

    return player;
}

function respawnPlayer(respawnPoint) {

    player.x = respawnPoint.x;
    player.y = respawnPoint.y;

    player.velocityX = 0;
    player.velocityY = 0;

    player.currentPlatform = null;
}

function updatePlayer(deltaTime) {

    const movementDirection =
        (keys.right ? 1 : 0) -
        (keys.left ? 1 : 0);

    player.velocityX +=
        (movementDirection * 250 - player.velocityX)
        * Math.min(1, deltaTime * 14);

    if (movementDirection !== 0) {
        player.direction = movementDirection;
    }

    player.x += player.velocityX * deltaTime;

    applyGravity(deltaTime);

    player.walkAnimation +=
        Math.abs(player.velocityX) * deltaTime * 0.06;
}

function applyGravity(deltaTime) {

    player.velocityY = Math.min(
        900,
        player.velocityY + 1800 * deltaTime
    );

    player.y += player.velocityY * deltaTime;
}

function jumpPlayer() {

    player.velocityY = -640;
    player.currentPlatform = null;

    playSound("jump");
}

function playerDie() {

    if (invulnerabilityTime > 0) {
        return;
    }

    lives--;

    playSound("die");

    if (lives <= 0) {

        currentScreen = "gameOver";

        document.getElementById("op").textContent =
            "Has perdido la partida";

        show("over");

        return;
    }

    respawnPlayer(respawnPosition);
}

function drawPlayer() {

    if (!player) {
        return;
    }

    drawCharacter(
        ctx,
        player.x,
        player.y,
        0.62,
        {
            walk: player.walkAnimation,
            direction: player.direction,
            air: !player.currentPlatform
        }
    );
}