import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'

/**
 * Built from docs/source/Security/Security masterclass/Security
 * masterclass.md, Part 8 (file uploads, and path traversal) and its practice
 * question Q37 (ADR-0001). Nothing here may contradict it; new facts go back
 * into the masterclass.
 */

const board = boardVisual({
  'file-uploads': {
    title: 'Six rules for uploads',
    items: [
      { id: 'size', name: 'Limit the size first', detail: 'before reading the whole file', tone: 'blue', holds: '1' },
      { id: 'content', name: 'Check the real content', detail: 'the sender controls the extension and Content-Type', tone: 'violet', holds: '2' },
      { id: 'name', name: 'Generate the file name', detail: 'keep the original only as text', tone: 'orange', holds: '3' },
      { id: 'store', name: 'Store in S3', detail: 'never where the web server can run code', tone: 'green', holds: '4' },
      { id: 'serve', name: 'Serve from elsewhere', detail: 'a separate domain, as an attachment', tone: 'rose', holds: '5' },
    ],
    caption: 'And 6: re-encode images, scan documents, and limit how far archives may expand.',
  },
})

export const secUploadsAndPaths: TechnicalTopic = {
  kind: 'technical',
  id: 'uploads-and-paths',
  title: 'Uploads and File Paths',
  summary: 'Files you’re sent, and file names that climb out of their folder.',
  steps: [
    {
      id: 'file-uploads',
      heading: 'File uploads',
      explanation:
        'Limit the size before reading the file, and check its real content: the sender controls both the extension and the `Content-Type`. Generate your own file name, and store files in S3.\n\nServe them from a separate domain with `Content-Disposition: attachment` where you can: an SVG or HTML file can contain script.',
      callout: { kind: 'key-idea', text: 'A short-lived S3 presigned upload keeps large files away from your API.' },
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'path-traversal',
      heading: 'Path traversal',
      explanation:
        'A name like `../../etc/passwd` climbs out of the folder you meant. Resolve the path, normalise it, and check it still starts with the base folder.\n\nBetter still, **never accept a file name**. Accept an ID, and look up the stored path after the ownership check.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `Path base = Path.of("/data/invoices").toRealPath();
Path file = base.resolve(requestedName).normalize();
if (!file.startsWith(base)) {          // blocks ../../etc/passwd
    throw new NotFound();
}`,
      },
    },
  ],
  questions: [
    {
      id: 'sec-uploads-and-paths-q1',
      prompt: 'How do you handle file uploads safely?',
      options: [
        'Trust the extension',
        'Limit the size, check the real content, generate the name, store in S3, serve from a separate domain as a download, and scan or re-encode',
        'Save them next to the application code',
        'Check the Content-Type header only',
      ],
      answer: 'Limit the size, check the real content, generate the name, store in S3, serve from a separate domain as a download, and scan or re-encode',
      explanation: 'The sender controls the name, extension and Content-Type.',
      stepId: 'file-uploads',
    },
    {
      id: 'sec-uploads-and-paths-q2',
      prompt: 'An upload is called `avatar.png` with `Content-Type: image/png`. Can you trust it’s an image?',
      options: [
        'Yes',
        'Yes, if it’s small',
        'No: the sender controls both, so check the real content',
        'Only from logged-in users',
      ],
      answer: 'No: the sender controls both, so check the real content',
      explanation: 'Check what’s inside, not what it says it is.',
      stepId: 'file-uploads',
    },
    {
      id: 'sec-uploads-and-paths-q3',
      prompt: 'Why serve uploaded files from a separate domain?',
      options: [
        'It’s cheaper',
        'An SVG or HTML file can contain script',
        'Browsers require it',
        'For better caching only',
      ],
      answer: 'An SVG or HTML file can contain script',
      explanation: 'On a separate domain, as an attachment, the script can’t act as your site.',
      stepId: 'file-uploads',
    },
    {
      id: 'sec-uploads-and-paths-q4',
      prompt: 'What’s the best fix for path traversal in an invoice download?',
      options: [
        'Strip “../” from the name',
        'Accept an ID instead of a file name, and look up the path after the ownership check',
        'Only allow .pdf names',
        'Run the server as root',
      ],
      answer: 'Accept an ID instead of a file name, and look up the path after the ownership check',
      explanation: 'If you must take a name, normalise it and check it starts with the base folder.',
      stepId: 'path-traversal',
    },
    {
      id: 'sec-uploads-and-paths-q5',
      prompt: 'Why limit an upload’s size before reading it?',
      options: [
        'So one huge file can’t use up your server',
        'S3 has no limit',
        'Small files are safer to scan',
        'To keep names short',
      ],
      answer: 'So one huge file can’t use up your server',
      explanation: 'Limit first, then read.',
      stepId: 'file-uploads',
    },
  ],
}
