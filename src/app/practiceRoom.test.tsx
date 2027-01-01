import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fakeCatalogue, tellMeAboutYourself } from '../../test/fakeCatalogue'
import { renderApp } from '../../test/renderApp'
import { voice } from '../../test/voices'
import type { BehaviouralSection, Catalogue } from '../catalogue/types'
import { behavioural, stories } from '../content/behavioural'

/**
 * The real Behavioural Section, with its Practice Room, beside the fake
 * technical content, and one Topic read in the Step player rather than the
 * room, as the masterclass's are.
 */
const section: BehaviouralSection = {
  ...behavioural,
  topics: [...behavioural.topics.filter((topic) => topic.room), { ...tellMeAboutYourself, id: 'reading', group: 'Masterclass' }],
}
const catalogue: Catalogue = {
  sections: fakeCatalogue.sections.map((s) => (s.kind === 'behavioural' ? section : s)),
  stories: [...stories.filter((story) => story.sample), ...fakeCatalogue.stories],
}

const sidebar = () => screen.getByRole('navigation', { name: 'Topics' })
const main = () => screen.getByRole('main')

describe('The Practice Room', () => {
  it('opens the Behavioural Section, with its own pages and its questions under the design’s headings in the sidebar', () => {
    renderApp('/behavioural', { catalogue })

    expect(screen.getByRole('heading', { level: 1, name: 'Practise the interview out loud' })).toBeInTheDocument()
    expect(within(sidebar()).getByRole('link', { name: 'Practise' })).toHaveAttribute('aria-current', 'page')
    expect(within(sidebar()).getByRole('link', { name: 'Ways to answer' })).toHaveAttribute('href', '#/behavioural/methods')
    expect(within(sidebar()).getByRole('link', { name: 'My stories' })).toHaveAttribute('href', '#/behavioural/stories')
    expect(within(sidebar()).getAllByRole('heading').map((h) => h.textContent)).toEqual(['You', 'Other people', 'The work', 'Masterclass'])
    expect(within(sidebar()).getByRole('link', { name: 'Conflict' })).toHaveAttribute('href', '#/behavioural/conflict/1')
  })

  it('teaches a question in its four Steps, its address and progress following each Step', async () => {
    const { user } = renderApp('/behavioural/conflict/1', { catalogue })

    expect(within(main()).getByRole('heading', { level: 1 })).toHaveTextContent('Tell me about a time you disagreed with someone at work')
    expect(within(main()).getByRole('heading', { name: 'They’re listening for' })).toBeInTheDocument()
    const steps = within(main()).getByRole('navigation', { name: 'Steps' })
    expect(within(steps).getAllByRole('button').map((b) => b.textContent)).toEqual([
      '1What they’re really asking',
      '2How to structure it',
      '3My answer',
      '4Pitfalls',
    ])

    // The main button below each Step names the next one.
    for (const next of ['How to structure it', 'My answer', 'Pitfalls']) {
      const buttons = within(main()).getAllByRole('button', { name: next })
      await user.click(buttons[buttons.length - 1])
    }

    expect(window.location.hash).toBe('#/behavioural/conflict/4')
    expect(within(main()).getByRole('heading', { name: 'They may ask next' })).toBeInTheDocument()
    expect(within(sidebar()).getByRole('link', { name: 'Conflict (completed)' })).toBeInTheDocument()
  })

  it('moves when the sidebar does, to the ways to answer and the Stories', async () => {
    const { user } = renderApp('/behavioural/conflict/2', { catalogue })

    await user.click(within(sidebar()).getByRole('link', { name: 'Ways to answer' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Ways to answer' })).toBeInTheDocument()
    expect(window.location.hash).toBe('#/behavioural/methods/star')

    await user.click(within(sidebar()).getByRole('link', { name: 'My stories' }))
    expect(screen.getByRole('heading', { level: 1, name: 'My stories' })).toBeInTheDocument()
    expect(within(main()).getByRole('button', { name: 'Saying no to a date' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('sets up the interview: who asks, in six looks, and how they behave', async () => {
    const { user } = renderApp('/behavioural', { catalogue })

    const looks = within(main()).getByRole('group', { name: 'Who’s asking?' })
    expect(within(looks).getAllByRole('button').map((b) => b.textContent)).toEqual(['Layers', 'Bars', 'Rings', 'Drops', 'Dots', 'Face'])
    await user.click(within(looks).getByRole('button', { name: 'Rings' }))
    expect(within(looks).getByRole('button', { name: 'Rings' })).toHaveAttribute('aria-pressed', 'true')

    const tone = within(main()).getByRole('group', { name: 'How do they behave?' })
    await user.click(within(tone).getByRole('button', { name: 'Direct' }))
    expect(tone).toHaveTextContent('Wants details, and stops you after two minutes.')
    expect(within(main()).getByRole('img', { name: 'The interviewer, waiting' })).toBeInTheDocument()
  })

  describe('speaks only in a voice on this computer, or one you chose', () => {
    function withVoices(voices: ReturnType<typeof voice>[]) {
      const speak = vi.fn()
      vi.stubGlobal('SpeechSynthesisUtterance', class {
        text: string
        constructor(text: string) {
          this.text = text
        }
      })
      vi.stubGlobal('speechSynthesis', { getVoices: () => voices, speak, cancel: () => {}, addEventListener: () => {}, removeEventListener: () => {} })
      return speak
    }
    afterEach(() => vi.unstubAllGlobals())

    it.each([
      ['only online voices', [voice('Microsoft Natasha Online (Natural)', 'en-AU', false)]],
      ['no voices yet', []],
    ])('stays silent with %s, since the browser’s default may be online', async (_, voices) => {
      const speak = withVoices(voices)
      const { user } = renderApp('/behavioural', { catalogue })

      await user.click(within(main()).getByRole('button', { name: 'Hear the question' }))
      expect(speak).not.toHaveBeenCalled()
      expect(within(main()).getByRole('combobox', { name: 'Voice' })).toHaveDisplayValue('None on this computer: the questions show as text')
    })

    it('speaks in the computer’s own voice', async () => {
      const speak = withVoices([voice('Karen (Premium)'), voice('Microsoft Natasha Online (Natural)', 'en-AU', false)])
      const { user } = renderApp('/behavioural', { catalogue })

      await user.click(within(main()).getByRole('button', { name: 'Hear the question' }))
      expect(speak).toHaveBeenCalledOnce()
      expect(speak.mock.calls[0][0].voice.name).toBe('Karen (Premium)')
    })
  })

  describe('switches the microphone on only while you want it', () => {
    /** A microphone the browser grants only when the test says so. */
    function slowMicrophone() {
      const stops: (() => void)[] = []
      const grants: (() => void)[] = []
      const getUserMedia = vi.fn(
        () =>
          new Promise<MediaStream>((resolve) => {
            const stop = vi.fn()
            stops.push(stop)
            const track = { stop, kind: 'audio' }
            grants.push(() => resolve({ getTracks: () => [track], getVideoTracks: () => [], getAudioTracks: () => [track] } as unknown as MediaStream))
          }),
      )
      vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { mediaDevices: { getUserMedia } }))
      return { getUserMedia, stops, grant: async () => grants.shift()?.() }
    }
    afterEach(() => vi.unstubAllGlobals())

    it('asks once, however often you press while the browser is still asking', async () => {
      const mic = slowMicrophone()
      const { user } = renderApp('/behavioural', { catalogue })

      await user.click(within(main()).getByRole('button', { name: 'Voice only' }))
      await user.click(within(main()).getByRole('button', { name: 'Check microphone' }))
      await user.click(within(main()).getByRole('button', { name: 'Check microphone' }))
      await mic.grant()

      expect(await within(main()).findByRole('button', { name: 'Switch off' })).toBeInTheDocument()
      expect(mic.getUserMedia).toHaveBeenCalledOnce()
    })

    it('switches a late answer straight off when you’ve left the lobby', async () => {
      const mic = slowMicrophone()
      const { user } = renderApp('/behavioural', { catalogue })

      await user.click(within(main()).getByRole('button', { name: 'Voice only' }))
      await user.click(within(main()).getByRole('button', { name: 'Check microphone' }))
      await user.click(within(sidebar()).getByRole('link', { name: 'Ways to answer' }))
      await mic.grant()

      await vi.waitFor(() => expect(mic.stops[0]).toHaveBeenCalled())
    })

    it('doesn’t ask again for a press that was waiting when you left', async () => {
      const mic = slowMicrophone()
      const { user } = renderApp('/behavioural', { catalogue })

      await user.click(within(main()).getByRole('button', { name: 'Voice only' }))
      await user.click(within(main()).getByRole('button', { name: 'Check microphone' }))
      await user.click(within(main()).getByRole('button', { name: 'Check microphone' }))
      await user.click(within(sidebar()).getByRole('link', { name: 'Ways to answer' }))
      await mic.grant()

      await vi.waitFor(() => expect(mic.stops[0]).toHaveBeenCalled())
      await new Promise((settle) => setTimeout(settle, 20))
      expect(mic.getUserMedia).toHaveBeenCalledOnce()
    })

    describe('writes down what you say only while it records you', () => {
      /** The browser's speech recognition, which sends what the microphone hears to the browser's service. */
      function speechRecognition() {
        const start = vi.fn()
        vi.stubGlobal('SpeechRecognition', class {
          start = start
          stop() {}
        })
        return start
      }

      /** Switches on "Write down what I say", chooses a mode, and answers the first question. */
      async function answerIn(mode: string, mic?: ReturnType<typeof slowMicrophone>) {
        // jsdom has no canvas, and the call draws your sound wave on one (the interviewer's WebGL stays absent).
        const paint = new Proxy({}, { get: () => () => {} })
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) => (kind === '2d' ? paint : null)) as never)
        const { user } = renderApp('/behavioural', { catalogue })
        await user.click(within(main()).getByRole('button', { name: 'Twenty seconds to think first' }))
        await user.click(within(main()).getByRole('button', { name: 'Write down what I say' }))
        await user.click(within(main()).getByRole('button', { name: mode }))
        await user.click(within(main()).getByRole('button', { name: 'Start the interview' }))
        await mic?.grant()
        await user.click(await within(main()).findByRole('button', { name: 'Skip to my answer' }))
        expect(await within(main()).findByRole('button', { name: 'I’m done' })).toBeInTheDocument()
      }

      it('listens in Voice only', async () => {
        const start = speechRecognition()
        await answerIn('Voice only', slowMicrophone())
        expect(start).toHaveBeenCalledOnce()
      })

      it('never listens with No recording, though the switch was on before you chose it', async () => {
        const start = speechRecognition()
        await answerIn('No recording')
        expect(start).not.toHaveBeenCalled()
      })
    })
  })

  it('adds one page to history for the ways to answer, so Back leaves them', async () => {
    const { user } = renderApp('/behavioural/conflict/2', { catalogue })
    const before = window.history.length

    await user.click(within(sidebar()).getByRole('link', { name: 'Ways to answer' }))

    expect(window.location.hash).toBe('#/behavioural/methods/star')
    expect(window.history.length).toBe(before + 1)
  })

  it('opens the first way to answer for a method it doesn’t have', () => {
    renderApp('/behavioural/methods/constructor', { catalogue })

    expect(screen.getByRole('heading', { level: 1, name: 'Ways to answer' })).toBeInTheDocument()
    expect(window.location.hash).toBe('#/behavioural/methods/star')
  })

  it('shows its example review, with notes on the answer', () => {
    renderApp('/behavioural/review', { catalogue })

    expect(main()).toHaveTextContent('Behavioural / Example review')
    expect(within(main()).getByRole('heading', { name: '3 things to look at' })).toBeInTheDocument()
  })

  it('opens a Topic without room content in the Step player', () => {
    renderApp('/behavioural/reading/1', { catalogue })

    expect(screen.getByRole('heading', { level: 2, name: 'What they are really asking' })).toBeInTheDocument()
    expect(screen.getByText('Step 1 of 2')).toBeInTheDocument()
  })

  it('treats an address it doesn’t have as not found', () => {
    renderApp('/behavioural/conflict/5', { catalogue })

    expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument()
  })

  it('keeps nothing in browser storage but the progress store’s progress', async () => {
    const { user } = renderApp('/behavioural/stories', { catalogue })

    await user.click(within(main()).getByRole('button', { name: 'New story' }))
    await user.type(within(main()).getByRole('textbox', { name: /Title/ }), 'A story of mine')
    await user.click(within(sidebar()).getByRole('link', { name: 'About you' }))

    expect(Object.keys(window.localStorage)).toEqual(['interview-prepper:progress'])
  })
})

describe('The Practice Room on the deployed site (production)', () => {
  it.each([
    ['its lobby', '/behavioural'],
    ['a question', '/behavioural/conflict/2'],
    ['the ways to answer', '/behavioural/methods/star'],
    ['the Stories', '/behavioural/stories'],
  ])('treats %s as not found', (_, route) => {
    renderApp(route, { catalogue, mode: 'production' })

    expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument()
    expect(document.body).not.toHaveTextContent(/Behavioural|Practise/i)
  })
})
