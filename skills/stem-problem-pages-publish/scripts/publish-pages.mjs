#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const subjects = {
  math: { name: '數學', accent: '#365a93', surface: '#eaf0fa' },
  physics: { name: '物理', accent: '#17665b', surface: '#e4f0e9' },
  chemistry: { name: '化學', accent: '#a05034', surface: '#f7eae2' }
};

const { values: options } = parseArgs({
  options: {
    html: { type: 'string' },
    subject: { type: 'string' },
    title: { type: 'string' },
    description: { type: 'string', default: '' },
    slug: { type: 'string' },
    repo: { type: 'string' },
    overwrite: { type: 'boolean', default: false },
    'dry-run': { type: 'boolean', default: false },
    'preview-dir': { type: 'string' }
  }
});

function run(command, args, cwd) {
  return execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function validateOptions() {
  if (!options.html || !options.title?.trim() || !Object.hasOwn(subjects, options.subject)) {
    throw new Error('Required: --html <file> --title <text> --subject <math|physics|chemistry>');
  }
  if (options.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(options.slug)) {
    throw new Error('--slug must be lowercase English kebab-case.');
  }
  if (options.overwrite && !options.slug) throw new Error('--overwrite requires an explicit --slug.');
  if (options['preview-dir'] && !options['dry-run']) throw new Error('--preview-dir requires --dry-run.');
  const file = resolve(options.html);
  if (!file.toLowerCase().endsWith('.html') || !existsSync(file) || !statSync(file).isFile()) {
    throw new Error(`Standalone HTML file not found: ${file}`);
  }
  return file;
}

function resolveRepo() {
  const repo = options.repo || process.env.STEM_PROBLEM_PAGES_REPO ||
    `${options['dry-run'] ? 'example' : run('gh', ['api', 'user', '--jq', '.login'])}/stem-problem-solver-pages`;
  if (!/^[a-zA-Z0-9-]+\/[a-zA-Z0-9_.-]+$/.test(repo)) {
    throw new Error('--repo must have the form owner/repository.');
  }
  return repo;
}

function baseSlug() {
  return options.slug || options.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'lesson';
}

function readLesson(directory, subject, slug) {
  const metaPath = join(directory, 'meta.json');
  const htmlPath = join(directory, 'index.html');
  if (!existsSync(metaPath) || !existsSync(htmlPath)) throw new Error(`Incomplete lesson directory: ${directory}`);
  const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
  if (meta.subject !== subject || meta.slug !== slug || typeof meta.title !== 'string' ||
      typeof meta.description !== 'string' || !Number.isFinite(Date.parse(meta.createdAt))) {
    throw new Error(`Invalid lesson metadata: ${metaPath}`);
  }
  return meta;
}

function sameLesson(directory, meta, html) {
  return meta.title === options.title && meta.description === options.description &&
    readFileSync(join(directory, 'index.html')).equals(html);
}

function storeLesson(root, htmlPath) {
  const subject = options.subject;
  const subjectDir = join(root, 'lessons', subject);
  const html = readFileSync(htmlPath);
  const base = baseSlug();
  let slug = base;
  let suffix = 2;
  let previous;

  while (existsSync(join(subjectDir, slug))) {
    const directory = join(subjectDir, slug);
    previous = readLesson(directory, subject, slug);
    if (sameLesson(directory, previous, html)) return previous;
    if (options.overwrite) break;
    previous = undefined;
    slug = `${base}-${suffix++}`;
  }

  const directory = join(subjectDir, slug);
  mkdirSync(directory, { recursive: true });
  copyFileSync(htmlPath, join(directory, 'index.html'));
  const meta = {
    subject,
    slug,
    title: options.title,
    description: options.description,
    createdAt: previous?.createdAt || new Date().toISOString()
  };
  writeFileSync(join(directory, 'meta.json'), JSON.stringify(meta, null, 2) + '\n');
  return meta;
}

function readLibrary(root) {
  const lessons = [];
  for (const subject of Object.keys(subjects)) {
    const subjectDir = join(root, 'lessons', subject);
    if (!existsSync(subjectDir)) continue;
    for (const entry of readdirSync(subjectDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      lessons.push(readLesson(join(subjectDir, entry.name), subject, entry.name));
    }
  }
  return lessons.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.slug.localeCompare(b.slug));
}

function renderLessonCard(lesson) {
  const href = `lessons/${encodeURIComponent(lesson.subject)}/${encodeURIComponent(lesson.slug)}/`;
  const date = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(new Date(lesson.createdAt));
  return `<article class="lesson"><a href="${href}">
    <time datetime="${escapeHtml(lesson.createdAt)}">${escapeHtml(date)}</time>
    <h3>${escapeHtml(lesson.title)}</h3>
    ${lesson.description ? `<p>${escapeHtml(lesson.description)}</p>` : ''}
    <span class="action">開始解題 <span aria-hidden="true">→</span></span>
  </a></article>`;
}

function renderGallery(lessons) {
  const groups = Object.entries(subjects).map(([id, subject]) => {
    const items = lessons.filter(lesson => lesson.subject === id);
    return `<section id="${id}" aria-labelledby="heading-${id}" class="subject" style="--subject-accent:${subject.accent};--subject-surface:${subject.surface}">
      <div class="subject-heading"><h2 id="heading-${id}">${subject.name}</h2><span>${items.length} 題</span></div>
      <div class="lesson-list">${items.length ? items.map(renderLessonCard).join('\n') : '<p class="empty">尚無題目</p>'}</div>
    </section>`;
  });

  return `<!doctype html>
<html lang="zh-Hant-TW">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#f5f4ee">
  <title>解題實驗室｜題目總覽</title>
  <style>
    :root{color-scheme:light;--paper:#f5f4ee;--ink:#182e32;--muted:#586a68;--line:#dce2d9;--surface:#fffefa;--accent:#17665b;font-family:"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif}
    *{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);line-height:1.65}a{color:inherit;text-decoration:none}a:focus-visible{outline:3px solid #b27629;outline-offset:4px}
    .shell{max-width:1180px;margin:auto;padding:0 34px}.site-header{border-bottom:1px solid var(--line)}.site-header .shell{min-height:65px;display:flex;align-items:center;justify-content:space-between;gap:12px}.brand{font-size:19px;font-weight:750;letter-spacing:.02em}.total{font-size:13px;color:var(--muted)}
    main{padding-top:48px!important;padding-bottom:56px!important}h1{font-size:clamp(32px,4.8vw,52px);line-height:1.15;letter-spacing:-.035em;margin:0 0 13px}.intro{font-size:16px;color:var(--muted);margin:0 0 32px}.subjects{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px;align-items:start}
    .subject{min-width:0;border-top:3px solid var(--subject-accent);padding-top:16px}.subject-heading{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0 0 14px}.subject-heading h2{font-size:25px;color:var(--subject-accent);line-height:1.2;margin:0}.subject-heading span{color:var(--muted);font-size:13px;white-space:nowrap}.lesson-list{display:grid;gap:12px}
    .lesson{background:var(--surface);border:1px solid var(--line);border-radius:12px;overflow:hidden;transition:border-color .15s ease,box-shadow .15s ease}.lesson:hover{border-color:var(--subject-accent);box-shadow:0 4px 16px #182e320d}.lesson>a{display:flex;flex-direction:column;gap:7px;min-height:154px;padding:20px}.lesson>a:focus-visible{outline-offset:-4px}.lesson time{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}.lesson h3{font-size:19px;line-height:1.35;margin:0;overflow-wrap:anywhere}.lesson p{color:var(--muted);font-size:14px;line-height:1.65;margin:0;overflow-wrap:anywhere}.action{display:flex;align-items:center;justify-content:space-between;color:var(--subject-accent);font-size:13px;font-weight:700;background:var(--subject-surface);border-radius:6px;padding:8px 10px;margin-top:8px}.action span{font-size:17px}.empty{border:1px dashed #ccd7cb;border-radius:10px;margin:0;color:var(--muted);padding:20px;font-size:14px}
    @media(max-width:800px){.shell{padding-inline:22px}.subjects{grid-template-columns:1fr;gap:30px}main{padding-top:31px!important}.lesson>a{min-height:0}.subject-heading h2{font-size:23px}}
    @media(prefers-reduced-motion:reduce){.lesson{transition:none}}
  </style>
</head>
<body>
  <header class="site-header"><div class="shell"><a href="./" class="brand">解題實驗室</a><span class="total">共 ${lessons.length} 題</span></div></header>
  <main class="shell">
    <h1>題目總覽</h1>
    <p class="intro">依學科選擇題目，透過圖形、公式與逐步動畫理解解法。</p>
    <div class="subjects">${groups.join('\n')}</div>
  </main>
</body>
</html>
`;
}

function writePublication(root, htmlPath) {
  const lesson = storeLesson(root, htmlPath);
  writeFileSync(join(root, 'index.html'), renderGallery(readLibrary(root)));
  writeFileSync(join(root, '.nojekyll'), '');
  return lesson;
}

function publishToRepo(repo, htmlPath) {
  const info = JSON.parse(run('gh', ['repo', 'view', repo, '--json', 'nameWithOwner,isPrivate,defaultBranchRef']));
  if (info.isPrivate || info.defaultBranchRef?.name !== 'main') {
    throw new Error('The dedicated Pages repository must be public and use the main branch.');
  }
  const temp = mkdtempSync(join(tmpdir(), 'stem-pages-publish-'));
  const root = join(temp, 'repo');
  try {
    run('git', ['clone', '--depth', '1', '--branch', 'main', `git@github.com:${repo}.git`, root]);
    const lesson = writePublication(root, htmlPath);
    const lessonPath = join('lessons', lesson.subject, lesson.slug);
    run('git', ['add', '--', 'index.html', '.nojekyll', lessonPath], root);
    if (run('git', ['diff', '--cached', '--name-only'], root)) {
      run('git', ['commit', '-m', `Publish ${lesson.subject} lesson: ${lesson.slug}`], root);
      run('git', ['push', 'origin', 'main'], root);
    }
    return lesson;
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

function main() {
  const htmlPath = validateOptions();
  const repo = resolveRepo();
  let lesson;
  if (options['dry-run']) {
    const root = options['preview-dir'] ? resolve(options['preview-dir']) : mkdtempSync(join(tmpdir(), 'stem-pages-preview-'));
    mkdirSync(root, { recursive: true });
    lesson = writePublication(root, htmlPath);
    console.log(`PREVIEW_DIR=${root}`);
  } else {
    lesson = publishToRepo(repo, htmlPath);
  }
  const [owner, name] = repo.split('/');
  const galleryUrl = `https://${owner.toLowerCase()}.github.io/${name}/`;
  const lessonUrl = `${galleryUrl}lessons/${lesson.subject}/${lesson.slug}/`;
  console.log(`LESSON_URL=${lessonUrl}`);
  console.log(`GALLERY_URL=${galleryUrl}`);
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
