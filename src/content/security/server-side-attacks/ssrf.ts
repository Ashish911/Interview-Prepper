import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 8 (server-side and API attacks: server-side request
 * forgery) and its practice question Q36 (ADR-0001). Nothing here may
 * contradict it; new facts go back into the masterclass.
 */

const flow = cacheFlowVisual({
  'a-borrowed-server': {
    title: 'How SSRF works',
    nodes: [
      { id: 'attacker', name: 'Attacker', sub: 'public site only', tone: 'rose' },
      { id: 'shop', name: 'Shop server', sub: 'fetches the URL', tone: 'blue' },
      { id: 'partner', name: 'Partner photos', tone: 'green' },
      { id: 'metadata', name: 'Cloud metadata', sub: 'cloud credentials', tone: 'orange' },
      { id: 'internal', name: 'Internal services', sub: 'admin pages, databases', tone: 'violet' },
    ],
    arrows: [
      { from: 'attacker', to: 'shop', label: 'sends a URL' },
      { from: 'shop', to: 'partner', label: 'what you intended' },
      { from: 'shop', to: 'metadata', label: 'what the attacker wants', tone: 'rose' },
      { from: 'shop', to: 'internal', label: 'what the attacker wants', tone: 'rose' },
    ],
    caption: 'The request now comes from your server, which is trusted inside your network.',
  },
})

const board = boardVisual({
  'three-defences': {
    title: 'Three places to stop it',
    items: [
      { id: 'hosts', name: 'Allow only known hosts', detail: 'and refuse redirects', tone: 'blue', holds: '1' },
      { id: 'imds', name: 'Require IMDSv2', detail: 'on AWS, so metadata won’t hand out credentials', tone: 'orange', holds: '2' },
      { id: 'egress', name: 'Block outgoing traffic', detail: 'that you don’t need, at the network level', tone: 'violet', holds: '3' },
    ],
    caption: 'Webhooks, PDF generators, link previews and image resizers carry the same risk.',
  },
})

export const secSsrf: TechnicalTopic = {
  kind: 'technical',
  id: 'server-side-request-forgery',
  title: 'Server-Side Request Forgery',
  summary: 'Your server fetches the address an attacker chose, from inside your network.',
  steps: [
    {
      id: 'a-borrowed-server',
      heading: 'A borrowed server',
      explanation:
        'The shop lets sellers import a product photo from a URL. An attacker gives it an internal address instead.\n\nThe request now comes from your server, which is trusted inside your network. In the cloud, the **metadata address can hand out the server’s credentials**.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'allow-known-hosts',
      heading: 'Allow only known hosts',
      explanation:
        'The best defence is an allowlist of hosts, with `https:` only, and **refusing redirects**, so an allowed host can’t bounce you somewhere else.\n\nIf users may enter any address: resolve the name, reject private and link-local ranges, and connect to the exact address you checked. Otherwise the name can point somewhere new a moment later.',
      illustration: {
        kind: 'code',
        language: 'typescript',
        source: `const ALLOWED_HOSTS = new Set(["images.partner.example"]);

export async function importImage(input: string) {
  const url = new URL(input);
  if (url.protocol !== "https:" || !ALLOWED_HOSTS.has(url.hostname)) {
    throw new Error("That image host isn't supported");
  }
  return fetch(url, { redirect: "error", signal: AbortSignal.timeout(5000) });
}`,
      },
    },
    {
      id: 'three-defences',
      heading: 'Three places to stop it',
      explanation:
        'In code, allow only known hosts. On AWS, require **IMDSv2**. And always block outgoing traffic you don’t need at the network level.\n\nAny feature that fetches a URL has the same risk.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-server-side-request-forgery-q1',
      prompt: 'What is SSRF, and why is it worse in the cloud?',
      options: [
        'A browser attack; it isn’t worse in the cloud',
        'Your server requests an address the attacker chose; in the cloud, the metadata address can hand out credentials',
        'A slow request that times out',
        'Forged session cookies',
      ],
      answer: 'Your server requests an address the attacker chose; in the cloud, the metadata address can hand out credentials',
      explanation: 'Allow only known hosts, refuse redirects, restrict outgoing traffic and require IMDSv2.',
      stepId: 'a-borrowed-server',
    },
    {
      id: 'sec-server-side-request-forgery-q2',
      prompt: 'Why `redirect: "error"` when fetching an allowed host?',
      options: [
        'Redirects are slow',
        'So an allowed host can’t bounce the request to an address you never checked',
        'fetch can’t follow redirects',
        'To save bandwidth',
      ],
      answer: 'So an allowed host can’t bounce the request to an address you never checked',
      explanation: 'Allow only known hosts, and refuse redirects.',
      stepId: 'allow-known-hosts',
    },
    {
      id: 'sec-server-side-request-forgery-q3',
      prompt: 'Users may enter any URL. Why connect to the exact address you checked?',
      options: [
        'It’s faster',
        'Otherwise the name can point somewhere new a moment later',
        'DNS is encrypted',
        'It avoids TLS',
      ],
      answer: 'Otherwise the name can point somewhere new a moment later',
      explanation: 'Resolve, reject private and link-local ranges, then connect to that address.',
      stepId: 'allow-known-hosts',
    },
    {
      id: 'sec-server-side-request-forgery-q4',
      prompt: 'Which feature carries the same risk as “import a photo from a URL”?',
      options: ['A link preview', 'A logout button', 'A password field', 'A static About page'],
      answer: 'A link preview',
      explanation: 'Webhooks, PDF generators, link previews and image resizers all fetch addresses.',
      stepId: 'three-defences',
    },
    {
      id: 'sec-server-side-request-forgery-q5',
      prompt: 'Which OWASP Top 10 2025 category does SSRF now sit in?',
      options: ['Injection', 'Broken access control', 'Cryptographic failures', 'Its own entry'],
      answer: 'Broken access control',
      explanation: 'SSRF moved into A01 in 2025.',
      stepId: 'a-borrowed-server',
    },
  ],
}
