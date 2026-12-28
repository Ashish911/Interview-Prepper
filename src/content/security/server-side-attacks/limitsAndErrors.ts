import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 8 (using up your resources, errors that leak or fail
 * open, and two more to know) and its practice questions Q40 and Q41
 * (ADR-0001). Nothing here may contradict it; new facts go back into the
 * masterclass.
 */

const board = boardVisual({
  'using-up-your-resources': {
    title: 'Limits to set',
    items: [
      { id: 'size', name: 'Request size', detail: 'reject JSON bodies over 1 MB', tone: 'blue', holds: '1MB' },
      { id: 'page', name: 'Page size', detail: 'cap at 100, whatever the client asks', tone: 'violet', holds: '100' },
      { id: 'time', name: 'Time', detail: 'timeouts on every database and HTTP call', tone: 'orange', holds: 's' },
      { id: 'rate', name: 'Rate', detail: 'by user, key and IP; stricter on login, reset, search', tone: 'green', holds: '/s' },
      { id: 'money', name: 'Money', detail: 'billing alerts and maximum scaling limits', tone: 'rose', holds: '$' },
    ],
    caption: 'Also GraphQL depth and cost. Large floods need a CDN or AWS Shield upstream.',
  },
  'two-more-to-know': {
    title: 'Two more to know',
    items: [
      { id: 'cache', name: 'Caching private data', detail: 'a CDN caches /account: the next visitor sees it', mark: 'no-store', tone: 'rose' },
      { id: 'partner', name: 'Trusting partner APIs', detail: 'validate, time out and escape, as for a user', mark: 'CHECK', tone: 'orange' },
    ],
    caption: 'Send Cache-Control: private, no-store on personal responses.',
  },
})

export const secLimitsAndErrors: TechnicalTopic = {
  kind: 'technical',
  id: 'limits-and-errors',
  title: 'Limits and Errors',
  summary: 'Resources an attacker can use up, and errors that leak or carry on.',
  steps: [
    {
      id: 'using-up-your-resources',
      heading: 'Using up your resources',
      explanation:
        'Cap request size, page size, time and rate, and be stricter on login, reset and search. Set billing alerts and maximum scaling limits.\n\n`?limit=1000000` is on the OWASP API list as unrestricted resource consumption.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'one-regular-expression',
      heading: 'One regular expression',
      explanation:
        'Nested repeats such as `(a+)+$` can take exponential time on a crafted string, and Node runs your JavaScript on one thread. One request can freeze the whole process.\n\nLimit the input length, simplify the pattern, or use a linear-time engine such as RE2.',
    },
    {
      id: 'errors-that-leak',
      heading: 'Errors that leak',
      explanation:
        'Return a short message and a reference number. Keep the stack trace, SQL and server details in your logs.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@ExceptionHandler(Exception.class)
ProblemDetail unexpected(Exception e) {
    String ref = UUID.randomUUID().toString();
    log.error("Unexpected error ref={}", ref, e);
    return ProblemDetail.forStatusAndDetail(
        HttpStatus.INTERNAL_SERVER_ERROR, "Something went wrong. Reference: " + ref);
}`,
      },
    },
    {
      id: 'errors-that-fail-open',
      heading: 'Errors that fail open',
      explanation:
        'Look for `catch` blocks that carry on. If the fraud check throws an exception and the code continues to “approved”, an attacker only has to **make it fail**.\n\nThe operation must be refused, not continued.',
      callout: { kind: 'key-idea', text: 'Fail closed. This is new in the OWASP Top 10 as A10, mishandling of exceptional conditions.' },
    },
    {
      id: 'two-more-to-know',
      heading: 'Two more to know',
      explanation:
        'If a CDN caches `/account`, the next visitor may see someone else’s page: send `Cache-Control: private, no-store` on personal responses.\n\nAnd treat partner APIs like users: validate their responses, set timeouts and escape their text.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-limits-and-errors-q1',
      prompt: 'What should an API return when something unexpected fails?',
      options: [
        'The full stack trace, to help debugging',
        'A generic message and a reference number; the details stay in the logs',
        'A 200 with an empty body',
        'The SQL that failed',
      ],
      answer: 'A generic message and a reference number; the details stay in the logs',
      explanation: 'And the operation must be refused, not continued.',
      stepId: 'errors-that-leak',
    },
    {
      id: 'sec-limits-and-errors-q2',
      prompt: 'How can one regular expression take down a Node service?',
      options: [
        'Regular expressions use too much disk',
        'Nested repeats can take exponential time on a crafted string, and Node runs your JavaScript on one thread',
        'They leak memory',
        'They can’t be compiled',
      ],
      answer: 'Nested repeats can take exponential time on a crafted string, and Node runs your JavaScript on one thread',
      explanation: 'Limit input length, simplify the pattern, or use a linear-time engine such as RE2.',
      stepId: 'one-regular-expression',
    },
    {
      id: 'sec-limits-and-errors-q3',
      prompt: 'The fraud check throws, and the catch block lets the order through as approved. What’s the problem?',
      options: [
        'Nothing, the customer is happy',
        'It fails open: an attacker only has to make the check fail',
        'The log is too long',
        'It should retry forever',
      ],
      answer: 'It fails open: an attacker only has to make the check fail',
      explanation: 'An error must mean “no”.',
      stepId: 'errors-that-fail-open',
    },
    {
      id: 'sec-limits-and-errors-q4',
      prompt: 'A client asks for `?limit=1000000`. What should the API do?',
      options: [
        'Return a million rows',
        'Reject all paging',
        'Cap the page size, for example at 100',
        'Return the first million in a file',
      ],
      answer: 'Cap the page size, for example at 100',
      explanation: 'Whatever the client asks for.',
      stepId: 'using-up-your-resources',
    },
    {
      id: 'sec-limits-and-errors-q5',
      prompt: 'Visitors see other people’s account pages after a CDN change. What was missing?',
      options: [
        'Cache-Control: private, no-store on personal responses',
        'A bigger CDN',
        'HTTPS',
        'A CSP',
      ],
      answer: 'Cache-Control: private, no-store on personal responses',
      explanation: 'The CDN cached /account and served it to the next visitor.',
      stepId: 'two-more-to-know',
    },
  ],
}
