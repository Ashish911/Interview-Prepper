import { SceneFrame, type Bag } from './engine'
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
    return <SceneFrame r={this.renderVals() as Bag} viewBox="0 0 720 384" air={false} />
  }
}

