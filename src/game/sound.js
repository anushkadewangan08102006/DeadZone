let context, master, ambience, ambienceGain

function audio() {
  if (!context) {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return null
    context = new AudioContext()
    master = context.createGain(); master.gain.value = 0.55; master.connect(context.destination)
  }
  if (context.state === 'suspended') context.resume()
  return context
}

function tone({ frequency, endFrequency = frequency, duration = 0.12, type = 'triangle', volume = 0.15, delay = 0 }) {
  const ctx = audio(); if (!ctx) return
  const start = ctx.currentTime + delay, osc = ctx.createOscillator(), gain = ctx.createGain()
  osc.type = type; osc.frequency.setValueAtTime(frequency, start); osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration)
  gain.gain.setValueAtTime(0.0001, start); gain.gain.exponentialRampToValueAtTime(volume, start + 0.012); gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.connect(gain); gain.connect(master); osc.start(start); osc.stop(start + duration + 0.02)
}

export const sounds = {
  startAmbience() {
    const ctx = audio(); if (!ctx || ambience) return
    ambience = ctx.createOscillator(); ambience.type = 'triangle'; ambience.frequency.value = 46
    ambienceGain = ctx.createGain(); ambienceGain.gain.value = 0.025
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 120
    ambience.connect(filter); filter.connect(ambienceGain); ambienceGain.connect(master); ambience.start()
    tone({ frequency: 63, endFrequency: 48, duration: 0.7, volume: 0.08, type: 'sine' })
  },
  stopAmbience() { if (ambience) { ambience.stop(); ambience.disconnect(); ambience = null } },
  shot() { tone({ frequency: 145, endFrequency: 42, duration: 0.11, type: 'sawtooth', volume: 0.12 }); tone({ frequency: 980, endFrequency: 250, duration: 0.035, type: 'square', volume: 0.035 }) },
  reload() { tone({ frequency: 390, endFrequency: 245, duration: 0.07, type: 'square', volume: 0.04 }); tone({ frequency: 520, endFrequency: 360, duration: 0.08, type: 'square', volume: 0.04, delay: 0.18 }) },
  hurt() { tone({ frequency: 82, endFrequency: 35, duration: 0.3, type: 'sawtooth', volume: 0.18 }); tone({ frequency: 210, endFrequency: 75, duration: 0.17, type: 'triangle', volume: 0.1 }) },
  kill() { tone({ frequency: 190, endFrequency: 70, duration: 0.16, type: 'triangle', volume: 0.1 }) },
  pickup() { tone({ frequency: 430, endFrequency: 780, duration: 0.14, type: 'sine', volume: 0.06 }) },
}
