"use client";

/**
 * Procedural Web Audio synthesizer for Christmas sleigh bells and a soft
 * music-box chime motif with real-time stereo panning.
 *
 * Designed behind a minimal session interface so real .mp3/.ogg audio buffers
 * can replace the synth generators later without touching the backdrop engine.
 */

export interface SantaAudioSession {
    /** Update stereo pan (-1..1) and edge-fade distance gain (0..1). */
    updateSpatial: (pan: number, gainScale: number) => void;
    /** Gracefully fade out and stop all scheduled audio for this pass. */
    stop: () => void;
}

const NOOP_SESSION: SantaAudioSession = {
    updateSpatial: () => {},
    stop: () => {},
};

let sharedCtx: AudioContext | null = null;
let sharedNoiseBuffer: AudioBuffer | null = null;

function getAudioContextClass(): typeof AudioContext | null {
    if (typeof window === "undefined") return null;
    const w = window as Window & { webkitAudioContext?: typeof AudioContext };
    return window.AudioContext ?? w.webkitAudioContext ?? null;
}

function getOrCreateContext(): AudioContext | null {
    const AudioCtx = getAudioContextClass();
    if (!AudioCtx) return null;

    if (!sharedCtx || sharedCtx.state === "closed") {
        sharedCtx = new AudioCtx();
        sharedNoiseBuffer = null;
    }
    return sharedCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (sharedNoiseBuffer && sharedNoiseBuffer.sampleRate === ctx.sampleRate) {
        return sharedNoiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    sharedNoiseBuffer = buffer;
    return buffer;
}

/**
 * Must be called from a user interaction handler (or passive first-gesture
 * listener) to satisfy browser autoplay policies.
 */
export function unlockChristmasAudio(): void {
    const ctx = getOrCreateContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
        ctx.resume().catch(() => {
            // Ignore blocked resume outside user gesture
        });
    }
}

function triggerBellShake(
    ctx: AudioContext,
    dest: AudioNode,
    noiseBuffer: AudioBuffer,
    startTime: number,
    intensity: number
) {
    // 1. Metallic harness rattle (band-limited noise with crisp bounce decay)
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(3800, startTime);

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(6400 + (Math.random() - 0.5) * 700, startTime);
    bp.Q.setValueAtTime(2.6, startTime);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, startTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.11 * intensity, startTime + 0.012);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.16);

    noise.connect(hp);
    hp.connect(bp);
    bp.connect(noiseGain);
    noiseGain.connect(dest);
    noise.start(startTime);
    noise.stop(startTime + 0.18);

    // 2. High inharmonic sleigh-bell partials
    const partials = [2340, 3690, 5420];
    for (let i = 0; i < partials.length; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(
            partials[i] * (0.985 + Math.random() * 0.03),
            startTime
        );

        const peak = (0.022 / (i + 1)) * intensity;
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.exponentialRampToValueAtTime(peak, startTime + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.19 - i * 0.025);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(startTime);
        osc.stop(startTime + 0.21);
    }
}

function triggerChimeNote(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    volume: number
) {
    // Pure fundamental + soft octave shimmer for a glassy music-box feel
    const fundamental = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const noteGain = ctx.createGain();
    const overtoneGain = ctx.createGain();

    fundamental.type = "sine";
    fundamental.frequency.setValueAtTime(freq, startTime);

    overtone.type = "sine";
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    noteGain.gain.setValueAtTime(0.0001, startTime);
    noteGain.gain.exponentialRampToValueAtTime(volume, startTime + 0.014);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.72);

    overtoneGain.gain.setValueAtTime(0.0001, startTime);
    overtoneGain.gain.exponentialRampToValueAtTime(volume * 0.22, startTime + 0.008);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.28);

    fundamental.connect(noteGain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(noteGain);
    noteGain.connect(dest);

    fundamental.start(startTime);
    overtone.start(startTime);
    fundamental.stop(startTime + 0.76);
    overtone.stop(startTime + 0.32);
}

// Soft "Jingle Bells" phrase in C major (E5..G5..C5..D5..E5)
const CHIME_PHRASE: { delay: number; freq: number; vol: number }[] = [
    { delay: 0.35, freq: 659.25, vol: 0.055 }, // E5
    { delay: 0.61, freq: 659.25, vol: 0.05 }, // E5
    { delay: 0.87, freq: 659.25, vol: 0.06 }, // E5
    { delay: 1.38, freq: 659.25, vol: 0.055 }, // E5
    { delay: 1.64, freq: 659.25, vol: 0.05 }, // E5
    { delay: 1.9, freq: 659.25, vol: 0.06 }, // E5
    { delay: 2.4, freq: 659.25, vol: 0.055 }, // E5
    { delay: 2.66, freq: 783.99, vol: 0.058 }, // G5
    { delay: 2.92, freq: 523.25, vol: 0.055 }, // C5
    { delay: 3.22, freq: 587.33, vol: 0.05 }, // D5
    { delay: 3.48, freq: 659.25, vol: 0.065 }, // E5
];

/**
 * Starts a spatially panned jingle session for a single Santa crossing.
 * If the AudioContext has not yet been unlocked by a user gesture, safely returns a no-op session.
 */
export function startSantaJingleSession(): SantaAudioSession {
    const ctx = getOrCreateContext();
    if (!ctx || ctx.state !== "running") {
        return NOOP_SESSION;
    }

    const noiseBuffer = getNoiseBuffer(ctx);
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    const panner =
        typeof ctx.createStereoPanner === "function"
            ? ctx.createStereoPanner()
            : null;

    // Gentle night-sky echo bus
    const delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.22, ctx.currentTime);
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = "lowpass";
    echoFilter.frequency.setValueAtTime(3000, ctx.currentTime);
    const echoGain = ctx.createGain();
    echoGain.gain.setValueAtTime(0.22, ctx.currentTime);

    const spatialOut: AudioNode = panner ?? ctx.destination;
    masterGain.connect(spatialOut);
    if (panner) {
        panner.connect(ctx.destination);
    }

    masterGain.connect(delay);
    delay.connect(echoFilter);
    echoFilter.connect(echoGain);
    echoGain.connect(spatialOut);

    const sessionBus = ctx.createGain();
    sessionBus.gain.setValueAtTime(1, ctx.currentTime);
    sessionBus.connect(masterGain);

    // Play the gentle music-box phrase once mid-flight
    const baseTime = ctx.currentTime;
    for (const note of CHIME_PHRASE) {
        triggerChimeNote(ctx, sessionBus, note.freq, baseTime + note.delay, note.vol);
    }

    // Rhythmic sleigh-bell gallop shakes (main beat + soft bounce)
    let stopped = false;
    let beatCount = 0;

    const scheduleStep = () => {
        if (stopped || ctx.state !== "running") return;
        const t = ctx.currentTime + 0.02;
        const isAccent = beatCount % 2 === 0;
        triggerBellShake(ctx, sessionBus, noiseBuffer, t, isAccent ? 1.0 : 0.62);
        beatCount++;
    };

    scheduleStep();
    const intervalId = window.setInterval(scheduleStep, 270);

    return {
        updateSpatial(pan: number, gainScale: number) {
            if (stopped || ctx.state !== "running") return;
            const now = ctx.currentTime;
            const clampedGain = Math.max(0.0001, Math.min(1, gainScale) * 0.9);
            masterGain.gain.setTargetAtTime(clampedGain, now, 0.08);
            if (panner) {
                const clampedPan = Math.max(-0.9, Math.min(0.9, pan));
                panner.pan.setTargetAtTime(clampedPan, now, 0.08);
            }
        },
        stop() {
            if (stopped) return;
            stopped = true;
            window.clearInterval(intervalId);

            const now = ctx.currentTime;
            try {
                masterGain.gain.cancelScheduledValues(now);
                masterGain.gain.setValueAtTime(
                    Math.max(0.0001, masterGain.gain.value),
                    now
                );
                masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
            } catch {
                // Ignore if context already closed
            }

            window.setTimeout(() => {
                try {
                    sessionBus.disconnect();
                    masterGain.disconnect();
                    delay.disconnect();
                    echoFilter.disconnect();
                    echoGain.disconnect();
                    panner?.disconnect();
                } catch {
                    // Ignore already disconnected nodes
                }
            }, 320);
        },
    };
}
