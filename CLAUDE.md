# LesCracks Platform

Tech learning platform: a blog, events and hackathons (registrations, team projects), courses
and exams, member profiles with badges and certificates, a newsletter, and a back office.
Monorepo: `backend/` (Spring Boot 3, Java 21, PostgreSQL, MinIO) and `frontend/` (React SPA,
Vite, TypeScript, Tailwind).

## Layout

- `backend/src/main/java/com/brandonkamga/lescracks/<module>/`: one package per business
  capability (`account`, `member`, `newsletter`, `taxonomy`, `content`, `event`, `engagement`,
  `recognition`, `exam`, `surprise`, plus `community`, `stats`, `mail`, `seo`, `storage` not yet on the module
  skeleton). `shared/` holds cross-cutting code only
- `backend/src/main/resources/db/migration/`: Flyway migrations `V{n}__description.sql`
- `frontend/src/`: `pages/` (public), `pages/admin/` (back office), `components/`, `services/`
  (every API call), `hooks/`, `contexts/`, `lib/` (pure helpers)
- `frontend/nginx.conf`: SPA, `/api` proxy, SEO bot routing
- `docker-compose.yml` (dev), `docker-compose.prod.yml` (prod, deployed by CI), `.env.example`

## Commands

| Where | Command | What |
| --- | --- | --- |
| root | `docker compose up -d` | PostgreSQL + MinIO for development, no `.env` needed |
| `backend/` | `./mvnw spring-boot:run` | API on :8080, profile `dev` |
| `backend/` | `./mvnw test` | unit tests and `@WebMvcTest` slices, no Docker |
| `backend/` | `./mvnw verify` | also the `*IT` suite on PostgreSQL via Testcontainers (Docker) |
| `frontend/` | `pnpm install`, `pnpm dev` | SPA on :5173, proxies `/api` to :8080 |
| `frontend/` | `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` | the checks CI runs |

Use `pnpm`, never `npm`. Before a commit, the checks of the area you touched must pass:
`./mvnw test` for the backend, `pnpm typecheck && pnpm lint` for the frontend.

## Rules that apply everywhere

- Code, identifiers, file names, branches, commits and comments are in English. French is only
  for what users read: UI text, page content, API error messages, emails
- Marketing copy never says "gratuit" and never mentions French or francophone audiences
- Comments explain why, never what. No file headers, no generated javadoc, no commented-out code
- Keep the Ink & Amber palette: anthracite surfaces (`#15171c`), one gold accent, the logo's own (`#d4af37`), for
  action, one hue per content type. The logo keeps its form and its colours
- The current controllers, DTOs and migrations are the truth; when a document disagrees, the
  code wins and the document gets fixed
- Backend, frontend and infrastructure conventions load from `.claude/rules/` when you work in
  those files

## Git workflow

- Never edit on `main` or `develop`: branch first, off `develop`, without tracking it:
  `git switch -c feature/x --no-track origin/develop` (`fix/`, `docs/`, `chore/` likewise;
  `hotfix/` branches off `main`)
- Commit as you go, in many small atomic commits: one per smallest change that stands alone and
  keeps the build green (a migration, a store method, a DTO, a route, a test, a component, a doc
  section). Never mix backend, frontend and docs, or refactoring and behaviour, in one commit
- Header `type(scope): description` (≤ 100 characters; types
  `feat fix perf refactor docs test build ci chore style revert`), checked by
  `scripts/git/check-commit-msg.sh`
- Never mention Claude, AI or a generation tool in a commit, PR title or PR body
- PRs target `develop` and are rebase-merged with `scripts/git/merge-to-develop.sh <pr>` once
  CI is green, so every atomic commit reaches `develop`. Only the maintainer merges `develop`
  into `main` (merge commit), which deploys. No release branches; `Branch name` CI enforces it
- Deploying never tags: only the maintainer turns production into a version (`vX.Y.Z`) with
  the `Tag a version` workflow. Never create, move or delete a tag yourself
- Once a PR is merged, `scripts/git/prune-branches.sh` removes the local branch
- The step-by-step lives in the `git-workflow` skill; the full policy in `CONTRIBUTING.md`

## Never

- `git push --force`, committing `.env`, hardcoding MinIO keys or Keycloak admin credentials
- Editing a Flyway migration that is already merged: add the next `V{n}` instead
- Restoring removed features: the Accompagnement 360 programme, applications, participations,
  ebooks, videos (removed in V24), CrackLab (dropped in V41; old `/cracklab` links redirect home)
  and the video tutorials (dropped in V66; old `/tutoriels` and `/talk` links redirect home)
- Inventing data the backend does not provide (progress, favourites, personalised history)

## Vocabulary

- **Article**: a blog post in the `articles` table (module `content`); the API and the
  frontend still call it a "resource" (`/api/resources`)
- **Rendez-vous**: an event as members see it, on screen and in addresses (`/rendez-vous`);
  the code, tables and API keep `event` (`/api/events`). Screens never say "événement"
- **Registration**: a member signed up for an event; **submission**: a hackathon team project
- **Certificate**: proof of participation in an event, checkable by anyone at
  `/attestations/{code}`; **badge**: a distinction awarded to a member
- **Exam**: a timed test leading to a certificate (`exams`). It is built in the back office as
  versions of steps and blocks; a published version never changes, and the platform never runs a
  candidate's code
- **Cours**: the courses tab (`/cours`), "coming soon": there is no course model yet. Screens
  never say "formation"
- **Rating** (`course_ratings`): a member's stars on a course they started, with a private word for
  the team. A course nobody rated shows five stars and « Nouveau », without a figure; the first real
  rating replaces them and they never enter the average
- **SEO snapshot**: server-rendered HTML that nginx serves to crawlers instead of the SPA

## Where to look

- Skills (`.claude/skills/`): `design-patterns` (backend architecture, mandatory for backend
  changes), `backend-endpoint`, `db-migration`, `frontend-page`, `seo-page`, `dev-setup`,
  `git-workflow`, plus UI and motion skills
- Subagents (`.claude/agents/`), each with an evidence-first report format:
  - `feature-planner` plans a feature from the code (read-only) → `feature-builder` builds it
    on a branch, committing as it goes
  - `bug-fixer` reproduces a bug with a failing test, fixes the cause, keeps the test
  - `schema-keeper` writes migrations and adapter changes, and the production checks they need
  - `dependency-upgrader` adopts a dependency bump from its official release notes
  - `architecture-reviewer` reviews a backend branch before a PR (read-only)
  - `release-verifier` checks production after a deployment (read-only, hook-guarded)
- Agent memory lives in `.claude/agent-memory/<agent>/` and is committed: review what agents
  write there like code. Agents that read external content (web pages, server output) keep none
