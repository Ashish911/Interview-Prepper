import { describe, expect, it } from 'vitest'
import { voice } from '../../../test/voices'
import { pickVoice, rankVoices, voiceLabel } from './voices'

const chrome = [
  voice('Albert', 'en-US'),
  voice('Karen', 'en-AU'),
  voice('Daniel', 'en-GB'),
  voice('Google UK English Female', 'en-GB', false),
  voice('Google UK English Male', 'en-GB', false),
  voice('Thomas', 'fr-FR'),
]
const edge = [
  voice('Microsoft Catherine - English (Australia)', 'en-AU'),
  voice('Microsoft James - English (Australia)', 'en-AU'),
  voice('Microsoft Natasha Online (Natural) - English (Australia)', 'en-AU', false),
  voice('Microsoft William Online (Natural) - English (Australia)', 'en-AU', false),
]
const mac = [voice('Samantha', 'en-US'), voice('Karen (Premium)', 'en-AU'), voice('Lee (Enhanced)', 'en-AU'), voice('Zarvox', 'en-US')]

describe('The interviewer’s voice', () => {
  it('lists English voices only, the human-sounding ones first and the novelty ones last', () => {
    expect(rankVoices(mac).map((v) => v.name)).toEqual(['Karen (Premium)', 'Lee (Enhanced)', 'Samantha', 'Zarvox'])
    expect(rankVoices(chrome).map((v) => v.name).at(-1)).toBe('Albert')
  })

  it('picks the most natural voice on this computer that fits the interviewer, a man’s for the Direct one', () => {
    expect(pickVoice(mac, undefined, 'warm')?.name).toBe('Karen (Premium)')
    expect(pickVoice(mac, undefined, 'direct')?.name).toBe('Lee (Enhanced)')
    expect(pickVoice(edge, undefined, 'direct')?.name).toBe('Microsoft James - English (Australia)')
  })

  // The room reads Stories aloud, and an online voice sends what it reads to Microsoft or Google.
  it('never picks an online voice by itself, only when you choose one', () => {
    expect(pickVoice(edge, undefined, 'warm')?.name).toBe('Microsoft Catherine - English (Australia)')
    expect(pickVoice(chrome, undefined, 'quiet')?.name).toBe('Karen')
    const natasha = 'Microsoft Natasha Online (Natural) - English (Australia)'
    expect(pickVoice(edge, natasha, 'warm')?.name).toBe(natasha)
    expect(pickVoice([voice('Google US English', 'en-US', false)], undefined, 'warm')).toBeNull()
  })

  it('keeps to the voice you chose, while this browser has it', () => {
    expect(pickVoice(chrome, 'Daniel', 'warm')?.name).toBe('Daniel')
    expect(pickVoice(chrome, 'Somebody gone', 'warm')?.name).toBe('Karen')
    expect(pickVoice([], undefined, 'warm')).toBeNull()
  })

  it('stays silent rather than read English in a voice for another language', () => {
    expect(pickVoice([voice('Thomas', 'fr-FR'), voice('Anna', 'de-DE')], undefined, 'warm')).toBeNull()
  })

  it('names a voice without its vendor’s long tail', () => {
    expect(voiceLabel(edge[2])).toBe('Natasha (Natural) · en-AU')
  })
})
