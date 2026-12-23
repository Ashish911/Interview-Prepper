import type { CodeLanguage } from '../catalogue/types'
import { Icon } from './Icon'

/**
 * A deliberately small highlighter for the languages the Topics use. It only
 * tells comments, strings, numbers and keywords apart; anything it doesn't
 * recognise is shown plain, so it can never hide code.
 */

/** How a language marks a comment: `//` and `/* *\/`, `#` to end of line, or `--` to end of line. */
type CommentStyle = 'slash' | 'hash' | 'dash'

interface Grammar {
  readonly comments: readonly CommentStyle[]
  /** Whether quotes start a string. Off for prose, where an apostrophe is just an apostrophe. */
  readonly strings: boolean
  /** Whether `@Name` is an annotation (Java) or decorator. */
  readonly annotations: boolean
  readonly keywords: readonly string[]
}

const JAVASCRIPT_KEYWORDS = [
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'default', 'do',
  'else', 'export', 'extends', 'finally', 'for', 'function', 'if', 'import', 'in', 'instanceof',
  'let', 'new', 'of', 'return', 'static', 'super', 'switch', 'this', 'throw', 'try', 'typeof',
  'var', 'void', 'while', 'yield', 'null', 'undefined', 'true', 'false',
]
const TYPESCRIPT_KEYWORDS = [
  ...JAVASCRIPT_KEYWORDS,
  'enum', 'implements', 'interface', 'keyof', 'private', 'protected', 'public', 'readonly', 'type',
]
const JAVA_KEYWORDS = [
  'abstract', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'continue', 'default',
  'do', 'double', 'else', 'enum', 'extends', 'final', 'finally', 'float', 'for', 'if', 'implements',
  'import', 'instanceof', 'int', 'interface', 'long', 'new', 'package', 'permits', 'private',
  'protected', 'public', 'record', 'return', 'sealed', 'short', 'static', 'super', 'switch',
  'synchronized', 'this', 'throw', 'throws', 'try', 'var', 'void', 'volatile', 'while', 'yield',
  'null', 'true', 'false',
]
const SQL_KEYWORDS = [
  'AND', 'ANY', 'AS', 'ASC', 'BEGIN', 'BY', 'COMMIT', 'CREATE', 'DELETE', 'DESC', 'DISTINCT',
  'FROM', 'GROUP', 'HAVING', 'IN', 'INDEX', 'INNER', 'INSERT', 'INTO', 'IS', 'JOIN', 'KEY',
  'LEFT', 'LIMIT', 'NOT', 'NULL', 'OFFSET', 'ON', 'OR', 'ORDER', 'PRIMARY', 'ROLLBACK', 'SELECT',
  'SET', 'TABLE', 'UNIQUE', 'UPDATE', 'VALUES', 'WHERE',
]

const code = (comments: readonly CommentStyle[], keywords: readonly string[], annotations = false): Grammar => ({
  comments,
  strings: true,
  annotations,
  keywords,
})

/** Every language's rules. Keyed by CodeLanguage, so a language can't be added without them. */
const GRAMMARS: Record<CodeLanguage, Grammar> = {
  cedar: code(['slash'], ['permit', 'forbid', 'when', 'unless', 'principal', 'action', 'resource', 'in', 'has', 'like', 'is', 'if', 'then', 'else', 'true', 'false']),
  conf: code(['hash'], []),
  dockerfile: code(['hash'], ['FROM', 'AS', 'RUN', 'COPY', 'ADD', 'CMD', 'ENTRYPOINT', 'ENV', 'ARG', 'WORKDIR', 'EXPOSE', 'USER', 'HEALTHCHECK', 'LABEL', 'VOLUME', 'SHELL', 'STOPSIGNAL', 'ONBUILD']),
  graphql: code(['hash'], ['query', 'mutation', 'subscription', 'fragment', 'on', 'type', 'input', 'schema', 'enum', 'interface']),
  hcl: code(['slash', 'hash'], ['resource', 'data', 'variable', 'output', 'locals', 'module', 'provider', 'true', 'false', 'null']),
  http: code(['hash'], ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']),
  java: code(['slash'], JAVA_KEYWORDS, true),
  javascript: code(['slash'], JAVASCRIPT_KEYWORDS, true),
  json: code(['slash'], ['true', 'false', 'null']),
  jsx: code(['slash'], JAVASCRIPT_KEYWORDS, true),
  lua: code(['dash'], ['local', 'function', 'end', 'if', 'then', 'else', 'elseif', 'return', 'nil', 'true', 'false', 'and', 'or', 'not', 'for', 'in', 'do', 'while', 'repeat', 'until']),
  protobuf: code(['slash'], ['syntax', 'package', 'import', 'service', 'rpc', 'returns', 'stream', 'message', 'enum', 'oneof', 'repeated', 'optional', 'map', 'string', 'bool', 'bytes', 'int32', 'int64', 'double', 'float']),
  shell: code(['hash'], ['if', 'then', 'elif', 'else', 'fi', 'for', 'while', 'do', 'done', 'case', 'esac', 'in', 'function', 'return', 'export', 'local']),
  sql: code(['dash'], SQL_KEYWORDS),
  text: { comments: [], strings: false, annotations: false, keywords: [] },
  tsx: code(['slash'], TYPESCRIPT_KEYWORDS, true),
  typescript: code(['slash'], TYPESCRIPT_KEYWORDS, true),
  yaml: code(['hash'], ['true', 'false', 'null']),
}

const COMMENT_PATTERNS: Record<CommentStyle, string> = {
  slash: String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`,
  // Only at the start of a line or after a space, so `url/#/route` and `${#list}` stay code.
  hash: String.raw`(?<!\S)#[^\n]*`,
  dash: String.raw`--[^\n]*`,
}
const STRING = String.raw`"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\`(?:\\.|[^\`\\])*\``
const NUMBER = String.raw`\b\d[\d_.]*[a-zA-Z]?\b`
/** Matches nothing, standing in for a group the language doesn't have. */
const NEVER = '(?!)'

/** One regex per language: groups for comment, string, number and word, in that order of precedence. */
function tokenPattern({ comments, strings, annotations }: Grammar): RegExp {
  const comment = comments.length > 0 ? comments.map((style) => COMMENT_PATTERNS[style]).join('|') : NEVER
  const word = `${annotations ? '@?' : ''}[A-Za-z_$][\\w$]*`
  return new RegExp(`(${comment})|(${strings ? STRING : NEVER})|(${NUMBER})|(${word})`, 'g')
}

interface Compiled {
  readonly pattern: RegExp
  readonly keywords: ReadonlySet<string>
}

/** Each language's rules, compiled the first time a sample in it is shown. */
const compiled = new Map<CodeLanguage, Compiled>()

function compile(language: CodeLanguage): Compiled {
  let rules = compiled.get(language)
  if (!rules) {
    const grammar = GRAMMARS[language]
    rules = { pattern: tokenPattern(grammar), keywords: new Set(grammar.keywords) }
    compiled.set(language, rules)
  }
  return rules
}

type TokenKind = 'comment' | 'string' | 'number' | 'keyword' | 'annotation' | 'plain'

function tokenize(source: string, language: CodeLanguage) {
  const { pattern, keywords } = compile(language)
  const tokens: { kind: TokenKind; text: string }[] = []
  let last = 0
  for (const match of source.matchAll(pattern)) {
    const [text, comment, string, number, word] = match
    const start = match.index
    if (start > last) tokens.push({ kind: 'plain', text: source.slice(last, start) })
    let kind: TokenKind = 'plain'
    if (comment) kind = 'comment'
    else if (string) kind = 'string'
    else if (number) kind = 'number'
    else if (word?.startsWith('@')) kind = 'annotation'
    else if (word && keywords.has(word)) kind = 'keyword'
    tokens.push({ kind, text })
    last = start + text.length
  }
  if (last < source.length) tokens.push({ kind: 'plain', text: source.slice(last) })
  return tokens
}

/** The design's class for each kind of token: comments, strings and keywords stand out, numbers don't. */
const LINE_CLASS: Record<TokenKind, string> = { comment: 'cc', string: 'cs', keyword: 'ck', annotation: 'ck', number: '', plain: '' }

/**
 * The source as numbered lines of classed runs, for the design's code panel.
 * Highlighted as a whole first, so a comment or string that spans lines stays one.
 */
export function codeLines(source: string, language: CodeLanguage): { t: string; c: string }[][] {
  const lines: { t: string; c: string }[][] = [[]]
  for (const token of tokenize(source.replace(/\n+$/, ''), language)) {
    token.text.split('\n').forEach((part, i) => {
      if (i) lines.push([])
      if (part) lines[lines.length - 1].push({ t: part, c: LINE_CLASS[token.kind] })
    })
  }
  return lines.map((line) => (line.length ? line : [{ t: ' ', c: '' }]))
}

export function CodeSample({ language, source }: { language: CodeLanguage; source: string }) {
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
