// =======================================
// LEVELS.JS
// Carga y gestiona los distintos niveles de niveles
// =======================================

let currentLevel = 0;

let platforms = [];
let levelStars = [];
let checkpoints = [];

let goal = null;

const levels = [

    {
        name: "ROTO",
        color: "#d6212b"
    },

    {
        name: "RAYITO DE LUZ",
        color: "#ffffff"
    },

    {
        name: "SI FUERA POR MÍ",
        color: "#ffffff"
    },

    {
        name: "FUGAZ",
        color: "#ff4a55"
    },

    {
        name: "CONTANDO ESTRELLAS",
        color: "#ffe27a"
    }
];

function loadLevel(levelIndex) {

    currentLevel = levelIndex;

    platforms = [];
    levelStars = [];
    checkpoints = [];

    goal = null;

    if (levelIndex === 0) {

        loadRotoLevel();
    }

    if (levelIndex === 1) {

        loadRayitoLevel();
    }

    if (levelIndex === 2) {

        loadSkyLevel();
    }

    if (levelIndex === 3) {

        loadSpaceLevel();
    }

    if (levelIndex === 4) {

        loadFinalLevel();
    }
}

function addPlatform(data) {

    const platform = {

        x: data.x,
        y: data.y,

        width: data.width,
        height: data.height || 14,

        type: data.type || "normal"
    };

    platforms.push(platform);

    return platform;
}

function addCheckpoint(x, y) {

    checkpoints.push({
        x,
        y,
        active: false
    });
}

function addStar(x, y) {

    levelStars.push({
        x,
        y,
        collected: false
    });
}

function loadRotoLevel() {

    addPlatform({
        x: -200,
        y: 420,
        width: 500,
        type: "chain"
    });

    let x = 300;

    for (let i = 1; i <= 32; i++) {

        const width =
            i % 3 === 1
                ? 110
                : 130;

        const y =
            420 + Math.sin(i * 0.8) * 70;

        x += 95;

        addPlatform({
            x,
            y,
            width,
            type: i % 3 === 1
                ? "glass"
                : "chain"
        });

        if (i % 2 === 0) {

            addStar(
                x + width / 2,
                y - 55
            );
        }

        if (i % 9 === 0) {

            addCheckpoint(
                x + width / 2,
                y
            );
        }

        x += width;
    }

    goal = {
        x: x - 120,
        y: 420
    };

    createPlayer(60, 420);
}

function loadRayitoLevel() {

    // Aquí iría la lógica del segundo nivel
}

function loadSkyLevel() {

    // Nivel vertical
}

function loadSpaceLevel() {

    // Nivel espacial
}

function loadFinalLevel() {

    // Nivel final de estrellas
}

function completeLevel() {

    if (currentLevel >= levels.length - 1) {

        showVictory();

        return;
    }

    loadLevel(currentLevel + 1);
}

function getCurrentLevelInfo() {

    return levels[currentLevel];
}