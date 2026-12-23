# AGENTS.md - Repository Guide for AI Agents

This is a **VitePress documentation website** for the smtc2web project (a live music display tool).
Chinese is the source language; blog posts may have an English sibling (see
[Bilingual content](#bilingual-content)).

## Build Commands

```bash
# Install dependencies
pnpm install

# Development server
pnpm docs:dev

# Build for production
pnpm docs:build

# Preview production build
pnpm docs:preview

# Scaffold a new blog post (interactive; also reads piped stdin)
pnpm new
```

## Project Structure

```
.
├── .vitepress/
│   ├── config.mts          # site config, nav/sidebar, RSS, sitemap
│   ├── posts.data.mjs      # build-time loader for Chinese posts
│   ├── posts-en.data.mjs   # build-time loader for English posts
│   ├── wiki.data.mjs       # build-time loader for wiki pages
│   ├── theme/              # custom theme (see UI Theme)
│   ├── cache/              # build cache (gitignored)
│   └── dist/               # build output (gitignored)
├── index.md                # homepage (layout: home)
├── about.md                # about page
├── privacy.md              # privacy policy
├── contact.md              # contact page
├── screenshots.md          # screenshots page
├── download.md             # download page
├── posts/                  # blog: foo.md plus optional foo.en.md
├── wiki/                   # docs (Chinese only)
├── scripts/                # new.js, wait-for-pages-deploy.mjs, ping-explore.mjs
├── public/                 # static assets
└── package.json
```

## Bilingual content

- Chinese is the source. English pages are sibling files with an `.en` suffix:
  `posts/foo.md` → `posts/foo.en.md`, `posts/index.md` → `posts/index.en.md`.
- The blog language switch only appears when the `.en.md` sibling exists;
  `CustomLayout.vue` computes it from `posts-en.data.mjs`.
- Two feeds are generated in `config.mts` `buildEnd()`: `feed.xml` (Chinese posts) and
  `feed.en.xml` (English posts).
- Only `posts/` is translated. `wiki/`, the top-level pages, `nav` and `sidebar` stay Chinese.
- Translation rules live in `.agents/skills/translation/SKILL.md`
  (`.codebuddy/` is a symlink to `.agents/`).

## Blog posts

- No Markdown `# H1` in `posts/*.md`. The visible `<h1>` is rendered from frontmatter
  `title` by `CustomLayout.vue`; a body H1 would duplicate it.
- Frontmatter: `date`, `title`, `author`, `category`, plus optional `tags` and `description`.
- Bare HTML tags in body text (`<select>`, `<datalist>`) break the build, because Markdown is
  compiled as a Vue SFC. Write them as inline code: `` `<select>` `` (no spaces inside the
  backticks).
- Scaffold new posts with `pnpm new` rather than writing frontmatter by hand.

## Architecture

- `config.mts` — `nav`, `sidebar`, sitemap, `lastUpdated`, local-search translations,
  `srcExclude` (this file and `scripts/**` are not published), and RSS in `buildEnd()`.
- `.vitepress/posts.data.mjs`, `posts-en.data.mjs` and `wiki.data.mjs` are build-time content
  loaders. Post counts, word counts and the home-page ticker all derive from them. Never
  hard-code these numbers.
- `.vitepress/download.data.mjs` reads the latest release from `download.md` frontmatter
  (`version`, `date`, `changelog`); the home page's "latest release" comes from it instead of
  the newest blog post. Bump the frontmatter when releasing a new version.
- `.vitepress/theme/CustomLayout.vue` wraps the default layout: blog H1 and meta block,
  breadcrumb, language switch, Bilibili aside card, and Giscus comments. Comments are currently
  off — `COMMENTS_ENABLED = false`; flip it to re-enable.
- `.vitepress/theme/EndfieldHome.vue` is the real home page; `index.md` only sets `layout: home`.
- `.vitepress/theme/index.ts` imports `endfield.css` then `style.css`, and injects Matomo
  analytics in the browser only.
- `scripts/new.js` is CommonJS; the other scripts are ESM `.mjs`.
- `buildEnd()` also writes `_redirects` for Cloudflare Pages from `wikiRedirects` in
  `config.mts`. When a wiki page's path changes, add an entry there so the old URL 301s to
  the new one; each entry also emits the `.html` variant of the source path. The
  `dev-wiki-redirects` Vite plugin (dev only) serves the same table as real 301s under
  `pnpm docs:dev`, so the redirects can be checked locally.

## Code Style Guidelines

### TypeScript/JavaScript

- Use double quotes for strings
- Use semicolons
- 2-space indentation
- Use `satisfies` keyword for type annotations (see `theme/index.ts`)

### Markdown

- Use YAML frontmatter for page metadata
- Chinese language content preferred
- Use level-2 (`##`) and level-3 (`###`) headings for structure
- Code blocks specify language when applicable

### VitePress Configuration

- Config file: `.vitepress/config.mts` (TypeScript)
- Theme config: `.vitepress/theme/index.ts`
- Follow existing navigation structure in `nav` and `sidebar`
- Use `cleanUrls: true` (URLs without `.html` extension)

### File Naming

- Use kebab-case for markdown files (e.g., `change-fonts.md`)
- Use descriptive names for content files
- Static assets go in `public/` directory

## Important Notes

- No test suite is configured
- No linting/formatting tools are set up
- This is a documentation site only (no application code)
- Site is deployed to Cloudflare Pages through its Git integration (output `.vitepress/dist`).
  `.github/workflows/ping-explore.yml` only waits for that deployment
  (`scripts/wait-for-pages-deploy.mjs`) and then pings Kite Explore (`scripts/ping-explore.mjs`).
- Uses pnpm as package manager

## Common Tasks

Adding a blog post:
1. Run `pnpm new` and fill in the prompts
2. Write the body with no Markdown H1
3. Optionally add `posts/<same-name>.en.md` for the English version

Adding a new wiki page:
1. Create `.md` file in appropriate `wiki/` subdirectory
2. Add entry to sidebar in `.vitepress/config.mts`
3. Use frontmatter for metadata if needed

Updating navigation:
- Edit `nav` array in `.vitepress/config.mts` for top navigation
- Edit `sidebar` object for left sidebar structure

## Dependencies

- `vitepress`: ^1.6.4 (documentation framework)
- Vue 3 (via VitePress)

## UI Theme (终末地风味)

The site is skinned with an "Arknights: Endfield"-flavoured industrial theme.
Everything lives in `.vitepress/theme/`:

```
.vitepress/theme/
├── index.ts            # entry: imports endfield.css, style.css, then reka.css
├── endfield.css        # the part kit (buttons, record rows, eyebrows, command bar, ...)
├── style.css           # maps VitePress onto that kit + home, code, tables, footer
├── reka.css            # default Reka UI skin: remaps --ef-* tokens, restores radii/shadows
├── ThemeSwitcher.vue   # navbar style switch (Reka UI / 终末地), persisted in localStorage
├── EndfieldHome.vue    # home page: wordmark, icon frame, latest posts
├── CustomLayout.vue    # slot layout: page title strip, post meta, language switch, Bilibili card
├── DownloadGuide.vue   # download page: platform/arch/format selector and download links
├── Giscus.vue          # comment embed (currently disabled in CustomLayout.vue)
├── contours/           # faint background contour lines (SVG)
└── fonts/              # Saira variable font (SIL OFL 1.1) + licence
```

`endfield.css` holds the reusable `ef-` parts; `style.css` maps VitePress's own classes onto them. `reka.css` is loaded last and carries the default Reka UI look, copied from the desktop app's `src/styles/variables.css`.

**Two switchable styles.** `<html data-ui-theme>` is either `reka` (default) or `endfield`. A bootstrap script in `config.mts` `head` sets it before paint; `ThemeSwitcher.vue` in `CustomLayout.vue`'s `nav-bar-content-after` / `nav-screen-content-after` slots changes it and stores the choice in `localStorage` under `smtc2web-ui-theme`. Both styles honour VitePress's light/dark switch (`html.dark`). To edit Reka tokens, change the `html[data-ui-theme="reka"]` / `html.dark[data-ui-theme="reka"]` blocks in `reka.css`; to edit Endfield, change the `:root` block in `style.css`.

**Endfield variant card** — change the palette in one place, the `:root` block in `style.css`:

- variant: `standard` (accent yellow `#FFFA00` / paper neutral / cut standard / ground contours / density standard / motion full)
- main visual: the home cut-corner frame holding the product icon (`public/pics/favicon.png`, the crab with headphones) with a plate that spells out the signal chain (Windows media session → local service `/api/now` → theme page → browser · OBS)
- page types: home is a showcase page; blog, wiki and the other pages are reading pages

Rules that keep it consistent:

- One accent colour only, fill only, and only for "here / pressable / look at this". Never use it as a line or text on the light theme.
- Red is for deleting things and nothing else. Radius is always 0; no shadows, glows or decorative gradients.
- A cut corner means "pressable" (buttons, tags, chips, pagers); body text and pictures stay square.
- Latin labels are wide and upper case with 0.14em tracking; Chinese keeps normal tracking and bold weight.
- Numbers, dates and word counts come from the build-time loaders (see Architecture) — never hard-code them.
- All motion is disabled under `prefers-reduced-motion: reduce`.

When adding a page or a part, reuse the `ef-` classes from `endfield.css` instead of
inventing colours or borders. The three-colour strip appears in exactly two places:
the top edge of the command bar and under a page title.

## Git

Never commit:
- `node_modules/`
- `.vitepress/dist/`
- `.vitepress/cache/`

These are already in `.gitignore`.
