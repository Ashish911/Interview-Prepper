# Source Documents are a reference, not the rendered content

Each Topic has a markdown Source Document in the repo, gathered from the internet with Claude and ChatGPT and checked by me against the sources it cites, and the Topic's interactive content (Steps, visuals, Questions) is built from it rather than rendered directly out of it. The document is the cheap, curated context Claude reads when generating or extending a Topic — and later the context for a tutor bot — while the Topic is free to add presentation (analogies, animated visuals) the document can't express. To stop the two drifting, the Topic may never contradict its Source Document, and any new *fact* a Topic introduces is written back into the document.

## Considered Options

- **Render the site straight from the document** (markdown split into Steps): no duplication, but forces the document into a presentation shape and limits what a Step can do.
- **Content only in code, no document** (how the reference sites work): no duplication, but loses the gathered reference material and makes every regeneration or tutor-bot answer start from scratch.
