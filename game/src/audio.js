// NEON COAST GP — every sound is synthesized with WebAudio, no files:
// an engine hum that rises with speed, a scrape when you leave the road,
// a chime for a lap, a fanfare for the finish. Nothing here runs until
// the player has pressed a key or clicked, so browsers allow it.
export function createAudio() {
  let context = null;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let engineFilter = null;
  let muted = false;
  let skidNode = null;

  function ensure() {
    if (context !== null) return context !== false;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) {
        context = false;
        return false;
      }
      context = new AudioContext();
      engineOsc = context.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc2 = context.createOscillator();
      engineOsc2.type = 'square';
      engineFilter = context.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 700;
      engineGain = context.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(engineFilter);
      engineOsc2.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(context.destination);
      engineOsc.start();
      engineOsc2.start();
      const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      skidNode = context.createBufferSource();
      skidNode.buffer = buffer;
      skidNode.loop = true;
      const skidFilter = context.createBiquadFilter();
      skidFilter.type = 'bandpass';
      skidFilter.frequency.value = 900;
      const skidGain = context.createGain();
      skidGain.gain.value = 0;
      skidNode.connect(skidFilter);
      skidFilter.connect(skidGain);
      skidGain.connect(context.destination);
      skidNode.start();
      skidNode._gain = skidGain;
    } catch {
      context = false;
      return false;
    }
    return true;
  }

  function resume() {
    if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
  }

  /** Call on the first key press or click, so the browser unlocks sound. */
  function unlock() {
    resume();
  }

  /** Engine note follows the speed; a scrape joins in off the road. */
  function engine(speedRatio, offroad, running) {
    if (!ensure() || muted || !running) {
      if (engineGain) engineGain.gain.value = 0;
      if (skidNode && skidNode._gain) skidNode._gain.gain.value = 0;
      return;
    }
    const now = context.currentTime;
    const revs = 55 + speedRatio * 165;
    engineOsc.frequency.setTargetAtTime(revs, now, 0.05);
    engineOsc2.frequency.setTargetAtTime(revs * 1.5 + 3, now, 0.05);
    engineFilter.frequency.setTargetAtTime(500 + speedRatio * 2200, now, 0.08);
    engineGain.gain.setTargetAtTime(0.045 + speedRatio * 0.05, now, 0.08);
    skidNode._gain.gain.setTargetAtTime(offroad && speedRatio > 0.1 ? 0.05 : 0, now, 0.05);
  }

  function tone(freq, at, dur, type, vol) {
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(vol, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, at + dur);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  function beep(freq = 880, dur = 0.12) {
    if (!ensure() || muted) return;
    resume();
    tone(freq, context.currentTime, dur, 'sine', 0.12);
  }

  function lapChime() {
    if (!ensure() || muted) return;
    resume();
    const t = context.currentTime;
    tone(660, t, 0.14, 'sine', 0.12);
    tone(990, t + 0.12, 0.2, 'sine', 0.12);
  }

  function fanfare() {
    if (!ensure() || muted) return;
    resume();
    const t = context.currentTime;
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => tone(freq, t + i * 0.13, 0.28, 'triangle', 0.14));
  }

  function toggleMute() {
    muted = !muted;
    if (muted) engine(0, false, false);
    return muted;
  }

  return { unlock, engine, beep, lapChime, fanfare, toggleMute };
}
