// Sound effects utility using Web Audio API
const audioCtx = typeof window !== 'undefined' ? new (window.AudioContext || (window as any).webkitAudioContext)() : null;

function playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.1, attack = 0.005) {
  if (!audioCtx) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

  gain.gain.setValueAtTime(0, audioCtx.currentTime);
  gain.gain.linearRampToValueAtTime(volume, audioCtx.currentTime + attack);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function playSweep(fromFreq: number, toFreq: number, duration: number, type: OscillatorType = 'sine', volume = 0.05) {
  if (!audioCtx) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(fromFreq, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(toFreq, audioCtx.currentTime + duration);
  gain.gain.setValueAtTime(volume, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

export const sounds = {
  click: () => {
    playTone(900, 0.06, 'triangle', 0.05);
    setTimeout(() => playTone(1400, 0.04, 'sine', 0.03), 25);
  },
  hover: () => {
    playTone(700, 0.04, 'sine', 0.015);
  },
  success: () => {
    playTone(523, 0.12, 'sine', 0.07);
    setTimeout(() => playTone(659, 0.12, 'sine', 0.07), 90);
    setTimeout(() => playTone(784, 0.18, 'sine', 0.07), 180);
    setTimeout(() => playTone(1047, 0.25, 'sine', 0.05), 280);
  },
  scan: () => {
    playSweep(180, 900, 0.6, 'sawtooth', 0.04);
    setTimeout(() => playSweep(900, 180, 0.4, 'sine', 0.03), 600);
  },
  alert: () => {
    playTone(440, 0.18, 'square', 0.06);
    setTimeout(() => playTone(330, 0.28, 'square', 0.06), 130);
    setTimeout(() => playTone(220, 0.4, 'sawtooth', 0.04), 280);
  },
  upload: () => {
    for (let i = 0; i < 5; i++) {
      setTimeout(() => playTone(300 + i * 120, 0.08, 'sine', 0.04), i * 50);
    }
  },
  tick: () => {
    playTone(2400, 0.02, 'square', 0.008);
  },
  whoosh: () => {
    playSweep(800, 200, 0.3, 'sine', 0.03);
  },
};
