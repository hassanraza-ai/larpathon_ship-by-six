// An eight-bar loop for the desk, with a busier rhythm on launch day.
// Notes are generated locally. No AudioContext is needed until a user gesture.
let audio, musicBus, fxBus, timer
let fxOn = true, musicOn = true, mode = 'desk'
let step = 0, next = 0
const doc = globalThis.document
const hz = note => 440 * 2 ** ((note - 69) / 12)
const visible = () => doc && !doc.hidden
const musicAllowed = () => musicOn && mode !== 'pause' && visible()
function bus(gain) {
  const out = audio.createGain()
  out.gain.value = gain
  out.connect(audio.destination)
  return out
}
function wake() {
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext
  if (!Context || !visible() || (!fxOn && !musicAllowed())) return
  try {
    if (!audio) audio = new Context()
    if (audio.state === 'suspended' || audio.state === 'interrupted') audio.resume().catch(() => {})
    syncMusic()
  } catch {
    // Browsers may refuse audio output. The UI stays playable without it.
  }
}
function tone(out, start, note, length, volume, type = 'triangle', slide = note, attack = .006) {
  const osc = audio.createOscillator()
  const env = audio.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(hz(note), start)
  if (slide !== note) osc.frequency.exponentialRampToValueAtTime(hz(slide), start + length * .8)
  env.gain.setValueAtTime(0, start)
  env.gain.linearRampToValueAtTime(volume, start + attack)
  env.gain.exponentialRampToValueAtTime(.0001, start + length)
  osc.connect(env).connect(out)
  osc.start(start)
  osc.stop(start + length + .01)
}

// Bass, soft electric piano, upper voice. Zeroes leave space between phrases.
const bars = [
  [38, [54,57,61,64], [0,69,73,76,0,78,0,76]],
  [35, [54,57,61,62], [74,0,0,69,0,66,0,0]],
  [31, [50,57,59,64], [0,67,69,0,71,74,0,76]],
  [33, [52,55,59,62], [73,0,0,69,0,0,0,0]],
  [42, [52,57,61,64], [0,69,73,76,0,81,0,78]],
  [35, [54,57,61,62], [76,74,0,71,0,69,0,0]],
  [40, [55,59,62,66], [0,67,71,0,74,0,78,76]],
  [33, [52,55,59,61], [73,0,71,69,0,0,0,0]]
]
function beat(t, index, eighth) {
  const [bass, keys, lead] = bars[(index >> 3) % bars.length]
  const i = index % 8
  const boss = mode === 'boss'
  const slow = mode === 'desk'
  const out = musicBus
  if (i === 0 || i === 5) {
    tone(out, t, bass + (i ? 12 : 0), eighth * 4, .23, 'sine', undefined, .018)
    keys.forEach((key,j) => tone(out, t + .014*j, key, eighth * (i ? 3 : 5), .068, 'triangle', undefined, .022))
  }
  // A softer answer on alternate passes keeps the melody out of the way.
  const answer = (index >> 6) % 2
  if (lead[i] && (!answer || i%2 === 0)) {
    const pitch = lead[i] - (answer ? 12 : 0)
    tone(out, t, pitch, eighth * 1.8, .092, 'triangle')
    tone(out, t + eighth * 1.4, pitch, eighth * 1.3, .024, 'sine')
  }
  if (i === 0 || i === 4 || (boss && i === 3)) tone(out, t, 47, .17, .14, 'sine', 27)
  if (i === 2 || i === 6) tone(out, t, 74, .058, .024, 'square', 50)
  if (!slow && i % 2) tone(out, t, 95, .034, .013, 'square', 82)
  if (boss) tone(out, t, keys[i%4]+12, eighth*.64, .019, 'square')
}

function schedule() {
  if (!musicBus || !musicAllowed() || audio.state !== 'running') return
  const now = audio.currentTime
  if (next < now) next = now + .015
  const eighth = 30 / ({desk:82, play:96, boss:112}[mode] || 82)
  while (next < now + .15) {
    beat(next, step, eighth)
    next += eighth * (step % 2 ? .92 : 1.08)
    step = (step + 1) % 128
  }
}
function syncMusic() {
  if (!audio) return
  if (!musicAllowed()) {
    clearInterval(timer)
    if (musicBus) {
      musicBus.gain.setTargetAtTime(0, audio.currentTime, .01)
      musicBus = null
    }
  } else if (!musicBus) {
    musicBus = bus(.18)
    next = audio.currentTime + .025
    schedule()
    timer = setInterval(schedule, 50)
  }
}
export function setMode(value) {
  mode = value
  syncMusic()
}
export function setMusic(value) {
  musicOn = !!value
  syncMusic()
}
export function setSound(value) {
  fxOn = !!value
  if (!fxOn && fxBus) {
    fxBus.gain.setTargetAtTime(0, audio.currentTime, .006)
    fxBus = null
  }
}

const tunes = {
  tap:[74], open:[62,69,74], good:[74,81], bad:[51,45],
  ding:[81], level:[69,73,76,81], unlock:[54,61,69,73,76,81], tick:[91],
  coffee:[67,71,74,79], win:[62,66,69,74,78], ship:[50,57,62,66,69,74,78,81,86]
}
export function sound(name) {
  if (!fxOn || !visible()) return
  if (!audio) wake()
  if (!audio) return
  if (!fxBus) fxBus = bus(.38)
  const t = audio.currentTime + .005
  if (name === 'tick') return tone(fxBus,t,89,.046,.12,'sine',79)
  if (name === 'ding') {
    tone(fxBus,t,81,.23,.13,'sine')
    tone(fxBus,t,93,.085,.04,'triangle')
    return
  }
  if (name === 'rain') {
    for (let i=0; i<24; i++) {
      const note = 72 + Math.floor(Math.random()*26)
      tone(fxBus,t+i*.04+Math.random()*.03,note,.06,.024,'sine',note-7)
    }
    return
  }
  if (name === 'cat') {
    tone(fxBus,t,69,.115,.25,'triangle',79)
    tone(fxBus,t+.095,79,.27,.28,'triangle',68)
    tone(fxBus,t+.095,91,.19,.045,'sine',80)
    return
  }
  const notes = tunes[name] || tunes.tap
  const spacing = name === 'ship' ? .095 : name === 'good' ? .054 : .075
  notes.forEach((n,i) => {
    const at = t+i*spacing
    if (name === 'tap') tone(fxBus,at,n,.056,.22,'triangle',67)
    else if (name === 'bad') tone(fxBus,at,n,.16,.105,'square',n-5)
    else {
      const long = (name === 'win' || name === 'ship') && i === notes.length-1
      tone(fxBus,at,n,long ? .62 : .18,.26)
      tone(fxBus,at,n+12,.11,.036,'square')
    }
  })
}
if (doc) {
  // Keep listening in case the platform interrupts audio or a touch needs a click.
  for (const event of ['pointerdown','keydown','click']) {
    doc.addEventListener(event, wake, { capture: true, passive: true })
  }
  doc.addEventListener('visibilitychange', syncMusic)
}
