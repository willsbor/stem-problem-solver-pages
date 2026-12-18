---
name: stem-problem-solver
description: Solve a math, physics, or chemistry problem from text or an uploaded problem image and create a standalone interactive teaching webpage with step-by-step derivations, textbook-style MathML equations, animated diagrams, and a compact exam-ready model answer. Connect to stem-problem-pages-publish when the user asks to publish the completed lesson.
---

# STEM Problem Solver

Create an interactive lesson that teaches how to solve the problem, then shows how to write the solution on an actual exam paper. Use Traditional Chinese (Taiwan) by default, and match the learner's level and requested language.

## 1. Understand and solve the problem

- Transcribe the problem accurately, including any diagram, symbols, units, values, and answer choices. If an unreadable or ambiguous detail affects the answer, clarify it or show the relevant conditional solutions.
- Identify the subject (`math`, `physics`, or `chemistry`), known conditions, target quantity, assumptions, and suitable method.
- Work out the solution before creating the lesson. Verify the result independently: substitute into the original equations, check domains and extraneous roots, check units/signs and conservation laws, or balance atoms and charge, as appropriate.
- Use the question's requested rounding, units, directional convention, and answer format. When data only determines a symbolic answer or a ratio, present that result explicitly.

## 2. Write the teaching sequence

Create a structured `lesson.json` using [the lesson format](references/lesson-format.md). Divide the derivation into meaningful steps, typically 4–10 depending on the problem. Each step contains one mathematical or conceptual change, the reason for it, properly typeset equations, and a corresponding diagram state.

Use subject-appropriate visuals: an equation balance, number line, geometric construction, or function plot for math; a labeled force diagram, motion path, graph, or circuit for physics; atom/charge counts, reaction diagrams, or mole ratios for chemistry. Use actual values and label directions and units. Animate the changing quantity or relation that helps explain the calculation. Preserve a complete, intelligible picture on manual navigation and under reduced motion.

Write formulas as native MathML fragments, including true fractions, roots, exponents, and subscripts. Break long derivations into lines that fit a phone. Keep mathematical formulas and explanatory text separate.

## 3. Add the exam-ready model answer

After the teaching steps, always include a separate **考卷標準答案** section. Show what the student would actually write to earn credit in the available answer space:

- Essential givens or sign convention, governing formula, necessary substitutions and calculations, and the boxed or clearly marked answer with units/directions.
- One compact black-and-white sketch if a diagram is necessary or useful for the solution. Include only the labels, arrows, axes, or quantities needed to justify the work.
- Use concise expressions and short lines. Aim for a few lines and one small sketch for ordinary calculation problems; allow more space when the problem requires a full proof or derivation.

The interactive walkthrough can explain why each operation is valid in detail. The model answer retains all grading-relevant work and fits ordinary exam-paper space. The template renders this answer separately, provides a direct link at the end of the walkthrough, and uses a print-friendly layout.

## 4. Generate and verify the interactive HTML

Use the reusable standalone template and generator. Create the problem's `lesson.json` and `diagram.js` in its own local lesson directory. See [the format and renderer contract](references/lesson-format.md) and the portable [Coulomb force example](references/examples/three-point-coulomb-force/lesson.json) with its [diagram renderer](references/examples/three-point-coulomb-force/diagram.js). Resolve paths relative to the installed skill directory so the tool works from any workspace.

```bash
node "$solver_skill_dir/scripts/render-lesson.mjs" \
  --lesson "$lesson_dir/lesson.json" \
  --diagram "$lesson_dir/diagram.js" \
  --output "$lesson_dir/index.html"
```

Set `solver_skill_dir` to the actual installed skill folder and `lesson_dir` to the problem's local source folder. For new problems, save the output as `index.html` next to the problem's `lesson.json` and `diagram.js`. To smoke-test a fresh installation, use the two files in `references/examples/three-point-coulomb-force/` as inputs and write the output to a temporary directory.

The generated HTML contains lesson data, styles, native MathML, diagrams, and the shared player in one file. It opens directly in a browser, with previous/next, direct step selection, autoplay, pause, timeline seeking, replay, and keyboard controls. The step durations and deterministic diagram renderer retain the structure for a future video workflow.

Before delivery, inspect the actual generated page. Check the calculation and final answer, formulas (especially fractions and dense lines), diagram state and progression, navigation/playback, mobile layout, and the compact exam section. If a screenshot or diagram was provided, confirm the reconstruction against the original. Correct errors before publishing.

## 5. Publish when requested

When the user asks for the lesson to be published or shared online, read the sibling [`stem-problem-pages-publish` skill](../stem-problem-pages-publish/SKILL.md) and execute its publication workflow after the HTML is verified. Pass the generated HTML, subject, slug, title, and public description from `lesson.json`. Use the existing dedicated GitHub Pages repository and preserve previous lessons. Return both the lesson URL and the categorized gallery URL after verifying their availability.

If the user requests an update to an existing published lesson, keep its subject and slug and use the publisher's explicit overwrite option. A local-only request ends with the verified HTML file.
