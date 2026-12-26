import { MiniScene, SceneArt, SceneFrame, type Bag } from './engine'
import { ModuleSceneLogic } from './moduleSceneLogic'

export interface ModuleSceneProps {
  /** The design's short name for the Module's scene, e.g. "lb". */
  readonly m: string
  /** The Topic (1-based) whose settings to open in, or 0 for the Module page's hero. */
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
 * A Module's playable simulation, from docs/Design's ModuleScene: the hero of
 * its Module page, the picture on its card, and the "Try it" scene on the
 * Steps that ask for it.
 */
export class ModuleScene extends ModuleSceneLogic<ModuleSceneProps> {
  render() {
    if (!this.topics()[this.props.m]) throw new Error(`No Module scene called "${this.props.m}"`)
    const r = this.renderVals() as Bag
    const viewBox = '0 0 720 384'
    return r.mini ? (
      <MiniScene viewBox={viewBox}>
        <SceneArt d={r} />
      </MiniScene>
    ) : (
      <SceneFrame r={r} viewBox={viewBox} />
    )
  }
}
