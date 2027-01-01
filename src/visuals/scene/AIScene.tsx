import { Inset, Reads, SceneArt, SceneFoot, type Bag } from './engine'
import { AISceneLogic } from './aiSceneLogic'

export interface AISceneProps {
  /** The design's short name for the scene, e.g. "rag". */
  readonly m: string
  /** 0 for a Module page's hero. */
  readonly moment?: number
  /** Settings to open in instead, e.g. those a Step's "Try it" asks for. */
  readonly set?: Bag
  /** Keeps a separate set of settings, so one Step's scene doesn't change another's. */
  readonly tag?: string
  /** A small, unlabelled copy for a card. */
  readonly mini?: boolean
  /** Draws at once, with no easing and no moving requests. */
  readonly still?: boolean
}

/**
 * An AI idea you can play with, from docs/Design's AIScene: text cut into
 * tokens, a context window filling up, the next token picked by chance,
 * meanings on a map, a search before the answer, an agent's loop, a test set,
 * a page that gives orders, and a GPU's batch. It heads an AI Module's page,
 * goes on its card, and is the "Try it" scene on the Steps that ask for it.
 * Its frame fits every state it can reach, so the camera holds still while
 * you play.
 */
export class AIScene extends AISceneLogic<AISceneProps> {
  render() {
    if (!this.topics()[this.props.m]) throw new Error(`No AI scene called "${this.props.m}"`)
    const r = this.renderVals() as Bag
    if (r.mini) {
      return (
        <div className="scene-paint sc ms">
          <svg viewBox={r.vb} aria-hidden="true">
            <SceneArt d={r} />
          </svg>
        </div>
      )
    }
    return (
      <div className="scene sc">
        <div className="st-top">
          <div className="st-tag">{r.title}</div>
          <Reads reads={r.reads} />
        </div>
        <div className="st-scene">
          <svg viewBox={r.vb} role="img" aria-label={r.desc}>
            <SceneArt d={r} />
          </svg>
          <Inset ins={r.ins} />
        </div>
        <SceneFoot r={r} />
      </div>
    )
  }
}

/** The names of every AI scene. */
export const AI_SCENES: readonly string[] = Object.keys(new AIScene({ m: 'tok' }).topics())
