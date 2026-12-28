import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 6 (four questions for every endpoint, test it because
 * scanners won't, and its traps) (ADR-0001). Nothing here may contradict it;
 * new facts go back into the masterclass.
 */

const board = boardVisual({
  'four-questions': {
    title: 'Four questions for every endpoint',
    items: [
      { id: 'login', name: 'Logged in?', detail: 'must the caller be logged in', tone: 'blue', holds: '1' },
      { id: 'role', name: 'Role allowed?', detail: 'may this role use this function', tone: 'violet', holds: '2' },
      { id: 'record', name: 'Record allowed?', detail: 'may this caller touch this record', tone: 'rose', holds: '3' },
      { id: 'fields', name: 'Which fields?', detail: 'what may they read and change', tone: 'orange', holds: '4' },
    ],
    caption: 'Number 3 is the one people forget.',
  },
  'access-traps': {
    title: 'Four traps',
    items: [
      { id: 'button', name: 'Hiding the button', detail: 'the API still answers a direct call', tone: 'rose' },
      { id: 'gateway', name: 'Only at the gateway', detail: 'it checks the token, not who owns order 1002', tone: 'rose' },
      { id: 'main', name: 'Only the main path', detail: 'exports, downloads, search, WebSockets, GraphQL fields', tone: 'rose' },
      { id: 'cached', name: 'Roles cached in a token', detail: 'removing admin waits for the token to expire', tone: 'rose' },
    ],
    caption: 'Every path to the data needs the same check.',
  },
})

export const secTestingAccess: TechnicalTopic = {
  kind: 'technical',
  id: 'testing-access',
  title: 'Testing Access',
  summary: 'Four questions per endpoint, and a test for whoever should be refused.',
  steps: [
    {
      id: 'four-questions',
      heading: 'Four questions',
      explanation:
        'Ask four questions of every endpoint: must the caller be logged in? Is this **role** allowed to use this function? Is this **caller** allowed to touch this record? Which **fields** may they read and change?',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'refusal-tests',
      heading: 'Test it, because scanners won’t',
      explanation:
        'Write a test for the person who should be refused, one for each kind of record. Alice asks for Bob’s order and gets “not found”.\n\nPlaywright fits here too: log in as Alice, open Bob’s URL, and expect a “not found” page.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Test
void cannotReadAnotherCustomersOrder() throws Exception {
    mvc.perform(get("/orders/{id}", bobsOrderId)
            .with(jwt().jwt(token -> token.subject("alice"))))
        .andExpect(status().isNotFound());
}`,
      },
    },
    {
      id: 'access-traps',
      heading: 'Four traps',
      explanation:
        'Hiding the button leaves the API answering. The gateway can check the token, but it doesn’t know who owns order 1002. Exports, file downloads, search results, WebSocket messages and GraphQL fields need the same check as the main path.\n\nAnd roles cached in a token: removing someone’s admin role takes effect only when the token expires.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-testing-access-q1',
      prompt: 'Which of the four endpoint questions do people forget most?',
      options: [
        'Must the caller be logged in?',
        'Is this caller allowed to touch this record?',
        'Is the response JSON?',
        'Is the endpoint documented?',
      ],
      answer: 'Is this caller allowed to touch this record?',
      explanation: 'It’s the top risk and the one people forget.',
      stepId: 'four-questions',
    },
    {
      id: 'sec-testing-access-q2',
      prompt: 'What should an access test check?',
      options: [
        'That Alice can read her own order',
        'That the endpoint responds in under 100 ms',
        'That Alice asking for Bob’s order gets “not found”',
        'That the JSON is well formed',
      ],
      answer: 'That Alice asking for Bob’s order gets “not found”',
      explanation: 'Write a test for the person who should be refused, for each kind of record.',
      stepId: 'refusal-tests',
    },
    {
      id: 'sec-testing-access-q3',
      prompt: 'The gateway checks every token. Is access control done?',
      options: [
        'Yes',
        'Only for GET',
        'No: the gateway doesn’t know who owns order 1002',
        'Yes, if it uses mTLS',
      ],
      answer: 'No: the gateway doesn’t know who owns order 1002',
      explanation: 'The service checks ownership.',
      stepId: 'access-traps',
    },
    {
      id: 'sec-testing-access-q4',
      prompt: 'The orders page checks ownership. Which other path is most likely to be missed?',
      options: ['The CSV export of orders', 'The login page', 'The health check', 'The favicon'],
      answer: 'The CSV export of orders',
      explanation: 'Exports, downloads, search, WebSockets and GraphQL fields need the same check.',
      stepId: 'access-traps',
    },
    {
      id: 'sec-testing-access-q5',
      prompt: 'You remove a user’s admin role, but they can still act as admin for a while. Why?',
      options: [
        'The database is slow',
        'The role is cached in their token until it expires',
        'Spring caches roles forever',
        'The browser cached the page',
      ],
      answer: 'The role is cached in their token until it expires',
      explanation: 'Short token lifetimes keep that window small.',
      stepId: 'access-traps',
    },
  ],
}
