import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/System Design/Testing/System Design Masterclass 16 —
 * Testing.md, section "Unit and integration tests" (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const board = boardVisual({
  unit: {
    title: 'Unit tests',
    items: [
      { id: 'java', name: 'Java', detail: 'JUnit 5 + AssertJ + Mockito', tone: 'orange' },
      { id: 'ts', name: 'Node / TypeScript', detail: 'Jest or Vitest', tone: 'blue' },
      { id: 'mock', name: 'Mock HTTP, clocks, IDs', detail: 'What you don’t own, or what’s slow', mark: 'MOCK', tone: 'green', markTone: 'green' },
      { id: 'over', name: 'Every collaborator', detail: 'The test just restates the code', mark: 'DON’T', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Unit tests pin down business logic.',
  },
  'time-and-properties': {
    title: 'Testable by design',
    items: [
      { id: 'clock', name: 'Inject the clock', detail: 'java.time.Clock', tone: 'blue' },
      { id: 'ids', name: 'Inject ID generators', tone: 'blue' },
      { id: 'props', name: 'Property-based tests', detail: 'jqwik, fast-check: hundreds of inputs', tone: 'violet' },
    ],
    caption: 'Generated inputs find edge cases you wouldn’t think to write.',
  },
  'test-data': {
    title: 'Test data',
    items: [
      { id: 'builder', name: 'anOrder().withStatus(OPEN)', detail: 'Builders keep tests readable', tone: 'green' },
      { id: 'own', name: 'Each test makes its own', tone: 'blue' },
      { id: 'clean', name: 'Clean up, or roll back', detail: 'A rolled-back transaction per test', tone: 'violet' },
    ],
    caption: 'No test should depend on another’s leftovers.',
  },
})

const stack = stackVisual({
  slices: {
    title: 'Spring test slices',
    layers: [
      { id: 'json', name: '@JsonTest', note: 'Serialisation only', tone: 'green', size: 0.5 },
      { id: 'jpa', name: '@DataJpaTest', note: 'Repositories', tone: 'green', size: 0.6 },
      { id: 'mvc', name: '@WebMvcTest', note: 'Controllers', tone: 'green', size: 0.7 },
      { id: 'full', name: '@SpringBootTest', note: 'The whole app: use sparingly', tone: 'orange', size: 1 },
    ],
    caption: 'Slices start only the part of the app under test, so they run fast.',
  },
})

export const unitAndIntegrationTests: TechnicalTopic = {
  kind: 'technical',
  id: 'unit-and-integration-tests',
  title: 'Unit and Integration Tests',
  summary: 'What to mock, testable time and IDs, property-based tests, Testcontainers, Spring test slices and test data.',
  steps: [
    {
      id: 'unit',
      heading: 'Unit tests',
      explanation:
        'Unit tests pin down business logic. Java: **JUnit 5 + AssertJ + Mockito**. Node/TypeScript: **Jest or Vitest**.\n\nMock only what you don’t own or what’s slow: HTTP clients, clocks, random IDs. Don’t mock the class’s own collaborators so heavily that the test just restates the code.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'time-and-properties',
      heading: 'Time, IDs and property-based tests',
      explanation:
        '**Inject the clock** (`java.time.Clock`) and ID generators, so time-dependent logic is testable.\n\n**Property-based tests** (jqwik, fast-check) generate hundreds of inputs and find edge cases you wouldn’t think of.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'testcontainers',
      heading: 'Integration tests with Testcontainers',
      explanation:
        'The biggest modern improvement: run **real databases and brokers in throwaway containers** instead of mocking them. The same approach works for Kafka, Redis, LocalStack (AWS services), and WireMock for third-party HTTP APIs.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@SpringBootTest
@Testcontainers
class OrderRepositoryIT {
  @Container @ServiceConnection
  static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16-alpine");

  @Autowired OrderRepository repo;

  @Test
  void findsOpenOrdersForTenant() {
    repo.save(new Order("acme", Status.OPEN));
    repo.save(new Order("other", Status.OPEN));
    assertThat(repo.findOpenByTenant("acme")).hasSize(1);
  }
}`,
      },
      callout: {
        kind: 'watch-out',
        text: 'Use real Postgres, not in-memory H2: H2 differs in SQL dialect, locking and JSON types.',
      },
    },
    {
      id: 'slices',
      heading: 'Spring test slices',
      explanation:
        'Slices start only part of the app, for speed: `@WebMvcTest` (controllers), `@DataJpaTest` (repositories), `@JsonTest`. Use the full `@SpringBootTest` sparingly.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'test-data',
      heading: 'Test data',
      explanation:
        '**Builders or factories** (`anOrder().withStatus(OPEN).build()`) keep tests readable. Each test creates what it needs and cleans up, or runs in a rolled-back transaction.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'uit-mock',
      prompt: 'What should you mock in a unit test?',
      options: [
        'Nothing, ever',
        'What you don’t own or what’s slow: HTTP clients, clocks, random IDs',
        'Every collaborator of the class',
        'The class under test',
      ],
      answer: 'What you don’t own or what’s slow: HTTP clients, clocks, random IDs',
      explanation: 'Over-mocking makes the test restate the code.',
      stepId: 'unit',
    },
    {
      id: 'uit-clock',
      prompt: 'How do you make time-dependent logic testable?',
      options: ['Run tests at midnight', 'Call System.currentTimeMillis()', 'Sleep in the test', 'Inject a java.time.Clock'],
      answer: 'Inject a java.time.Clock',
      explanation: 'The test then controls what “now” is.',
      stepId: 'time-and-properties',
    },
    {
      id: 'uit-property',
      prompt: 'What do property-based tests do?',
      options: [
        'Measure performance',
        'Generate hundreds of inputs to find edge cases',
        'Check object properties are set',
        'Test configuration files',
      ],
      answer: 'Generate hundreds of inputs to find edge cases',
      explanation: 'jqwik for Java, fast-check for JavaScript.',
      stepId: 'time-and-properties',
    },
    {
      id: 'uit-h2',
      prompt: 'Why use Testcontainers Postgres instead of in-memory H2?',
      options: [
        'H2 differs in SQL dialect, locking and JSON types',
        'H2 is slower',
        'Testcontainers needs no Docker',
        'H2 can’t run in CI',
      ],
      answer: 'H2 differs in SQL dialect, locking and JSON types',
      explanation: 'Tests should run against what production runs.',
      stepId: 'testcontainers',
    },
    {
      id: 'uit-third-party',
      prompt: 'How do you integration-test calls to a third-party HTTP API?',
      options: ['Use H2', 'Skip it', 'Stub it with WireMock', 'Call the real API from every test'],
      answer: 'Stub it with WireMock',
      explanation: 'Plus a few sandbox tests against the real provider.',
      stepId: 'testcontainers',
    },
    {
      id: 'uit-slice',
      prompt: 'Which Spring annotation tests only the controllers?',
      options: ['@WebMvcTest', '@DataJpaTest', '@SpringBootTest', '@JsonTest'],
      answer: '@WebMvcTest',
      explanation: 'Slices start only part of the app, for speed.',
      stepId: 'slices',
    },
    {
      id: 'uit-data',
      prompt: 'How should a test get its data?',
      options: [
        'Rely on data left by the previous test',
        'Copy production',
        'Share one global fixture that tests modify',
        'Create what it needs (builders), then clean up or roll back',
      ],
      answer: 'Create what it needs (builders), then clean up or roll back',
      explanation: 'Independent tests don’t depend on order.',
      stepId: 'test-data',
    },
  ],
}
