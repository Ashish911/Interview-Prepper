import type { TechnicalTopic } from '../../../catalogue/types'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 6 (access control: reading someone else's data, IDOR)
 * and its practice questions Q26 and Q27 (ADR-0001). Nothing here may
 * contradict it; new facts go back into the masterclass.
 */

const compare = compareVisual({
  'random-ids-aren-t-the-fix': {
    title: 'What fixes an IDOR?',
    sides: [
      { name: 'Random UUIDs', holds: 'UUID', tone: 'orange' },
      { name: 'Owner in query', holds: 'WHERE', tone: 'green' },
    ],
    rows: [
      { id: 'guess', label: 'Harder to guess', values: ['Yes', 'Doesn’t need to be'] },
      { id: 'leak', label: 'Leaked ID still works', values: ['Yes', 'No'], win: 1 },
      { id: 'links', label: 'Leaks through', values: ['Links, logs, emails', 'Nothing to leak'], win: 1 },
      { id: 'fix', label: 'Is the fix', values: ['No', 'Yes'], win: 1 },
    ],
    caption: 'Random IDs make guessing harder. The ownership check is the fix.',
  },
})

export const secSomeoneElsesData: TechnicalTopic = {
  kind: 'technical',
  id: 'someone-elses-data',
  title: 'Reading Someone Else’s Data',
  summary: 'IDOR: logged in, but never asked whether the record is yours.',
  steps: [
    {
      id: 'change-the-number',
      heading: 'Change the number in the URL',
      explanation:
        'Broken access control is first on both OWASP lists, and the bug scanners find least, because only you know who should see what.\n\nThis endpoint checks that you are logged in. It never checks that the order is yours, so changing the number reads anyone’s order. That is an **insecure direct object reference** (IDOR), or broken object level authorisation.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `// UNSAFE: change the number in the URL and read anyone's order
@GetMapping("/orders/{id}")
OrderView get(@PathVariable long id) {
    return OrderView.from(orders.findById(id).orElseThrow(NotFound::new));
}`,
      },
    },
    {
      id: 'owner-in-the-query',
      heading: 'Put the owner in the query',
      explanation:
        'Make ownership part of the query, so an order that isn’t yours is **never loaded**.\n\nReturning `404` instead of `403` also avoids confirming that the order exists.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `// SAFE: an order that isn't yours is never loaded
@GetMapping("/orders/{id}")
OrderView get(@PathVariable long id, @AuthenticationPrincipal Jwt user) {
    return orders.findByIdAndCustomerId(id, user.getSubject())
        .map(OrderView::from)
        .orElseThrow(NotFound::new);
}`,
      },
    },
    {
      id: 'random-ids-aren-t-the-fix',
      heading: 'Random IDs aren’t the fix',
      explanation:
        'UUIDs make guessing harder, but they leak through links, logs and emails. Once someone has the ID, it works.\n\nThe ownership check is the fix.',
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'sec-someone-elses-data-q1',
      prompt: 'What is an IDOR?',
      options: [
        'Changing an ID in a request gives you someone else’s record, because the server checks login but not ownership',
        'A database index that’s out of date',
        'An ID that’s too short',
        'A missing CSRF token',
      ],
      answer: 'Changing an ID in a request gives you someone else’s record, because the server checks login but not ownership',
      explanation: 'Fix it by including the owner in the query.',
      stepId: 'change-the-number',
    },
    {
      id: 'sec-someone-elses-data-q2',
      prompt: 'We switched to UUIDs. Is the IDOR fixed?',
      options: [
        'Yes, they can’t be guessed',
        'No: IDs still leak through links and logs, so you still need the ownership check',
        'Yes, if they’re version 4',
        'Only for admins',
      ],
      answer: 'No: IDs still leak through links and logs, so you still need the ownership check',
      explanation: 'Harder to guess isn’t the same as protected.',
      stepId: 'random-ids-aren-t-the-fix',
    },
    {
      id: 'sec-someone-elses-data-q3',
      prompt: 'Why return 404 rather than 403 for someone else’s order?',
      options: [
        'It’s faster',
        'It avoids confirming that the order exists',
        '403 is deprecated',
        'Browsers cache 404s',
      ],
      answer: 'It avoids confirming that the order exists',
      explanation: 'As far as this caller is concerned, it doesn’t.',
      stepId: 'owner-in-the-query',
    },
    {
      id: 'sec-someone-elses-data-q4',
      prompt: 'Where should the ownership check live?',
      options: [
        'In the React component',
        'In the query itself, with the customer from the verified token',
        'In a comment for reviewers',
        'At the CDN',
      ],
      answer: 'In the query itself, with the customer from the verified token',
      explanation: '`findByIdAndCustomerId(id, user.getSubject())`: an order that isn’t yours is never loaded.',
      stepId: 'owner-in-the-query',
    },
    {
      id: 'sec-someone-elses-data-q5',
      prompt: 'Why do scanners find broken access control least?',
      options: [
        'It’s rare',
        'Only you know who should be allowed to see what',
        'It only happens in GraphQL',
        'Scanners don’t log in',
      ],
      answer: 'Only you know who should be allowed to see what',
      explanation: 'The rule lives in your business, not in the code’s shape.',
      stepId: 'change-the-number',
    },
  ],
}
