import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { cacheFlowVisual } from '../../../visuals/CacheFlow'
import { compareVisual } from '../../../visuals/Compare'

/**
 * Built from docs/source/Tech Stack/Spring Boot/Spring Boot masterclass
 * (topic-led edition).md, Part 2, with Questions from its interview bank,
 * Q13–15 (ADR-0001). Nothing here may contradict them; new facts go back into
 * them.
 */

const board = boardVisual({
  aop: {
    title: 'AOP vocabulary',
    items: [
      { id: 'aspect', name: 'Aspect', detail: 'A class holding cross-cutting logic', tone: 'violet' },
      { id: 'joinpoint', name: 'Join point', detail: 'In Spring: a method call on a bean', tone: 'blue' },
      { id: 'pointcut', name: 'Pointcut', detail: 'An expression choosing join points', tone: 'green' },
      { id: 'advice', name: 'Advice', detail: '@Before, @AfterReturning, @Around…', tone: 'orange' },
    ],
    caption: '@Around wraps the call and decides whether, and with what arguments, it proceeds.',
  },
})

const flow = cacheFlowVisual({
  proxy: {
    title: 'Calls through the proxy',
    nodes: [
      { id: 'caller', name: 'Controller', tone: 'blue' },
      { id: 'proxy', name: 'Proxy', sub: '@Transactional', tone: 'violet' },
      { id: 'real', name: 'OrderService', sub: 'your object', tone: 'green' },
    ],
    arrows: [
      { from: 'caller', to: 'proxy', label: 'place(...)' },
      { from: 'proxy', to: 'real', label: 'begin tx, then call' },
      { from: 'real', to: 'proxy', label: 'commit or roll back', later: true },
    ],
    caption: 'A BeanPostProcessor returns the proxy instead of your bean, and every other bean receives the proxy.',
  },
  'self-invocation': {
    title: 'Calling this',
    nodes: [
      { id: 'caller', name: 'Caller', tone: 'blue' },
      { id: 'proxy', name: 'Proxy', tone: 'violet' },
      { id: 'real', name: 'importAll', sub: 'real object', tone: 'green' },
      { id: 'inner', name: 'importOne', sub: 'REQUIRES_NEW', tone: 'rose' },
    ],
    arrows: [
      { from: 'caller', to: 'proxy', label: 'importAll()' },
      { from: 'proxy', to: 'real', label: 'through the proxy' },
      { from: 'real', to: 'inner', label: 'this.importOne(): no proxy', tone: 'rose' },
    ],
    caption: 'A call on this goes straight to the real object, so the inner method’s annotation is ignored.',
  },
})

const compare = compareVisual({
  'jdk-cglib': {
    title: 'JDK or CGLIB proxy',
    sides: [{ name: 'JDK dynamic', holds: 'I', tone: 'blue' }, { name: 'CGLIB', holds: 'C', tone: 'green' }],
    rows: [
      { id: 'how', label: 'Built by', values: ['Implementing interfaces', 'Subclassing the class'] },
      { id: 'inject', label: 'Inject as', values: ['The interface only', 'The class too'] },
      { id: 'default', label: 'Boot default', values: ['No', 'Yes'], win: 1 },
      { id: 'final', label: 'final class or method', values: ['–', 'Can’t intercept'] },
    ],
    caption: '@Transactional on a final, private or static method does nothing at all, with no warning.',
  },
})

export const springProxiesAndAop: TechnicalTopic = {
  kind: 'technical',
  id: 'spring-proxies-and-aop',
  title: 'Proxies and AOP',
  summary: 'Aspect-oriented programming, how Spring proxies beans, JDK against CGLIB, and the self-invocation trap.',
  steps: [
    {
      id: 'aop',
      heading: 'Aspect-oriented programming',
      explanation:
        'Transactions, security checks, logging, timing, retries and caching cut across many classes. **AOP** keeps them out of the business logic. One mechanism sits behind `@Transactional`, `@Async`, `@Cacheable`, `@PreAuthorize` and `@Retryable`.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'aspect-code',
      heading: 'An aspect',
      explanation: 'Time every method marked `@Timed`. The `finally` logs the duration whether the call returns or throws.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Aspect @Component
class TimingAspect {
    @Around("@annotation(com.acme.orders.Timed)")
    Object time(ProceedingJoinPoint call) throws Throwable {
        long start = System.nanoTime();
        try { return call.proceed(); }
        finally {
            log.info("{} took {} ms", call.getSignature().toShortString(),
                     (System.nanoTime() - start) / 1_000_000);
        }
    }
}`,
      },
    },
    {
      id: 'proxy',
      heading: 'Proxies',
      explanation:
        'Spring applies aspects at runtime by wrapping a bean in a **proxy**. A call to `orderService.place(...)` goes to the proxy, which runs the advice (begin a transaction), calls the real method, then commits or rolls back.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'jdk-cglib',
      heading: 'JDK and CGLIB proxies',
      explanation:
        'A **JDK dynamic proxy** implements the bean’s interfaces, so others can inject it only by the interface. A **CGLIB proxy** generates a subclass at runtime and overrides its methods; it is Boot’s default.\n\nSubclassing means CGLIB can’t proxy a `final` class, and silently can’t intercept `final`, `private` or `static` methods.',
      illustration: { kind: 'visual', visual: compare },
    },
    {
      id: 'self-invocation',
      heading: 'The self-invocation trap',
      explanation:
        'The proxy only sees calls that come **through** it. When a method calls another on `this`, the annotations on the inner method are ignored, so `importOne` never gets its own transaction.\n\nThe same trap affects `@Async`, `@Cacheable`, `@PreAuthorize`, `@Retryable` and your own aspects.',
      illustration: { kind: 'visual', visual: flow },
    },
    {
      id: 'fix',
      heading: 'Fixing self-invocation',
      explanation:
        'The clean fix is to move the inner method into **another bean** and inject it. Alternatives: inject the bean into itself lazily, use `TransactionTemplate` in code, or switch to AspectJ weaving, which changes the bytecode itself.',
      illustration: {
        kind: 'code',
        language: 'java',
        source: `@Service
class OrderImportService {
    private final OrderImporter importer;            // a separate bean
    public void importAll(List<PlaceOrder> commands) {
        commands.forEach(importer::importOne);       // through its proxy
    }
}

@Service
class OrderImporter {
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void importOne(PlaceOrder command) { }    // a new tx per order
}`,
      },
    },
  ],
  questions: [
    {
      id: 'spring-aop-joinpoint',
      prompt: 'In Spring AOP, what is a join point always?',
      options: ['A constructor call', 'A field access', 'Any line of code', 'A method call on a bean'],
      answer: 'A method call on a bean',
      explanation: 'A pointcut is the expression that chooses join points.',
      stepId: 'aop',
    },
    {
      id: 'spring-aop-around',
      prompt: 'Which advice can decide whether the call proceeds at all?',
      options: ['@After', '@Around', '@Before', '@AfterReturning'],
      answer: '@Around',
      explanation: 'It wraps the call and controls proceed().',
      stepId: 'aspect-code',
    },
    {
      id: 'spring-aop-who-gets',
      prompt: 'A bean has @Transactional methods. What do other beans receive when they inject it?',
      options: ['A copy', 'Nothing until first use', 'The original object', 'A proxy wrapping it'],
      answer: 'A proxy wrapping it',
      explanation: 'The proxy runs the transaction advice around each call.',
      stepId: 'proxy',
    },
    {
      id: 'spring-aop-cglib',
      prompt: 'How does a CGLIB proxy work?',
      options: ['It wraps calls in reflection only', 'It implements the bean’s interfaces', 'It generates a subclass at runtime and overrides methods', 'It rewrites the bytecode at build time'],
      answer: 'It generates a subclass at runtime and overrides methods',
      explanation: 'It is Spring Boot’s default.',
      stepId: 'jdk-cglib',
    },
    {
      id: 'spring-aop-private',
      prompt: 'You put @Transactional on a private method. What happens?',
      options: ['A warning is logged', 'A transaction starts', 'Startup fails', 'Nothing: the proxy can’t intercept it, and there’s no warning'],
      answer: 'Nothing: the proxy can’t intercept it, and there’s no warning',
      explanation: 'The same for final and static methods.',
      stepId: 'jdk-cglib',
    },
    {
      id: 'spring-aop-self',
      prompt: 'importAll calls this.importOne, which is @Transactional(REQUIRES_NEW). Does each import get a new transaction?',
      options: ['No: calls on this bypass the proxy', 'Only the first', 'Yes', 'Only if importAll is also @Transactional'],
      answer: 'No: calls on this bypass the proxy',
      explanation: 'That’s the self-invocation trap.',
      stepId: 'self-invocation',
    },
    {
      id: 'spring-aop-fix',
      prompt: 'What is the clean fix for self-invocation?',
      options: ['Call it twice', 'Add @Order', 'Move the inner method into a separate bean and inject it', 'Make the method public static'],
      answer: 'Move the inner method into a separate bean and inject it',
      explanation: 'TransactionTemplate and AspectJ weaving are alternatives.',
      stepId: 'fix',
    },
  ],
}
