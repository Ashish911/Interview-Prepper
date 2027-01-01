import type { BehaviouralSection, BehaviouralTopic, Story, StoryPiece, StorySentence } from '../../catalogue/types'
import { interviewRoom } from '../../views/room/Room'
import type { RoomStory } from '../../views/room/types'
import { ROOM } from './design'

/**
 * Behavioural content is local-only (ADR-0002): it is imported by the content
 * catalogue in development builds only and must never reach the production
 * bundle, and with it goes the Practice Room it opens in. `npm run test:build`
 * checks that it doesn't.
 *
 * The room and its fourteen questions come from docs/Design, with the made-up
 * candidate's Sample Stories that show how each way of answering tells a
 * Story. Nothing here is the learner's own: their real Stories are #16.
 *
 * Personal content lives in `./private/`, which Git ignores: the Behavioural
 * interview masterclass's Topics, built from its Source Document in
 * docs/source/Behavioural/ (also ignored). Each file there exports `topics`
 * and may export `stories`; without the folder the Section still works.
 */

/** The room's four Steps, the same for every question (docs/Design). */
const STEP_IDS = ['what-they-ask', 'structure', 'my-answer', 'pitfalls'] as const
const STEP_HEADINGS = ['What they’re really asking', 'How to structure it', 'My answer', 'Pitfalls'] as const

const LETTERS: Readonly<Record<string, StoryPiece>> = {
  S: 'situation',
  T: 'task',
  O: 'obstacle',
  I: 'options',
  A: 'action',
  R: 'result',
  L: 'learning',
}

/** A Sample Story from the design, in the catalogue's terms. */
function sampleStory(st: RoomStory): Story {
  const pieces: Partial<Record<StoryPiece, readonly StorySentence[]>> = {}
  for (const [letter, piece] of Object.entries(LETTERS)) {
    const sentences = st[letter as keyof RoomStory] as readonly StorySentence[] | undefined
    if (sentences?.length) pieces[piece] = sentences
  }
  return { id: st.id, title: st.t, pieces, sample: true }
}

const groupOf = (id: string) => ROOM.groups.find(([, ids]) => ids.includes(id))?.[0]

/** One of the room's questions as a Topic: its four Steps, and the Sample Stories that answer it. */
function roomTopic({ id, ...room }: (typeof ROOM.topics)[number]): BehaviouralTopic {
  const methods = room.mw.map(([m, why]) => `**${ROOM.methods[m].n}**: ${why}`).join('\n\n')
  const outline = (room.aim ?? []).map(([part, says]) => `**${part}**: ${says}`).join('\n\n')
  const explanations = [
    room.want,
    `${methods}\n\n${room.tip}`,
    outline,
    `${room.trap}\n\nThey may ask next: ${room.ask.map((a) => `“${a}”`).join(' ')}`,
  ]
  return {
    kind: 'behavioural',
    id,
    title: room.q,
    summary: room.sub,
    group: groupOf(id),
    steps: STEP_IDS.map((stepId, i) => ({ id: stepId, heading: STEP_HEADINGS[i], explanation: explanations[i] })),
    storyIds: ROOM.stories.filter((st) => st.to.includes(id)).map((st) => st.id),
    room,
  }
}

/** The learner's personal files, if this computer has them (never committed). */
const personal = Object.values(
  import.meta.glob<{ topics?: readonly BehaviouralTopic[]; stories?: readonly Story[] }>('./private/*.ts', { eager: true }),
)

/** Stories: the design's samples, then the learner's own. */
export const stories: Story[] = [...ROOM.stories.map(sampleStory), ...personal.flatMap((file) => file.stories ?? [])]

export const behavioural: BehaviouralSection = {
  kind: 'behavioural',
  id: 'behavioural',
  title: 'Behavioural',
  description: 'Practise the interview out loud: the common questions, how to answer them, and my own Stories. Local only.',
  // The room's questions in the design's order, grouped as it groups them,
  // then the masterclass's Topics.
  topics: [
    ...ROOM.groups.flatMap(([, ids]) => ids.map((id) => roomTopic(ROOM.topics.find((t) => t.id === id)!))),
    ...personal.flatMap((file) => file.topics ?? []),
  ],
  room: interviewRoom({ methods: ROOM.methods, answers: ROOM.answers, openers: ROOM.openers }),
}
