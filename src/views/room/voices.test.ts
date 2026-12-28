import { describe, expect, it } from 'vitest'
import { pickVoice, rankVoices, voiceLabel, type Voice } from './voices'

const voice = (name: string, lang: string, localService = true): Voice => ({ name, lang, voiceURI: name, localService })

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
  voice('Microsoft Natasha Online (Natural) - English (Australia)', 'en-AU', false),
  voice('Microsoft William Online (Natural) - English (Australia)', 'en-AU', false),
]

describe('The interviewer’s voice', () => {
  it('lists English voices only, the human-sounding ones first and the novelty ones last', () => {
    const names = rankVoices(chrome).map((v) => v.name)
    expect(names).toEqual(['Google UK English Female', 'Google UK English Male', 'Karen', 'Daniel', 'Albert'])
  })

  it('picks the most natural voice that fits the interviewer, a man’s for the Direct one', () => {
    expect(pickVoice(edge, undefined, 'warm')?.name).toBe('Microsoft Natasha Online (Natural) - English (Australia)')
    expect(pickVoice(edge, undefined, 'direct')?.name).toBe('Microsoft William Online (Natural) - English (Australia)')
    expect(pickVoice(chrome, undefined, 'quiet')?.name).toBe('Google UK English Female')
  })

  it('keeps to the voice you chose, while this browser has it', () => {
    expect(pickVoice(chrome, 'Daniel', 'warm')?.name).toBe('Daniel')
    expect(pickVoice(chrome, 'Somebody gone', 'warm')?.name).toBe('Google UK English Female')
    expect(pickVoice([], undefined, 'warm')).toBeNull()
  })

  it('names a voice without its vendor’s long tail', () => {
    expect(voiceLabel(edge[1])).toBe('Natasha (Natural) · en-AU')
  })
})
