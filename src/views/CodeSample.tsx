import { Icon } from './Icon'

/**
 * A deliberately small highlighter for the languages the Topics use. It only
 * tells comments, strings, numbers and keywords apart; anything it doesn't
 * recognise is shown plain, so it can never hide code.
 */
const KEYWORDS = new Set([
  // JavaScript / TypeScript
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'default', 'do',
  'else', 'export', 'extends', 'finally', 'for', 'function', 'if', 'import', 'in', 'instanceof',
  'let', 'new', 'of', 'return', 'switch', 'this', 'throw', 'try', 'typeof', 'var', 'while',
  'yield', 'null', 'undefined', 'true', 'false',
  // Java
  'boolean', 'double', 'final', 'implements', 'int', 'interface', 'long', 'private',
  'protected', 'public', 'static', 'super', 'synchronized', 'void',
])

const TOKEN =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b\d[\d_.]*[a-zA-Z]?\b)|(@?[A-Za-z_$][\w$]*)/g
/** As TOKEN, but `#` also starts a comment. Elsewhere `#` is code, such as a JavaScript private field. */
const HASH_TOKEN =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b\d[\d_.]*[a-zA-Z]?\b)|(@?[A-Za-z_$][\w$]*)/g
const HASH_COMMENTS = new Set(['conf', 'shell', 'bash', 'http', 'yaml', 'dockerfile'])

type TokenKind = 'comment' | 'string' | 'number' | 'keyword' | 'annotation' | 'plain'

function tokenize(source: string, language: string) {
  const tokens: { kind: TokenKind; text: string }[] = []
  let last = 0
  for (const match of source.matchAll(HASH_COMMENTS.has(language) ? HASH_TOKEN : TOKEN)) {
    const [text, comment, string, number, word] = match
    const start = match.index
    if (start > last) tokens.push({ kind: 'plain', text: source.slice(last, start) })
    let kind: TokenKind = 'plain'
    if (comment) kind = 'comment'
    else if (string) kind = 'string'
    else if (number) kind = 'number'
    else if (word?.startsWith('@')) kind = 'annotation'
    else if (word && KEYWORDS.has(word)) kind = 'keyword'
    tokens.push({ kind, text })
    last = start + text.length
  }
  if (last < source.length) tokens.push({ kind: 'plain', text: source.slice(last) })
  return tokens
}

export function CodeSample({ language, source }: { language: string; source: string }) {
  const lines = source.split('\n').length
  return (
    <figure className="code-sample" aria-label={`Code sample: ${language}`}>
      <figcaption className="code-sample__caption">
        <Icon name="code" />
        <span>{language}</span>
        <span className="code-sample__lines">{lines} lines</span>
      </figcaption>
      <pre className="code-sample__pre" tabIndex={0}>
        <code>
          {tokenize(source, language).map((token, i) =>
            token.kind === 'plain' ? (
              token.text
            ) : (
              <span key={i} className={`tok tok--${token.kind}`}>
                {token.text}
              </span>
            ),
          )}
        </code>
      </pre>
    </figure>
  )
}
