// All sound is synthesised in code with WebAudio — no audio files, no network.
// Each effect is a short oscillator/noise burst; the fire crackle is a looping
// filtered-noise node whose gain follows the nearest campfire.
export function createAudio() {
  let context = null;
  let master = null;
  let fireGain = null;
  let muted = false;

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      const bufferSize = context.sampleRate;
      const noiseBuffer = context.createBuffer(1, bufferSize, context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = context.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      fireGain = context.createGain();
      fireGain.gain.value = 0;
      noise.connect(filter);
      filter.connect(fireGain);
      fireGain.connect(master);
      noise.start();
    } catch (error) {
      context = null;
    }
    return context !== null;
  }

  function tone(frequency, duration, type, volume, slideTo) {
    if (!ensureContext() || muted) return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  function noiseBurst(duration, volume, frequency) {
    if (!ensureContext() || muted) return;
    const now = context.currentTime;
    const bufferSize = Math.floor(context.sampleRate * duration);
    const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  return {
    unlock() { ensureContext(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    chop() { noiseBurst(0.09, 0.5, 900); tone(140, 0.08, 'triangle', 0.35, 70); },
    pickup() { tone(620, 0.09, 'sine', 0.35, 920); },
    craft() { tone(330, 0.1, 'square', 0.18, 440); tone(495, 0.14, 'square', 0.15, 660); },
    build() { noiseBurst(0.16, 0.45, 500); tone(110, 0.16, 'triangle', 0.4, 80); },
    eat() { tone(300, 0.08, 'sine', 0.3, 420); tone(380, 0.08, 'sine', 0.25, 500); },
    heal() { tone(520, 0.25, 'sine', 0.25, 780); },
    hurt() { tone(220, 0.18, 'sawtooth', 0.35, 90); },
    swing() { noiseBurst(0.12, 0.3, 1800); },
    bowShoot() { noiseBurst(0.08, 0.4, 2400); tone(190, 0.14, 'triangle', 0.32, 80); },
    hit() { noiseBurst(0.1, 0.5, 700); tone(180, 0.1, 'square', 0.3, 90); },
    wolfHowl() { tone(620, 0.9, 'sine', 0.16, 880); tone(930, 0.7, 'sine', 0.08, 700); },
    houndTame() { tone(520, 0.1, 'sine', 0.3, 780); tone(660, 0.12, 'sine', 0.3, 990); tone(880, 0.18, 'sine', 0.25); },
    wolfBite() { noiseBurst(0.14, 0.5, 400); tone(160, 0.14, 'sawtooth', 0.3, 70); },
    boarSnort() { tone(140, 0.16, 'sawtooth', 0.3, 90); noiseBurst(0.12, 0.3, 300); },
    crowCaw() { tone(980, 0.09, 'square', 0.12, 700); tone(880, 0.09, 'square', 0.1, 620); },
    splash() { noiseBurst(0.25, 0.4, 1200); tone(300, 0.2, 'sine', 0.2, 120); },
    fishCatch() { tone(523, 0.1, 'sine', 0.3); tone(659, 0.1, 'sine', 0.3); tone(784, 0.2, 'sine', 0.3); noiseBurst(0.15, 0.3, 1500); },
    fireLit() { noiseBurst(0.5, 0.4, 600); tone(220, 0.4, 'triangle', 0.2, 440); },
    questDone() { tone(523, 0.12, 'sine', 0.3); tone(659, 0.12, 'sine', 0.3); tone(784, 0.22, 'sine', 0.3); },
    dayBreak() { tone(392, 0.3, 'sine', 0.22, 523); tone(523, 0.35, 'sine', 0.2, 659); },
    gameOver() { tone(330, 0.5, 'triangle', 0.3, 110); tone(220, 0.7, 'triangle', 0.25, 82); },
    setFireLevel(level) {
      if (fireGain && context) fireGain.gain.setTargetAtTime(muted ? 0 : level * 0.12, context.currentTime, 0.4);
    },
  };
}
