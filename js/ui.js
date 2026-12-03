// =======================================
// UI.JS
// Gestión de la interfaz del juego
// =======================================

// Mostrar una pantalla concreta
function show(screenId) {

    const screens =
        document.querySelectorAll(".scr");

    screens.forEach(screen => {
        screen.classList.remove("on");
    });

    if (screenId) {

        const screen =
            document.getElementById(screenId);

        if (screen) {
            screen.classList.add("on");
        }
    }

    updateMobileControls();
}

// =======================================
// MENÚ PRINCIPAL
// =======================================

function showMainMenu() {

    currentScreen = "menu";

    show("menu");
}

// =======================================
// CONTROLES
// =======================================

function showControls() {

    show("ctl");
}

// =======================================
// CRÉDITOS
// =======================================

function showCredits() {

    show("cred");
}

// =======================================
// GAME OVER
// =======================================

function showGameOver(message) {

    currentScreen = "gameOver";

    const gameOverText =
        document.getElementById("op");

    gameOverText.textContent = message;

    show("over");
}

// =======================================
// VICTORIA
// =======================================

function showVictoryScreen(totalStars) {

    currentScreen = "win";

    const victoryText =
        document.getElementById("wp");

    victoryText.textContent =
        `Lograste contar ${totalStars} estrellas`;

    show("win");
}

// =======================================
// MENSAJES TEMPORALES
// =======================================

let notificationText = "";
let notificationTimer = 0;

function showNotification(text, duration = 1.5) {

    notificationText = text;
    notificationTimer = duration;
}

function updateNotifications(deltaTime) {

    if (notificationTimer > 0) {
        notificationTimer -= deltaTime;
    }
}

function drawNotifications() {

    if (notificationTimer <= 0) {
        return;
    }

    ctx.fillStyle =
        `rgba(255,255,255,${Math.min(notificationTimer, 1)})`;

    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";

    ctx.fillText(
        notificationText,
        GAME_WIDTH / 2,
        70
    );
}

// =======================================
// PAUSA
// =======================================

function togglePause() {

    if (currentScreen !== "play") {
        return;
    }

    isPaused = !isPaused;
}

function drawPauseScreen() {

    if (!isPaused) {
        return;
    }

    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(
        0,
        0,
        GAME_WIDTH,
        GAME_HEIGHT
    );

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";

    ctx.font = "bold 54px sans-serif";

    ctx.fillText(
        "PAUSA",
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2
    );

    ctx.font = "18px sans-serif";

    ctx.fillText(
        "ESC para continuar",
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 + 40
    );
}

// =======================================
// CONTROLES MÓVILES
// =======================================

function updateMobileControls() {

    const controls =
        document.getElementById("tc");

    if (!controls) return;

    const isMobile =
        window.matchMedia("(pointer:coarse)").matches;

    controls.style.display =
        currentScreen === "play" && isMobile
            ? "flex"
            : "none";
}

// =======================================
// AJUSTAR ESCALA
// =======================================

function fitGame() {

    const wrapper =
        document.getElementById("wrap");

    if (!wrapper) return;

    wrapper.style.fontSize =
        (wrapper.clientWidth / 960 * 20) + "px";
}

window.addEventListener(
    "resize",
    fitGame
);

// =======================================
// INICIALIZACIÓN UI
// =======================================

document.addEventListener(
    "DOMContentLoaded",
    () => {

        fitGame();

        showMainMenu();
    }
);