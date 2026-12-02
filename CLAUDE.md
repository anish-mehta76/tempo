# Tempo — instructions for Claude Code

Tempo turns the urge to open a distracting app into a short flashcard session that earns screen time. Spec: `docs/PROPOSAL.md`. Build plan, phases and agent split: `PLAN.md`. Follow PLAN.md phase by phase.

## Rules
- Current target: **web PWA on GitHub Pages** (`base: '/tempo/'`, hash routing). Native iOS comes later; keep `src/core/` pure TypeScript with no React/DOM imports so it ports to Swift.
- Every UI color, size, radius and animation comes from `src/design/tokens.css` and `src/design/motion.ts`. Don't hardcode values in components.
- Aesthetic: Apple Music. Dark, translucent, typographic, slow gradients. No greens, confetti, badges, cartoonish bounce. Respect `prefers-reduced-motion`.
- Subagents edit only the paths they own (PLAN.md §3). Integration happens in the main session.
- Seed content must be original (no copied Anki decks or textbook text).
- Social features use clearly labeled mock data until a backend exists. Never collect precise location.
- Before finishing any task: `npm run build && npm test` must pass.
- Commit small and often. Don't push unless asked.

## Commands
- `npm run dev` · `npm run build` · `npm test` · `npm run preview`
