---
name: stem-problem-pages-publish
description: Publish a completed interactive math, physics, or chemistry problem explanation as a standalone HTML lesson to a dedicated GitHub Pages site, preserving past lessons in a subject-organized homepage. Use when the user asks to upload, publish, or share a STEM problem-solving webpage online.
---

# STEM Problem Pages Publish

Publish interactive lessons to `<github-login>/stem-problem-solver-pages` by default. The gallery is generated from the published lesson metadata and groups lessons into Mathematics, Physics, and Chemistry.

Requires Node.js 20+, Git over SSH, and authenticated GitHub CLI (`gh`).

## Publish a lesson

When the user authorizes publication, verify that the HTML and its title/description contain only information suitable for a public website. Check that the lesson can run as a standalone HTML file and that its math, diagrams, and interactions work. Embed local assets in the HTML or otherwise make them independently available before publishing.

Use an English kebab-case slug and choose the appropriate subject (`math`, `physics`, or `chemistry`). The first three subjects are displayed in Traditional Chinese on the homepage.

```bash
node "$publisher_skill_dir/scripts/publish-pages.mjs" \
  --html "$lesson_html" \
  --subject physics \
  --slug three-point-coulomb-force \
  --title "三點電荷的庫侖力" \
  --description "逐步計算三個等距點電荷的作用力與合力。"
```

Set `publisher_skill_dir` to the actual installed skill folder and `lesson_html` to the verified standalone page. For an existing shared site, pass its repository explicitly with `--repo` or use the local `STEM_PROBLEM_PAGES_REPO` setting. Publishing uses the current machine's authenticated GitHub account and SSH setup.

The script clones the dedicated repository into a temporary directory, adds the lesson at `lessons/<subject>/<slug>/`, regenerates `index.html`, commits only the publication files, and pushes to `main` over SSH. Existing lessons and links are preserved. Identical retries are idempotent. A new lesson with a conflicting slug receives a numeric suffix. Pass `--overwrite --slug <existing-slug>` only when the user requests an update to that specific lesson.

Options:

- `--html <file>` — required standalone HTML file.
- `--subject <math|physics|chemistry>` — required classification.
- `--title <text>` — required display title.
- `--description <text>` — optional short, public lesson summary.
- `--slug <name>` — optional URL slug, recommended for non-Latin titles.
- `--repo <owner/repo>` — override the default repository, or set `STEM_PROBLEM_PAGES_REPO`.
- `--dry-run [--preview-dir <dir>]` — generate a local, inspectable gallery without Git or network access. Use a dedicated preview directory when accumulating several preview lessons.
- `--overwrite` — update an explicitly selected subject and slug.

## First-time site setup

When the user asks to create a new public site, create a dedicated public repository with an initial `main` branch, publish the initial lesson, and configure GitHub Pages to serve the root directory from `main`.

```bash
gh repo create <owner>/stem-problem-solver-pages --public --add-readme
# Run the publication command above with --repo <owner>/stem-problem-solver-pages.
gh api --method POST repos/<owner>/stem-problem-solver-pages/pages \
  -f 'source[branch]=main' -f 'source[path]=/'
```

Check existing repository and Pages configuration before creating or enabling either. The normal publisher expects the dedicated repository to already exist and use `main`. If a push is rejected because another publication updated the repository, rerun from a fresh checkout after confirming the previous publication state.

## Verify and share

The script prints `LESSON_URL` and `GALLERY_URL`. Verify the deployed homepage lists the lesson under its subject, its card links to the standalone lesson, and the lesson page works on mobile. Check GitHub Pages deployment status if the public URL is still building. Share both links with the user once the site is available.

GitHub reference: [Configure a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and [Pages REST endpoints](https://docs.github.com/en/rest/pages/pages).
