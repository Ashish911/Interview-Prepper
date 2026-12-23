import type { Module } from '../../../catalogue/types'
import { eventLoop } from './eventLoop'
import { jsBrowser } from './jsBrowser'
import { jsCodingChallenges } from './jsCodingChallenges'
import { jsErrorsMemoryPerformance } from './jsErrorsMemoryPerformance'
import { jsFunctionsArraysObjects } from './jsFunctionsArraysObjects'
import { jsModernJavascript } from './jsModernJavascript'
import { jsModulesAndTooling } from './jsModulesAndTooling'
import { jsPromisesAndAsync } from './jsPromisesAndAsync'
import { jsScopeAndClosures } from './jsScopeAndClosures'
import { jsThisAndPrototypes } from './jsThisAndPrototypes'
import { jsTypescriptBridge } from './jsTypescriptBridge'
import { jsValuesAndTypes } from './jsValuesAndTypes'

export const javascriptModule: Module = {
  id: 'javascript',
  title: 'JavaScript',
  summary: 'Types, closures, this and prototypes, the event loop and async, modules, TypeScript and the browser.',
  // Each Topic follows a part of the JavaScript masterclass, the Module's
  // Source Document; Part 5 has two, the event loop and then promises. Event
  // Loop keeps the `event-loop` id it had before the others joined it, without
  // their `js-` prefix, because progress is stored by Topic id.
  topics: [
    jsValuesAndTypes,
    jsScopeAndClosures,
    jsThisAndPrototypes,
    jsFunctionsArraysObjects,
    eventLoop,
    jsPromisesAndAsync,
    jsModulesAndTooling,
    jsModernJavascript,
    jsErrorsMemoryPerformance,
    jsTypescriptBridge,
    jsBrowser,
    jsCodingChallenges,
  ],
}
