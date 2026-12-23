import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { compareVisual } from '../../../visuals/Compare'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Testing/System Design Masterclass 16 —
 * Testing.md, section "Test strategy" (ADR-0001). Nothing here may contradict
 * it; new facts go back into it.
 */

const stack = stackVisual({
  goal: {
    title: 'Confidence per minute',
    layers: [
      { id: 'fast', name: 'Fast, focused tests', note: 'Lots of them', tone: 'green', size: 1 },
      { id: 'slow', name: 'Slow, broad tests', note: 'Fewer', tone: 'blue', size: 0.65 },
      { id: 'prod', name: 'Production monitoring', note: 'The final safety net', tone: 'violet', size: 0.4 },
    ],
    caption: 'No suite catches everything, so the last layer runs in production.',
  },
  pyramid: {
    title: 'The test pyramid',
    layers: [
      { id: 'unit', name: 'Unit', note: 'ms; many: logic, edge cases', tone: 'green', size: 1 },
      { id: 'integration', name: 'Integration', note: 'Seconds; wiring, SQL, config', tone: 'blue', size: 0.82 },
      { id: 'contract', name: 'Contract', note: 'Per consumer–provider pair', tone: 'violet', size: 0.64 },
      { id: 'e2e', name: 'End-to-end', note: 'Minutes; a few critical journeys', tone: 'orange', size: 0.46 },
      { id: 'nfr', name: 'Non-functional', note: 'Load, security, resilience', tone: 'rose', size: 0.3 },
    ],
    caption: 'Many fast tests at the bottom, a few slow, broad ones at the top.',
  },
  honeycomb: {
    title: 'The honeycomb',
    layers: [
      { id: 'unit', name: 'Unit', note: 'Fewer, less mock-heavy', tone: 'green', size: 0.55 },
      { id: 'integration', name: 'Integration', note: 'Most: real infra in containers', tone: 'blue', size: 1, focus: true },
      { id: 'e2e', name: 'End-to-end', note: 'Few', tone: 'orange', size: 0.45 },
    ],
    caption: 'In microservices most bugs sit at the boundaries, so the middle gets the most tests.',
  },
})

const board = boardVisual({
  'good-tests': {
    title: 'What good tests share',
    items: [
      { id: 'fast', name: 'Fast, deterministic', tone: 'green' },
      { id: 'behaviour', name: 'Test behaviour', detail: 'Not implementation: refactors survive', tone: 'blue' },
      { id: 'independent', name: 'Independent', detail: 'Own data; order doesn’t matter', tone: 'blue' },
      { id: 'readable', name: 'Readable', detail: 'Arrange–Act–Assert; the name says it', tone: 'violet' },
      { id: 'ci', name: 'In CI, every change', detail: 'Results in minutes', tone: 'orange' },
    ],
    caption: 'A flaky test is worse than none: people learn to ignore red builds.',
  },
})

const compare = compareVisual({
  coverage: {
    title: 'Coverage is a guide',
    sides: [{ name: 'Line coverage', holds: '80%', tone: 'orange' }, { name: 'Mutation', holds: 'PIT', tone: 'green' }],
    rows: [
      { id: 'measures', label: 'Measures', values: ['Lines that ran', 'Injected bugs caught'] },
      { id: 'fooled', label: 'Fooled by', values: ['Tests without asserts', 'Hard to fool'], win: 1 },
      { id: 'tools', label: 'Tools', values: ['JaCoCo, c8', 'PIT, Stryker'] },
    ],
    caption: '80% line coverage with no assertions is worthless.',
  },
})

export const testStrategy: TechnicalTopic = {
  kind: 'technical',
  id: 'test-strategy',
  title: 'Test Strategy',
  summary: 'The test pyramid and honeycomb, what good tests share, and why coverage is a guide, not a goal.',
  steps: [
    {
      id: 'goal',
      heading: 'Confidence per minute',
      explanation:
        'A good test strategy gives the most confidence per minute of pipeline time: lots of **fast, focused tests** at the bottom, fewer **slow, broad tests** at the top, and **production monitoring** as the final safety net, because no suite catches everything.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'pyramid',
      heading: 'The test pyramid',
      explanation:
        '**Unit**: one class or function, dependencies faked; milliseconds; many; logic errors and edge cases. **Integration**: your code + a real DB, queue or HTTP layer; seconds; some; wiring, SQL, serialisation, config. **Contract**: the API agreement between two services; per consumer–provider pair; breaking API changes. **End-to-end**: whole system through UI or public API; minutes; a few critical journeys; cross-service failures. **Non-functional**: load, security, resilience, accessibility; targeted.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'honeycomb',
      heading: 'The testing honeycomb',
      explanation:
        'For microservices, many teams favour a **testing honeycomb**: more integration tests using real infrastructure in containers, and fewer mock-heavy unit tests, since most bugs sit at the **boundaries**.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'good-tests',
      heading: 'What good tests share',
      explanation:
        '**Fast and deterministic.** **Test behaviour, not implementation**, so refactoring doesn’t break them. **Independent**: each sets up its own data; order doesn’t matter. **Readable**: Arrange–Act–Assert or Given–When–Then; the name says what should happen. **Run in CI on every change**, with results in minutes.',
      callout: { kind: 'watch-out', text: 'A flaky test is worse than none: people learn to ignore red builds.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'coverage',
      heading: 'Coverage is a guide',
      explanation:
        '80% line coverage with no assertions is worthless. **Mutation testing** (PIT for Java, Stryker for JavaScript) checks whether your tests actually catch injected bugs.',
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'strat-net',
      prompt: 'What is the final safety net in a test strategy?',
      options: ['Production monitoring', 'Manual QA', '100% coverage', 'More unit tests'],
      answer: 'Production monitoring',
      explanation: 'No test suite catches everything.',
      stepId: 'goal',
    },
    {
      id: 'strat-contract',
      prompt: 'Which kind of test catches a breaking API change between two services?',
      options: ['Snapshot test', 'Soak test', 'Contract test', 'Unit test'],
      answer: 'Contract test',
      explanation: 'It checks the agreement between each consumer–provider pair.',
      stepId: 'pyramid',
    },
    {
      id: 'strat-integration',
      prompt: 'Which bugs do integration tests mainly catch?',
      options: ['Memory leaks over hours', 'Visual regressions', 'Wiring, SQL, serialisation and config', 'Pure logic edge cases'],
      answer: 'Wiring, SQL, serialisation and config',
      explanation: 'They run your code against real infrastructure.',
      stepId: 'pyramid',
    },
    {
      id: 'strat-honeycomb',
      prompt: 'Why do microservice teams often favour a testing honeycomb?',
      options: [
        'End-to-end tests are always reliable',
        'Unit tests are too fast',
        'Mocks are free',
        'Most bugs sit at the boundaries, so more integration tests with real infrastructure pay off',
      ],
      answer: 'Most bugs sit at the boundaries, so more integration tests with real infrastructure pay off',
      explanation: 'Fewer mock-heavy unit tests, more containerised integration tests.',
      stepId: 'honeycomb',
    },
    {
      id: 'strat-flaky',
      prompt: 'Why is a flaky test worse than no test?',
      options: ['It runs slower', 'It lowers coverage', 'People learn to ignore red builds', 'It can’t be deleted'],
      answer: 'People learn to ignore red builds',
      explanation: 'Then real failures get ignored too.',
      stepId: 'good-tests',
    },
    {
      id: 'strat-behaviour',
      prompt: 'Why test behaviour rather than implementation?',
      options: ['So refactoring doesn’t break the tests', 'It raises coverage', 'It runs faster', 'It needs no assertions'],
      answer: 'So refactoring doesn’t break the tests',
      explanation: 'Tests tied to internals fail whenever the code is reshaped.',
      stepId: 'good-tests',
    },
    {
      id: 'strat-mutation',
      prompt: 'What does mutation testing check?',
      options: [
        'How many lines run',
        'Whether your tests actually catch injected bugs',
        'How fast tests run',
        'Whether tests are flaky',
      ],
      answer: 'Whether your tests actually catch injected bugs',
      explanation: 'PIT for Java, Stryker for JavaScript.',
      stepId: 'coverage',
    },
  ],
}
