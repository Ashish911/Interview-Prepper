/**
 * The Practice Room's choice of voice for the interviewer, from the browser's
 * own text-to-speech voices. Browsers ship a few voices that sound like a
 * person (Safari's "Premium" and "Enhanced" ones on the computer, Edge's
 * "Natural" and Chrome's "Google" ones online) among many robotic or novelty
 * ones, so the room puts the human-sounding ones first.
 *
 * An online voice sends every word it reads to Microsoft or Google, and the
 * room reads your Stories aloud, which are personal (ADR-0002). So the room
 * picks only from the voices on this computer, and speaks in an online one
 * only when you choose it yourself.
 */

/** What the room reads of a SpeechSynthesisVoice. */
export interface Voice {
  readonly name: string
  readonly lang: string
  readonly voiceURI: string
  readonly localService: boolean
}

/** Voices made from recordings of people, or a neural model of one. */
const HUMAN = /natural|neural|premium|enhanced|siri/i
/** Network voices, which are usually better than the ones on the computer. */
const ONLINE = /online|google|wavenet|studio/i
/** macOS's novelty and old formant voices: they sound like a machine, on purpose. */
const ROBOT =
  /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley)\b/i
const MALE = /\bmale\b|daniel|lee|william|george|james|gordon|ryan|thomas|oliver|david|guy|christopher|eric|liam|arthur|aaron/i
const FEMALE = /female|karen|catherine|natasha|samantha|hazel|susan|serena|moira|zira|aria|jenny|sonia|matilda|libby|emma|ava|allison|michelle|nicky/i

const english = (v: Voice) => /^en/i.test(v.lang)

/** Whether a voice is spoken by a server, so the words it reads leave this computer. */
export const online = (v: Voice) => !v.localService || ONLINE.test(v.name)

/** How human a voice sounds, roughly: higher is better. */
function naturalness(v: Voice): number {
  if (ROBOT.test(v.name)) return -5
  return HUMAN.test(v.name) ? 4 : 0
}

/** Whether a voice is on this computer and sounds like a person. */
export const soundsHuman = (v: Voice) => !online(v) && naturalness(v) > 0

/** The English voices, the most human-sounding first, then Australian, British and the rest. */
export function rankVoices<V extends Voice>(voices: readonly V[]): V[] {
  const accent = (v: Voice) => (/^en[-_]AU/i.test(v.lang) ? 0.6 : /^en[-_](GB|NZ|IE)/i.test(v.lang) ? 0.3 : 0)
  const score = (v: Voice) => naturalness(v) + accent(v)
  return voices.filter(english).sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name))
}

/**
 * The voice an interviewer speaks in: the one you chose, if this browser has
 * it, or else the most human-sounding English voice on this computer, a man's
 * for the Direct interviewer and a woman's for the others, as the design has
 * it. Never an online voice you didn't choose.
 */
export function pickVoice<V extends Voice>(voices: readonly V[], chosen: string | undefined, tone: string): V | null {
  const mine = chosen ? voices.find((v) => v.voiceURI === chosen) : undefined
  if (mine) return mine
  const local = voices.filter((v) => !online(v))
  const ranked = rankVoices(local)
  const like = tone === 'direct' ? MALE : FEMALE
  const fits = (v: Voice) => like.test(v.name) && !(tone === 'direct' && FEMALE.test(v.name))
  const best = ranked[0]
  // No English voice on this computer: silence beats English read by, say, a French voice.
  if (!best) return null
  // A voice that fits the interviewer, unless it sounds a lot less human than the best one.
  return ranked.find((v) => fits(v) && naturalness(v) >= naturalness(best) - 1) ?? best
}

/** A voice's name in the list, without the vendor's long tail. */
export function voiceLabel(v: Voice): string {
  const name = v.name.replace(/^(Microsoft|Google|Apple)\s+/i, '').replace(/\s+-\s+English.*$/i, '').replace(/\s+Online/i, '')
  return `${name} · ${v.lang.replace('_', '-')}`
}
