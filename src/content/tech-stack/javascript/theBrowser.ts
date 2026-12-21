import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { stackVisual } from '../../../visuals/Stack'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Tech Stack/JavaScript/JavaScript masterclass.md,
 * Part 10, with Questions from its interview bank, Q123–138 (ADR-0001).
 * Nothing here may contradict them; new facts go back into them.
 */

const stack = stackVisual({
  'event-phases': {
    title: 'An event’s journey',
    layers: [
      { id: 'target', name: 'Target: the button', note: 'The target phase', tone: 'orange', focus: true },
      { id: 'list', name: 'li, ul', note: 'Capture passes down; bubble passes up', tone: 'violet' },
      { id: 'body', name: 'body, html', tone: 'blue' },
      { id: 'window', name: 'window', note: 'Capture starts here; bubbling ends here', tone: 'paper' },
    ],
    caption: 'Capture runs from window down to the target, then the event bubbles back up. Listeners run in the bubble phase unless { capture: true }.',
  },
})

const board = boardVisual({
  storage: {
    title: 'Where data can live',
    items: [
      { id: 'cookies', name: 'Cookies', detail: '~4 KB; sent with every request to the domain', mark: 'SESSION', markTone: 'green', tone: 'green' },
      { id: 'local', name: 'localStorage', detail: '~5 MB, synchronous, until cleared', mark: 'PREFS', markTone: 'blue', tone: 'blue' },
      { id: 'session', name: 'sessionStorage', detail: '~5 MB, until the tab closes', mark: 'PER TAB', markTone: 'violet', tone: 'violet' },
      { id: 'idb', name: 'IndexedDB', detail: 'Large and async: offline data', mark: 'OFFLINE', markTone: 'orange', tone: 'orange' },
      { id: 'cache', name: 'Cache Storage', detail: 'Service worker response caches', mark: 'SW', markTone: 'paper', tone: 'paper' },
    ],
    caption: 'Anything JavaScript can read, an XSS attack can read. Session tokens belong in httpOnly cookies.',
  },
  threats: {
    title: 'Threat → defence',
    items: [
      { id: 'xss', name: 'XSS', detail: 'Escape output, no user HTML, a CSP', holds: 'XS', tone: 'rose' },
      { id: 'csrf', name: 'CSRF', detail: 'SameSite cookies, CSRF tokens, check Origin', holds: 'CS', tone: 'orange' },
      { id: 'click', name: 'Clickjacking', detail: 'frame-ancestors in the CSP', holds: 'CJ', tone: 'violet' },
      { id: 'cors', name: 'CORS errors', detail: 'Server sends Access-Control-Allow-Origin', holds: 'CO', tone: 'blue' },
    ],
    caption: 'CORS protects users, not your API: it stops a browser reading a cross-origin response.',
  },
})

const flow = cacheFlowVisual({
  'url-to-pixels': {
    title: 'Typing a URL',
    nodes: [
      { id: 'browser', name: 'Browser', tone: 'violet' },
      { id: 'dns', name: 'DNS', tone: 'paper' },
      { id: 'server', name: 'Server', sub: 'or CDN', tone: 'blue' },
      { id: 'render', name: 'Render', sub: 'DOM + CSSOM', tone: 'green' },
    ],
    arrows: [
      { from: 'browser', to: 'dns', label: 'resolve the host' },
      { from: 'browser', to: 'server', label: 'TLS, then HTTP request' },
      { from: 'server', to: 'browser', label: 'HTML response' },
      { from: 'browser', to: 'render', label: 'layout, paint, composite' },
    ],
    caption: 'DNS, a TCP + TLS (or QUIC) connection, the request, then parse, layout, paint and composite.',
  },
})

const timeline = timelineVisual({
  scripts: {
    title: 'async against defer',
    ends: ['parsing starts', 'parsing done'],
    events: [
      { id: 'start', at: 0.04, label: 'HTML parse', tone: 'blue' },
      { id: 'async', at: 0.38, label: 'async runs', detail: 'when downloaded', tone: 'orange' },
      { id: 'done', at: 0.72, label: 'parse done', tone: 'blue' },
      { id: 'defer', at: 0.86, label: 'defer runs', detail: 'in order', tone: 'green' },
    ],
    ranges: [{ id: 'download', from: 0.04, to: 0.38, label: 'both download', tone: 'violet' }],
    caption: 'Both download in parallel. async runs as soon as it arrives, in any order; defer waits for parsing. Modules defer by default.',
  },
})

export const theBrowser: TechnicalTopic = {
  kind: 'technical',
  id: 'the-browser',
  title: 'The Browser',
  summary: 'The DOM and events, storage, web security, from URL to pixels, caching and workers.',
  steps: [
    {
      id: 'dom',
      heading: 'The DOM and delegation',
      explanation:
        'The **DOM** is the browser’s tree of objects for the page, which JavaScript reads and changes. Set user data with `textContent`, never `innerHTML`.\n\n**Event delegation** puts one listener on a parent and finds the row with `e.target.closest(...)`: fewer listeners, and it works for rows added later.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `const list = document.querySelector('#orders');
const li = document.createElement('li');
li.textContent = order.name;   // never innerHTML for user data
list.append(li);

// Delegation: one listener for every current and future row
list.addEventListener('click', (e) => {
  const row = e.target.closest('li[data-id]');
  if (row) select(row.dataset.id);
});`,
      },
    },
    {
      id: 'event-phases',
      heading: 'Capture, target, bubble',
      explanation:
        'Events travel in three phases: **capture** (window down to the target), **target**, and **bubble** (back up). Listeners run in the bubble phase unless `{ capture: true }`.\n\n`preventDefault()` cancels the browser’s default action, such as submitting a form. `stopPropagation()` stops the event reaching other elements.',
      callout: { kind: 'key-idea', text: 'Remove listeners you no longer need, or pass `{ signal }` from an AbortController and abort it.' },
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'storage',
      heading: 'Storage',
      explanation:
        '**Cookies** go to the server with every request, which suits session ids marked `httpOnly`, `Secure` and `SameSite`. `localStorage` persists per origin, `sessionStorage` per tab, and **IndexedDB** holds large data asynchronously.',
      callout: { kind: 'watch-out', text: 'Never keep a session token in localStorage: any XSS can read it.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'threats',
      heading: 'Web security essentials',
      explanation:
        '**XSS** runs an attacker’s script in your page: frameworks escape output, so never inject user HTML (sanitise with DOMPurify if you must) and add a Content-Security-Policy. **CSRF** makes the browser send your cookies from another site: use `SameSite` cookies, tokens and `Origin` checks.\n\nA **CORS** error means the server didn’t allow your origin. The fix is on the server, including the OPTIONS preflight.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'url-to-pixels',
      heading: 'From URL to pixels',
      explanation:
        'DNS resolves the host and a TCP + TLS (or QUIC, for HTTP/3) connection opens. The browser sends the request and the server or CDN responds.\n\nHTML is parsed into the **DOM** and CSS into the **CSSOM**; together they make the render tree, then **layout**, **paint** and **composite**. JavaScript may then change the DOM, and the browser re-renders what changed.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'scripts',
      heading: 'async and defer',
      explanation:
        'A `<script>` without `async` or `defer` **blocks parsing**. `defer` scripts run in order after parsing; `async` scripts run as soon as they download, in any order. `type="module"` scripts defer by default.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'caching',
      heading: 'Caching, vitals and workers',
      explanation:
        'Give hashed assets `Cache-Control: max-age=31536000, immutable`, and HTML `no-cache` plus an `ETag`, so it revalidates with a 304. The **Core Web Vitals** are LCP (loading), INP (responsiveness) and CLS (layout stability).\n\n**Web Workers** run heavy computation off the main thread; **Service Workers** intercept network requests for offline support. `IntersectionObserver` drives lazy loading and infinite scroll.',
      illustration: {
        kind: 'code',
        language: 'http',
        source: `# Hashed asset: cache for a year, never revalidate
GET /assets/app.3f9a1c.js
Cache-Control: max-age=31536000, immutable

# HTML: always revalidate
GET /index.html
Cache-Control: no-cache
ETag: "v42"
# next time: If-None-Match: "v42"  ->  304 Not Modified`,
      },
    },
  ],
  questions: [
    {
      id: 'js-browser-delegation',
      prompt: 'What is event delegation?',
      options: ['One listener on a parent handles events from many children', 'Passing an event to a Web Worker', 'Calling stopPropagation on every child', 'Listening in the capture phase only'],
      answer: 'One listener on a parent handles events from many children',
      explanation: 'It needs fewer listeners and works for elements added later.',
      stepId: 'dom',
    },
    {
      id: 'js-browser-bubble',
      prompt: 'By default, in which phase do listeners run?',
      options: ['Bubble', 'Capture', 'Target only', 'Whichever phase was registered first'],
      answer: 'Bubble',
      explanation: 'Pass { capture: true } to run in the capture phase instead.',
      stepId: 'event-phases',
    },
    {
      id: 'js-browser-prevent',
      prompt: 'What does preventDefault() do?',
      options: ['Cancels the browser’s default action, such as a form submit', 'Stops the event reaching other elements', 'Removes the listener', 'Stops the page from rendering'],
      answer: 'Cancels the browser’s default action, such as a form submit',
      explanation: 'stopPropagation is the one that stops the event moving to other elements.',
      stepId: 'event-phases',
    },
    {
      id: 'js-browser-token',
      prompt: 'Where should a browser app keep its session token?',
      options: ['An httpOnly, Secure, SameSite cookie', 'localStorage', 'sessionStorage', 'A global variable'],
      answer: 'An httpOnly, Secure, SameSite cookie',
      explanation: 'JavaScript can’t read an httpOnly cookie, so an XSS attack can’t steal it.',
      stepId: 'storage',
    },
    {
      id: 'js-browser-cors',
      prompt: 'Your front end gets a CORS error calling your API. Where is the fix?',
      options: ['On the server: send Access-Control-Allow-Origin and handle the preflight', 'In the browser settings', 'Switch fetch to XMLHttpRequest', 'Add mode: no-cors and read the response'],
      answer: 'On the server: send Access-Control-Allow-Origin and handle the preflight',
      explanation: 'CORS is the browser protecting users; only the server can allow your origin.',
      stepId: 'threats',
    },
    {
      id: 'js-browser-csrf',
      prompt: 'Which of these defends against CSRF?',
      options: ['SameSite cookies', 'textContent instead of innerHTML', 'A Web Worker', 'Minifying JavaScript'],
      answer: 'SameSite cookies',
      explanation: 'Also CSRF tokens and checking the Origin header. textContent is an XSS defence.',
      stepId: 'threats',
    },
    {
      id: 'js-browser-defer',
      prompt: 'How does defer differ from async on a script tag?',
      options: ['defer runs after parsing, in order; async runs as soon as it downloads, in any order', 'async blocks parsing; defer doesn’t', 'They are the same', 'defer downloads after parsing'],
      answer: 'defer runs after parsing, in order; async runs as soon as it downloads, in any order',
      explanation: 'Both download in parallel. Module scripts defer by default.',
      stepId: 'scripts',
    },
    {
      id: 'js-browser-cache',
      prompt: 'How should hashed asset files like app.3f9a1c.js be cached?',
      options: ['max-age=31536000, immutable', 'no-store', 'no-cache with an ETag', 'Not at all'],
      answer: 'max-age=31536000, immutable',
      explanation: 'The hash changes when the content does, so the old URL can be cached forever. HTML gets no-cache plus an ETag.',
      stepId: 'caching',
    },
    {
      id: 'js-browser-vitals',
      prompt: 'Which Core Web Vital measures responsiveness to interactions?',
      options: ['INP', 'LCP', 'CLS', 'TTFB'],
      answer: 'INP',
      explanation: 'LCP measures loading and CLS visual stability.',
      stepId: 'caching',
    },
  ],
}
