import type { TechnicalTopic } from '../../../catalogue/types'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/AI/AI interview masterclass/AI interview
 * masterclass.md, Parts 2 and 3 (how a model picks its words, made-up facts,
 * structured output), and docs/Design's AI Section, whose Steps and Questions
 * it keeps; the masterclass adds the rest (ADR-0001). Nothing here may
 * contradict them; new facts go back into the masterclass.
 */

const compare = compareVisual({
  'why-it-makes-things-up': {
    title: 'Asked for your refund policy',
    sides: [{ name: 'With your page', holds: 'OK', tone: 'green' }, { name: 'Without it', holds: '?', tone: 'orange' }],
    rows: [
      { id: 'r0', label: 'Works from', values: ['The text you sent', 'Typical shops in its training'] },
      { id: 'r1', label: 'Answer', values: ['14 days, as you wrote', '“Usually 30 days”'], win: 0 },
      { id: 'r2', label: 'You can check it', values: ['Yes, there’s a source', 'No'], win: 0 },
    ],
    caption: 'Both sound equally sure. That’s the problem.',
  },
})

export const aiLivingWithADiceRoll: TechnicalTopic = {
  kind: 'technical',
  id: 'living-with-a-dice-roll',
  title: 'Living With a Dice Roll',
  summary: 'Made-up facts, changing answers, and how to code against them.',
  steps: [
    {
      id: 'why-it-makes-things-up',
      heading: 'Why it makes things up',
      explanation:
        'The model is good at text that **sounds right**. Whether it **is** right never comes into it. When it doesn’t know, the likeliest next token is still a confident one.\n\nThis is called a **hallucination**. You make it rarer by giving it the facts, and by letting it say “I don’t know”.',
      callout: { kind: 'key-idea', text: 'Sounding sure means nothing. Ask for a source, and check that it’s real.' },
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'same-question-another-answer',
      heading: 'Same question, another answer',
      explanation:
        'Two calls with the same prompt can give two texts, so a test that compares **exact text** will fail for no reason.\n\nTest what must be true instead: the right number is in there, it’s valid JSON, it’s under 100 words, it cites a page that exists.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Test
void refundAnswerIsCorrect() {
    Answer a = assistant.ask("How long do refunds take?");

    // not: assertEquals("14 days.", a.text());
    assertTrue(a.text().contains("14"));
    assertTrue(a.sources().contains("refund-policy"));
    assertTrue(a.text().length() < 600);
}`,
      },
    },
    {
      id: 'ask-for-a-fixed-shape',
      heading: 'Ask for a fixed shape',
      explanation:
        'When code reads the answer, ask for **structured output**: JSON that follows a schema you give. Many APIs can enforce the schema.\n\nStill check it like any other input. The shape can be right and the value nonsense.',
      callout: { kind: 'watch-out', text: 'A schema promises the form, not the truth.' },
      illustration: {
        kind: 'code',
        language: 'java',
        source: `record Invoice(String no, LocalDate due, BigDecimal total) {}

Invoice read(String text) {
    for (int attempt = 1; attempt <= 2; attempt++) {
        String json = model.ask(PROMPT + text, INVOICE_SCHEMA);
        Invoice i = mapper.readValue(json, Invoice.class);
        if (i.total().signum() > 0) return i;
    }
    throw new NeedsAPerson(text);
}`,
      },
    },
  ],
  questions: [
    {
      id: 'ai-living-with-a-dice-roll-q1',
      prompt: 'Why does a model state a wrong refund period so confidently?',
      options: [
        'It’s set to a high temperature',
        'It writes what sounds likely and has no sense of what’s true',
        'It hides that it’s unsure',
        'The tokenizer cut the text wrong',
      ],
      answer: 'It writes what sounds likely and has no sense of what’s true',
      explanation: 'Sounding right and being right are two different things.',
      stepId: 'why-it-makes-things-up',
    },
    {
      id: 'ai-living-with-a-dice-roll-q2',
      prompt: 'What’s a good automatic check on an answer?',
      options: [
        'It’s longer than last time',
        'It equals the expected sentence',
        'It contains the right number and cites a real page',
        'It arrives within a second',
      ],
      answer: 'It contains the right number and cites a real page',
      explanation: 'Check facts and form, not the exact words.',
      stepId: 'same-question-another-answer',
    },
    {
      id: 'ai-living-with-a-dice-roll-q3',
      prompt: 'The JSON matches the schema. What else do you do?',
      options: [
        'Nothing, the schema guarantees it',
        'Ask the same question again',
        'Raise max tokens',
        'Check that the values make sense',
      ],
      answer: 'Check that the values make sense',
      explanation: 'A valid shape can still hold a wrong total.',
      stepId: 'ask-for-a-fixed-shape',
    },
    {
      id: 'ai-living-with-a-dice-roll-q4',
      prompt: 'Which of these makes made-up answers rarer?',
      options: [
        'A higher temperature',
        'Giving it the source text and letting it say “I don’t know”',
        'Asking it to sound less sure',
        'A longer answer',
      ],
      answer: 'Giving it the source text and letting it say “I don’t know”',
      explanation: 'It produces likely text, not checked facts. Give it the sources, allow “I don’t know”, ask for citations, and check them in code.',
      stepId: 'why-it-makes-things-up',
    },
    {
      id: 'ai-living-with-a-dice-roll-q5',
      prompt: 'The model’s JSON fails your schema check. What do you do?',
      options: [
        'Retry until it passes',
        'Use it anyway and log a warning',
        'Retry once with the error, then fall back',
        'Ask the user to fix it',
      ],
      answer: 'Retry once with the error, then fall back',
      explanation: 'Use the provider’s structured output with a schema, validate again in code, retry once with the error included, then fall back, for example to a person.',
      stepId: 'ask-for-a-fixed-shape',
    },
  ],
}
