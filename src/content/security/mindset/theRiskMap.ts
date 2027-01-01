import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 2 (the risk map: the OWASP Top 10 2025, the OWASP API
 * Security Top 10 2023, and the words you'll meet) and its practice questions
 * Q5 and Q6 (ADR-0001). Nothing here may contradict it; new facts go back
 * into the masterclass.
 */

const board = boardVisual({
  'owasp-top-10': {
    title: 'OWASP Top 10, 2025: the top five',
    items: [
      { id: 'a01', name: 'Broken Access Control', detail: 'data or actions that aren’t yours; now includes SSRF', tone: 'blue', holds: '01' },
      { id: 'a02', name: 'Security Misconfiguration', detail: 'unsafe defaults, open buckets, debug pages', tone: 'violet', holds: '02' },
      { id: 'a03', name: 'Supply Chain Failures', detail: 'a dependency, build tool or pipeline', tone: 'orange', holds: '03' },
      { id: 'a04', name: 'Cryptographic Failures', detail: 'weak encryption, exposed secrets', tone: 'green', holds: '04' },
      { id: 'a05', name: 'Injection', detail: 'input run as code; includes XSS', tone: 'rose', holds: '05' },
    ],
    caption: 'Then insecure design, authentication, integrity, logging and alerting, and exceptional conditions.',
  },
  'what-changed': {
    title: 'What changed since 2021',
    items: [
      { id: 'misconfig', name: 'Misconfiguration', detail: 'rose from fifth to second', mark: '5 → 2', tone: 'violet' },
      { id: 'supply', name: 'Supply chain', detail: 'grew out of “vulnerable components”', mark: 'WIDER', tone: 'orange' },
      { id: 'a10', name: 'Exceptional conditions', detail: 'errors that leak details or fail open', mark: 'NEW', tone: 'blue' },
      { id: 'ssrf', name: 'SSRF', detail: 'moved into Broken Access Control', mark: 'IN A01', tone: 'green' },
    ],
    caption: 'Learn the 2025 list, not the older 2021 one.',
  },
  'api-top-10': {
    title: 'OWASP API Top 10, 2023: five to know',
    items: [
      { id: 'api1', name: 'Object level authz', detail: 'GET /orders/1002 returns someone else’s order', tone: 'blue', holds: '1' },
      { id: 'api3', name: 'Property level authz', detail: 'the response has passwordHash, or the request sets role', tone: 'violet', holds: '3' },
      { id: 'api4', name: 'Resource consumption', detail: '?limit=1000000', tone: 'orange', holds: '4' },
      { id: 'api5', name: 'Function level authz', detail: 'a normal user calls /admin/refunds', tone: 'rose', holds: '5' },
      { id: 'api7', name: 'SSRF', detail: '“import from URL” fetches an internal address', tone: 'green', holds: '7' },
    ],
    caption: 'API bugs are mostly about permissions and limits.',
  },
  'words-you-ll-meet': {
    title: 'Words you’ll meet',
    items: [
      { id: 'cwe', name: 'CWE', detail: 'a type of weakness: CWE-89 is SQL injection', tone: 'paper' },
      { id: 'cve', name: 'CVE', detail: 'one bug in one product: CVE-2021-44228 is Log4Shell', tone: 'paper' },
      { id: 'cvss', name: 'CVSS', detail: 'how bad it could be, 0 to 10, not how likely', tone: 'violet' },
      { id: 'epss', name: 'EPSS', detail: 'how likely it is to be exploited soon', tone: 'blue' },
      { id: 'kev', name: 'CISA KEV', detail: 'bugs already being exploited: fix these first', mark: 'FIRST', tone: 'rose' },
    ],
    caption: 'Severity isn’t the same as risk to you.',
  },
})

export const secTheRiskMap: TechnicalTopic = {
  kind: 'technical',
  id: 'the-risk-map',
  title: 'The Risk Map',
  summary: 'The two OWASP lists, and the words for bugs and their scores.',
  steps: [
    {
      id: 'owasp-top-10',
      heading: 'The OWASP Top 10',
      explanation:
        'OWASP, a non-profit that studies software security, keeps a list of the most serious web application risks. Interviewers often ask about it by name.\n\nIn the **2025 edition**, **broken access control** is number one. It tops the API list too.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'what-changed',
      heading: 'What changed since 2021',
      explanation:
        'Misconfiguration rose from fifth to second. Supply chain grew out of the old “vulnerable components” entry. **Mishandling of exceptional conditions** is new at A10, and server-side request forgery moved into A01.',
      callout: { kind: 'watch-out', text: 'The Top 10 is an awareness list, not a checklist that proves you’re secure. For requirements to test against, use OWASP ASVS.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'api-top-10',
      heading: 'The API list',
      explanation:
        'An API like the shop’s orders API needs a second list, the **OWASP API Security Top 10** (2023). Its first entry, broken object level authorisation, is reading someone else’s order by changing the number in the URL.\n\nMost of the list is about permissions and limits.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'words-you-ll-meet',
      heading: 'CVE, CVSS and KEV',
      explanation:
        'A **CWE** is a kind of weakness, a **CVE** one specific bug. **CVSS** scores how severe a bug could be, from 0 to 10, not how likely it is to hit you.\n\n**EPSS** estimates how likely it is to be exploited soon, and **CISA KEV** lists bugs already being exploited. Fix KEV items first.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-the-risk-map-q1',
      prompt: 'What is number one on the OWASP Top 10, 2025 edition?',
      options: ['Injection', 'Broken access control', 'Cryptographic failures', 'Security misconfiguration'],
      answer: 'Broken access control',
      explanation: 'It’s first on both OWASP lists. The new entries in 2025 are supply chain failures and mishandling of exceptional conditions.',
      stepId: 'owasp-top-10',
    },
    {
      id: 'sec-the-risk-map-q2',
      prompt: 'A bug has a CVSS score of 9.8. Do you fix it first?',
      options: [
        'Yes, always fix the highest score first',
        'No, scores under 10 can wait',
        'Not automatically: check whether it’s exploited, exposed, and whether you use the code',
        'Only if a customer reports it',
      ],
      answer: 'Not automatically: check whether it’s exploited, exposed, and whether you use the code',
      explanation: 'CVSS measures how severe it could be. An exploited 7.5 on the internet beats an unreachable 9.8.',
      stepId: 'words-you-ll-meet',
    },
    {
      id: 'sec-the-risk-map-q3',
      prompt: '`GET /orders/1002` returns another customer’s order. Which API risk is it?',
      options: ['Broken object level authorisation', 'Unrestricted resource consumption', 'Server-side request forgery', 'Security misconfiguration'],
      answer: 'Broken object level authorisation',
      explanation: 'API1: the server never checked that the order is yours.',
      stepId: 'api-top-10',
    },
    {
      id: 'sec-the-risk-map-q4',
      prompt: 'Which list tells you which bugs are already being exploited?',
      options: ['CWE', 'CVSS', 'CISA KEV', 'The OWASP Top 10'],
      answer: 'CISA KEV',
      explanation: 'KEV lists known exploited vulnerabilities. Fix those first.',
      stepId: 'words-you-ll-meet',
    },
    {
      id: 'sec-the-risk-map-q5',
      prompt: 'Your team says “we cover the OWASP Top 10, so we’re secure”. What’s the better tool for that claim?',
      options: ['A bigger firewall', 'OWASP ASVS, a list of requirements to test against', 'A CVSS calculator', 'A longer Top 10'],
      answer: 'OWASP ASVS, a list of requirements to test against',
      explanation: 'The Top 10 is an awareness list. The Application Security Verification Standard is for testing against.',
      stepId: 'what-changed',
    },
    {
      id: 'sec-the-risk-map-q6',
      prompt: 'Which entry is new in the 2025 OWASP Top 10?',
      options: ['Injection', 'Broken access control', 'Mishandling of exceptional conditions', 'Cryptographic failures'],
      answer: 'Mishandling of exceptional conditions',
      explanation: 'A10 covers errors that leak details or fail open.',
      stepId: 'what-changed',
    },
  ],
}
