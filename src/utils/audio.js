const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

const playTone = (freq, type, duration, vol = 0.1) => {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
};

export const playMoveSound = () => {
    // Thock sound
    playTone(150, 'triangle', 0.1, 0.2);
};

export const playFlipSound = () => {
    // Higher crisp click
    playTone(600, 'sine', 0.05, 0.1);
};

export const playWinSound = () => {
    // Chime
    [330, 440, 554, 659].forEach((f, i) => {
        setTimeout(() => playTone(f, 'sine', 0.5, 0.2), i * 150);
    });
};

export const playSelectSound = () => {
    playTone(800, 'sine', 0.03, 0.05);
};
