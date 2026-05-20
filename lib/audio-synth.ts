/**
 * High-fidelity, low-latency audio synthesizer using the Web Audio API.
 * Creates custom chime and bell sounds natively in the browser without loading external files.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Sweeps a frequency between start and end with a beautiful volume decay.
 */
function synthTone(
  type: OscillatorType,
  freqs: number[],
  duration: number,
  gainValues: number[],
  gainTimes: number[]
) {
  try {
    const ctx = getAudioContext();
    const destination = ctx.destination;

    const oscs = freqs.map(f => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(f, ctx.currentTime);
      return osc;
    });

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0, ctx.currentTime);

    // Apply custom envelope
    let timeSum = ctx.currentTime;
    for (let i = 0; i < gainValues.length; i++) {
      const val = gainValues[i];
      const timeVal = gainTimes[i];
      if (i === 0) {
        gainNode.gain.setValueAtTime(val, timeSum);
      } else {
        gainNode.gain.linearRampToValueAtTime(val, timeSum + timeVal);
      }
      timeSum += timeVal;
    }

    oscs.forEach(osc => {
      osc.connect(gainNode);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    });

    gainNode.connect(destination);
  } catch (err) {
    console.warn("Failed to play synthesized audio tone:", err);
  }
}

let ringInterval: any = null;

export const AudioSynth = {
  /**
   * Starts a sweet repeating chime ringtone.
   */
  startRinging() {
    this.stopRinging();
    const playRingInstance = () => {
      // Sweeping sweet double-chime chord
      synthTone("sine", [587.33, 659.25], 1.2, [0, 0.25, 0.15, 0], [0.01, 0.1, 0.3, 0.8]); // D5 & E5
      setTimeout(() => {
        synthTone("sine", [587.33, 783.99], 1.0, [0, 0.2, 0.1, 0], [0.01, 0.1, 0.2, 0.7]); // D5 & G5
      }, 300);
    };

    playRingInstance();
    ringInterval = setInterval(playRingInstance, 2200);
  },

  /**
   * Stops the repeating ringtone.
   */
  stopRinging() {
    if (ringInterval) {
      clearInterval(ringInterval);
      ringInterval = null;
    }
  },

  /**
   * Play upward chime when someone joins.
   */
  playJoin() {
    this.stopRinging();
    // Beautiful double-beep up chord (C5 -> E5 -> G5)
    synthTone("sine", [523.25, 659.25], 0.15, [0, 0.15, 0], [0.01, 0.04, 0.1]);
    setTimeout(() => {
      synthTone("sine", [659.25, 783.99], 0.3, [0, 0.18, 0.08, 0], [0.01, 0.05, 0.1, 0.14]);
    }, 100);
  },

  /**
   * Play downward chime when someone leaves.
   */
  playLeave() {
    this.stopRinging();
    // Downward chord
    synthTone("sine", [659.25, 523.25], 0.18, [0, 0.15, 0], [0.01, 0.05, 0.12]);
    setTimeout(() => {
      synthTone("sine", [523.25, 392.00], 0.4, [0, 0.15, 0], [0.01, 0.08, 0.31]);
    }, 100);
  },

  /**
   * Play short chimes when a call is ending.
   */
  playCallEnd() {
    this.stopRinging();
    // Neutral double low bell
    synthTone("sine", [329.63, 261.63], 0.3, [0, 0.15, 0], [0.01, 0.06, 0.23]);
    setTimeout(() => {
      synthTone("sine", [220.00], 0.5, [0, 0.12, 0], [0.01, 0.1, 0.39]);
    }, 150);
  }
};
