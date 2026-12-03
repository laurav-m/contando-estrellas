// =======================================
// RENDERER.JS
// Todo el dibujo del juego
// =======================================

// Canvas global
const canvas = document.getElementById("c");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;

// =======================================
// UTILIDADES DE DIBUJO
// =======================================

function drawGradient(topColor, bottomColor) {

    const gradient =
        ctx.createLinearGradient(
            0,
            0,
            0,
            GAME_HEIGHT
        );

    gradient.addColorStop(0, topColor);
    gradient.addColorStop(1, bottomColor);

    ctx.fillStyle = gradient;

    ctx.fillRect(
        0,
        0,
        GAME_WIDTH,
        GAME_HEIGHT
    );
}

function drawStarShape(
    x,
    y,
    outerRadius,
    innerRadius,
    rotation = -Math.PI / 2
) {

    ctx.beginPath();

    for (let i = 0; i < 10; i++) {

        const angle =
            rotation +
            i * Math.PI / 5;

        const radius =
            i % 2 === 0
                ? outerRadius
                : innerRadius;

        ctx.lineTo(
            x + Math.cos(angle) * radius,
            y + Math.sin(angle) * radius
        );
    }

    ctx.closePath();
}

// =======================================
// FONDO
// =======================================

function drawBackground() {

    drawGradient(
        "#0a1440",
        "#02030d"
    );
}

// =======================================
// PLATAFORMAS
// =======================================

function drawPlatforms() {

    platforms.forEach(platform => {

        drawPlatform(platform);
    });
}

function drawPlatform(platform) {

    switch (platform.type) {

        case "chain":

            drawChainPlatform(platform);
            break;

        case "glass":

            drawGlassPlatform(platform);
            break;

        case "bush":

            drawBushPlatform(platform);
            break;

        default:

            drawDefaultPlatform(platform);
    }
}

function drawDefaultPlatform(platform) {

    ctx.fillStyle = "#555";

    ctx.fillRect(
        platform.x,
        platform.y,
        platform.width,
        platform.height
    );
}

function drawChainPlatform(platform) {

    ctx.fillStyle = "#3a3a40";

    ctx.fillRect(
        platform.x,
        platform.y,
        platform.width,
        10
    );

    ctx.strokeStyle = "#9a9aa4";
    ctx.lineWidth = 2;

    for (
        let x = platform.x;
        x < platform.x + platform.width;
        x += 16
    ) {

        ctx.strokeRect(
            x,
            platform.y - 2,
            12,
            12
        );
    }
}

function drawGlassPlatform(platform) {

    ctx.fillStyle =
        "rgba(170,220,255,0.55)";

    ctx.fillRect(
        platform.x,
        platform.y,
        platform.width,
        12
    );

    ctx.strokeStyle = "#ffffff";

    ctx.strokeRect(
        platform.x,
        platform.y,
        platform.width,
        12
    );
}

function drawBushPlatform(platform) {

    ctx.fillStyle = "#55bd5e";

    ctx.fillRect(
        platform.x,
        platform.y,
        platform.width,
        14
    );
}

// =======================================
// ESTRELLAS
// =======================================

function drawStars() {

    levelStars.forEach(star => {

        if (star.collected) {
            return;
        }

        ctx.fillStyle = "#ffd84d";

        drawStarShape(
            star.x,
            star.y,
            10,
            5
        );

        ctx.fill();
    });
}

// =======================================
// CHECKPOINTS
// =======================================

function drawCheckpoints() {

    checkpoints.forEach(checkpoint => {

        drawCheckpoint(checkpoint);
    });
}

function drawCheckpoint(checkpoint) {

    ctx.save();

    if (checkpoint.active) {

        ctx.shadowBlur = 15;
        ctx.shadowColor = "#ffffff";
    }

    ctx.fillStyle =
        checkpoint.active
            ? "#ffd84d"
            : "#cccccc";

    ctx.fillRect(
        checkpoint.x - 2,
        checkpoint.y - 40,
        4,
        40
    );

    ctx.fillStyle = "#ff6a4a";

    ctx.fillRect(
        checkpoint.x + 2,
        checkpoint.y - 38,
        18,
        10
    );

    ctx.restore();
}

// =======================================
// META
// =======================================

function drawGoal() {

    if (!goal) {
        return;
    }

    ctx.fillStyle = "#4aa8ff";

    ctx.fillRect(
        goal.x - 20,
        goal.y - 80,
        40,
        80
    );

    ctx.fillStyle = "#ffffff";

    ctx.fillRect(
        goal.x,
        goal.y - 80,
        2,
        80
    );
}

// =======================================
// PARTÍCULAS
// =======================================

function drawParticles() {

    particles.forEach(particle => {

        ctx.globalAlpha =
            Math.max(0, particle.life);

        ctx.fillStyle =
            particle.color;

        ctx.fillRect(
            particle.x,
            particle.y,
            4,
            4
        );
    });

    ctx.globalAlpha = 1;
}

// =======================================
// HUD
// =======================================

function drawHud() {

    ctx.fillStyle = "#ffd84d";

    ctx.font =
        "bold 26px sans-serif";

    ctx.textAlign = "right";

    ctx.fillText(
        `★ ${collectedStars}`,
        GAME_WIDTH - 20,
        35
    );

    ctx.textAlign = "left";

    ctx.fillStyle = "#ff4a55";

    ctx.fillText(
        "♥".repeat(lives),
        20,
        35
    );

    if (typeof levels !== "undefined") {

        ctx.textAlign = "center";

        ctx.fillStyle = "#ffffff";

        ctx.font =
            "bold 14px sans-serif";

        ctx.fillText(
            levels[currentLevel].name,
            GAME_WIDTH / 2,
            30
        );
    }
}

// =======================================
// RENDER COMPLETO
// =======================================

function render() {

    ctx.clearRect(
        0,
        0,
        GAME_WIDTH,
        GAME_HEIGHT
    );

    drawBackground();

    drawPlatforms();

    drawStars();

    drawCheckpoints();

    drawGoal();

    drawParticles();

    drawPlayer();

    drawHud();

    drawNotifications();

    drawPauseScreen();
}