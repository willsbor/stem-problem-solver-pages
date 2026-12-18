#!/usr/bin/env node

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: {
  lesson: { type: 'string' }, diagram: { type: 'string' }, output: { type: 'string' }
} });

function requireText(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${field} must be nonempty text.`);
}

function requireObject(value, field) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${field} must be an object.`);
}

function validate(lesson, renderer) {
  requireObject(lesson, 'lesson');
  for (const field of ['title', 'question', 'description', 'slug']) requireText(lesson[field], field);
  if (!['math', 'physics', 'chemistry'].includes(lesson.subject)) throw new Error('subject must be math, physics, or chemistry.');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(lesson.slug)) throw new Error('slug must be lowercase kebab-case.');
  if (!Array.isArray(lesson.steps) || !lesson.steps.length) throw new Error('At least one teaching step is required.');
  for (const [index, step] of lesson.steps.entries()) {
    const prefix = `steps[${index}]`;
    requireObject(step, prefix);
    for (const field of ['title', 'short', 'reason', 'description']) requireText(step[field], `${prefix}.${field}`);
    requireObject(step.diagram, `${prefix}.diagram`);
    if (!Number.isFinite(step.duration) || step.duration <= 0) throw new Error(`${prefix}.duration must be positive.`);
    if (step.animationDuration !== undefined && (!Number.isFinite(step.animationDuration) || step.animationDuration < 0 || step.animationDuration > step.duration)) {
      throw new Error(`${prefix}.animationDuration must be between zero and duration.`);
    }
    if (!Array.isArray(step.formulas)) throw new Error(`${prefix}.formulas must be an array.`);
    for (const formula of step.formulas) requireText(formula, `${prefix}.formulas entry`);
  }
  if (lesson.legend !== undefined) {
    if (!Array.isArray(lesson.legend)) throw new Error('legend must be an array.');
    for (const entry of lesson.legend) {
      requireObject(entry, 'legend entry');
      requireText(entry.label, 'legend label');
      if (!/^#[0-9a-f]{6}$/i.test(entry.color)) throw new Error('legend color must be a six-digit hex color.');
    }
  }
  requireObject(lesson.exam, 'exam');
  if (!Array.isArray(lesson.exam.items) || !lesson.exam.items.length) throw new Error('The exam model answer requires at least one item.');
  for (const [index, item] of lesson.exam.items.entries()) {
    requireObject(item, `exam.items[${index}]`);
    if (!item.text && !item.formula) throw new Error(`exam.items[${index}] needs text or a formula.`);
    if (item.text !== undefined) requireText(item.text, `exam.items[${index}].text`);
    if (item.formula !== undefined) requireText(item.formula, `exam.items[${index}].formula`);
  }
  if (lesson.exam.diagram) {
    requireObject(lesson.exam.diagram, 'exam.diagram');
    requireText(lesson.exam.diagramDescription, 'exam.diagramDescription');
    if (!/\bfunction\s+drawExamScene\s*\(/.test(renderer)) throw new Error('A diagram in the exam answer requires drawExamScene().');
  }
  if (!/\bfunction\s+drawScene\s*\(/.test(renderer)) throw new Error('The renderer must define drawScene().');
  if (/<\/script\b/i.test(renderer)) throw new Error('The renderer must not contain a closing script tag.');
  new Function(renderer);
}

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function main() {
  if (!values.lesson || !values.diagram || !values.output) throw new Error('Required: --lesson <json> --diagram <js> --output <html>');
  const input = resolve(values.lesson);
  const diagram = resolve(values.diagram);
  const output = resolve(values.output);
  if (!output.toLowerCase().endsWith('.html') || output === input || output === diagram) throw new Error('Output must be a distinct HTML file.');
  const lesson = JSON.parse(readFileSync(input, 'utf8'));
  const renderer = readFileSync(diagram, 'utf8');
  validate(lesson, renderer);

  const templatePath = fileURLToPath(new URL('../assets/lesson-template.html', import.meta.url));
  const template = readFileSync(templatePath, 'utf8');
  const data = JSON.stringify(lesson, null, 2).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e');
  const rendererSource = renderer.trim().split('\n').map(line => line.trim() ? `    ${line.trimEnd()}` : '').join('\n');
  const html = template
    .replace('__LESSON_TITLE__', () => escapeHtml(lesson.title))
    .replace('__LESSON_DATA__', () => data)
    .replace('__DIAGRAM_RENDERER__', () => rendererSource);
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, html);
  console.log(`LESSON_HTML=${output}`);
  console.log(`SUBJECT=${lesson.subject}\nSLUG=${lesson.slug}\nSTEPS=${lesson.steps.length}\nDURATION=${lesson.steps.reduce((sum, step) => sum + step.duration, 0)}s`);
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
