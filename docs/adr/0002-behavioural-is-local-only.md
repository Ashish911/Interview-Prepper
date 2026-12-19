# The Behavioural Section is local-only

Behavioural Topics and Stories describe real experiences at named employers, colleagues, and personal weaknesses, so they are excluded from the deployed site and only appear when running locally. Tech Stack and System Design are public. Do not "fix" the build to include Behavioural: publishing it would expose that content to future interviewers and the people in the Stories.

## Considered Options

- **Publish with names anonymised**: still exposes weaknesses and personal framing to anyone with the URL.
- **IP allow-listing or auth on the deployment**: the likely way to bring Behavioural online later; deferred because it adds infrastructure v1 doesn't otherwise need.
