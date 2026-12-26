import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/Spring Boot/Spring Boot masterclass
 * (topic-led edition).md, Part 7, with Questions from its interview bank,
 * Q97–110 (ADR-0001). Nothing here may contradict them; new facts go back into
 * them.
 */

const stack = stackVisual({
  pyramid: {
    title: 'The test pyramid',
    layers: [
      { id: 'unit', name: 'Unit tests', note: 'Plain classes, mocks, no Spring', tone: 'green', size: 1 },
      { id: 'slice', name: 'Slice tests', note: '@WebMvcTest, @DataJpaTest', tone: 'blue', size: 0.8 },
      { id: 'integration', name: 'Integration tests', note: '@SpringBootTest + Testcontainers', tone: 'violet', size: 0.6 },
      { id: 'e2e', name: 'End-to-end', note: 'A few smoke tests', tone: 'orange', size: 0.4 },
    ],
    caption: 'Constructor injection is what makes the wide base of fast unit tests easy.',
  },
})

const board = boardVisual({
  slices: {
    title: 'Slice annotations',
    items: [
      { id: 'webmvc', name: '@WebMvcTest', detail: 'Controller, advice, security, MockMvc; services mocked', tone: 'blue' },
      { id: 'datajpa', name: '@DataJpaTest', detail: 'Entities, repositories; each test rolled back', tone: 'green' },
      { id: 'json', name: '@JsonTest, @RestClientTest', detail: 'Narrower pieces', tone: 'violet' },
      { id: 'mockito', name: '@MockitoBean', detail: 'Replaced @MockBean, which Boot 4 removed', tone: 'orange' },
    ],
    caption: '@WithMockUser and jwt() simulate callers. Test the denied cases as carefully as the allowed ones.',
  },
  fast: {
    title: '@Transactional tests hide…',
    items: [
      { id: 'commit', name: 'After-commit work', detail: 'Nothing commits, so it never runs', tone: 'rose' },
      { id: 'lazy', name: 'LazyInitializationException', detail: 'The test shares the persistence context', tone: 'orange' },
      { id: 'threads', name: 'Other threads', detail: '@Async and the server can’t see test data', tone: 'violet' },
    ],
    caption: 'For genuine integration tests, let the code commit, and clean up explicitly.',
  },
  stubs: {
    title: 'Other services',
    items: [
      { id: 'mockserver', name: 'MockRestServiceServer', detail: 'Inside the JVM: fast', tone: 'blue' },
      { id: 'wiremock', name: 'WireMock', detail: 'A real HTTP server: timeouts and retries too', tone: 'green' },
      { id: 'pact', name: 'Pact', detail: 'Consumer contracts replayed by the provider', tone: 'violet' },
      { id: 'scc', name: 'Spring Cloud Contract', detail: 'Provider writes contracts; stubs generated', tone: 'orange' },
    ],
    caption: 'Stubs reflect what you believe; contract tests check that belief against the real provider.',
  },
})

export const springTesting: TechnicalTopic = {
  kind: 'technical',
  id: 'spring-testing',
  title: 'Testing the Service',
  summary: 'The pyramid, Mockito unit tests, slices, Testcontainers, fast test suites, and stubs and contracts.',
  steps: [
    {
      id: 'pyramid',
      heading: 'A testing strategy',
      explanation:
        'Many fast **unit** tests, then **slice** tests of one layer, **integration** tests of the whole app against real infrastructure, and a few **end-to-end** smoke tests. **Contract** tests protect agreements between services.\n\nIn Boot 4, each technology has its own test starter.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'mockito',
      heading: 'Unit tests with Mockito',
      explanation:
        'A **mock** does nothing unless told what to return; a **spy** wraps a real object. Mock collaborators; rarely spy. `when` sets up behaviour, `verify` checks an interaction, and an `ArgumentCaptor` captures what was passed.\n\nTest outcomes and important interactions, not every call.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@ExtendWith(MockitoExtension.class)
class OrderServiceTest {
    @Mock OrderRepository orders;
    @Mock PaymentGateway payments;
    @InjectMocks OrderService service;

    @Test
    void doesNotSaveWhenPaymentIsDeclined() {
        when(payments.charge(any())).thenThrow(new PaymentDeclinedException("insufficient funds"));
        assertThatThrownBy(() -> service.place(aValidCommand()))
            .isInstanceOf(PaymentDeclinedException.class);
        verify(orders, never()).save(any());
    }
}`,
      },
    },
    {
      id: 'slices',
      heading: 'Slice tests',
      explanation:
        'Slice annotations start only one layer’s beans. `@WebMvcTest` loads the controller, its advice, filters, JSON, validation and security, plus **MockMvc** for requests without a real server.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'webmvc-code',
      heading: 'A controller slice',
      explanation: 'Mock the service, send requests through MockMvc, and test the unauthenticated case too.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@WebMvcTest(OrderController.class)
class OrderControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean OrderService orders;

    @Test @WithMockUser
    void returnsTheOrder() throws Exception {
        when(orders.get(42L)).thenReturn(new OrderResponse(42L, "PAID", new BigDecimal("99.50")));
        mvc.perform(get("/api/orders/42"))
           .andExpect(status().isOk())
           .andExpect(jsonPath("$.status").value("PAID"));
    }

    @Test
    void rejectsAnonymousCallers() throws Exception {
        mvc.perform(get("/api/orders/42")).andExpect(status().isUnauthorized());
    }
}`,
      },
    },
    {
      id: 'integration',
      heading: 'Integration with real infrastructure',
      explanation:
        '`@SpringBootTest(webEnvironment = RANDOM_PORT)` starts a real server. Test against the **same database as production**: H2 differs in dialect, locking and constraints. **Testcontainers** starts the real one in Docker, and `@ServiceConnection` wires it in.\n\n`@DataJpaTest` needs `@AutoConfigureTestDatabase(replace = NONE)` to keep the container.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
class PlaceOrderIT {
    @Container @ServiceConnection
    static PostgreSQLContainer<?> db = new PostgreSQLContainer<>("postgres:17-alpine");

    @Autowired TestRestTemplate http;

    @Test
    void placesAnOrder() {
        var created = http.postForEntity("/api/orders", aValidRequest(), OrderResponse.class);
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }
}`,
      },
    },
    {
      id: 'fast',
      heading: 'Fast and honest suites',
      explanation:
        'Spring **caches** contexts and reuses one per distinct configuration. Every different mix of profiles, properties and bean overrides starts another; `@DirtiesContext` throws them away. Keep configurations consistent and share containers.\n\nA `@Transactional` test rolls back, which isolates it but can hide real bugs.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'stubs',
      heading: 'Stubs and contracts',
      explanation:
        '**WireMock** runs a real HTTP server, so you can stub a six-second delay and check your two-second timeout fires. **Consumer-driven contracts** with Pact let each provider build replay every consumer’s expectations; they pay off when many teams deploy independently.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'spring-test-unit-spring',
      prompt: 'Does a unit test of OrderService need a Spring context?',
      options: ['Only for @Service classes', 'Yes, always', 'No: pass mocks into its constructor', 'Only with @SpringBootTest'],
      answer: 'No: pass mocks into its constructor',
      explanation: 'Constructor injection makes that easy.',
      stepId: 'pyramid',
    },
    {
      id: 'spring-test-mock-spy',
      prompt: 'How does a spy differ from a mock?',
      options: ['They’re the same', 'A mock runs real methods', 'A spy runs the real methods unless you override them', 'A spy records nothing'],
      answer: 'A spy runs the real methods unless you override them',
      explanation: 'Mock collaborators; rarely spy.',
      stepId: 'mockito',
    },
    {
      id: 'spring-test-webmvc',
      prompt: 'What does @WebMvcTest load?',
      options: ['Nothing: it is a unit test', 'The controller layer, its advice, filters, JSON, validation and security', 'The whole application', 'Only repositories'],
      answer: 'The controller layer, its advice, filters, JSON, validation and security',
      explanation: 'Services are replaced with mocks.',
      stepId: 'slices',
    },
    {
      id: 'spring-test-mockbean',
      prompt: 'Which annotation replaces Boot’s removed @MockBean?',
      options: ['@InjectMocks', '@Mock', '@MockitoBean', '@SpyBean'],
      answer: '@MockitoBean',
      explanation: 'It came with Spring Framework 6.2.',
      stepId: 'webmvc-code',
    },
    {
      id: 'spring-test-h2',
      prompt: 'Why use Testcontainers instead of H2 for integration tests?',
      options: ['H2 is slower', 'H2 differs from production in dialect, locking and constraints', 'Testcontainers needs no Docker', 'H2 can’t run SQL'],
      answer: 'H2 differs from production in dialect, locking and constraints',
      explanation: 'Tests can pass on H2 and fail in production.',
      stepId: 'integration',
    },
    {
      id: 'spring-test-slow',
      prompt: 'Why might a Spring test suite start dozens of contexts?',
      options: ['Mockito does it', 'Spring never caches contexts', 'Each different mix of configuration and bean overrides needs its own', 'Every test method starts one'],
      answer: 'Each different mix of configuration and bean overrides needs its own',
      explanation: '@DirtiesContext also throws cached contexts away.',
      stepId: 'fast',
    },
    {
      id: 'spring-test-tx-hide',
      prompt: 'What can a @Transactional test hide?',
      options: ['After-commit listeners never run, because nothing commits', 'Nothing', 'Compile errors', 'SQL syntax errors'],
      answer: 'After-commit listeners never run, because nothing commits',
      explanation: 'It also hides LazyInitializationException and other-thread visibility.',
      stepId: 'fast',
    },
    {
      id: 'spring-test-wiremock',
      prompt: 'How do you test that a two-second client timeout really fires?',
      options: ['Mock the client', 'Use H2', 'Stub a slow response in WireMock', 'Call the real service'],
      answer: 'Stub a slow response in WireMock',
      explanation: 'It runs a real HTTP server, so timeouts and retries are exercised.',
      stepId: 'stubs',
    },
  ],
}
