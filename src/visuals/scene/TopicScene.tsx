import { Inset, Reads, SceneArt, SceneFoot, type Bag } from './engine'
import { SceneLogic } from './sceneLogic'

export interface TopicSceneProps {
  /** The Scaling Topic: "stateless", "database", "caching" or "autoscaling". */
  readonly topic: string
  /** 1-based Step to draw. */
  readonly step: number
  /** Settings to start this Step from instead of its defaults, e.g. a Question's situation. */
  readonly init?: Bag
  /** Keeps a separate set of settings, so a Question's scene doesn't change the Step's. */
  readonly tag?: string
}

/**
 * One of the last four Scaling Topics' scenes, from docs/Design's Scene: one
 * spec per Step, easing from one Step's to the next.
 */
export class TopicScene extends SceneLogic<TopicSceneProps> {
  render() {
    const r = this.renderVals() as Bag
    return (
      <div className="scene sc">
        <div className="st-top">
          <div className="st-tag">{r.title}</div>
          <Reads reads={r.reads} />
        </div>
        <div className="st-scene">
          <svg viewBox="0 0 720 384" role="img" aria-label={r.desc}>
            <SceneArt d={r} air={false} />
          </svg>
          <Inset ins={r.ins} />
        </div>
        <SceneFoot r={r} />
      </div>
    )
  }
}

/** How many Steps each Scaling Topic's scene has, by Topic. */
export const TOPIC_SCENES: Readonly<Record<string, number>> = Object.fromEntries(
  Object.entries(new TopicScene({ topic: 'stateless', step: 1 }).topics()).map(([k, v]) => [k, (v as unknown[]).length]),
)
