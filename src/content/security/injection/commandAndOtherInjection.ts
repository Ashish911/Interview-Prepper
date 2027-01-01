import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 3 (command injection, and other kinds) and its
 * practice question Q10 (ADR-0001). Nothing here may contradict it; new facts
 * go back into the masterclass.
 */

const board = boardVisual({
  'other-kinds': {
    title: 'The same bug, elsewhere',
    items: [
      { id: 'nosql', name: 'NoSQL', detail: '{"password": {"$ne": null}} where a string was expected', mark: 'SCHEMA', tone: 'blue' },
      { id: 'template', name: 'Template', detail: 'user text placed in the template itself', mark: 'VARIABLES', tone: 'violet' },
      { id: 'spel', name: 'Expression language', detail: 'input evaluated as a Spring Expression', mark: 'NEVER', tone: 'rose' },
      { id: 'log', name: 'Log', detail: 'a line break writes a fake log line', mark: 'JSON LOGS', tone: 'orange' },
      { id: 'csv', name: 'CSV', detail: 'a cell starting with = runs as a formula', mark: 'PREFIX \'', tone: 'green' },
    ],
    caption: 'HTML and JavaScript (XSS) and prompts are injection too, in the browser and AI Modules.',
  },
})

export const secCommandAndOtherInjection: TechnicalTopic = {
  kind: 'technical',
  id: 'command-and-other-injection',
  title: 'Command and Other Injection',
  summary: 'Shells, templates, logs and spreadsheets: input run as code.',
  steps: [
    {
      id: 'command-injection',
      heading: 'No shell, no injection',
      explanation:
        '`exec` starts a shell, and the shell interprets `;`, `|`, `&&` and `$( )`. A `;` in a file name ends the command and starts another.\n\n`execFile` runs the program with no shell, and each argument stays one argument. In Java, pass a list to `ProcessBuilder` and avoid `sh -c`.',
      illustration: {
        kind: 'code',
        language: 'typescript',
        source: `// UNSAFE: exec starts a shell, and the shell interprets ; | && and $( )
exec(\`convert \${fileName} out.png\`);

// SAFE: no shell, and each argument stays one argument
execFile("convert", [safePath, "out.png"]);`,
      },
    },
    {
      id: 'not-an-option',
      heading: 'Not an option either',
      explanation:
        'Even without a shell, check that the value can’t start with `-`, or the program may read it as an option instead of a file name.\n\nBest of all, use a library, so that no command runs at all.',
      callout: { kind: 'key-idea', text: 'Avoid the command, then avoid the shell, then check the value.' },
    },
    {
      id: 'other-kinds',
      heading: 'Other kinds',
      explanation:
        'Anything that interprets text can be injected: a NoSQL query, a template, a Spring Expression, a log file, even a spreadsheet.\n\nThe prevention is the same idea each time: check types with a schema, pass values as variables, never evaluate input, and escape what’s left.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'sec-command-and-other-injection-q1',
      prompt: 'How do you run a system command safely with user input?',
      options: [
        'Wrap the input in quotes',
        'Avoid it with a library; otherwise skip the shell and make sure the value can’t be read as an option',
        'Run it as root so it can’t fail',
        'Use exec with a timeout',
      ],
      answer: 'Avoid it with a library; otherwise skip the shell and make sure the value can’t be read as an option',
      explanation: 'Use execFile or a ProcessBuilder list, never a shell string.',
      stepId: 'command-injection',
    },
    {
      id: 'sec-command-and-other-injection-q2',
      prompt: 'Why is `execFile("convert", [path, "out.png"])` safer than `exec(\'convert \' + path + \' out.png\')`?',
      options: [
        'It is faster',
        'It runs as a different user',
        'There is no shell to interpret ; | and $( )',
        'It checks the file exists',
      ],
      answer: 'There is no shell to interpret ; | and $( )',
      explanation: 'Each argument stays one argument.',
      stepId: 'command-injection',
    },
    {
      id: 'sec-command-and-other-injection-q3',
      prompt: 'Even with no shell, what else should you check about a file name you pass to a program?',
      options: ['That it’s lowercase', 'That it can’t start with -', 'That it’s under 8 characters', 'Nothing more'],
      answer: 'That it can’t start with -',
      explanation: 'Otherwise the program may read it as an option.',
      stepId: 'not-an-option',
    },
    {
      id: 'sec-command-and-other-injection-q4',
      prompt: 'A login body sends `{"password": {"$ne": null}}` to a NoSQL database. What stops it?',
      options: [
        'Checking types with a schema before querying',
        'Hashing the password',
        'A longer session timeout',
        'CORS',
      ],
      answer: 'Checking types with a schema before querying',
      explanation: 'You expected a string and got a query operator.',
      stepId: 'other-kinds',
    },
    {
      id: 'sec-command-and-other-injection-q5',
      prompt: 'Why do structured JSON logs help against log injection?',
      options: [
        'They’re smaller',
        'They escape line breaks, so input can’t write a fake log line',
        'They’re encrypted',
        'They can’t be deleted',
      ],
      answer: 'They escape line breaks, so input can’t write a fake log line',
      explanation: 'A line break in plain-text logs starts what looks like a new entry.',
      stepId: 'other-kinds',
    },
  ],
}
