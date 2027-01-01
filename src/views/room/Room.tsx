import { Fragment, useEffect, useState, type CSSProperties } from 'react'
import type { BehaviouralTopic, RoomProps, Story, StoryPiece } from '../../catalogue/types'
import { useProgress } from '../../progress/ProgressContext'
import '../../styles/room.css'
import '../../styles/room-frame.css'
import type { Bag } from '../../visuals/scene/engine'
import { Interviewer } from './Interviewer'
import { WAVE_LENGTH, drawWave, extensionOf, recordClip } from './media'
import { BehaviouralLogic } from './roomLogic'
import type { RoomDesign, RoomStory } from './types'
import { KEPT, visit } from './visit'
import { online, pickVoice, rankVoices, soundsHuman, voiceLabel } from './voices'

/** What the room needs from its content beyond the Section's Topics and the Stories. */
export type RoomExtras = Pick<RoomDesign, 'methods' | 'answers' | 'openers'>

const LETTER: Readonly<Record<StoryPiece, string>> = {
  situation: 'S',
  task: 'T',
  obstacle: 'O',
  options: 'I',
  action: 'A',
  result: 'R',
  learning: 'L',
}

/** How long the test recording before the interview runs. */
const TEST_MS = 5000

interface PracticeRoomProps extends RoomProps {
  readonly extras: RoomExtras
  readonly theme: string
  /** The learner reached a Step of a room Topic. */
  readonly onStep: (topic: BehaviouralTopic, index: number) => void
}

/** The room's own address for a view, as the design's interview() wrapper writes it. */
function addressOf(a: Bag): string {
  if (a.v === 'topic') return `${a.t}/${a.i + 1}`
  if (a.v === 'methods') return `methods/${a.mt}`
  if (a.v === 'stories') return `stories/${a.y}`
  if (a.v === 'review') return 'review'
  if (a.v === 'call') return 'interview'
  return ''
}

/**
 * An address with a method the room doesn't have (a typo, or a name every
 * object has, like `constructor`) shows the first method instead.
 */
function known(at: string, methods: RoomExtras['methods']): string {
  const [a, b] = at.split('/')
  return a === 'methods' && b && !Object.hasOwn(methods, b) ? 'methods' : at
}

/** The design's address for where the room opens (its `open` prop). */
const openOf = (at: string) => (at === 'interview' || !at ? 'home' : at.replace('/', '.'))

/**
 * The Practice Room (docs/Design's Behavioural page), on the design's own
 * logic (roomLogic.ts, generated), with its content from the catalogue: the
 * Section's room Topics are its questions, and the Stories its Sample Stories.
 * Its address follows it, and Back, Forward and the sidebar move it, as the
 * design's interview() wrapper does. Its own header and sidebar are the app's.
 */
class Room extends BehaviouralLogic<PracticeRoomProps & { readonly open: string }> {
  /** The design's logic, untyped (roomLogic.ts is its own JavaScript, kept verbatim). */
  get logic(): Bag {
    return this
  }

  TP = this.props.section.topics.flatMap((t) => (t.room ? [{ id: t.id, ...t.room }] : []))
  ST: RoomStory[] = this.props.stories.map((story) => roomStory(story, this.props.section.topics))
  OWN = this.props.extras.answers
  AIM = this.props.extras.openers
  MD = this.props.extras.methods
  GR = groupsOf(this.TP.map((t) => t.id), this.props.section.topics)

  /** The design read these from browser storage; here they come from this visit. */
  restore() {
    const d: Bag = {}
    for (const k of KEPT) if (visit.kept[k] != null) d[k] = visit.kept[k]
    this.setState(d)
  }

  /** The design saved every change to browser storage; here it lasts the visit. */
  kept() {
    const s = this.state as Bag
    for (const k of KEPT) visit.kept[k] = s[k]
  }

  /** Set when the room is handed an address, until its first update shows whether it corrected it. */
  handed = true

  componentDidMount() {
    super.componentDidMount()
    if (visit.takes.length) this.setState({ takes: visit.takes })
    // Browsers list their voices late, so the voice list fills in when they arrive.
    window.speechSynthesis?.addEventListener?.('voiceschanged', this.voicesArrived)
    this.report()
  }

  voicesArrived = () => this.forceUpdate()

  /** This browser's voices, as the design's logic last listed them (in its own `voices` field). */
  get browserVoices(): SpeechSynthesisVoice[] {
    return this.logic.voices ?? []
  }

  /** The interviewer's voice for a tone: yours if you chose one, else the most human-sounding on this computer (voices.ts). */
  voice(tone: string) {
    return pickVoice(this.browserVoices, (this.state as Bag).voice, tone)
  }

  /**
   * Speaks only in a voice the room picked or you chose. With none (no voice on
   * this computer, or the list still loading), the browser would use its own
   * default, which may be online, so the interviewer stays silent instead: the
   * design's own path without speech, which shows the words for as long as
   * they'd take to say. The design then stays silent for good; here voices that
   * arrive later are used.
   */
  speak(text: string, tone: string, end?: () => void) {
    if (typeof window.speechSynthesis === 'undefined' || this.voice(tone)) return super.speak(text, tone, end)
    const logic = this.logic
    const silent = logic.noVoice
    logic.noVoice = true
    try {
      return super.speak(text, tone, end)
    } finally {
      logic.noVoice = silent
    }
  }

  /**
   * The design's drop() switches the camera and microphone off. Counting them
   * tells getMedia() when one happened while the browser was still asking.
   */
  drops = 0
  drop() {
    this.drops++
    super.drop()
  }

  /** The camera and microphone request under way, so a second one waits for it. */
  asking: Promise<boolean> | null = null

  /**
   * The design's getMedia(), one request at a time: a second click while the
   * browser is still asking would leave the first camera on with nothing to
   * stop it. And when you switch off, change mode or leave the lobby before the
   * browser answers, the late camera is switched straight off again.
   */
  async getMedia(mode: string): Promise<boolean> {
    // A request that waited its turn gives up if you switched off or left while it waited.
    const before = this.drops
    while (this.asking) await this.asking
    if (this.drops !== before || !this.logic.up) return false
    const asked: Promise<boolean> = super.getMedia(mode)
    const drops = this.drops
    this.asking = asked
    try {
      const on = await asked
      if (on && this.drops !== drops) {
        this.drop()
        return false
      }
      return on
    } finally {
      this.asking = null
    }
  }

  /**
   * The design's startSr(), only while the room records you. The browser's
   * speech recognition sends what the microphone hears to its own service, and
   * the design checks only "Write down what I say", which stays on when you
   * switch to "No recording" and the switch disappears. With no stream, it would
   * open the default microphone while the call says "not recorded".
   */
  startSr() {
    if ((this.state as Bag).mode !== 'none') return super.startSr()
    this.logic.words = []
  }

  /** You chose a voice: the interviewer says hello in it. */
  setVoice = (e: { target: { value: string } }) => {
    const logic = this.logic
    logic.quiet()
    logic.noVoice = false
    const s = this.state as Bag
    this.setState({ voice: e.target.value, talkFace: true }, () => {
      this.kept()
      this.speak(logic.WHO[s.who].hi + 'This is how I’ll sound.', s.who, () => this.setState({ talkFace: false }))
    })
  }

  /** Your voice as it comes in, drawn while the microphone is on and the camera isn't. */
  heard: number[] = []
  waveFrame = 0
  meRef = (el: HTMLCanvasElement | null) => {
    cancelAnimationFrame(this.waveFrame)
    this.heard = []
    if (!el) return
    let last = 0
    const draw = (now: number) => {
      if (!el.isConnected) return
      if (now - last > 40) {
        last = now
        this.heard.push(this.logic.level())
        if (this.heard.length > WAVE_LENGTH) this.heard.shift()
        drawWave(el, this.heard)
      }
      this.waveFrame = requestAnimationFrame(draw)
    }
    this.waveFrame = requestAnimationFrame(draw)
  }

  /** Records a few seconds, so you can see and hear how you come across before you start. */
  testClip = async () => {
    const logic = this.logic
    const s = this.state as Bag
    if (s.testing || !logic.stream) return
    logic.quiet()
    this.dropClip()
    this.setState({ testing: true })
    let clip: Bag | null = null
    try {
      const blob = await recordClip(logic.stream, s.mode === 'video', TEST_MS)
      if (blob) clip = { url: URL.createObjectURL(blob), video: /^video/.test(blob.type), ext: extensionOf(blob.type) }
    } catch {
      // The recorder failed (the camera was unplugged, say): no clip, and the button works again.
    } finally {
      if (logic.up) this.setState({ testing: false, clip })
    }
  }

  dropClip() {
    const clip = (this.state as Bag).clip
    if (clip) URL.revokeObjectURL(clip.url)
    this.setState({ clip: null })
  }

  componentDidUpdate(prev: Readonly<PracticeRoomProps>, was: Bag) {
    // Back, Forward or a link moved the room: change the view, and leave the recordings alone.
    if (prev.at !== this.props.at && this.props.at !== addressOf(this.logic.at())) {
      this.handed = true
      this.to(this.props.at)
      return
    }
    const s = this.state as Bag
    // A test recording belongs to the way you answer it was made in.
    if (s.clip && was.mode !== s.mode) this.dropClip()
    const a = this.logic.at()
    if (a.v === 'call' && !s.c) return
    const here = addressOf(a)
    // The address the room was handed, filled in (`methods` to `methods/star`) or corrected, replaces it in history.
    if (here !== this.props.at) this.props.onMove(here, this.handed)
    this.handed = false
    this.report()
  }

  componentWillUnmount() {
    const logic = this.logic
    logic.recOn = false
    if (logic.rec && logic.rec.state !== 'inactive') {
      try {
        logic.rec.stop()
      } catch {
        // already stopped
      }
    }
    const s = this.state as Bag
    // Leaving mid-interview keeps this interview's answers; the earlier ones, as finishing it would, are let go.
    const kept: Bag[] = (logic.sess && s.c ? logic.sess : s.takes).filter((t: Bag) => t.url)
    for (const t of s.takes as Bag[]) if (t.url && !kept.includes(t)) URL.revokeObjectURL(t.url)
    visit.takes = kept
    // The design's cleanup revokes every answer in state, so none of the kept ones are left there.
    s.takes = []
    if (s.clip) URL.revokeObjectURL(s.clip.url)
    cancelAnimationFrame(this.waveFrame)
    window.speechSynthesis?.removeEventListener?.('voiceschanged', this.voicesArrived)
    super.componentWillUnmount()
  }

  /** Tells the progress store how far into a question's Steps the learner has read. */
  report() {
    const a = this.logic.at()
    if (a.v !== 'topic') return
    const topic = this.props.section.topics.find((t) => t.id === a.t)
    if (topic) this.props.onStep(topic, Math.max(0, Math.min(3, a.i || 0)))
  }

  /** Opens the part of the room an address names (the design's interview().to()). */
  to(at: string) {
    const [a, b] = known(at, this.MD).split('/')
    if ((this.state as Bag).c) this.logic.leave()
    this.logic.go(
      a === 'methods'
        ? { v: 'methods', mt: b || 'star' }
        : a === 'stories'
          ? { v: 'stories', y: b || (this.state as Bag).y }
          : a === 'review'
            ? { v: 'review' }
            : this.TP.some((q) => q.id === a)
              ? { v: 'topic', t: a, i: Math.min(4, Math.max(1, Number(b) || 1)) - 1 }
              : { v: 'home' },
    )
  }

  /** The test recording: record a few seconds, then watch or listen, and download it if you like. */
  testView(s: Bag) {
    const clip = s.clip
    return (
      <div className="rm-test">
        {clip?.video ? <video className="rm-clip" src={clip.url} controls playsInline aria-label="Your test recording" /> : null}
        {clip && !clip.video ? <audio src={clip.url} controls aria-label="Your test recording" /> : null}
        <div className="rm-row">
          <button className="bt" type="button" onClick={this.testClip} disabled={!!s.testing || !s.prime}>
            {s.testing ? 'Recording, say something…' : clip ? 'Record another test' : 'Record a 5-second test'}
          </button>
          {clip ? (
            <a className="bt rv-dl" href={clip.url} download={'test-recording.' + clip.ext}>
              Download
            </a>
          ) : null}
        </div>
        <p className="rm-sm">
          {clip ? 'Only on this tab: it’s gone when you close it.' : 'Check how you look and sound before you start.'}
        </p>
      </div>
    )
  }

  /** The voice the interviewer speaks in, from this browser's voices: the computer's own first, the most human-sounding first. */
  voiceView(s: Bag) {
    if (typeof window.speechSynthesis === 'undefined') return null
    const voices = rankVoices(this.browserVoices)
    const local = voices.filter((v) => !online(v))
    const remote = voices.filter(online)
    const chosen = voices.find((v) => v.voiceURI === s.voice)
    const auto = pickVoice(this.browserVoices, undefined, s.who)
    const option = (v: SpeechSynthesisVoice) => (
      <option key={v.voiceURI} value={v.voiceURI}>
        {voiceLabel(v)}
      </option>
    )
    return (
      <>
        <label className="rm-sel rm-vc">
          <span>
            Voice
          </span>
          <select value={chosen ? s.voice : ''} onChange={this.setVoice}>
            <option value="">
              {auto ? `The most natural on this computer (${voiceLabel(auto)})` : 'None on this computer: the questions show as text'}
            </option>
            {local.length ? <optgroup label="On this computer">{local.map(option)}</optgroup> : null}
            {remote.length ? <optgroup label="Online: sends the words to Google or Microsoft">{remote.map(option)}</optgroup> : null}
          </select>
        </label>
        {chosen && online(chosen) ? (
          <p className="rm-sm">
            This voice is online: everything it reads aloud, your Stories included, is sent to Google or Microsoft to
            be spoken.
          </p>
        ) : voices.length && !local.some(soundsHuman) ? (
          <p className="rm-sm">
            The voices on this computer sound robotic. On a Mac, download a Premium voice in System Settings,
            Accessibility, Spoken Content. Edge’s Natural voices sound best, but they’re online.
          </p>
        ) : null}
      </>
    )
  }

  render() {
    const r = this.renderVals() as Bag
    const st = this.state as Bag
    return (
      <div className={r.root} data-theme={this.props.theme} data-accent="blue">
      <div className="bd">
        {r.isHome ? (
          <>
            <div className="mn">
              <p className="cr">
                Behavioural, only on this computer
              </p>
              <h1 className="h1">
                Practise the interview out loud
              </h1>
              <p className="ld">
                Someone asks, you answer, and then you watch yourself back.
              </p>
              <section className="rm-lob" aria-label="Set up your interview">
                <div className="rm-stage">
                  <div className="rm-tile">
                    <Interviewer kind={r.look} mode={r.lobMood} theme={r.theme} level={r.faceLevel} grab={r.grab} />
                    <span className="rm-tag">
                      Interviewer
                      <small>
                        {r.whoR}
                      </small>
                    </span>
                  </div>
                  <div className="rm-say">
                    <button className="rm-ear" type="button" aria-label={r.hearL} onClick={r.hear}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11" />
                      </svg>
                    </button>
                    <p>
                      “{r.lobQ}”
                    </p>
                  </div>
                  <div className="rm-opt">
                    <div>
                      <label className="rm-sel">
                        <span>
                          First question
                        </span>
                        <select value={r.selQ} onChange={r.setQ}>
                          {(r.optQ ?? []).map((o: Bag, i5: number) => (
                            <Fragment key={i5}>
                              <option value={o.v}>
                                {o.t}
                              </option>
                            </Fragment>
                          ))}
                        </select>
                      </label>
                      <fieldset>
                        <legend>
                          How many questions?
                        </legend>
                        <div className="rm-3">
                          {(r.nums ?? []).map((b: Bag, i6: number) => (
                            <Fragment key={i6}>
                              <button className="bt" type="button" aria-pressed={b.on} onClick={b.go}>
                                {b.t}
                              </button>
                            </Fragment>
                          ))}
                        </div>
                      </fieldset>
                    </div>
                    <div>
                      <div className="rm-sws">
                        {(r.sws ?? []).map((b: Bag, i7: number) => (
                          <Fragment key={i7}>
                            <button className="sw" type="button" aria-pressed={b.on} onClick={b.go}>
                              <i aria-hidden="true" />
                              <span>
                                {b.t}
                              </span>
                            </button>
                          </Fragment>
                        ))}
                      </div>
                      {r.srOn ? (
                        <>
                          <p className="rm-sm">
                            {r.srNote}
                          </p>
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>
                <div className="rm-set">
                  <div className="rm-me">
                    {r.camOn ? (
                      <>
                        <video className="rm-cam" ref={r.camRef} aria-label="Your camera" />
                      </>
                    ) : null}
                    {r.camOff && !r.lvOn ? (
                      <>
                        <svg className="rm-you" viewBox="0 0 160 100" aria-hidden="true">
                          <circle cx="80" cy="42" r="18" />
                          <path d="M40 100C42 78 60 68 80 68C100 68 118 78 120 100" />
                        </svg>
                      </>
                    ) : null}
                    {/* The microphone is on without the camera: your voice shows as a wave. */}
                    {r.lvOn && r.camOff ? (
                      <canvas className="rm-wave" ref={this.meRef} width="640" height="200" role="img" aria-label="Your voice, as the microphone hears it" />
                    ) : null}
                    {r.lvOn && !r.camOff ? (
                      <>
                        <canvas className="rm-lv" ref={r.lvRef} width="320" height="40" aria-hidden="true" />
                      </>
                    ) : null}
                    <button className="bt rm-chk" type="button" onClick={r.tryIt}>
                      {r.tryT}
                    </button>
                  </div>
                  {r.lvOn || st.clip ? this.testView(st) : null}
                  <fieldset>
                    <legend>
                      How do you want to answer?
                    </legend>
                    <div className="rm-3">
                      {(r.modes ?? []).map((b: Bag, i8: number) => (
                        <Fragment key={i8}>
                          <button className="bt" type="button" aria-pressed={b.on} onClick={b.go}>
                            {b.t}
                          </button>
                        </Fragment>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend>
                      Who’s asking?
                    </legend>
                    <div className="rm-lk6">
                      {(r.looks ?? []).map((b: Bag, i9: number) => (
                        <Fragment key={i9}>
                          <button className="rm-wh" type="button" aria-pressed={b.on} onClick={b.go}>
                            <i>
                              <Interviewer kind={b.id} mode="wait" theme={r.theme} decorative />
                            </i>
                            <b>
                              {b.t}
                            </b>
                          </button>
                        </Fragment>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend>
                      How do they behave?
                    </legend>
                    <div className="rm-3">
                      {(r.whos ?? []).map((b: Bag, i9b: number) => (
                        <Fragment key={i9b}>
                          <button className="bt" type="button" aria-pressed={b.on} onClick={b.go}>
                            {b.t}
                          </button>
                        </Fragment>
                      ))}
                    </div>
                    <p className="rm-sm">
                      {r.whoD}
                    </p>
                    {this.voiceView(st)}
                  </fieldset>
                  {r.err ? (
                    <>
                      <div className="rm-err" role="alert">
                        <b>
                          {r.errT}
                        </b>
                        <span>
                          {r.errX}
                        </span>
                      </div>
                    </>
                  ) : null}
                  <button className="bt is-main rm-go" type="button" onClick={r.start}>
                    {r.startT}
                  </button>
                  <div className="rm-alt">
                    <label className="rm-file">
                      Use a recording I already have
                      <input type="file" accept="audio/*,video/*" onChange={r.pickFile} />
                    </label>
                    <button className="rm-lk" type="button" onClick={r.toEx}>
                      See an example review
                    </button>
                  </div>
                </div>
              </section>
              <section className="rm-qs" aria-label="All questions">
                {(r.groups ?? []).map((g: Bag, i10: number) => (
                  <Fragment key={i10}>
                    <div>
                      <h2>
                        {g.t}
                      </h2>
                      {(g.q ?? []).map((q: Bag, i11: number) => (
                        <Fragment key={i11}>
                          <div className="rm-q">
                            <button className="rm-qt" type="button" onClick={q.go}>
                              {q.t}
                            </button>
                            <p>
                              <b>
                                {q.m}
                              </b>
                              <span>
                                {q.k}
                              </span>
                            </p>
                            <button className="rm-lk" type="button" aria-label={q.al} onClick={q.ans}>
                              Answer it
                            </button>
                          </div>
                        </Fragment>
                      ))}
                    </div>
                  </Fragment>
                ))}
              </section>
            </div>
          </>
        ) : null}
        {r.isCall ? (
          <>
            <section className={r.cCls} data-theme="dark" data-accent="blue" aria-label="Interview">
              <div className="cl-top">
                <span>
                  {r.cNo}
                </span>
                <b className={r.cClkC} role="timer">
                  {r.cClk}
                </b>
                <button className="rm-lk" type="button" onClick={r.leave}>
                  Leave
                </button>
              </div>
              <div className="cl-g">
                <div className={r.cHerC}>
                  <Interviewer kind={r.look} mode={r.cMood} theme="dark" level={r.faceLevel} grab={r.grab} />
                  <span className="rm-tag">
                    Interviewer
                    <small>
                      {r.cDo}
                    </small>
                  </span>
                </div>
                <div className={r.cMeC}>
                  {r.cVid ? (
                    <>
                      <video className="rm-cam" ref={r.camRef} aria-label="Your camera" />
                    </>
                  ) : null}
                  {r.cSil ? (
                    <>
                      <svg className="rm-you" viewBox="0 0 160 100" aria-hidden="true">
                        <circle cx="80" cy="42" r="18" />
                        <path d="M40 100C42 78 60 68 80 68C100 68 118 78 120 100" />
                      </svg>
                    </>
                  ) : null}
                  <span className="rm-tag">
                    You
                    <small>
                      {r.cMe}
                    </small>
                  </span>
                </div>
              </div>
              <p className="cl-cap" aria-live="polite">
                {r.cCap}
              </p>
              <div className="cl-line">
                <canvas ref={r.waveRef} width="1200" height="96" aria-hidden="true" />
              </div>
              {r.cCue ? (
                <>
                  <div className="cl-cue" role="group" aria-label={r.cCueL}>
                    {(r.cParts ?? []).map((p: Bag, i12: number) => (
                      <Fragment key={i12}>
                        <button className={p.c} type="button" aria-pressed={p.on} onClick={p.go}>
                          <b>
                            {p.t}
                          </b>
                          <span>
                            {p.x}
                          </span>
                        </button>
                      </Fragment>
                    ))}
                  </div>
                </>
              ) : null}
              <div className="cl-b">
                <button className={r.cMainC} type="button" onClick={r.cGo}>
                  <i aria-hidden="true" />
                  {r.cGoT}
                </button>
                {(r.cBt ?? []).map((b: Bag, i13: number) => (
                  <Fragment key={i13}>
                    <button className="bt" type="button" aria-pressed={b.on} onClick={b.go}>
                      {b.t}
                    </button>
                  </Fragment>
                ))}
              </div>
            </section>
          </>
        ) : null}
        {r.isRev ? (
          <>
            <div className="mn">
              <p className="cr">
                <button className="lb" type="button" onClick={r.toHome}>
                  Behavioural
                </button>
                {' '}/ {r.rCr}
              </p>
              <h1 className="h1 is-q">
                {r.rQ}
              </h1>
              {r.rMany ? (
                <>
                  <div className="rm-tabs" role="group" aria-label="Your answers">
                    {(r.rTabs ?? []).map((q: Bag, i14: number) => (
                      <Fragment key={i14}>
                        <button className="bt" type="button" aria-pressed={q.on} onClick={q.go}>
                          {q.t}
                        </button>
                      </Fragment>
                    ))}
                  </div>
                </>
              ) : null}
              <div className="rv">
                <div className="rv-a">
                  {r.rVid ? (
                    <>
                      <video className="rv-v" ref={r.medRef} onTimeUpdate={r.medT} onEnded={r.medE} aria-label="Your answer" />
                    </>
                  ) : null}
                  {r.rAud ? (
                    <>
                      <audio ref={r.medRef} onTimeUpdate={r.medT} onEnded={r.medE} />
                    </>
                  ) : null}
                  <div className="rv-w">
                    <svg viewBox="0 0 1000 120" preserveAspectRatio="none" role="img" aria-label={r.rAlt}>
                      {(r.rWave ?? []).map((w: Bag, i15: number) => (
                        <Fragment key={i15}>
                          <path className={w.c} d={w.d} />
                        </Fragment>
                      ))}
                    </svg>
                    {(r.rGap ?? []).map((g: Bag, i16: number) => (
                      <Fragment key={i16}>
                        <span className="rv-g" style={{ left: g.l, width: g.w } as CSSProperties}>
                          {g.t}
                        </span>
                      </Fragment>
                    ))}
                    {(r.rCut ?? []).map((k: Bag, i17: number) => (
                      <Fragment key={i17}>
                        <button className="rv-k" type="button" role="slider" aria-label={k.al} aria-valuemin={0} aria-valuemax={k.max} aria-valuenow={k.now} aria-valuetext={k.tx} style={{ left: k.l } as CSSProperties} onPointerDown={k.down} onPointerMove={k.move} onPointerUp={k.up} onKeyDown={k.key} />
                      </Fragment>
                    ))}
                    <i className="rv-h" style={{ left: r.rPos } as CSSProperties} aria-hidden="true" />
                  </div>
                  <div className="rv-p">
                    {(r.rParts ?? []).map((p: Bag, i18: number) => (
                      <Fragment key={i18}>
                        <button className={p.c} type="button" style={{ left: p.l, width: p.w } as CSSProperties} onClick={p.go}>
                          <b>
                            {p.t}
                          </b>
                          <span>
                            {p.s}
                          </span>
                        </button>
                      </Fragment>
                    ))}
                  </div>
                  <div className="rv-c">
                    <button className="bt is-main" type="button" onClick={r.rPlay}>
                      {r.rPlayT}
                    </button>
                    <label className="rv-s">
                      <span>
                        {r.rNow}
                      </span>
                      <input className="rg" type="range" min="0" max={r.rMax} step="0.1" value={r.rVal} style={{ '--v': r.rPos } as CSSProperties} aria-label="Where in the answer" onChange={r.rSeek} />
                      <span>
                        {r.rEnd}
                      </span>
                    </label>
                    <div className="sg" role="group" aria-label="Speed">
                      {(r.rSp ?? []).map((b: Bag, i19: number) => (
                        <Fragment key={i19}>
                          <button className="bt" type="button" aria-pressed={b.on} onClick={b.go}>
                            {b.t}
                          </button>
                        </Fragment>
                      ))}
                    </div>
                    {r.rDl ? (
                      <>
                        <a className="bt rv-dl" href={r.rUrl} download={r.rName}>
                          Download
                        </a>
                      </>
                    ) : null}
                  </div>
                  <p className="rm-sm">
                    {r.rHint}
                  </p>
                  {r.rDl ? (
                    <p className="rm-sm">
                      Your recordings stay only while this tab is open. Download any you want to keep.
                    </p>
                  ) : null}
                  {r.rTx ? (
                    <>
                      <div className="rv-t" ref={r.txRef} tabIndex={0} role="group" aria-label="What you said">
                        {(r.rWords ?? []).map((p: Bag, i20: number) => (
                          <Fragment key={i20}>
                            <p>
                              <b>
                                {p.t}
                              </b>
                              {(p.w ?? []).map((w: Bag, i21: number) => (
                                <Fragment key={i21}>
                                  <button className={w.c} type="button" tabIndex={-1} onClick={w.go}>
                                    {w.t}
                                  </button>
                                </Fragment>
                              ))}
                            </p>
                          </Fragment>
                        ))}
                      </div>
                    </>
                  ) : null}
                  {r.rNoTx ? (
                    <>
                      <label className="rv-ty">
                        <span>
                          Want notes about your words too? Type what you said, more or less.
                        </span>
                        <textarea rows={4} value={r.rTyped} onChange={r.rType} />
                        <button className="bt" type="button" onClick={r.rUse}>
                          Check my words
                        </button>
                      </label>
                    </>
                  ) : null}
                </div>
                <aside className="rv-b" aria-label="Notes">
                  <h2>
                    {r.rNT}
                  </h2>
                  <ul className="rv-n">
                    {(r.rNotes ?? []).map((n: Bag, i22: number) => (
                      <Fragment key={i22}>
                        <li className={n.c}>
                          <b>
                            {n.t}
                          </b>
                          <strong>
                            {n.v}
                          </strong>
                          <p>
                            {n.x}
                          </p>
                          {n.has ? (
                            <>
                              <button className="rm-lk" type="button" onClick={n.go}>
                                {n.b}
                              </button>
                            </>
                          ) : null}
                        </li>
                      </Fragment>
                    ))}
                  </ul>
                  <h2>
                    Only you can see this
                  </h2>
                  <div className="rv-me">
                    {(r.rSelf ?? []).map((c: Bag, i23: number) => (
                      <Fragment key={i23}>
                        <button className="sw" type="button" aria-pressed={c.on} onClick={c.go}>
                          <i aria-hidden="true" />
                          <span>
                            {c.t}
                          </span>
                        </button>
                      </Fragment>
                    ))}
                  </div>
                  {r.rHist ? (
                    <>
                      <h2>
                        Your tries at this one
                      </h2>
                      <div className="rv-tb" role="table" aria-label="Your tries at this one">
                        <div role="row">
                          <span role="columnheader">
                            When
                          </span>
                          <span role="columnheader">
                            Length
                          </span>
                          <span role="columnheader">
                            Pauses
                          </span>
                          <span role="columnheader">
                            Pace
                          </span>
                        </div>
                        {(r.rRuns ?? []).map((r: Bag, i24: number) => (
                          <Fragment key={i24}>
                            <div role="row">
                              <span role="cell">
                                {r.a}
                              </span>
                              <span role="cell">
                                {r.b}
                              </span>
                              <span role="cell">
                                {r.c}
                              </span>
                              <span role="cell">
                                {r.d}
                              </span>
                            </div>
                          </Fragment>
                        ))}
                      </div>
                    </>
                  ) : null}
                  <div className="rm-row">
                    <button className="bt is-main" type="button" onClick={r.rAgain}>
                      Try it again
                    </button>
                    <button className="bt" type="button" onClick={r.rLearn}>
                      Go to the lesson
                    </button>
                  </div>
                </aside>
              </div>
            </div>
          </>
        ) : null}
        {r.isTopic ? (
          <>
            <div className="mn">
              <p className="cr">
                <button className="lb" type="button" onClick={r.toHome}>
                  Behavioural
                </button>
                {' '}/ {r.tn}
              </p>
              <div className="tq">
                <div className="tq-f">
                  <Interviewer kind={r.look} mode={r.lobMood} theme={r.theme} grab={r.grab} />
                </div>
                <h1 className="tq-q">
                  {(r.tq ?? []).map((r: Bag, i25: number) => (
                    <Fragment key={i25}>
                      {r.p ? (
                        <>
                          {r.t}
                        </>
                      ) : null}
                      {r.b ? (
                        <>
                          <button className={r.c} type="button" aria-pressed={r.on} onClick={r.go}>
                            {r.t}
                            <i>
                              {r.e}
                            </i>
                          </button>
                        </>
                      ) : null}
                    </Fragment>
                  ))}
                </h1>
                <div className="tq-b">
                  <button className="bt" type="button" onClick={r.hear}>
                    {r.hearT}
                  </button>
                  <button className="bt is-main" type="button" onClick={r.ansNow}>
                    Answer it now
                  </button>
                </div>
              </div>
              <nav className="tq-n" aria-label="Steps">
                {(r.steps ?? []).map((q: Bag, i26: number) => (
                  <Fragment key={i26}>
                    <button className={q.c} type="button" aria-current={q.cur} onClick={q.go}>
                      <i>
                        {q.n}
                      </i>
                      {q.t}
                    </button>
                  </Fragment>
                ))}
              </nav>
              {r.p1 ? (
                <>
                  <section className="ls">
                    <div className="ls-a">
                      <div className="ls-ph" aria-live="polite">
                        <b>
                          “{r.phT}”
                        </b>
                        <p>
                          {r.phX}
                        </p>
                      </div>
                      <p className="rm-sm">
                        Tap another underlined part of the question.
                      </p>
                      <h2>
                        They’re listening for
                      </h2>
                      <ul className="ls-sig">
                        {(r.sig ?? []).map((s: string, i27: number) => (
                          <Fragment key={i27}>
                            <li>
                              {s}
                            </li>
                          </Fragment>
                        ))}
                      </ul>
                    </div>
                    <div className="ls-b">
                      {(r.paras ?? []).map((p: Bag, i28: number) => (
                        <Fragment key={i28}>
                          <p>
                            {(p ?? []).map((r: Bag, i29: number) => (
                              <Fragment key={i29}>
                                {r.p ? (
                                  <>
                                    {r.t}
                                  </>
                                ) : null}
                                {r.b ? (
                                  <>
                                    <b>
                                      {r.t}
                                    </b>
                                  </>
                                ) : null}
                              </Fragment>
                            ))}
                          </p>
                        </Fragment>
                      ))}
                    </div>
                  </section>
                </>
              ) : null}
              {r.pM ? (
                <>
                  <div className="rm-tabs is-m" role="group" aria-label="Method">
                    {(r.ms ?? []).map((b: Bag, i30: number) => (
                      <Fragment key={i30}>
                        <button className="bt" type="button" aria-pressed={b.on} onClick={b.go}>
                          {b.t}
                          <small>
                            {b.s}
                          </small>
                        </button>
                      </Fragment>
                    ))}
                    <button className="rm-lk" type="button" onClick={r.toMethods}>
                      All nine
                    </button>
                  </div>
                </>
              ) : null}
              {r.p2 ? (
                <>
                  <section className="ls">
                    <div className="ls-a">
                      <div className="vl">
                        <svg viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true">
                          {(r.vWave ?? []).map((w: Bag, i31: number) => (
                            <Fragment key={i31}>
                              <path className={w.c} d={w.d} />
                            </Fragment>
                          ))}
                        </svg>
                      </div>
                      <div className="rv-p is-pl">
                        {(r.vParts ?? []).map((p: Bag, i32: number) => (
                          <Fragment key={i32}>
                            <button className={p.c} type="button" style={{ left: p.l, width: p.w } as CSSProperties} onClick={p.go}>
                              <b>
                                {p.t}
                              </b>
                              <span>
                                {p.s}
                              </span>
                            </button>
                          </Fragment>
                        ))}
                      </div>
                      <dl className="ls-pt">
                        {(r.mParts ?? []).map((p: Bag, i33: number) => (
                          <Fragment key={i33}>
                            <div className={p.c}>
                              <dt>
                                {p.t}
                              </dt>
                              <dd>
                                <span>
                                  {p.h}
                                </span>
                                <em>
                                  “{p.x}”
                                </em>
                              </dd>
                            </div>
                          </Fragment>
                        ))}
                      </dl>
                    </div>
                    <div className="ls-b">
                      <h2>
                        {r.mN}
                      </h2>
                      <p className="ls-f">
                        {r.mF}
                      </p>
                      <p>
                        <b>
                          For this question:
                        </b>
                        {' '}{r.mWhy}
                      </p>
                      <p>
                        {r.mUse}
                      </p>
                      <p>
                        {r.mBut}
                      </p>
                      <div className="co">
                        <b>
                          Tip
                        </b>
                        <span>
                          {r.tip}
                        </span>
                      </div>
                    </div>
                  </section>
                </>
              ) : null}
              {r.p3 ? (
                <>
                  <section className="ls">
                    <div className="ls-a">
                      <div className="vl">
                        <svg viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true">
                          {(r.vWave ?? []).map((w: Bag, i34: number) => (
                            <Fragment key={i34}>
                              <path className={w.c} d={w.d} />
                            </Fragment>
                          ))}
                        </svg>
                        <i className="rv-h" style={{ left: r.vPos } as CSSProperties} aria-hidden="true" />
                      </div>
                      <div className="rm-row is-pl">
                        <button className="bt is-main" type="button" onClick={r.say}>
                          {r.sayT}
                        </button>
                        <div className="sg" role="group" aria-label="How long">
                          {(r.lens ?? []).map((b: Bag, i35: number) => (
                            <Fragment key={i35}>
                              <button className="bt" type="button" aria-pressed={b.on} onClick={b.go}>
                                {b.t}
                              </button>
                            </Fragment>
                          ))}
                        </div>
                        <span className="ls-t">
                          {r.vT}
                        </span>
                      </div>
                      <div className="tr" ref={r.trRef}>
                        {(r.tr ?? []).map((p: Bag, i36: number) => (
                          <Fragment key={i36}>
                            <div className={p.c}>
                              <b>
                                {p.t}
                              </b>
                              <p>
                                {(p.s ?? []).map((s: Bag, i37: number) => (
                                  <Fragment key={i37}>
                                    <span className={s.c}>
                                      {s.t}{' '}
                                    </span>
                                  </Fragment>
                                ))}
                              </p>
                            </div>
                          </Fragment>
                        ))}
                      </div>
                    </div>
                    <div className="ls-b">
                      <h2>
                        {r.stT}
                      </h2>
                      <p className="ls-f">
                        {r.stW}
                      </p>
                      {r.stMany ? (
                        <>
                          <div className="rm-row">
                            {(r.sts ?? []).map((b: Bag, i38: number) => (
                              <Fragment key={i38}>
                                <button className="bt" type="button" aria-pressed={b.on} onClick={b.go}>
                                  {b.t}
                                </button>
                              </Fragment>
                            ))}
                          </div>
                        </>
                      ) : null}
                      <p>
                        {r.stAim}
                      </p>
                      <p>
                        {r.stLen}
                      </p>
                      <div className="co">
                        <b>
                          Now you
                        </b>
                        <span>
                          Reading it is easy. Saying it shows you where you get stuck.
                        </span>
                      </div>
                      <button className="bt is-main ls-w" type="button" onClick={r.ansNow}>
                        Answer it now
                      </button>
                    </div>
                  </section>
                </>
              ) : null}
              {r.p4 ? (
                <>
                  <section className="ls">
                    <div className="ls-a">
                      <p className="wk-h">
                        Three of these five sentences hurt. Tap them.
                      </p>
                      <div className="wk">
                        {(r.wL ?? []).map((w: Bag, i39: number) => (
                          <Fragment key={i39}>
                            <div className={w.c}>
                              <button className="wk-l" type="button" disabled={w.off} onClick={w.tap}>
                                <s>
                                  {w.old}
                                </s>
                                <span>
                                  {w.t}
                                </span>
                              </button>
                              <span className="wk-n">
                                <s>
                                  {w.n0}
                                </s>
                                <b>
                                  {w.n}
                                </b>
                              </span>
                            </div>
                          </Fragment>
                        ))}
                      </div>
                      <div className="wk-f" aria-live="polite">
                        <p>
                          {r.wSay}
                        </p>
                        <button className="bt" type="button" onClick={r.wBt}>
                          {r.wBtT}
                        </button>
                      </div>
                    </div>
                    <div className="ls-b">
                      {(r.paras ?? []).map((p: Bag, i40: number) => (
                        <Fragment key={i40}>
                          <p>
                            {(p ?? []).map((r: Bag, i41: number) => (
                              <Fragment key={i41}>
                                {r.p ? (
                                  <>
                                    {r.t}
                                  </>
                                ) : null}
                                {r.b ? (
                                  <>
                                    <b>
                                      {r.t}
                                    </b>
                                  </>
                                ) : null}
                              </Fragment>
                            ))}
                          </p>
                        </Fragment>
                      ))}
                      <h2>
                        They may ask next
                      </h2>
                      <ul className="ls-ask">
                        {(r.asks ?? []).map((a: string, i42: number) => (
                          <Fragment key={i42}>
                            <li>
                              “{a}”
                            </li>
                          </Fragment>
                        ))}
                      </ul>
                      <p className="rm-sm">
                        No method for these. Two or three sentences is plenty.
                      </p>
                    </div>
                  </section>
                </>
              ) : null}
              <div className="ls-nx">
                <button className="bt" type="button" disabled={r.first} onClick={r.back}>
                  Back
                </button>
                <button className="bt is-main" type="button" onClick={r.next}>
                  {r.nextT}
                </button>
              </div>
            </div>
          </>
        ) : null}
        {r.isMeth ? (
          <>
            <div className="mn">
              <p className="cr">
                <button className="lb" type="button" onClick={r.toHome}>
                  Behavioural
                </button>
                {' '}/ Ways to answer
              </p>
              <h1 className="h1">
                Ways to answer
              </h1>
              <p className="ld">
                STAR is one of nine. The first five tell the same story, so you can hear what changes.
              </p>
              <div className="mt-g">
                <div className="mt-l" role="group" aria-label="Methods">
                  {(r.ml ?? []).map((m: Bag, i43: number) => (
                    <Fragment key={i43}>
                      <button className={m.c} type="button" aria-pressed={m.on} onClick={m.go}>
                        <b>
                          {m.t}
                        </b>
                        <span>
                          {m.x}
                        </span>
                      </button>
                    </Fragment>
                  ))}
                </div>
                <div className="mt-r">
                  <h2>
                    {r.mN}
                  </h2>
                  <p className="ls-f">
                    {r.mF}
                  </p>
                  <p>
                    {r.mUse}
                  </p>
                  <p>
                    {r.mBut}
                  </p>
                  <div className="vl">
                    <svg viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true">
                      {(r.vWave ?? []).map((w: Bag, i44: number) => (
                        <Fragment key={i44}>
                          <path className={w.c} d={w.d} />
                        </Fragment>
                      ))}
                    </svg>
                    <i className="rv-h" style={{ left: r.vPos } as CSSProperties} aria-hidden="true" />
                  </div>
                  <div className="rv-p">
                    {(r.vParts ?? []).map((p: Bag, i45: number) => (
                      <Fragment key={i45}>
                        <button className={p.c} type="button" style={{ left: p.l, width: p.w } as CSSProperties} onClick={p.go}>
                          <b>
                            {p.t}
                          </b>
                          <span>
                            {p.s}
                          </span>
                        </button>
                      </Fragment>
                    ))}
                  </div>
                  <div className="rm-row is-pl">
                    <button className="bt is-main" type="button" onClick={r.say}>
                      {r.sayT}
                    </button>
                    <span className="ls-t">
                      {r.vT}
                    </span>
                    <span className="mt-q">
                      “{r.mtQ}”
                    </span>
                  </div>
                  <p className="rm-sm">
                    {r.mtN}
                  </p>
                  <div className="tr" ref={r.trRef}>
                    {(r.tr ?? []).map((p: Bag, i46: number) => (
                      <Fragment key={i46}>
                        <div className={p.c}>
                          <b>
                            {p.t}
                          </b>
                          <p>
                            {(p.s ?? []).map((s: Bag, i47: number) => (
                              <Fragment key={i47}>
                                <span className={s.c}>
                                  {s.t}{' '}
                                </span>
                              </Fragment>
                            ))}
                          </p>
                        </div>
                      </Fragment>
                    ))}
                  </div>
                  <h2>
                    Good for
                  </h2>
                  <div className="rm-row">
                    {(r.mFor ?? []).map((q: Bag, i48: number) => (
                      <Fragment key={i48}>
                        <button className="bt" type="button" onClick={q.go}>
                          {q.t}
                        </button>
                      </Fragment>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : null}
        {r.isStories ? (
          <>
            <div className="mn">
              <p className="cr">
                <button className="lb" type="button" onClick={r.toHome}>
                  Behavioural
                </button>
                {' '}/ My stories
              </p>
              <h1 className="h1">
                My stories
              </h1>
              <p className="ld">
                Write a story once, in seven small pieces. Every method picks the pieces it needs.
              </p>
              <div className="rm-tabs" role="group" aria-label="Stories">
                {(r.yL ?? []).map((q: Bag, i49: number) => (
                  <Fragment key={i49}>
                    <button className={q.c} type="button" aria-pressed={q.on} onClick={q.go}>
                      {q.t}
                    </button>
                  </Fragment>
                ))}
              </div>
              <div className="ls">
                <div className="ls-a yy">
                  <label className="yy-t">
                    <span>
                      Title
                    </span>
                    <input type="text" value={r.yTitle} placeholder="A few words you’ll recognise" onChange={r.ySetT} />
                  </label>
                  {(r.yF ?? []).map((f: Bag, i50: number) => (
                    <Fragment key={i50}>
                      <label className="yy-f">
                        <span>
                          <b>
                            {f.n}
                          </b>
                          <em>
                            {f.h}
                          </em>
                          <output>
                            {f.s}
                          </output>
                        </span>
                        <textarea ref={f.ref} rows={f.rows} value={f.v} placeholder={f.ph} onChange={f.set} />
                      </label>
                    </Fragment>
                  ))}
                </div>
                <div className="ls-b">
                  <h2>
                    You can tell it as
                  </h2>
                  <ul className="yy-m">
                    {(r.yM ?? []).map((m: Bag, i51: number) => (
                      <Fragment key={i51}>
                        <li className={m.c}>
                          <b>
                            {m.t}
                          </b>
                          <span>
                            {m.x}
                          </span>
                        </li>
                      </Fragment>
                    ))}
                  </ul>
                  <h2>
                    What stands out
                  </h2>
                  <ul className="rv-n is-s">
                    {(r.yC ?? []).map((c: Bag, i52: number) => (
                      <Fragment key={i52}>
                        <li className={c.c}>
                          <b>
                            {c.t}
                          </b>
                          <p>
                            {c.x}
                          </p>
                          {c.has ? (
                            <>
                              <button className="rm-lk" type="button" onClick={c.go}>
                                {c.w}
                              </button>
                            </>
                          ) : null}
                        </li>
                      </Fragment>
                    ))}
                  </ul>
                  <h2>
                    It answers
                  </h2>
                  <div className="rm-row is-to">
                    {(r.yTo ?? []).map((q: Bag, i53: number) => (
                      <Fragment key={i53}>
                        <button className={q.c} type="button" aria-pressed={q.on} onClick={q.go}>
                          {q.t}
                        </button>
                      </Fragment>
                    ))}
                  </div>
                  <div className="rm-row">
                    <button className="bt is-main" type="button" onClick={r.yCopy}>
                      {r.yCopyT}
                    </button>
                    {r.yMine ? (
                      <>
                        <button className="bt" type="button" onClick={r.yDel}>
                          {r.yDelT}
                        </button>
                      </>
                    ) : null}
                  </div>
                  <p className="rm-sm">
                    {r.yNote}
                  </p>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </div>      </div>
    )
  }
}

/** A catalogue Story as the room tells it: its pieces by letter, and the Topics that point to it. */
function roomStory(story: Story, topics: readonly BehaviouralTopic[]): RoomStory {
  const out: Bag = { id: story.id, t: story.title, to: topics.filter((t) => t.storyIds.includes(story.id)).map((t) => t.id) }
  for (const [piece, letter] of Object.entries(LETTER)) out[letter] = story.pieces[piece as StoryPiece] ?? []
  return out as RoomStory
}

/** The room's question groups, from the Topics' sidebar headings, in order. */
function groupsOf(ids: readonly string[], topics: readonly BehaviouralTopic[]): [string, string[]][] {
  const groups: [string, string[]][] = []
  for (const id of ids) {
    const heading = topics.find((t) => t.id === id)?.group ?? ''
    const group = groups.find(([h]) => h === heading)
    if (group) group[1].push(id)
    else groups.push([heading, [id]])
  }
  return groups
}

/** The app's theme, day or night, as the toggle sets it on the page. */
function usePageTheme() {
  const read = () => document.documentElement.dataset.theme ?? 'light'
  const [theme, setTheme] = useState(read)
  useEffect(() => {
    const watch = new MutationObserver(() => setTheme(read()))
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => watch.disconnect()
  }, [])
  return theme
}

/**
 * The Practice Room for a Behavioural Section, with the design's Methods,
 * sample answers and openers. The Section's content passes it on, so it is
 * part of the Behavioural content and leaves a production build with it
 * (ADR-0002).
 */
export function interviewRoom(extras: RoomExtras) {
  function PracticeRoom(props: RoomProps) {
    const theme = usePageTheme()
    const progress = useProgress()
    return (
      <Room
        {...props}
        extras={extras}
        theme={theme}
        open={openOf(known(props.at, extras.methods))}
        onStep={(topic, index) => progress.recordStepReached(topic, index)}
      />
    )
  }
  return PracticeRoom
}
