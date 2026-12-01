// Synthesised sound only: every blip and swell is an oscillator through WebAudio, so the
// game ships no audio files and makes no network request. The context is created lazily on
// the first user gesture, because browsers will not start audio before one.
export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  /** One short tone: a sine or triangle that slides from `from` to `to` Hz over `seconds`. */
  function tone({ type = 'sine', from = 440, to = null, seconds = 0.12, delay = 0, volume = 1 }) {
    if (!ensure() || muted) return;
    if (context.state === 'suspended') void context.resume();
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    if (to !== null) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  /** A filtered noise burst, for the dash whoosh and the explosion. */
  function noise({ seconds = 0.2, delay = 0, volume = 1, low = 400 }) {
    if (!ensure() || muted) return;
    if (context.state === 'suspended') void context.resume();
    const start = context.currentTime + delay;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    /** Call from any gesture handler so later sounds are allowed to play. */
    unlock() {
      ensure();
    },
    /** The pickup chime climbs with the combo, so a hot streak sounds hotter. */
    collect(combo) {
      const step = Math.min(combo, 12);
      const base = 520 * 2 ** (step / 12);
      tone({ type: 'triangle', from: base, to: base * 1.5, seconds: 0.14 });
      tone({ type: 'sine', from: base * 2, seconds: 0.1, delay: 0.05, volume: 0.5 });
    },
    nearMiss() {
      tone({ type: 'sine', from: 880, to: 1560, seconds: 0.16, volume: 0.7 });
    },
    dash() {
      noise({ seconds: 0.18, volume: 0.8, low: 2400 });
    },
    hit() {
      tone({ type: 'sawtooth', from: 220, to: 55, seconds: 0.35, volume: 0.9 });
      noise({ seconds: 0.3, volume: 0.7, low: 900 });
    },
    wave(wave) {
      const base = 330 + wave * 12;
      tone({ type: 'triangle', from: base, seconds: 0.12 });
      tone({ type: 'triangle', from: base * 1.25, seconds: 0.12, delay: 0.1 });
      tone({ type: 'triangle', from: base * 1.5, seconds: 0.2, delay: 0.2 });
    },
    over() {
      tone({ type: 'triangle', from: 392, to: 196, seconds: 0.5, volume: 0.8 });
      tone({ type: 'triangle', from: 311, to: 155, seconds: 0.6, delay: 0.18, volume: 0.7 });
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
