import type { BehaviouralSection, Story } from '../../catalogue/types'

/**
 * Behavioural content is local-only (ADR-0002): it is imported by the content
 * catalogue in development builds only and must never reach the production
 * bundle. `npm run test:build` checks that it doesn't.
 *
 * PLACEHOLDER content (#10). The real "Tell me about yourself" Topic and its
 * Stories replace it in #16, with their own Source Document.
 */

export const stories: Story[] = [
  {
    id: 'placeholder-story-migration',
    title: 'Placeholder Story: the zero-downtime migration',
    situation: 'PLACEHOLDER situation for the zero-downtime migration Story. Replace in #16.',
    task: 'PLACEHOLDER task for the zero-downtime migration Story.',
    action: 'PLACEHOLDER action for the zero-downtime migration Story.',
    result: 'PLACEHOLDER result for the zero-downtime migration Story.',
  },
  {
    id: 'placeholder-story-mentoring',
    title: 'Placeholder Story: mentoring a new teammate',
    situation: 'PLACEHOLDER situation for the mentoring Story. Replace in #16.',
    task: 'PLACEHOLDER task for the mentoring Story.',
    action: 'PLACEHOLDER action for the mentoring Story.',
    result: 'PLACEHOLDER result for the mentoring Story.',
  },
]

export const behavioural: BehaviouralSection = {
  kind: 'behavioural',
  id: 'behavioural',
  title: 'Behavioural',
  description: 'Common interview questions, rehearsed with my own Stories. Local only.',
  topics: [
    {
      kind: 'behavioural',
      id: 'tell-me-about-yourself',
      title: 'Tell me about yourself',
      summary: 'PLACEHOLDER Topic for the opening question. Replaced in #16.',
      steps: [
        {
          id: 'what-they-ask',
          heading: 'What they’re really asking',
          explanation: 'PLACEHOLDER: what the interviewer wants to learn from this question.',
        },
        {
          id: 'structure',
          heading: 'How to structure it',
          explanation: 'PLACEHOLDER: the shape of a good answer.',
        },
        {
          id: 'my-answer',
          heading: 'My answer',
          explanation: 'PLACEHOLDER: my own answer, rehearsed aloud.',
        },
        {
          id: 'pitfalls',
          heading: 'Pitfalls',
          explanation: 'PLACEHOLDER: the mistakes to avoid.',
        },
      ],
      storyIds: ['placeholder-story-migration', 'placeholder-story-mentoring'],
    },
  ],
}
