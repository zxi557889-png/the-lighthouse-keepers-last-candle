// Sound, made in code and nothing else: a few WebAudio oscillator notes for a pickup, a
// solved puzzle and the lamp lighting. No audio files are shipped, so the game loads nothing.
// Sound starts only after the player's first click (browsers demand a gesture), and the M
// key mutes it. A failure to make an AudioContext is ignored — the game plays silent.

export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function note(frequency, start, length, type, gainValue) {
    const audio = ensure();
    if (!audio || muted) return;
    try {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, audio.currentTime + start);
      gain.gain.linearRampToValueAtTime(gainValue, audio.currentTime + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + start + length);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start(audio.currentTime + start);
      oscillator.stop(audio.currentTime + start + length + 0.05);
    } catch {
      // A note that cannot play is a note skipped, never a crash.
    }
  }

  return {
    /** Unlock audio on the first pointer press, as browsers require. */
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    click() {
      note(660, 0, 0.08, 'sine', 0.08);
    },
    pickup() {
      note(523, 0, 0.12, 'triangle', 0.12);
      note(784, 0.09, 0.16, 'triangle', 0.12);
    },
    solved() {
      note(523, 0, 0.14, 'triangle', 0.12);
      note(659, 0.12, 0.14, 'triangle', 0.12);
      note(784, 0.24, 0.28, 'triangle', 0.14);
    },
    win() {
      note(523, 0, 0.2, 'sine', 0.14);
      note(659, 0.15, 0.2, 'sine', 0.14);
      note(784, 0.3, 0.2, 'sine', 0.14);
      note(1047, 0.45, 0.5, 'sine', 0.16);
    },
    talk() {
      note(392, 0, 0.07, 'square', 0.03);
      note(330, 0.07, 0.07, 'square', 0.03);
    },
  };
}
