import { Inset, Reads, SceneArt, SceneFoot, type Bag } from './engine'
import { TechSceneLogic } from './techSceneLogic'

export interface TechSceneProps {
  /** The design's short name for the scene, e.g. "pool". */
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
 * A Tech Stack idea you can play with, from docs/Design's TechScene: a
 * closure holding on to its variables, a thread pool, React's tree, a
 * HashMap, a Spring proxy, image layers, Pods, a cloud bill. It heads a Tech
 * Stack Module's page, goes on its card, and is the "Try it" scene on the
 * Steps that ask for it. Its frame fits every state it can reach, so the
 * camera holds still while you play.
 */
export class TechScene extends TechSceneLogic<TechSceneProps> {
  render() {
    if (!this.topics()[this.props.m]) throw new Error(`No Tech Stack scene called "${this.props.m}"`)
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

/** The names of every Tech Stack scene. */
export const TECH_SCENES: readonly string[] = Object.keys(new TechScene({ m: 'clos' }).topics())
