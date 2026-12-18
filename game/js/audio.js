// audio.js — tiny WebAudio synth: card snaps, lane clashes, win flourish.
// No audio files; every sound is oscillators shaped by an envelope.
"use strict";

let audioCtx = null;
function ensureAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

function tone(freq, startIn, dur, type, gain, slideTo) {
  const ctx = ensureAudio(); if (!ctx) return;
  const t0 = ctx.currentTime + startIn;
  const osc = ctx.createOscillator(), amp = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(startIn, dur, gain) {
  const ctx = ensureAudio(); if (!ctx) return;
  const t0 = ctx.currentTime + startIn;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const amp = ctx.createGain(); amp.gain.value = gain;
  const filter = ctx.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = 1800;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

const sfx = {
  pick()  { tone(660, 0, 0.09, "triangle", 0.10, 880); },
  deal()  { noiseBurst(0, 0.14, 0.16); tone(392, 0.02, 0.12, "triangle", 0.07); },
  play()  { noiseBurst(0, 0.10, 0.22); tone(196, 0, 0.20, "sine", 0.22, 98);
            tone(784, 0.05, 0.16, "triangle", 0.10); },
  foePlay() { noiseBurst(0, 0.10, 0.18); tone(165, 0, 0.22, "sine", 0.20, 82); },
  clash() { noiseBurst(0, 0.28, 0.30); tone(110, 0, 0.34, "sawtooth", 0.10, 55);
            tone(523, 0.06, 0.18, "square", 0.05); },
  hurt()  { tone(220, 0, 0.30, "sawtooth", 0.12, 110); },
  heal()  { tone(523, 0, 0.18, "sine", 0.10); tone(659, 0.10, 0.18, "sine", 0.10);
            tone(784, 0.20, 0.26, "sine", 0.10); },
  denied(){ tone(147, 0, 0.16, "square", 0.07, 110); },
  win()   { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) =>
              tone(f, i * 0.13, 0.34, "triangle", 0.14)); },
  lose()  { [392, 330, 262, 196].forEach((f, i) =>
              tone(f, i * 0.20, 0.42, "triangle", 0.13)); },
};
