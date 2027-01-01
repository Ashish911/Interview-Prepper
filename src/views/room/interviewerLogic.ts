/* eslint-disable */
// @ts-nocheck -- generated from docs/Design by scripts/design/port.mjs: the design's own JavaScript, kept verbatim
// so the next design drop diffs cleanly.
import { Component } from 'react'

/*
 * The room's interviewer, from docs/Design's Interviewer: one of Presence's
 * 3D looks on a canvas, that waits, asks, listens or thinks.
 */
export abstract class InterviewerLogic<P = any, S = any> extends Component<P, S> {
cv = (el) => { if (this.v) { this.v.stop(); if (this.props.grab) this.props.grab(null, this.v); this.v = null; } this.el = el; if (el) this.boot(); };
boot() { if (!this.el || this.v) return; if (!window.Presence) { setTimeout(() => this.boot(), 60); return; } const p = this.props; this.v = window.Presence.view(this.el, { kind: p.kind || 'layers', mode: p.mode || 'wait', dark: p.theme === 'dark', zoom: p.zoom ? Number(p.zoom) : 1, level: (m) => (this.props.level ? this.props.level(m) : null) }); if (p.grab) p.grab(this.v); }
componentDidUpdate() { const p = this.props, v = this.v; if (!v) return; const k = p.kind || 'layers', m = p.mode || 'wait', d = p.theme === 'dark'; if (v.kind !== k || v.mode !== m || v.dark !== d) v.set({ kind: k, mode: m, dark: d }); }
renderVals() { return { cv: this.cv, al: { wait: 'The interviewer, waiting', ask: 'The interviewer, speaking', hear: 'The interviewer, listening to you', think: 'The interviewer, thinking' }[this.props.mode || 'wait'] }; }
}
