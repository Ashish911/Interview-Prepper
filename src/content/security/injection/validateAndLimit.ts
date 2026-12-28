import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 3 (validate at the edge as well, limit the damage, and
 * its traps) and its practice question Q11 (ADR-0001). Nothing here may
 * contradict it; new facts go back into the masterclass.
 */

const stack = stackVisual({
  'limit-the-damage': {
    title: 'Who runs what',
    layers: [
      { id: 'migrate', name: 'Migrations user', note: 'creates and changes tables, separately', tone: 'violet' },
      { id: 'app', name: 'Orders API user', note: 'SELECT, INSERT, UPDATE on its own tables', tone: 'blue', focus: true },
      { id: 'data', name: 'Tables', note: 'orders, customers, products', tone: 'paper' },
    ],
    caption: 'A missed injection bug can’t drop tables or read the payroll schema.',
  },
})

const board = boardVisual({
  'injection-traps': {
    title: 'Three traps',
    items: [
      { id: 'escape', name: '“We escape the quotes”', detail: 'misses number fields, character sets, edge cases', mark: 'USE PARAMS', tone: 'rose' },
      { id: 'own', name: '“It’s from our database”', detail: 'stored data was input once: second-order injection', mark: 'STILL INPUT', tone: 'rose' },
      { id: 'waf', name: '“The firewall catches it”', detail: 'a useful extra layer, but it can be bypassed', mark: 'BUG REMAINS', tone: 'rose' },
    ],
    caption: 'Each of these leaves the bug in the code.',
  },
})

export const secValidateAndLimit: TechnicalTopic = {
  kind: 'technical',
  id: 'validate-and-limit',
  title: 'Validate and Limit',
  summary: 'Shrink what can be sent, limit what a missed bug can do.',
  steps: [
    {
      id: 'validate-at-the-edge',
      heading: 'Validate at the edge as well',
      explanation:
        'Validation doesn’t replace parameterised queries: a valid name like `O\'Brien` still contains a quote. It does **shrink what an attacker can send**.\n\nIn Spring, a record with constraints and `@Valid` refuses a bad request before your code sees it.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `public record CreateOrder(
    @NotNull UUID productId,
    @Min(1) @Max(100) int quantity,
    @Size(max = 500) String note) {}

@PostMapping("/orders")
OrderView create(@Valid @RequestBody CreateOrder body) { ... }`,
      },
    },
    {
      id: 'types-vanish',
      heading: 'TypeScript types vanish',
      explanation:
        'TypeScript types disappear at runtime, so `body as CreateOrder` checks nothing. The body is whatever was sent.\n\nAt the edge of a Node service, use a runtime schema library such as **Zod**, so the shape is checked while the code runs.',
      callout: { kind: 'watch-out', text: 'A cast is a promise to the compiler, not a check on the input.' },
    },
    {
      id: 'limit-the-damage',
      heading: 'Limit the damage',
      explanation:
        'The orders API’s database user should have only `SELECT`, `INSERT` and `UPDATE` on the tables it needs. Run migrations with a separate user.\n\nThen a missed injection bug can’t drop tables or read the payroll schema.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'injection-traps',
      heading: 'Three traps',
      explanation:
        'Escaping by hand misses number fields, character sets and edge cases. Stored data was input once, so using it unsafely later is **second-order injection**. And a web application firewall can be bypassed.\n\nUse parameters, every time.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-validate-and-limit-q1',
      prompt: 'What is second-order injection?',
      options: [
        'Injecting into two databases at once',
        'Harmful input stored safely, then used unsafely later, such as in a report’s SQL',
        'An injection found by a second scanner',
        'Injection through a second form field',
      ],
      answer: 'Harmful input stored safely, then used unsafely later, such as in a report’s SQL',
      explanation: 'Treat data from your own database as input too.',
      stepId: 'injection-traps',
    },
    {
      id: 'sec-validate-and-limit-q2',
      prompt: 'Why doesn’t validation replace parameterised queries?',
      options: [
        'Validation is too slow',
        'A valid value like O’Brien can still contain a quote',
        'Validation only works in Java',
        'It does replace them',
      ],
      answer: 'A valid value like O’Brien can still contain a quote',
      explanation: 'Validation shrinks what can be sent; parameters keep code and data apart.',
      stepId: 'validate-at-the-edge',
    },
    {
      id: 'sec-validate-and-limit-q3',
      prompt: 'A Node handler does `const order = req.body as CreateOrder`. What has been checked?',
      options: ['The whole shape', 'Only the types of numbers', 'Nothing at runtime', 'Everything but strings'],
      answer: 'Nothing at runtime',
      explanation: 'TypeScript types disappear at runtime. Use a schema library such as Zod.',
      stepId: 'types-vanish',
    },
    {
      id: 'sec-validate-and-limit-q4',
      prompt: 'Which database rights should the orders API’s user have?',
      options: [
        'Owner of the database',
        'Everything except DROP',
        'Only SELECT, INSERT and UPDATE on the tables it needs',
        'Read-only on everything',
      ],
      answer: 'Only SELECT, INSERT and UPDATE on the tables it needs',
      explanation: 'Migrations run with a separate user, so a missed bug can’t drop tables.',
      stepId: 'limit-the-damage',
    },
    {
      id: 'sec-validate-and-limit-q5',
      prompt: '“The web application firewall catches SQL injection, so the query is fine.” What’s wrong?',
      options: [
        'Firewalls don’t see SQL',
        'Nothing, that’s the fix',
        'Firewalls only work on GET',
        'A firewall can be bypassed: the bug is still in the code',
      ],
      answer: 'A firewall can be bypassed: the bug is still in the code',
      explanation: 'It’s a useful extra layer, never the fix.',
      stepId: 'injection-traps',
    },
  ],
}
