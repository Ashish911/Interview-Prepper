import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 9 (supply chain and CI/CD: the chain's stages, what an
 * attack looks like, safer dependencies, and know what you ship) and its
 * practice questions Q42 and Q43 (ADR-0001). Nothing here may contradict it;
 * new facts go back into the masterclass.
 */

const board = boardVisual({
  'every-stage-has-an-attack': {
    title: 'One attack, one control, per stage',
    items: [
      { id: 'registry', name: 'Package registry', detail: 'a harmful new version is published', mark: 'WAIT', tone: 'violet', holds: '1' },
      { id: 'laptop', name: 'Your laptop', detail: 'tokens stolen at install time', mark: 'NO SCRIPTS', tone: 'orange', holds: '2' },
      { id: 'pr', name: 'Pull request', detail: 'their code runs with your secrets', mark: 'NO SECRETS', tone: 'rose', holds: '3' },
      { id: 'build', name: 'Build and release', detail: 'a poisoned cache, a moved action tag', mark: 'PIN SHA', tone: 'blue', holds: '4' },
      { id: 'prod', name: 'Production', detail: 'the image behind a tag is swapped', mark: 'DIGESTS', tone: 'green', holds: '5' },
    ],
    caption: 'A weakness at any stage reaches everything below it, so work from the top down.',
  },
  'safer-dependencies': {
    title: 'Safer dependencies',
    items: [
      { id: 'need', name: 'Need it?', detail: 'a ten-line helper may be better written yourself', tone: 'blue', holds: '1' },
      { id: 'lock', name: 'Commit the lockfile', detail: 'and install with npm ci', tone: 'violet', holds: '2' },
      { id: 'wait', name: 'Wait a few days', detail: 'min-release-age=3 in .npmrc', tone: 'orange', holds: '3' },
      { id: 'scripts', name: 'Block install scripts', detail: 'npm 12’s default since July 2026', tone: 'rose', holds: '4' },
      { id: 'scan', name: 'Scan, and check the name', detail: 'exploited bugs first; watch for typosquats', tone: 'green', holds: '5' },
    ],
    caption: 'Waiting is for routine updates. A serious fix goes in straight away.',
  },
})

const timeline = timelineVisual({
  'the-tanstack-attack': {
    title: 'TanStack, May 2026',
    ends: ['pull request', 'noticed'],
    events: [
      { id: 'pr', at: 0.05, label: 'Pull request', detail: 'built with trusted rights', tone: 'rose' },
      { id: 'cache', at: 0.3, label: 'Cache poisoned', detail: 'the release job used it', tone: 'orange' },
      { id: 'publish', at: 0.55, label: '84 versions', detail: '42 packages, in 6 minutes', tone: 'rose' },
      { id: 'noticed', at: 0.95, label: 'Noticed', detail: '26 minutes after the first', tone: 'green' },
    ],
    ranges: [{ id: 'live', from: 0.55, to: 0.95, label: 'stealing credentials', tone: 'rose' }],
    caption: 'No npm tokens were stolen. The release pipeline itself was used against them.',
  },
})

export const secSaferDependencies: TechnicalTopic = {
  kind: 'technical',
  id: 'safer-dependencies',
  title: 'Safer Dependencies',
  summary: 'Code written by strangers, and how to take it in more carefully.',
  steps: [
    {
      id: 'every-stage-has-an-attack',
      heading: 'Every stage has an attack',
      explanation:
        'Most of the code you ship was written by strangers, and your pipeline holds the keys to production. Attackers go after both: supply chain failures are third on the 2025 OWASP list.\n\nEach stage, from registry to production, has its own attack and its own control.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'the-tanstack-attack',
      heading: 'What an attack looks like',
      explanation:
        'In May 2026, attackers compromised **TanStack**, a popular set of React libraries. A pull request was built by a badly configured workflow with trusted permissions, and that build poisoned a cache the real release job later used.\n\nIn about six minutes, 84 harmful versions of 42 packages were published, stealing cloud, npm and GitHub credentials from people who installed them.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'safer-dependencies',
      heading: 'Safer dependencies',
      explanation:
        'Ask whether you need it. Commit the lockfile and install with `npm ci`, so every build gets the same versions. **Wait a few days** before taking new releases: most harmful versions are found quickly. Block install scripts, and approve the few you need with `npm approve-scripts`.\n\nScan for known bugs, and check the name: AI assistants sometimes suggest packages that don’t exist, which attackers then register.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'know-what-you-ship',
      heading: 'Java, and knowing what you ship',
      explanation:
        'Maven has no lockfile by default. Pin exact versions, avoid ranges, let the Spring Boot BOM manage most of them, and run `mvn dependency:tree` to see what you really ship.\n\nA **software bill of materials** (SBOM) lists every component in a build. When the next Log4Shell arrives, it answers “are we affected?” in minutes instead of days. CycloneDX and Syft can generate one in CI.',
    },
  ],
  questions: [
    {
      id: 'sec-safer-dependencies-q1',
      prompt: 'Why use `npm ci` instead of `npm install` in a pipeline?',
      options: [
        'It’s quieter',
        'It installs exactly what the lockfile says, and fails if the lockfile and package.json disagree',
        'It skips tests',
        'It updates every package',
      ],
      answer: 'It installs exactly what the lockfile says, and fails if the lockfile and package.json disagree',
      explanation: 'Every build gets the same versions.',
      stepId: 'safer-dependencies',
    },
    {
      id: 'sec-safer-dependencies-q2',
      prompt: 'How do you reduce the risk of a compromised npm package?',
      options: [
        'Always take the newest version at once',
        'Fewer dependencies, a committed lockfile, a few days’ wait, no install scripts, scanning, and builds without production secrets',
        'Only use packages with many stars',
        'Vendor everything and never update',
      ],
      answer: 'Fewer dependencies, a committed lockfile, a few days’ wait, no install scripts, scanning, and builds without production secrets',
      explanation: 'Most harmful versions are found within days.',
      stepId: 'safer-dependencies',
    },
    {
      id: 'sec-safer-dependencies-q3',
      prompt: 'A serious security fix comes out today. Do you wait a few days before installing it?',
      options: [
        'Yes, always wait',
        'No: waiting is for routine updates; install a serious fix straight away',
        'Wait a month',
        'Only if it’s a major version',
      ],
      answer: 'No: waiting is for routine updates; install a serious fix straight away',
      explanation: 'The waiting period guards against new harmful releases, not against fixes you need.',
      stepId: 'safer-dependencies',
    },
    {
      id: 'sec-safer-dependencies-q4',
      prompt: 'What does an SBOM give you when the next Log4Shell arrives?',
      options: [
        'A patch',
        'An answer to “are we affected?” in minutes instead of days',
        'A faster build',
        'A licence check only',
      ],
      answer: 'An answer to “are we affected?” in minutes instead of days',
      explanation: 'It lists every component in a build.',
      stepId: 'know-what-you-ship',
    },
    {
      id: 'sec-safer-dependencies-q5',
      prompt: 'How were the harmful TanStack versions published?',
      options: [
        'A stolen npm token',
        'A maintainer’s laptop was hacked',
        'An unsafe workflow let a pull request poison a cache that the release job used',
        'A typosquatted name',
      ],
      answer: 'An unsafe workflow let a pull request poison a cache that the release job used',
      explanation: 'No npm tokens were stolen: the pipeline itself was turned against them.',
      stepId: 'the-tanstack-attack',
    },
    {
      id: 'sec-safer-dependencies-q6',
      prompt: 'An AI assistant suggests a package you’ve never heard of. What’s the risk?',
      options: [
        'None',
        'It may not exist, and attackers register names like that',
        'It will be too slow',
        'It won’t have types',
      ],
      answer: 'It may not exist, and attackers register names like that',
      explanation: 'Check the name before you install it.',
      stepId: 'safer-dependencies',
    },
  ],
}
