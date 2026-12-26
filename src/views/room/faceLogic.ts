/* eslint-disable */
// @ts-nocheck -- generated from docs/Design by scripts/design/port.mjs: the design's own JavaScript, kept verbatim
// so the next design drop diffs cleanly.
import { Component } from 'react'

/*
 * One of the room's three interviewers, from docs/Design's BehavFace: a line
 * drawing that talks, listens, writes something down or smiles.
 */
export abstract class BehavFaceLogic<P = any, S = any> extends Component<P, S> {
renderVals() {
  const p = this.props, who = p.who || 'nadia', mood = p.mood || 'listen', N = { nadia: 'Nadia', tom: 'Tom', grace: 'Grace' }, does = { talk: 'is talking', listen: 'is listening', note: 'is writing something down', smile: 'is smiling', still: 'is waiting' };
  return { cls: 'ip fc', theme: p.theme || 'light', mood, nadia: who === 'nadia', tom: who === 'tom', grace: who === 'grace', room: p.room !== false, alt: N[who] + ' ' + (does[mood] || ''), mth: 'mt' + (who === 'tom' ? ' on-beard' : '') };
}
}
