// Synthesised sound: no audio files, everything is drawn from oscillators.
// Created lazily on the first user gesture (browsers block audio before one),
// and silent in screenshot mode, where nothing ever gestures.
export function createAudio() {
  let context = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain || 0.12, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  function noise(dur, gain, low) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low || 900;
    const amp = ctx.createGain();
    amp.gain.value = gain || 0.15;
    src.connect(filter).connect(amp).connect(ctx.destination);
    src.start();
  }

  // A gobble: three quick descending square-wave blurts.
  function gobble() {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    [0, 0.09, 0.18].forEach((delay, i) => {
      window.setTimeout(() => tone(320 - i * 50, 0.09, 'square', 0.07, 180 - i * 30), delay * 1000);
    });
  }

  // A jaunty little banjo-ish loop while running: two bars of plucked notes.
  const MELODY = [392, 523, 659, 523, 587, 659, 784, 659, 587, 523, 440, 523];
  function startMusic() {
    if (musicTimer !== null) return;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      const note = MELODY[musicStep % MELODY.length];
      tone(note, 0.16, 'triangle', 0.045);
      if (musicStep % 4 === 0) tone(note / 2, 0.2, 'sine', 0.05);
      musicStep += 1;
    }, 170);
  }
  function stopMusic() {
    if (musicTimer !== null) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (muted) stopMusic();
      return muted;
    },
    isMuted() { return muted; },
    jump() { tone(280, 0.16, 'sine', 0.1, 620); },
    slide() { noise(0.18, 0.1, 500); },
    dash() { noise(0.3, 0.16, 1600); tone(180, 0.25, 'sawtooth', 0.05, 720); },
    corn() { tone(880, 0.09, 'sine', 0.12); window.setTimeout(() => tone(1318, 0.12, 'sine', 0.1), 70); },
    pumpkin() { [523, 659, 784, 1046].forEach((f, i) => window.setTimeout(() => tone(f, 0.14, 'triangle', 0.1), i * 80)); },
    hit() { noise(0.25, 0.22, 700); tone(160, 0.25, 'sawtooth', 0.12, 60); gobble(); },
    nearMiss() { tone(1200, 0.06, 'sine', 0.06, 1600); },
    caught() { [392, 370, 349, 311].forEach((f, i) => window.setTimeout(() => tone(f, 0.3, 'triangle', 0.12), i * 220)); },
    escaped() { [523, 659, 784, 1046, 1318].forEach((f, i) => window.setTimeout(() => tone(f, 0.35, 'triangle', 0.12), i * 130)); },
    startMusic,
    stopMusic,
  };
}
