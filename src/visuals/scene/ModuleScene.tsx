import { Eased, Inset, paint, Reads, SceneArt, SceneControl, type Bag } from './engine'
import { MODULE_SCENES } from './moduleScenes'

export interface ModuleSceneProps {
  /** The design's short name for the Module's scene, e.g. "lb". */
  readonly scene: string
  /** The Topic (1-based) whose settings to open in, or 0 for the Module page's hero. */
  readonly moment?: number
  /** Settings to open in instead, e.g. those a Step's "Try it" asks for. */
  readonly set?: Bag
  /** Keeps a separate set of settings, so one Step's scene doesn't change another's. */
  readonly tag?: string
  /** A small, unlabelled copy for a card. */
  readonly mini?: boolean
  /** Draws at once, with no easing and no moving packets. */
  readonly still?: boolean
}

interface ModuleSceneState {
  readonly bags: Readonly<Record<string, Bag>>
}

/**
 * A Module's playable simulation, from docs/Design's ModuleScene: the hero of
 * its Module page, the picture on its card, and the "Try it" scene on the
 * Steps that ask for it.
 */
export class ModuleScene extends Eased<ModuleSceneProps, ModuleSceneState> {
  state: ModuleSceneState = { bags: {} }
  private was = ''

  render() {
    const { scene, moment = 0, set, tag = '', mini = false, still } = this.props
    const def = MODULE_SCENES[scene]
    if (!def) throw new Error(`No Module scene called "${scene}"`)
    const mo = Math.round(moment)
    const key = scene + '-' + (set ? 's' + tag : mo)
    const pre = def.tp?.[mo - 1] ?? {}
    const s = { ...def.s, ...(set ?? (mo ? pre : def.s0 ?? {})), ...this.state.bags[key] }
    const put = (patch: Bag) => this.setState((st) => ({ bags: { ...st.bags, [key]: { ...st.bags[key], ...patch } } }))
    // Another Module's scene starts afresh rather than easing out of this one.
    if (this.was !== scene) {
      this.cur = null
      this.was = scene
    }
    const sp = def.f(s, this.controls(s, put), put)
    this.sync(sp)
    const d = paint(this.cur!, this.meta, sp, { still, mini, fit: true })

    if (mini) {
      return (
        <div className="scene-paint sc ms">
          <svg viewBox="0 0 720 384" aria-hidden="true">
            <SceneArt d={d} />
          </svg>
        </div>
      )
    }
    return (
      <div className="scene sc">
        <div className="st-top">
          <div className="st-tag">{sp.title}</div>
          <Reads reads={sp.reads} />
        </div>
        <div className="st-scene">
          <svg viewBox="0 0 720 384" role="img" aria-label={`${sp.title}. ${sp.cap}`}>
            <SceneArt d={d} />
          </svg>
          <Inset ins={sp.inset} />
        </div>
        <div className="st-ctl">{sp.ctl.map((c, i) => c && <SceneControl key={i} c={c} />)}</div>
        <p className="st-cap" aria-live="polite">
          {sp.cap}
        </p>
        <p className="st-note">{sp.note || 'Numbers are illustrative.'}</p>
      </div>
    )
  }
}
