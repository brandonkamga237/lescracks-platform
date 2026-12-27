---
paths:
  - "frontend/**"
---

# Frontend conventions

- Import through the `@/` alias, never `../../`
- Every API call goes through `src/services/`: `api.ts` for public and member endpoints,
  `adminApi.ts` for the back office. Components never call `fetch`
- `services/http.ts` is the only fetch wrapper. It sends either the session cookie
  (`credentials: 'include'`, local sign-in) or an OIDC bearer token (Google/GitHub members),
  never both
- The API base comes from `ENV.API_BASE_URL` (`src/config/env.ts`); never hardcode a URL
- Tailwind only; no inline style unless the value is computed at runtime. Radix primitives live
  in `components/ui/`
- Props are typed with `interface XxxProps`
- Pages are PascalCase files under `pages/` and are loaded with `React.lazy` in `App.tsx`;
  hooks are `useXxx` under `hooks/`; pure helpers go to `lib/`
- Session state comes from `useSession()`; do not read auth state any other way
- Text on screen is in French; identifiers, props and comments are in English
- Validate with `pnpm typecheck && pnpm lint && pnpm build`. A browser check against API
  fixtures proves the UI, not the integration with the live backend

## Three places, three frames

- **The landing** (`/` for a visitor): a showcase. `SiteHeader` and `SiteFooter` only link to
  the landing's own sections; the platform is entered through its calls to action
- **The platform** (every other public or member page): one layout route, `SiteShell`, around
  all of them in `App.tsx`. The sidebar and the phone bars stay put, only the content changes.
  A member gets Dashboard (`/`) and the spaces, with their account under their name at the foot
  of the sidebar; a visitor gets the spaces and a way to join. Pages render their content only, never a frame of their own. A space still
  marked `soon` stays out of the phone's bottom tabs and is linked from the footer
- **The airlock** (sign-in, sign-up, password reset, welcome, links opened from an email):
  without any menu. Signing in, signing up and a new password use `AuthSplit`, the gold block of
  the logo joined to the form; the others use `AuthShell`
- The back office keeps `AdminLayout`

## Building pages

- Back office screens are built from `components/admin/kit/`: `RecordTable` for a list, `RowMenu`
  for its actions, `Workspace` for one item and its parts. A big deletion asks for the name
- Compose pages from shared layers, never from page-local copies:
  - `components/ui/`: design primitives without domain knowledge, variants with `cva`
    (`Button`, `Badge`, `ArrowCircle`, `ListRow`, `SectionHeading`, `SpaceHeader`,
    `TextField`, `SearchField`, `PillTabs`, `Pager`, `CategoryChip`, `EmptyState`,
    `ErrorState`, `Loading`, `Skeleton`…)
  - `components/motion/`: `Stagger`, which honours reduced motion itself. The landing has one
    gesture (the gold line over the article of the moment); add no decorative motion
  - `components/site/`: the frames (`SiteShell`, `AuthShell`) and the landing chrome
  - `components/space/`: the platform's sidebar, phone bars and tabs
  - domain pieces in their area (`events/EventRow`, `blog/ArticleRow`, `member/`,
    `recognition/CertificateLookup`); `components/landing/` only holds landing sections
- One component per role. Buttons are `ui/button` (`primary` once per screen, `secondary`,
  `quiet`); `.btn-primary` and `.btn-secondary` belong to the back office. Fields are `.input`
  or `TextField`. An empty list is an `EmptyState` (a true sentence and a way out, no icon), a
  failure an `ErrorState` with its retry, a wait a `Loading` of placeholders in the content's shape
- Two shapes carry most pages: a catalogue is `catalog/CatalogLayout` around `CatalogRow` cards
  (its filters appear only when they separate something), and a course, an exam or a rendez-vous
  is a `layout/DetailLayout`, read on the left, act in the side card. The way back to a list is
  `ui/back-link`, on a wide screen only: a phone has it in the top bar
- Controls use `rounded-control`, cards `rounded-card`; `rounded-full` is for chips and avatars
- Inside the platform, design for the phone first: compact page headers, filters in a bottom
  sheet rather than a row that hides most of them, a sticky search, and data keyed in `useApi` so
  a page comes back at once. Articles are browsed by their covers (`ArticleCard`); `ArticleRow` is
  for a short list beside something else
- No decorative line in the platform: no divider between rows, no outline around a card. Blocks
  are told apart by space and by their ground (`bg-card`, `bg-tint/N`). A border is kept for what
  it says: a field, a chosen answer, a table or a figure inside an article
- `ui/lead-panel`, the gold block joined to a dark panel like the logo, holds the one thing that
  matters on a screen: once per screen
- What announces or suggests (a reminder, a course to try, a notice) carries a `DismissButton` and
  `useSnooze`: it goes away for a few days, never for good. What is under way for the member (an
  open exam, a course begun, a registration) has no cross
- The site installs as an app (PWA): `public/site.webmanifest`, and `public/sw.js`, which only
  answers failed page loads with `offline.html` and must never cache the bundles. Phones still in
  the browser are invited to install by `components/install/` (`InstallAppBanner`,
  `InstallAppCard`): **one tap installs, or nothing is shown**, never a set of instructions, so iOS
  and in-app browsers get no offer. `lib/installPrompt.ts` keeps Chrome's prompt, `useInstallNudge`
  decides when (second page of a visit, once per visit, two weeks after "Plus tard")
- Rich text has one editor, `components/editor/` (`RichEditor` to write, `RichText` to read), used
  by the article studio and the exams. Text is Markdown: a new kind of block needs its round trip in
  `extensions/markdown.test.ts`, and, for articles, `lib/articleMarkdown.ts`, `ArticleRenderer` and
  `seo/api/SnapshotBody.java`. A picture in an exam is private: the text keeps `exam-image:{key}`
- Lessons have blocks articles do not: `:::files`, `:::compare`, `:::steps`, `:::reveal` and `:::trace`
  (one `+++ title` per panel, closed by `:::`), `:icon[name]` (`lib/lessonIcons.ts`), and a file name
  with highlighted lines on a code fence (```` ```java Bill.java {4-6} ````). Their crawler version is
  `seo/api/SnapshotMarkdown.java`. A lesson shows two levels of titles whatever its author typed:
  `lib/lessonSections.ts` raises them and lists them in the course outline
- Links, social accounts and the platform spaces live in `config/site.ts`; never hardcode the
  community URL or a space's route in a component
- Behaviour shared by several components is a hook (`useNewsletter`, `useScrolledPast`,
  `useActiveSection`, `useScrollLock`, `useClock`); formatting and rules are `lib/` helpers
- Colours come from the theme (`gold-*`, `noir-*`, `line`, `t1`–`t4`, `ease-out`), not from
  arbitrary values
- Two themes, light and dark, following the device unless the reader picks one (`ThemeChoice`,
  `lib/theme.ts`); the back office stays dark. Public screens take their colours from role tokens
  (`bg-page`, `bg-tint/N`, `text-t1`, `border-line`, `text-gold-ink`, `shadow-float`), never from
  `white` or `black`, which are kept for text on gold and for veils over images and videos
- The seasonal event (`components/surprise/`, route `/surprise`) opens and closes on the server's
  clock alone: `useSurprise` asks `/api/surprise` and only measures the time since. `SurpriseTeaser`
  (countdown bar, keeper) is mounted once in `App.tsx`, outside the routes, and what is behind the
  door is a lazy chunk never fetched before it opens. Its night colours are the `yule-*` tokens.
  `/surprise` never scrolls: `shelfPage` works out how many gifts fit and the rest is on the next
  page; the `short:` variant lays the scenes out for a phone held sideways
