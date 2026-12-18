# Lesson data and rendering contract

The input to `scripts/render-lesson.mjs` is a JSON document and a small problem-specific canvas renderer. The output is one standalone HTML file using `assets/lesson-template.html`.

## Lesson JSON

Use this structure. All MathML values are fragments within an implicit `<math><mrow>…</mrow></math>` element; write literal mathematical symbols or standard XML escapes.

```json
{
  "subject": "math",
  "slug": "linear-equation",
  "title": "解一次方程式",
  "topic": "代數",
  "description": "練習解一次方程式並代回驗算。",
  "question": "解方程式 2x + 3 = 11。",
  "note": "假設 x 為實數。",
  "grid": true,
  "legend": [{ "label": "等式兩側", "color": "#17665b" }],
  "diagramCaption": "兩邊執行相同運算。",
  "steps": [
    {
      "title": "將兩邊同時減去 3",
      "short": "消去常數",
      "tag": "等量公理",
      "duration": 5,
      "animationDuration": 0.8,
      "formulas": ["<mn>2</mn><mi>x</mi><mo>=</mo><mn>11</mn><mo>−</mo><mn>3</mn>"],
      "reason": "等式兩邊減去相同的數，仍維持相等。",
      "result": "2x = 8",
      "description": "等式左側消去 3，右側由 11 減為 8。",
      "diagram": { "left": "2x", "right": "8", "operation": "−3" }
    },
    {
      "title": "將兩邊除以 2 並驗算",
      "short": "求出 x",
      "tag": "答案",
      "duration": 5,
      "formulas": ["<mi>x</mi><mo>=</mo><mfrac><mn>8</mn><mn>2</mn></mfrac><mo>=</mo><mn>4</mn>"],
      "reason": "兩邊同除以非零數 2。代回原式，2 × 4 + 3 = 11。",
      "result": "x = 4",
      "description": "兩側同除以 2，得到 x = 4。",
      "diagram": { "left": "x", "right": "4", "operation": "÷2" }
    }
  ],
  "exam": {
    "items": [
      { "formula": "<mn>2</mn><mi>x</mi><mo>+</mo><mn>3</mn><mo>=</mo><mn>11</mn>" },
      { "formula": "<mn>2</mn><mi>x</mi><mo>=</mo><mn>8</mn>" },
      { "text": "答", "formula": "<mi>x</mi><mo>=</mo><mn>4</mn>" }
    ]
  }
}
```

`subject`, `slug`, `title`, `description`, `question`, `steps`, and `exam.items` are required. `topic`, `note`, `grid`, `legend`, and `diagramCaption` are optional. Each step requires `title`, `short`, `duration` (positive seconds), `formulas` (an array, empty for a non-calculation step), `reason`, `description` (the accessible text equivalent of the figure), and `diagram` (an object). `tag`, `result`, `caption`, and `animationDuration` are optional. `animationDuration` is between zero and the step duration; the default is a short 0.65-second reveal.

For exam work, each item contains `text`, `formula`, or both. The last item is visually separated as the answer. If a sketch belongs on the exam paper, also provide `exam.diagram` (a scene object), `exam.diagramDescription`, and optional `exam.diagramCaption`. A short purely algebraic calculation may omit the sketch. Use the smallest number of lines that preserves the reasoning necessary for credit.

MathML examples:

| Notation | Fragment |
| --- | --- |
| Fraction | `<mfrac><mi>a</mi><mi>b</mi></mfrac>` |
| Square and root | `<msup><mi>x</mi><mn>2</mn></msup>` and `<msqrt><mi>x</mi></msqrt>` |
| Subscript | `<msub><mi>F</mi><mi>A</mi></msub>` |
| Signed value | `<mo>−</mo><mn>8</mn><msub><mi>F</mi><mn>0</mn></msub>` |
| Absolute value | `<mrow><mo>&#124;</mo><mi>x</mi><mo>&#124;</mo></mrow>` |
| Chemical formula | `<msub><mi mathvariant="normal">H</mi><mn>2</mn></msub><mi mathvariant="normal">O</mi>` |
| Inequality | `<mi>x</mi><mo>&lt;</mo><mn>5</mn>` |

Use `<mrow>` for compound numerators, denominators, and arguments. Prefer separate formula entries to wrapping one oversized expression. Avoid HTML/CSS markup inside MathML fragments.

## Diagram renderer

The `diagram.js` file defines `drawScene(ctx, scene, progress, tools)`. The shared player clears and prepares a 760 × 420 logical canvas on every frame, passes the current step's `diagram` data and normalized animation progress (0–1), and handles timing, seeking, replay, and reduced motion. Do not create timers or store animation-dependent state in the renderer. Compute every position directly from the scene and progress.

The supplied `tools` object contains `width`, `height`, `colors` (`ink`, `muted`, `accent`, `result`, `positive`, `negative`, `paper`), and methods:

```js
tools.line(x1, y1, x2, y2, color, weight, dash);
tools.circle(x, y, radius, fill, stroke, weight);
tools.text(value, x, y, size, color, weight, align);
tools.arrow(x1, y1, x2, y2, progress, color, weight);
```

Use the supplied colors or standard Canvas APIs for a problem-specific illustration. Keep labels large enough to read when the 760-unit diagram is scaled to a phone. For an algebra balance, for example, show the actual two sides on equal-height pans, reveal the operation above them, then change the contents at the next step. For a physics problem, show meaningful motion or force vectors at known coordinates. For chemistry, draw labeled species and conserved atoms/ions whenever they explain the calculation.

When `exam.diagram` is present, define a second `drawExamScene(ctx, scene, tools)` function. Its logical canvas is 760 × 220, with a white background and monochrome `tools.colors`. Draw a clean, compact, static sketch that a student could reproduce by hand. Use the same quantities and directions as the interactive solution. Place dimension labels, arrows, and key symbols without crowding or adding decorative detail.

The `index.html` output can be opened directly without a server, dependencies, or a network connection. Test its actual behavior in a browser before publication. The bundled example in `examples/three-point-coulomb-force/` shows a complete physics lesson with an annotated interactive diagram and a concise exam sketch.
