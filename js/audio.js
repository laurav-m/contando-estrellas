// =======================================
// AUDIO.JS
// Gestión de sonidos y música del juego
// =======================================

let audioContext;

// Inicializa el sistema de audio
function initializeAudio() {

    if (!audioContext) {
        audioContext =
            new (window.AudioContext || window.webkitAudioContext)();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }
}

// Genera una nota simple
function playTone(
    frequency,
    duration,
    waveType = "sine",
    volume = 0.08,
    endFrequency
) {

    if (!audioContext) return;

    const currentTime = audioContext.currentTime;

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.type = waveType;
    oscillator.frequency.setValueAtTime(
        frequency,
        currentTime
    );

    if (endFrequency) {
        oscillator.frequency.exponentialRampToValueAtTime(
            endFrequency,
            currentTime + duration
        );
    }

    gainNode.gain.setValueAtTime(
        volume,
        currentTime
    );

    gainNode.gain.exponentialRampToValueAtTime(
        0.0001,
        currentTime + duration
    );

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(currentTime + duration);
}

// =======================================
// EFECTOS DE SONIDO
// =======================================

function playJumpSound() {

    playTone(
        300,
        0.15,
        "square",
        0.04,
        620
    );
}

function playStarSound() {

    playTone(
        880,
        0.10,
        "triangle",
        0.08
    );

    setTimeout(() => {

        playTone(
            1320,
            0.15,
            "triangle",
            0.08
        );

    }, 90);
}

function playBreakSound() {

    playTone(
        1000,
        0.30,
        "sawtooth",
        0.05,
        90
    );
}

function playDieSound() {

    playTone(
        420,
        0.50,
        "sawtooth",
        0.06,
        60
    );
}

function playCheckpointSound() {

    playTone(
        520,
        0.25,
        "sine",
        0.08,
        780
    );
}

function playWinSound() {

    const notes = [
        523,
        659,
        784,
        1047
    ];

    notes.forEach((note, index) => {

        setTimeout(() => {

            playTone(
                note,
                0.35,
                "triangle",
                0.08
            );

        }, index * 140);

    });
}

// =======================================
// SONIDOS GENÉRICOS
// =======================================

function playSound(soundName) {

    switch (soundName) {

        case "jump":
            playJumpSound();
            break;

        case "star":
            playStarSound();
            break;

        case "break":
            playBreakSound();
            break;

        case "die":
            playDieSound();
            break;

        case "checkpoint":
            playCheckpointSound();
            break;

        case "win":
            playWinSound();
            break;
    }
}