import type { RoomTopic, StorySentence } from '../../catalogue/types'

/**
 * A Method, a way to structure an answer (STAR, CAR, SOAR, CARL, DIGS, SBI,
 * PREP, PPF, WSN), in docs/Design's short names.
 */
export interface RoomMethod {
  /** Its short name, e.g. "STAR". */
  readonly n: string
  /** What the letters stand for. */
  readonly f: string
  /**
   * Its parts in order: letter, name, share of the answer's time, what goes in
   * it, and the letters of the Story pieces it tells (S, T, O, I, A, R, L),
   * or null for a part no Story piece fills.
   */
  readonly p: readonly (readonly [letter: string, name: string, share: number, says: string, pieces: string | null])[]
  /** How long a good answer takes, in seconds. */
  readonly sec: number
  readonly best: string
  readonly use: string
  readonly but: string
}

/** A Story in the room's own terms: its pieces by letter, and the Topics it answers. */
export interface RoomStory {
  readonly id: string
  readonly t: string
  readonly to: readonly string[]
  readonly S?: readonly StorySentence[]
  readonly T?: readonly StorySentence[]
  readonly O?: readonly StorySentence[]
  readonly I?: readonly StorySentence[]
  readonly A?: readonly StorySentence[]
  readonly R?: readonly StorySentence[]
  readonly L?: readonly StorySentence[]
}

/** The room's content as docs/Design gives it (src/content/behavioural/design.ts). */
export interface RoomDesign {
  /** Each question, by its Topic id. */
  readonly topics: readonly (RoomTopic & { readonly id: string })[]
  /** The made-up candidate's Sample Stories. */
  readonly stories: readonly RoomStory[]
  /** Whole sample answers that need no Story, by `<topic>.<method>`: each part's sentences. */
  readonly answers: Readonly<Record<string, readonly (readonly StorySentence[])[]>>
  /** How a Sample Story is opened for a question, by `<topic>.<story>`: its first line (if it needs one) and a note. */
  readonly openers: Readonly<Record<string, readonly [opening: string | null, note: string]>>
  readonly methods: Readonly<Record<string, RoomMethod>>
  /** The sidebar's headings, each with its Topics' ids. */
  readonly groups: readonly (readonly [heading: string, topicIds: readonly string[]])[]
}
