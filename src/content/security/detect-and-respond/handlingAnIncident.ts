import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { timelineVisual } from '../../../visuals/Timeline'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 13 (handling an incident, the leaked-key runbook, and
 * be ready to recover) and its practice questions Q55 and Q57 (ADR-0001).
 * Nothing here may contradict it; new facts go back into the masterclass.
 */

const timeline = timelineVisual({
  'six-stages': {
    title: 'Handling an incident',
    events: [
      { id: 'prepare', at: 0.04, label: 'Prepare', detail: 'who to call, who decides', tone: 'muted' },
      { id: 'confirm', at: 0.22, label: 'Confirm', detail: 'real? affected? ongoing?', tone: 'orange' },
      { id: 'contain', at: 0.4, label: 'Contain', detail: 'disable, revoke, isolate', tone: 'rose' },
      { id: 'remove', at: 0.58, label: 'Remove', detail: 'fix the hole, clear it out', tone: 'violet' },
      { id: 'recover', at: 0.76, label: 'Recover', detail: 'known good state, watched', tone: 'blue' },
      { id: 'learn', at: 0.94, label: 'Learn', detail: 'a blameless review', tone: 'green' },
    ],
    caption: 'Practise it once or twice a year.',
  },
})

const board = boardVisual({
  'leaked-key-runbook': {
    title: 'A key was pushed to GitHub',
    items: [
      { id: 'revoke', name: 'Revoke or rotate it now', detail: 'assume it has been copied', tone: 'rose', holds: '1' },
      { id: 'replace', name: 'Replace and redeploy', detail: 'from the secrets manager', tone: 'orange', holds: '2' },
      { id: 'trail', name: 'Check for use', detail: 'CloudTrail, since the commit', tone: 'violet', holds: '3' },
      { id: 'left', name: 'Look for what’s left', detail: 'new users, keys, servers, in every region', tone: 'blue', holds: '4' },
      { id: 'history', name: 'Clean the history', detail: 'if needed; forks and clones still have it', tone: 'muted', holds: '5' },
    ],
    caption: 'Then add secret scanning, and tell the team. Starting with step 5 is the common wrong answer.',
  },
  'ready-to-recover': {
    title: 'Be ready to recover',
    items: [
      { id: 'backups', name: 'Locked backups', detail: 'separate account; can’t be changed or deleted for a set time', tone: 'blue' },
      { id: 'restore', name: 'Tested restores', detail: 'an untested backup is only a hope', tone: 'green' },
      { id: 'switches', name: 'Quick switches', detail: 'turn off a feature, sign everyone out, block a client', tone: 'orange' },
      { id: 'txt', name: 'security.txt', detail: 'so outside researchers can reach you', tone: 'violet' },
    ],
    caption: 'Ransomware goes after backups first.',
  },
})

export const secHandlingAnIncident: TechnicalTopic = {
  kind: 'technical',
  id: 'handling-an-incident',
  title: 'Handling an Incident',
  summary: 'Six stages, the first hour, and the leaked-key runbook.',
  steps: [
    {
      id: 'six-stages',
      heading: 'Six stages',
      explanation:
        '**Prepare**: know who to call, who decides, and where the runbooks are. **Confirm** it’s real. **Contain** it by cutting off access. **Remove** the hole and anything left behind. **Recover** from a known good state.\n\nThen **learn**: a blameless review of what happened, why it was possible, and what will change.',
      illustration: { kind: 'visual', visual: timeline },
    },
    {
      id: 'the-first-hour',
      heading: 'The first hour',
      explanation:
        'Don’t delete or rebuild the affected machine. **Take a snapshot first**, because it’s your evidence. Don’t discuss it in an account the attacker may control.\n\nTell your security or legal contact early, because reporting deadlines may already be running.',
      callout: { kind: 'watch-out', text: 'Rebuilding at once destroys the evidence, and may leave the hole open.' },
    },
    {
      id: 'leaked-key-runbook',
      heading: 'Runbook: a key was pushed to GitHub',
      explanation:
        'Revoke or rotate the key **now**. Put the new one in the secrets manager and redeploy. Check CloudTrail for any use since the commit, and look for new users, keys, servers or permissions in every region.\n\nClean the history if you need to, add secret scanning, and tell the team. Someone who reports their own mistake quickly should be thanked, or the next one will be hidden.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'ready-to-recover',
      heading: 'Be ready to recover',
      explanation:
        'Keep backups in a separate account, in a form that can’t be changed or deleted for a set time, and **test restoring them**. Have quick switches ready, and publish a `security.txt` so researchers know how to reach you.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-handling-an-incident-q1',
      prompt: 'You pushed an AWS key to a public repository. What do you do first?',
      options: [
        'Rewrite the Git history',
        'Revoke it',
        'Make the repository private',
        'Wait to see if it’s used',
      ],
      answer: 'Revoke it',
      explanation: 'Then replace it, check CloudTrail, look for anything left behind, clean the history, add scanning and tell the team.',
      stepId: 'leaked-key-runbook',
    },
    {
      id: 'sec-handling-an-incident-q2',
      prompt: 'A server looks compromised. Why not just rebuild it?',
      options: [
        'Rebuilding is slow',
        'You’d destroy the evidence and may leave the hole open',
        'It costs money',
        'The backups are old',
      ],
      answer: 'You’d destroy the evidence and may leave the hole open',
      explanation: 'Isolate it, snapshot it, find out how they got in and what they touched, then rebuild from a clean source.',
      stepId: 'the-first-hour',
    },
    {
      id: 'sec-handling-an-incident-q3',
      prompt: 'Which comes straight after confirming an incident is real?',
      options: ['Learn', 'Recover', 'Contain', 'Remove'],
      answer: 'Contain',
      explanation: 'Cut off access: disable the account, revoke the key, isolate the server.',
      stepId: 'six-stages',
    },
    {
      id: 'sec-handling-an-incident-q4',
      prompt: 'Why tell your security or legal contact early?',
      options: [
        'For blame',
        'Reporting deadlines may already be running',
        'They can fix the code',
        'It’s optional',
      ],
      answer: 'Reporting deadlines may already be running',
      explanation: 'Such as the Notifiable Data Breaches scheme’s 30-day assessment.',
      stepId: 'the-first-hour',
    },
    {
      id: 'sec-handling-an-incident-q5',
      prompt: 'Why keep backups that can’t be changed or deleted for a set time, in a separate account?',
      options: [
        'They’re cheaper',
        'Ransomware goes after backups first',
        'It’s faster to restore',
        'Auditors require colour coding',
      ],
      answer: 'Ransomware goes after backups first',
      explanation: 'And test restoring them: an untested backup is only a hope.',
      stepId: 'ready-to-recover',
    },
    {
      id: 'sec-handling-an-incident-q6',
      prompt: 'A developer reports their own leaked key within minutes. How should the team respond?',
      options: [
        'Blame them publicly',
        'Thank them, or the next mistake will be hidden',
        'Ignore it',
        'Revoke their access permanently',
      ],
      answer: 'Thank them, or the next mistake will be hidden',
      explanation: 'Telling the team is the runbook’s last step.',
      stepId: 'leaked-key-runbook',
    },
  ],
}
