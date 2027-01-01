# Interview-Prepper

A personal, interactive revision book for technical and behavioural interviews: curated knowledge rendered as visual, step-by-step **Topics**, with self-tests for the technical ones.

## Structure

**Section**:
One of the five top-level areas chosen on entry: Tech Stack, System Design, AI, Security, or Behavioural.
_Avoid_: Category, track, area

**Module**:
A group of related **Topics** within the Tech Stack, System Design, AI or Security **Section** — one technology (Java, React), one system design concern (Caching, Rate Limiting), one part of building with language models (Embeddings and Search, Evals), or one part of securing an application (Injection, Access Control). One System Design **Module**, Design Interviews, instead groups worked interview walkthroughs (URL Shortener, Payments), one per **Topic**.
_Avoid_: Chapter, course, subject

**Topic**:
The unit of learning: one subject walked through as an ordered series of **Steps** (e.g. Event Loop, Eviction Policies). Belongs to exactly one **Module** — except Behavioural **Topics**, which sit directly under their **Section**: each is one common interview question (e.g. "Tell me about yourself"), taught in the **Practice Room** in four **Steps**, or a part of the Behavioural masterclass, read like any other **Topic**.
_Avoid_: Lesson, subtopic, page

**Step**:
One small, ordered chunk of a **Topic**: a heading, a short explanation, and at most one illustration — either an animated visual or a code sample. A **Step** may also open in a **Scene**, with its illustration a switch away ("Try it" and "Diagram", or "Code"); the **Scene** is something to play with, not a second illustration. A code sample can be walked through one stop at a time, then filled back in from memory.
_Avoid_: Slide, part

**Scene**:
A playable simulation from the design: objects on an isometric stage with controls, readouts and a caption. Each System Design, Tech Stack and AI **Module** has one, which heads its page and appears on its card; some **Steps** open in one, set up for what they teach. A Security **Module**, which the design has yet to draw, is headed by one of its own **Steps**’ diagrams instead.
_Avoid_: Simulator, demo, widget

## Content

**Source Document**:
The reference material for one **Topic**, or for several **Topics** of one **Module**, gathered from the internet with AI assistants and checked by the learner against its cited sources. A **Topic's** content is built from it; any fact a **Topic** adds is written back into it, so it never knows less than its **Topics** do.
_Avoid_: Notes, content file, article

**Interview Bank**:
A **Source Document** of numbered interview questions, tagged by level, that a Tech Stack **Module** has beside its masterclass, each question naming the masterclass part that answers it. The **Module's** masterclass is its other **Source Document**; each **Topic's** **Questions** are drawn from the range of the bank its part covers.
_Avoid_: Question bank (that is the **Questions** on the site), question list

**Story**:
One real experience of the learner's, written once in seven small pieces (Situation, Task, Obstacle, Options, Action, Result, Learning), each sentence marked for how short a telling it belongs in. Each **Method** tells the pieces it needs. A Behavioural **Topic** points to the **Stories** that answer it; one **Story** can serve many **Topics**.
_Avoid_: Example, anecdote, answer

**Sample Story**:
A made-up candidate's experience from the design, written like a **Story**, which shows how each **Method** tells one until the learner has written their own. Never the learner's.
_Avoid_: Example story, demo story

**Method**:
A way to structure a spoken answer, such as STAR, CARL, SOAR or PREP: its parts in order, each with its share of the time and the **Story** pieces it tells. Each Behavioural question suits a few.
_Avoid_: Framework, format, template

**Practice Room**:
The Behavioural **Section's** own page, from the design: an interviewer asks a question aloud, the learner answers on camera or microphone, and then reviews the recording; it also teaches each question in four **Steps**, the **Methods**, and holds the learner's **Stories**. Local-only, and keeps nothing in browser storage but **Step** progress.
_Avoid_: Interview simulator, mock, room page

**Interviewer**:
Who asks the questions in the **Practice Room**: a 3D figure in one of six looks (Layers, Bars, Rings, Drops, Dots, Face) that waits, asks, listens or thinks, in one of three tones (Friendly, Direct, Quiet), speaking in a voice on the learner's computer unless they choose an online one.
_Avoid_: Bot, avatar, persona

## Self-test

**Question**:
A multiple-choice check on one **Topic**, with an explanation of the right answer and a link to the **Step** that teaches it.
_Avoid_: Quiz item, check

**Question Bank**:
The **Questions** of a **Topic**, or the pooled **Questions** of all **Topics** in a **Module**. Behavioural **Topics** have none.
_Avoid_: Quiz, test, exam
