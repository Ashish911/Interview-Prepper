import type { TechnicalTopic } from '../../../catalogue/types'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Parts 3 and 5 (tool calling and agents), and docs/Design's
 * AI Section, whose Steps and Questions it keeps; the masterclass adds the
 * rest (ADR-0001). Nothing here may contradict them; new facts go back into
 * the masterclass.
 */

const flow = cacheFlowVisual({
  'your-code-does-the-work': {
    title: 'One tool call',
    nodes: [
      { id: 'm', name: 'Model', sub: '“findOrder, 118”', tone: 'blue' },
      { id: 'c', name: 'Your code', sub: 'may this user?', tone: 'orange' },
      { id: 'd', name: 'Orders', sub: '', tone: 'violet' },
      { id: 'b', name: 'Model', sub: 'reads the result', tone: 'green' },
    ],
    arrows: [
      { from: 'm', to: 'c', label: 'asks' },
      { from: 'c', to: 'd', label: 'runs it' },
      { from: 'd', to: 'b', label: 'result, as text' },
    ],
    caption: 'The model asks. Your code decides.',
  },
})

const compare = compareVisual({
  mcp: {
    title: 'Connecting your tools',
    sides: [{ name: 'Hand-written', holds: 'n×m', tone: 'orange' }, { name: 'With MCP', holds: 'MCP', tone: 'green' }],
    rows: [
      { id: 'build', label: 'You build', values: ['One link per app', 'One MCP server'], win: 1 },
      { id: 'apps', label: 'Works with', values: ['The app you wrote it for', 'Any app that speaks MCP'], win: 1 },
      { id: 'like', label: 'Java mental model', values: ['A custom client', 'JDBC and its drivers'] },
      { id: 'scale', label: 'Since July 2026', values: ['Up to you', 'No sessions: plain load balancing'], win: 1 },
    ],
    caption: 'Your code still checks every call: MCP connects tools, it doesn’t trust them.',
  },
})

export const aiLettingItDoThings: TechnicalTopic = {
  kind: 'technical',
  id: 'letting-it-do-things',
  title: 'Letting It Do Things',
  summary: 'What a tool is, who runs it, and the loop around it.',
  steps: [
    {
      id: 'a-tool-is-a-described-function',
      heading: 'A tool is a described function',
      explanation:
        'A model can only write text. To let it look up an order, you **describe a function**: its name, what it’s for, and what it needs.\n\nThe description is what the model goes by, so write it like good documentation.',
      illustration: {
        kind: 'code',
        language: 'json',
        source: `{
  "name": "findOrder",
  "description": "Look up one order. Use it before you answer.",
  "parameters": {
    "type": "object",
    "properties": {
      "orderNumber": { "type": "string" }
    },
    "required": ["orderNumber"]
  }
}`,
      },
    },
    {
      id: 'your-code-does-the-work',
      heading: 'Your code does the work',
      explanation:
        'The model doesn’t run anything. It answers with “call findOrder with 118”. **Your code** checks that, runs it, and sends the result back as text.\n\nThat gap is where all your control is: rights, limits, logging.',
      callout: { kind: 'key-idea', text: 'A tool call is a request from someone you don’t fully trust.' },
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'the-loop',
      heading: 'The loop',
      explanation:
        'An **agent** is a model in a loop: it picks a step, your code does it, the result goes back in. Until it says it’s done.\n\nThe loop is small. What you put around it is the real work.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `List<Message> chat = new ArrayList<>(List.of(user(task)));

for (int step = 1; step <= MAX_STEPS; step++) {
    Reply r = model.call(chat, TOOLS);
    chat.add(r.message());
    if (r.toolCalls().isEmpty()) return r.text();

    for (ToolCall c : r.toolCalls()) {
        chat.add(result(c, runIfAllowed(user, c)));
    }
}
return handToAPerson(chat);`,
      },
    },
    {
      id: 'mcp',
      heading: 'One plug for every app: MCP',
      explanation:
        'The **Model Context Protocol** is a standard way to connect models to tools and data. Write one MCP server for your system, and any app that supports MCP can use it. Think of JDBC: one interface, many drivers.\n\nThe July 2026 version removed protocol sessions. Each request now stands alone, so ordinary load balancing works.',
      illustration: { kind: 'visual', visual: compare },
    },
  ],
  questions: [
    {
      id: 'ai-letting-it-do-things-q1',
      prompt: 'Who runs the function when a model “calls a tool”?',
      options: ['Your code', 'The user’s browser', 'The model', 'The model’s provider'],
      answer: 'Your code',
      explanation: 'The model only writes down which one it wants, and with what.',
      stepId: 'your-code-does-the-work',
    },
    {
      id: 'ai-letting-it-do-things-q2',
      prompt: 'The model keeps choosing the wrong tool. What do you improve first?',
      options: ['The size of the window', 'The database', 'The temperature', 'The names and descriptions of the tools'],
      answer: 'The names and descriptions of the tools',
      explanation: 'That’s all it has to go by.',
      stepId: 'a-tool-is-a-described-function',
    },
    {
      id: 'ai-letting-it-do-things-q3',
      prompt: 'When does the loop end by itself?',
      options: ['When the model answers without asking for a tool', 'Never', 'When the window is full', 'After ten seconds'],
      answer: 'When the model answers without asking for a tool',
      explanation: 'No tool call means it thinks it’s done.',
      stepId: 'the-loop',
    },
    {
      id: 'ai-letting-it-do-things-q4',
      prompt: 'A tool needs the user’s ID. Where does your code take it from?',
      options: [
        'The model’s tool call',
        'The signed-in session',
        'The prompt',
        'The user’s last message',
      ],
      answer: 'The signed-in session',
      explanation: 'Never from the model: otherwise someone can ask for another person’s data.',
      stepId: 'your-code-does-the-work',
    },
    {
      id: 'ai-letting-it-do-things-q5',
      prompt: 'What is MCP?',
      options: [
        'A model that writes code',
        'A vector database',
        'A standard way to connect AI apps to tools and data, so one server works with many apps',
        'A way to fine-tune a model',
      ],
      answer: 'A standard way to connect AI apps to tools and data, so one server works with many apps',
      explanation: 'The Model Context Protocol: write one MCP server for your system and any app that speaks MCP can use it. Like JDBC, one interface with many drivers.',
      stepId: 'mcp',
    },
    {
      id: 'ai-letting-it-do-things-q6',
      prompt: 'What did MCP’s July 2026 version change?',
      options: [
        'It added sessions to every request',
        'It removed protocol sessions, so each request stands alone and ordinary load balancing works',
        'It made tools run inside the model',
        'It limited a server to one app',
      ],
      answer: 'It removed protocol sessions, so each request stands alone and ordinary load balancing works',
      explanation: 'Knowing this shows you are current if the interviewer learned MCP earlier.',
      stepId: 'mcp',
    },
  ],
}
