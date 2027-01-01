import type { Story, StoryPiece } from './types'

/** The seven pieces of a Story in telling order, with their names (docs/Design). */
export const STORY_PIECES: readonly (readonly [StoryPiece, string])[] = [
  ['situation', 'Situation'],
  ['task', 'Task'],
  ['obstacle', 'Obstacle'],
  ['options', 'Options'],
  ['action', 'Action'],
  ['result', 'Result'],
  ['learning', 'Learning'],
]

/** One piece of a Story as text, in its full telling. */
export const storyText = (story: Story, piece: StoryPiece) =>
  (story.pieces[piece] ?? []).map(([, text]) => text).join(' ')
