import type { TechnicalTopic } from '../../../catalogue/types'
import { boardVisual } from '../../../visuals/Board'
import { stackVisual } from '../../../visuals/Stack'

/**
 * Built from docs/source/Tech Stack/JavaScript/JavaScript masterclass.md,
 * Part 3, with Questions from its interview bank, Q31–45 (ADR-0001). Nothing
 * here may contradict them; new facts go back into them.
 */

const board = boardVisual({
  'this-rules': {
    title: 'Who is this?',
    items: [
      { id: 'new', name: 'new Foo()', detail: 'The fresh object being built', holds: '1', tone: 'violet' },
      { id: 'explicit', name: 'call, apply, bind', detail: 'The object you pass in', holds: '2', tone: 'blue' },
      { id: 'method', name: 'obj.fn()', detail: 'Whatever is left of the dot', holds: '3', tone: 'green' },
      { id: 'plain', name: 'fn()', detail: 'undefined in strict mode and modules', holds: '4', tone: 'orange' },
      { id: 'arrow', name: 'Arrow function', detail: 'Ignores all four: takes this from the code around it', mark: 'INHERITS', markTone: 'rose', tone: 'rose' },
    ],
    caption: 'Highest priority first. In Java this is fixed to the instance; here it’s decided at call time.',
  },
  'new-steps': {
    title: 'What new does',
    items: [
      { id: 'create', name: 'Create an empty object', holds: '1', tone: 'blue' },
      { id: 'link', name: 'Link its prototype', detail: 'To Constructor.prototype', holds: '2', tone: 'violet' },
      { id: 'run', name: 'Run the constructor', detail: 'With this bound to the new object', holds: '3', tone: 'green' },
      { id: 'return', name: 'Return it', detail: 'Unless the constructor returns another object', holds: '4', tone: 'orange' },
    ],
    caption: 'That’s the whole of new. A class is a function, so typeof Account is \'function\'.',
  },
})

const stack = stackVisual({
  prototypes: {
    title: 'Prototype chain',
    layers: [
      { id: 'null', name: 'null', note: 'The end of every chain', tone: 'muted' },
      { id: 'object', name: 'Object.prototype', note: 'hasOwnProperty, toString', tone: 'paper' },
      { id: 'animal', name: 'animal', note: 'speak()', tone: 'violet' },
      { id: 'dog', name: 'dog', note: "name: 'Rex'; dog.speak() looks up the chain", tone: 'blue', focus: true },
    ],
    caption: 'A property not found on the object is looked up on its prototype, and so on until null.',
  },
  'class-chain': {
    title: 'A class underneath',
    layers: [
      { id: 'object', name: 'Object.prototype', tone: 'paper' },
      { id: 'account', name: 'Account.prototype', note: 'deposit(), get balance: stored once', tone: 'violet' },
      { id: 'savings', name: 'Savings.prototype', note: 'extends Account', tone: 'green' },
      { id: 'instance', name: 'An instance', note: 'owner, rate, #balance: its own fields', tone: 'blue', focus: true },
    ],
    caption: 'Methods live once on the prototype, not on each instance. extends links one prototype to the next.',
  },
})

export const jsThisAndPrototypes: TechnicalTopic = {
  kind: 'technical',
  id: 'js-this-and-prototypes',
  title: 'this, Prototypes and Classes',
  summary: 'How this is decided at call time, prototype chains, and what classes really are.',
  steps: [
    {
      id: 'this-rules',
      heading: 'The four rules for this',
      explanation:
        'In JavaScript, `this` is decided at **call time** by how the function is called. From highest priority: `new` binds it to the fresh object; `call`, `apply` and `bind` bind it to the object you pass; a **method call**, `obj.fn()`, binds it to `obj`; and a **plain call**, `fn()`, gives `undefined` in strict mode and modules.\n\n**Arrow functions** have no `this` of their own. They take it from the surrounding code, like any closed-over variable.',
      illustration: { kind: 'visual', visual: board },
    },
    {
      id: 'lost-this',
      heading: 'The lost this',
      explanation:
        'Passing `obj.method` as a callback **detaches** it from its object, so it runs as a plain call and `this` is `undefined`.\n\nFix it with an arrow wrapper, `() => obj.method()`, or with `obj.method.bind(obj)`. An arrow inside a method inherits the method’s `this`, which is why it works in `later()`.',
      callout: { kind: 'watch-out', text: 'The lost-this case is the one that bites: every callback you pass a method to is a plain call.' },
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `const user = {
  name: 'Ashish',
  regular() { return this.name; },
  arrow: () => this?.name,
  later() { setTimeout(() => console.log(this.name)); },
};
user.regular();   // 'Ashish'
const f = user.regular;
f();              // TypeError in strict mode: lost its object
user.arrow();     // undefined: arrow took this from the module
user.later();     // 'Ashish': arrow inherits later()'s this`,
      },
    },
    {
      id: 'call-apply-bind',
      heading: 'call, apply and bind',
      explanation:
        '`call` and `apply` **invoke immediately** with the `this` you choose: `call` takes the arguments listed, `apply` takes them as an array.\n\n`bind` doesn’t call anything. It **returns a new function** with `this` permanently fixed.',
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `function greet(greeting, mark) {
  return \`\${greeting}, \${this.name}\${mark}\`;
}
const ada = { name: 'Ada' };

greet.call(ada, 'Hi', '!');      // 'Hi, Ada!'
greet.apply(ada, ['Hi', '!']);   // 'Hi, Ada!'
const hi = greet.bind(ada, 'Hi');
hi('?');                          // 'Hi, Ada?'`,
      },
    },
    {
      id: 'prototypes',
      heading: 'Prototypes',
      explanation:
        'Every object has a hidden link, `[[Prototype]]`, to another object. When a property isn’t found on the object, the engine follows the link, and keeps going until it reaches `null`. That chain **is** JavaScript’s inheritance.\n\nArrays get `map` from `Array.prototype`, which gets `hasOwnProperty` from `Object.prototype`, whose prototype is `null`.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'classes',
      heading: 'Classes are prototypes with better syntax',
      explanation:
        '`deposit` lives **once** on `Account.prototype`, not on each instance. `#balance` is a truly private field, and `static count` lives on the class itself.\n\nDifferences from Java: no overloading (one method per name), no interfaces (TypeScript adds them), and single inheritance only.',
      callout: { kind: 'watch-out', text: 'Class fields assigned with arrows, `handle = () => {}`, live on each instance. That’s why they keep their this.' },
      illustration: {
        kind: 'code',
        language: 'javascript',
        source: `class Account {
  #balance = 0;               // truly private field
  static count = 0;
  constructor(owner) { this.owner = owner; Account.count++; }
  deposit(amount) { this.#balance += amount; return this; }
  get balance() { return this.#balance; }
}
class Savings extends Account {
  constructor(owner, rate) { super(owner); this.rate = rate; }
}
typeof Account; // 'function'`,
      },
    },
    {
      id: 'class-chain',
      heading: 'What a class builds',
      explanation:
        'Underneath, `extends` links `Savings.prototype` to `Account.prototype`. An instance holds only its own fields; every method call walks up the chain to find the method.\n\n`x instanceof C` is true when `C.prototype` is **anywhere** on `x`’s chain. In a subclass constructor, `super(...)` must run before `this` is used.',
      illustration: { kind: 'visual', visual: stack },
    },
    {
      id: 'new-steps',
      heading: 'What new actually does',
      explanation:
        '`new` creates an empty object, sets its prototype to `Constructor.prototype`, runs the constructor with `this` bound to it, and returns that object, **unless** the constructor returns another object.\n\nPrefer composition (objects holding other objects, or plain functions) over deep `extends` chains.',
      illustration: { kind: 'visual', visual: board },
    },
  ],
  questions: [
    {
      id: 'js-this-method',
      prompt: 'const f = user.regular; f(). In strict mode, what is this inside regular?',
      options: ['undefined', 'user', 'The global object', 'f'],
      answer: 'undefined',
      explanation: 'Detached from its object, the method runs as a plain call. Fix with bind or an arrow wrapper.',
      stepId: 'lost-this',
    },
    {
      id: 'js-this-arrow',
      prompt: 'Where does an arrow function get this from?',
      options: ['The surrounding code, like any closed-over variable', 'The object left of the dot', 'Whatever bind passes it', 'It is always undefined'],
      answer: 'The surrounding code, like any closed-over variable',
      explanation: 'Arrows ignore all four rules, which is why they’re handy inside methods and callbacks.',
      stepId: 'this-rules',
    },
    {
      id: 'js-this-priority',
      prompt: 'Which rule for this has the highest priority?',
      options: ['new', 'bind', 'A method call', 'A plain call'],
      answer: 'new',
      explanation: 'new beats explicit binding, which beats a method call, which beats a plain call.',
      stepId: 'this-rules',
    },
    {
      id: 'js-this-bind',
      prompt: 'How does bind differ from call?',
      options: ['bind returns a new function with this fixed; call invokes immediately', 'bind takes an array of arguments', 'call returns a new function', 'There is no difference'],
      answer: 'bind returns a new function with this fixed; call invokes immediately',
      explanation: 'call and apply both invoke now; apply takes the arguments as an array.',
      stepId: 'call-apply-bind',
    },
    {
      id: 'js-this-prototype',
      prompt: 'dog has no speak property. What happens on dog.speak()?',
      options: ['The engine looks up dog’s prototype chain until it finds speak or reaches null', 'TypeError straight away', 'It returns undefined without looking further', 'It calls Object.prototype.speak'],
      answer: 'The engine looks up dog’s prototype chain until it finds speak or reaches null',
      explanation: 'That chain is JavaScript’s inheritance. this is still dog when the found method runs.',
      stepId: 'prototypes',
    },
    {
      id: 'js-this-class-methods',
      prompt: 'Where does a class’s regular method live?',
      options: ['Once on the class’s prototype', 'On every instance', 'On the constructor function as a static', 'In a hidden private field'],
      answer: 'Once on the class’s prototype',
      explanation: 'Classes are syntax over prototypes. Arrow-function class fields are the exception: they live on each instance.',
      stepId: 'classes',
    },
    {
      id: 'js-this-instanceof',
      prompt: 'When is x instanceof C true?',
      options: ['When C.prototype is anywhere on x’s prototype chain', 'When x was created by C directly', 'When x has all of C’s methods', 'When typeof x is C'],
      answer: 'When C.prototype is anywhere on x’s prototype chain',
      explanation: 'So a Savings instance is also instanceof Account.',
      stepId: 'class-chain',
    },
    {
      id: 'js-this-new',
      prompt: 'A constructor called with new returns a different object. What does new give back?',
      options: ['That other object', 'The fresh object anyway', 'undefined', 'A TypeError'],
      answer: 'That other object',
      explanation: 'new returns the object it built unless the constructor returns another object.',
      stepId: 'new-steps',
    },
  ],
}
