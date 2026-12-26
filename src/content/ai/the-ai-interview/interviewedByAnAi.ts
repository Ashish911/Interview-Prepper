import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Part 12 (interviews run by an AI), with Questions from the
 * part itself (ADR-0001). General information, not legal advice. Nothing here
 * may contradict it; new facts go back into the masterclass.
 */

const timeline = timelineVisual({
  'recorded-answers': {
    title: 'One recorded answer, with a two-minute limit',
    ends: ['the question appears', '2:00 cut-off'],
    events: [
      { id: 'q', at: 0.02, label: 'Question', detail: 'read the instructions', tone: 'blue' },
      { id: 'notes', at: 0.2, label: 'Three notes', detail: 'example, action, result', tone: 'violet' },
      { id: 'start', at: 0.36, label: 'Record', detail: 'answer in sentence one', tone: 'orange' },
      { id: 'done', at: 0.8, label: 'Done at 1:30', detail: 'room to spare', tone: 'green' },
      { id: 'cut', at: 0.98, label: 'Cut off', detail: 'loses your result', tone: 'rose' },
    ],
    ranges: [
      { id: 'prep', from: 0.02, to: 0.34, label: '30 s to a few min', tone: 'muted' },
      { id: 'talk', from: 0.36, to: 0.8, label: 'about 90 s', tone: 'orange' },
    ],
    caption: 'There’s nobody to nod or ask you to clarify, so the answer goes in the first sentence.',
  },
})

const compare = compareVisual({
  'text-and-voice': {
    title: 'Typed or spoken',
    sides: [{ name: 'Text chat', holds: 'Aa', tone: 'blue' }, { name: 'Voice bot', holds: '((·))', tone: 'violet' }],
    rows: [
      { id: 'length', label: 'Length', values: ['About 100 to 150 words', 'Short sentences'] },
      { id: 'start', label: 'Before you answer', values: ['Keep to any limit they give', 'Pause for a second'] },
      { id: 'words', label: 'Words', values: ['Your own: some tools check', 'From the job ad, where true'] },
      { id: 'wrong', label: 'If it misreads you', values: ['Answer the question asked', '“Let me restate that”, once'] },
    ],
    caption: 'Answers may be turned into text and scored against set criteria.',
  },
})

const board = boardVisual({
  'your-rights-in-australia': {
    title: 'Your position in Australia',
    items: [
      { id: 'policy', name: 'They must say so', detail: 'Since 10 Dec 2026, in their privacy policy, when a program makes or substantially helps make significant decisions.', tone: 'blue' },
      { id: 'no-ban', name: 'Not a ban', detail: 'AI screening is still allowed, and there is no new right to challenge the decision.', tone: 'muted' },
      { id: 'ask', name: 'Ask what they hold', detail: 'You can ask an organisation covered by the Act for your personal information.', tone: 'green' },
      { id: 'format', name: 'Ask for another format', detail: 'If this one puts you at a disadvantage, for example because of a disability.', tone: 'green' },
    ],
    caption: 'General information, not legal advice.',
  },
})

export const aiInterviewedByAnAi: TechnicalTopic = {
  kind: 'technical',
  id: 'interviewed-by-an-ai',
  title: 'Interviewed by an AI',
  summary: 'Recorded answers, chat and voice bots, and where you stand.',
  card: 'recorded-answers',
  steps: [
    {
      id: 'recorded-answers',
      heading: 'Recorded answers',
      explanation:
        'A question appears, you get between 30 seconds and a few minutes to prepare, then you record within a limit. Some tools allow a second try, some don’t: read the instructions before you press start.\n\n**Answer in the first sentence.** Say the words from the job ad, where they’re true. **Plan for 90 seconds** if the limit is two minutes: being cut off loses your result. Use the prep time for three notes: the example, what you did, the result. Look at the camera, not your own picture, and check the room: light in front, quiet, notifications off, charger in.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'text-and-voice',
      heading: 'Text chat and voice bots',
      explanation:
        'In a **text chat**, write full, specific answers of about 100 to 150 words, unless they give a limit, in your own words: some tools check for AI-written text, and some employers don’t allow it.\n\nWith a **voice bot**, pause for a second after the question and speak in short sentences. If it misunderstands you, say “let me restate that” and repeat the main point once.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'your-rights-in-australia',
      heading: 'Where you stand in Australia',
      explanation:
        'Since 10 December 2026, organisations covered by the Privacy Act must say in their privacy policy when a computer program makes, or substantially helps make, decisions that significantly affect people. It doesn’t ban AI screening, and it gives you no new right to challenge the decision.\n\nYou can ask an organisation covered by the Act for the personal information it holds about you, and ask for a different format if this one puts you at a disadvantage.',
      callout: { kind: 'watch-out', text: 'General information, not legal advice.' },
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'ai-interviewed-by-an-ai-q1',
      prompt: 'The limit is two minutes. How long do you plan to speak?',
      options: ['The full two minutes', 'About 90 seconds', 'About 30 seconds', 'As long as it takes'],
      answer: 'About 90 seconds',
      explanation: 'Being cut off loses your result, so leave room to finish.',
      stepId: 'recorded-answers',
    },
    {
      id: 'ai-interviewed-by-an-ai-q2',
      prompt: 'Where does the answer go in a recorded interview?',
      options: [
        'At the end, after the story',
        'In the first sentence: nobody is there to nod or ask you to clarify',
        'Wherever it fits',
        'In a note on screen',
      ],
      answer: 'In the first sentence: nobody is there to nod or ask you to clarify',
      explanation: 'Then the example, what you did, and the result: the three notes from your prep time.',
      stepId: 'recorded-answers',
    },
    {
      id: 'ai-interviewed-by-an-ai-q3',
      prompt: 'A text chat interview gives no limit. How long should an answer be?',
      options: ['One line', 'About 100 to 150 words, full and specific, in your own words', 'As long as possible', 'Whatever an assistant writes for you'],
      answer: 'About 100 to 150 words, full and specific, in your own words',
      explanation: 'Some tools check for AI-written text, and some employers don’t allow it.',
      stepId: 'text-and-voice',
    },
    {
      id: 'ai-interviewed-by-an-ai-q4',
      prompt: 'A voice bot misunderstands you. What do you do?',
      options: [
        'Start the whole answer again',
        'Say “let me restate that” and repeat the main point once',
        'Speak faster',
        'Ignore it and carry on',
      ],
      answer: 'Say “let me restate that” and repeat the main point once',
      explanation: 'Short sentences, and a pause of a second after each question, help it too.',
      stepId: 'text-and-voice',
    },
    {
      id: 'ai-interviewed-by-an-ai-q5',
      prompt: 'What changed in Australia on 10 December 2026?',
      options: [
        'AI screening of candidates was banned',
        'Covered organisations must say in their privacy policy when a program makes, or substantially helps make, significant decisions about people',
        'Candidates gained a right to challenge any AI decision',
        'A person must review every recorded answer',
      ],
      answer: 'Covered organisations must say in their privacy policy when a program makes, or substantially helps make, significant decisions about people',
      explanation: 'It doesn’t ban AI screening, and it gives no new right to challenge the decision. General information, not legal advice.',
      stepId: 'your-rights-in-australia',
    },
    {
      id: 'ai-interviewed-by-an-ai-q6',
      prompt: 'A recorded interview puts you at a disadvantage, for example because of a disability. What can you do?',
      options: ['Nothing', 'Ask for a different format', 'Record it twice', 'Skip it and apply elsewhere'],
      answer: 'Ask for a different format',
      explanation: 'You can also ask an organisation covered by the Privacy Act for the personal information it holds about you.',
      stepId: 'your-rights-in-australia',
    },
  ],
}
