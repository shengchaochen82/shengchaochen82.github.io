// What the champions say. Every line is [English, Chinese]. Voices come from the device itself, nothing is sent anywhere.
import { lang } from './lang.js';
import { TALES, read } from './tales.js';
import { TONES } from './cast.js';
export const LINES = {}; for (const id in TALES) LINES[id] = read(id).lines;
export const quote = (id, kind) => { const l = LINES[id][kind], i = Math.random() * l.length | 0; quote.clip = `${id}-${kind}${i}`; return l[i][lang() === 'zh' ? 1 : 0]; };   // clip: the recording of this very line

// ---- Voices of the device. Only voices that live on the machine itself are used.
let on = true; try { on = localStorage.getItem('arena-voice') !== 'off'; } catch { /* private mode */ }
const synth = window.speechSynthesis, JOKES = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Ralph|Junior|Kathy/i;
const TONE = { ada: [1.25, 1.08], overfit: [.55, .88], nova: [1.15, 1.12], norma: [.95, .86], entropy: [.5, .92], webb: [1.5, 1.2], kernel: [.8, 1.12], tess: [.85, 1.05], rocky: [.6, .95], forest: [.4, .78], hopper: [1.6, 1.25], penny: [1.05, 1], dot: [1.3, 1.1], prior: [.75, .9], cache: [1.1, .82], lemma: [1, 1.02], bruno: [.55, 1.05], gan: [1.15, .92], loop: [.95, 1.12], luma: [1.4, .85], announcer: [.7, 1] };
Object.assign(TONE, TONES);
// Some devices have characterful voices; everybody else gets the most natural ones there are
const CAST = { norma: /Grandma/, cache: /Grandma/, forest: /Grandpa/, prior: /Grandpa/, rocky: /Rocko/, bruno: /Rocko/, overfit: /Reed/, kernel: /Eddy/, hopper: /Flo/, loop: /Eddy/, entropy: /Reed/ }, STIFF = /Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley|Fred/;
export const voiceOn = () => on;
export function setVoice(v) { on = v; if (!v) synth?.cancel(); try { localStorage.setItem('arena-voice', v ? 'on' : 'off'); } catch { /* private mode */ } }
// Every line was recorded once with a voice model (voice/<language>/<champion>-<line>.mp3). Where a recording is missing, the device speaks.
let clipNow = null;
export function hush() { synth?.cancel(); if (clipNow) { clipNow.pause(); clipNow = null; } }
export function voice(id, text, urgent, clip) {
  if (!clip || !on) return speak(id, text, urgent); if (clipNow && !clipNow.ended && !clipNow.paused) { if (!urgent) return false; clipNow.pause(); } synth?.cancel();
  const a = new Audio(`voice/${lang()}/${clip}.mp3`); a.volume = .95; clipNow = a; a.onerror = () => { if (clipNow === a) { clipNow = null; speak(id, text, urgent); } }; a.play().catch(() => { if (clipNow === a) clipNow = null; }); return true;
}
function speak(id, text, urgent) {
  if (!synth || !on || (!urgent && synth.speaking) || synth.pending) return false; const l = lang(), fits = synth.getVoices().filter(v => v.localService && (l === 'zh' ? /^zh[-_](CN|Hans)/i : /^en/i).test(v.lang) && !JOKES.test(v.name)); if (!fits.length) return false;
  const u = new SpeechSynthesisUtterance(text.replace(/…/g, ', ')), n = Math.max(0, Object.keys(TONE).indexOf(id)), fine = fits.filter(v => !STIFF.test(v.name)), special = CAST[id] && fits.find(v => CAST[id].test(v.name)); u.voice = special || (fine.length ? fine[n % fine.length] : fits[n % fits.length]); u.lang = u.voice.lang; [u.pitch, u.rate] = TONE[id] || [1, 1]; if (special) u.pitch = 1; u.volume = .9; synth.speak(u); return true;
}
synth?.getVoices();
