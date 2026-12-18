import type { TechnicalTopic } from '../../../catalogue/types'

/**
 * Built from docs/source/System Design/Testing/System Design Masterclass 16 —
 * Testing.md, section "Test strategy" (ADR-0001). Nothing here may contradict
 * it; new facts go back into it.
 */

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
    },
    {
      id: 'pyramid',
      heading: 'The test pyramid',
      explanation:
        '**Unit**: one class or function, dependencies faked; milliseconds; many; logic errors and edge cases. **Integration**: your code + a real DB, queue or HTTP layer; seconds; some; wiring, SQL, serialisation, config. **Contract**: the API agreement between two services; per consumer–provider pair; breaking API changes. **End-to-end**: whole system through UI or public API; minutes; a few critical journeys; cross-service failures. **Non-functional**: load, security, resilience, accessibility; targeted.',
    },
    {
      id: 'honeycomb',
      heading: 'The testing honeycomb',
      explanation:
        'For microservices, many teams favour a **testing honeycomb**: more integration tests using real infrastructure in containers, and fewer mock-heavy unit tests, since most bugs sit at the **boundaries**.',
    },
    {
      id: 'good-tests',
      heading: 'What good tests share',
      explanation:
        '**Fast and deterministic.** **Test behaviour, not implementation**, so refactoring doesn’t break them. **Independent**: each sets up its own data; order doesn’t matter. **Readable**: Arrange–Act–Assert or Given–When–Then; the name says what should happen. **Run in CI on every change**, with results in minutes.',
      callout: { kind: 'watch-out', text: 'A flaky test is worse than none: people learn to ignore red builds.' },
    },
    {
      id: 'coverage',
      heading: 'Coverage is a guide',
      explanation:
        '80% line coverage with no assertions is worthless. **Mutation testing** (PIT for Java, Stryker for JavaScript) checks whether your tests actually catch injected bugs.',
    },
  ],
  questions: [
    {
      id: 'strat-net',
      prompt: 'What is the final safety net in a test strategy?',
      options: ['Production monitoring', 'More unit tests', '100% coverage', 'Manual QA'],
      answer: 'Production monitoring',
      explanation: 'No test suite catches everything.',
      stepId: 'goal',
    },
    {
      id: 'strat-contract',
      prompt: 'Which kind of test catches a breaking API change between two services?',
      options: ['Contract test', 'Unit test', 'Soak test', 'Snapshot test'],
      answer: 'Contract test',
      explanation: 'It checks the agreement between each consumer–provider pair.',
      stepId: 'pyramid',
    },
    {
      id: 'strat-integration',
      prompt: 'Which bugs do integration tests mainly catch?',
      options: ['Wiring, SQL, serialisation and config', 'Pure logic edge cases', 'Visual regressions', 'Memory leaks over hours'],
      answer: 'Wiring, SQL, serialisation and config',
      explanation: 'They run your code against real infrastructure.',
      stepId: 'pyramid',
    },
    {
      id: 'strat-honeycomb',
      prompt: 'Why do microservice teams often favour a testing honeycomb?',
      options: [
        'Most bugs sit at the boundaries, so more integration tests with real infrastructure pay off',
        'Unit tests are too fast',
        'End-to-end tests are always reliable',
        'Mocks are free',
      ],
      answer: 'Most bugs sit at the boundaries, so more integration tests with real infrastructure pay off',
      explanation: 'Fewer mock-heavy unit tests, more containerised integration tests.',
      stepId: 'honeycomb',
    },
    {
      id: 'strat-flaky',
      prompt: 'Why is a flaky test worse than no test?',
      options: ['People learn to ignore red builds', 'It runs slower', 'It lowers coverage', 'It can’t be deleted'],
      answer: 'People learn to ignore red builds',
      explanation: 'Then real failures get ignored too.',
      stepId: 'good-tests',
    },
    {
      id: 'strat-behaviour',
      prompt: 'Why test behaviour rather than implementation?',
      options: ['So refactoring doesn’t break the tests', 'It runs faster', 'It needs no assertions', 'It raises coverage'],
      answer: 'So refactoring doesn’t break the tests',
      explanation: 'Tests tied to internals fail whenever the code is reshaped.',
      stepId: 'good-tests',
    },
    {
      id: 'strat-mutation',
      prompt: 'What does mutation testing check?',
      options: [
        'Whether your tests actually catch injected bugs',
        'How many lines run',
        'How fast tests run',
        'Whether tests are flaky',
      ],
      answer: 'Whether your tests actually catch injected bugs',
      explanation: 'PIT for Java, Stryker for JavaScript.',
      stepId: 'coverage',
    },
  ],
}
