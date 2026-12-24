import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual, type FlowFrame, type FlowNode } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/System Design/Testing/System Design Masterclass 16 —
 * Testing.md, section "Contract and end-to-end tests" (ADR-0001). Nothing here
 * may contradict it; new facts go back into it.
 */

const consumer: FlowNode = { id: 'consumer', name: 'Orders CI', sub: 'consumer', tone: 'violet' }
const broker = (holds: string): FlowNode => ({ id: 'broker', name: 'Pact Broker', holds, tone: 'orange' })
const provider: FlowNode = { id: 'provider', name: 'Payments CI', sub: 'provider', tone: 'blue' }
const deploy: FlowNode = { id: 'deploy', name: 'Deploy', tone: 'green' }

const frames: Record<string, FlowFrame> = {
  pact: {
    title: 'Consumer-driven contract',
    nodes: [consumer, broker('pact'), provider],
    arrows: [
      { from: 'consumer', to: 'consumer', label: 'tests write contract' },
      { from: 'consumer', to: 'broker', label: 'publish contract' },
      { from: 'broker', to: 'provider', label: 'verify on real code' },
      { from: 'provider', to: 'broker', label: 'result', tone: 'green' },
    ],
    caption: 'The consumer says what it relies on; the provider proves it in its own CI.',
  },
  'can-i-deploy': {
    title: 'can-i-deploy',
    nodes: [consumer, broker('ok'), provider, deploy],
    arrows: [
      { from: 'provider', to: 'broker', label: 'can-i-deploy v42?' },
      { from: 'broker', to: 'provider', label: 'compatible', tone: 'green' },
      { from: 'provider', to: 'deploy', label: 'ship', tone: 'green' },
    ],
    caption: 'Before either side deploys, the broker checks the live versions are compatible.',
  },
}

const flow = cacheFlowVisual(frames)

const compare = compareVisual({
  why: {
    title: 'Why contracts',
    sides: [{ name: 'Full E2E env', holds: 'all', tone: 'rose' }, { name: 'Contracts', holds: 'pair', tone: 'green' }],
    rows: [
      { id: 'speed', label: 'Speed', values: ['Slow', 'Fast'], win: 1 },
      { id: 'flaky', label: 'Reliability', values: ['Flaky', 'Deterministic'], win: 1 },
      { id: 'blocks', label: 'Blocks others', values: ['Everyone', 'Nobody'], win: 1 },
      { id: 'keep', label: 'Keep for', values: ['A few key journeys', 'Every service pair'] },
    ],
    caption: 'Contract tests check each service against the agreed API on its own.',
  },
})

const board = boardVisual({
  e2e: {
    title: 'End-to-end tests',
    items: [
      { id: 'tools', name: 'Playwright, Cypress', detail: 'REST Assured, k6 for API journeys', tone: 'blue' },
      { id: 'paths', name: 'Critical paths only', detail: 'Sign-up, login, search, checkout', tone: 'green' },
      { id: 'selectors', name: 'Stable selectors', detail: 'data-testid, accessible roles', tone: 'violet' },
      { id: 'wait', name: 'Auto-wait', detail: 'Never sleep', tone: 'violet' },
      { id: 'flaky', name: 'Flaky test?', detail: 'Quarantine it quickly', mark: 'ISOLATE', tone: 'rose', markTone: 'rose' },
    ],
    caption: 'Run them against production-like staging after deploy.',
  },
  other: {
    title: 'Other useful kinds',
    items: [
      { id: 'snapshot', name: 'Snapshot / approval', detail: 'Large outputs, API responses', tone: 'blue' },
      { id: 'sast', name: 'SAST', detail: 'Semgrep, CodeQL', tone: 'rose' },
      { id: 'deps', name: 'Dependency scanning', detail: 'Dependabot, Snyk', tone: 'rose' },
      { id: 'dast', name: 'DAST, image scans', detail: 'OWASP ZAP, Trivy', tone: 'orange' },
      { id: 'migrations', name: 'Migration tests', detail: 'On production-shaped data', tone: 'green' },
    ],
    caption: 'Security and migration checks belong in CI too.',
  },
})

export const contractAndE2eTests: TechnicalTopic = {
  kind: 'technical',
  id: 'contract-and-e2e-tests',
  title: 'Contract and End-to-End Tests',
  summary: 'Consumer-driven contracts with Pact, a few resilient E2E journeys, and security, snapshot and migration tests.',
  steps: [
    {
      id: 'why',
      heading: 'Why contracts',
      explanation:
        'In a microservice system, full end-to-end environments are slow and flaky, and they block everyone. **Contract tests** give most of the same confidence by checking each service against the agreed API on its own. Keep end-to-end tests for a handful of business-critical journeys.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'pact',
      heading: 'Consumer-driven contracts (Pact)',
      explanation:
        '1 The consumer (Orders) writes tests describing the requests it makes and the responses it relies on; these produce a **contract file**. 2 The contract is published to a broker (Pact Broker or PactFlow). 3 The provider (Payments) runs the contract against its real code in its own CI.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'can-i-deploy',
      heading: 'can-i-deploy',
      explanation:
        '4 Before deploying either side, `can-i-deploy` checks that the versions about to go live are compatible.\n\nThe provider learns exactly which fields consumers use, so it can change everything else freely. **Spring Cloud Contract** is a provider-driven alternative. For events, use **schema-registry compatibility checks** or Pact message contracts.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'e2e',
      heading: 'End-to-end tests',
      explanation:
        '**Playwright** (or Cypress) for web UIs; REST Assured, Postman/Newman or k6 for API journeys. Cover only the critical paths: sign-up, login, search, checkout, payment.\n\nMake them resilient: stable selectors (`data-testid`, accessible roles), auto-waiting rather than `sleep`, isolated test accounts and data. Run them against a production-like staging environment after deploy, and **quarantine flaky tests quickly**.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'other',
      heading: 'Other useful kinds',
      explanation:
        '**Snapshot / approval tests** for large outputs like generated documents or API responses. **Security tests** in CI: SAST (Semgrep, CodeQL), dependency scanning (Dependabot, Snyk), DAST (OWASP ZAP), container image scanning (Trivy). **Migration tests**: run database migrations against a copy of production-shaped data.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'ct-why',
      prompt: 'Why prefer contract tests over a big shared E2E environment for microservices?',
      options: [
        'They replace unit tests',
        'Contract tests cover the UI',
        'Each service is checked against the agreed API on its own, without a slow, flaky shared environment',
        'They need no CI',
      ],
      answer: 'Each service is checked against the agreed API on its own, without a slow, flaky shared environment',
      explanation: 'E2E stays for a few business-critical journeys.',
      stepId: 'why',
    },
    {
      id: 'ct-who-writes',
      prompt: 'In consumer-driven contract testing, who writes the contract?',
      options: ['The consumer, from the requests it makes and responses it relies on', 'A QA team', 'The provider', 'The API gateway'],
      answer: 'The consumer, from the requests it makes and responses it relies on',
      explanation: 'The provider then verifies it against its real code.',
      stepId: 'pact',
    },
    {
      id: 'ct-can-i-deploy',
      prompt: 'What does can-i-deploy check?',
      options: [
        'That load tests pass',
        'That the versions about to go live are compatible',
        'That the build compiles',
        'That the team approved the PR',
      ],
      answer: 'That the versions about to go live are compatible',
      explanation: 'It runs before either side deploys.',
      stepId: 'can-i-deploy',
    },
    {
      id: 'ct-provider-benefit',
      prompt: 'What does a provider gain from consumer contracts?',
      options: [
        'It knows exactly which fields consumers use, so it can change everything else freely',
        'It no longer needs tests',
        'It controls the consumers’ code',
        'It can break any field',
      ],
      answer: 'It knows exactly which fields consumers use, so it can change everything else freely',
      explanation: 'Unused fields can be changed or removed safely.',
      stepId: 'can-i-deploy',
    },
    {
      id: 'ct-events',
      prompt: 'How do you contract-test events rather than HTTP?',
      options: ['You can’t', 'Schema-registry compatibility checks or Pact message contracts', 'Load tests', 'Playwright'],
      answer: 'Schema-registry compatibility checks or Pact message contracts',
      explanation: 'Both catch breaking changes to the event shape.',
      stepId: 'can-i-deploy',
    },
    {
      id: 'ct-e2e',
      prompt: 'An E2E suite takes 90 minutes and fails randomly. Which change helps most?',
      options: [
        'Add E2E tests for every feature',
        'Run it less often and ignore failures',
        'Add more sleeps',
        'Cut it to critical journeys, use stable selectors and auto-waiting, and quarantine flaky tests',
      ],
      answer: 'Cut it to critical journeys, use stable selectors and auto-waiting, and quarantine flaky tests',
      explanation: 'Push the rest of the coverage down to contract and integration tests.',
      stepId: 'e2e',
    },
    {
      id: 'ct-sast',
      prompt: 'Which is a SAST tool?',
      options: ['Semgrep', 'k6', 'OWASP ZAP', 'Playwright'],
      answer: 'Semgrep',
      explanation: 'CodeQL too; ZAP is DAST.',
      stepId: 'other',
    },
  ],
}
