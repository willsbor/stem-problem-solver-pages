# Antigravity 安裝 Prompt

請在這台電腦的 Antigravity 安裝我已公開的兩個 STEM 解題 skills，來源為同一個 GitHub 倉儲的 `main` 分支：

- https://github.com/willsbor/stem-problem-solver-pages/tree/main/skills/stem-problem-solver
- https://github.com/willsbor/stem-problem-solver-pages/tree/main/skills/stem-problem-pages-publish

請實際完成以下工作：

1. 從 `https://github.com/willsbor/stem-problem-solver-pages.git` 取得這兩個 `skills/` 子資料夾的完整內容（包含 `SKILL.md`、`scripts/`、`assets/`、`references/` 及範例）。先閱讀檔案，將這兩個 skill 安裝到此電腦 Antigravity 實際使用的 skills 目錄；讓它們位於同一個父資料夾，保留相對路徑。依既有專案的 skill 管理慣例選擇安裝位置，並避免覆蓋其他 skills。
2. 確認兩個 skill 都能被 Antigravity 發現，使用其各自的 skill 名稱檢查入口 `SKILL.md`，必要時重新載入技能目錄。
3. 確認 Node.js 20 以上。以 `stem-problem-solver/references/examples/three-point-coulomb-force/` 內的 `lesson.json` 和 `diagram.js` 透過 `render-lesson.mjs` 產生一份暫存 HTML，確認有互動解題、MathML 公式、動畫，以及最後的「考卷標準答案」。接著用 `publish-pages.mjs --dry-run` 驗證可串接發布、物理分類及首頁生成。安裝測試只產生本機預覽。
4. 日後我要求解題並發布時，先用 `stem-problem-solver` 解題並驗證，再用 `stem-problem-pages-publish` 發布。已建立的公開網站為 `https://willsbor.github.io/stem-problem-solver-pages/`。發布時明確使用 `--repo willsbor/stem-problem-solver-pages`，保留既有題目與學科分類；使用這台電腦自己的 GitHub CLI 登入與 SSH 權限，安裝過程不需要匯入任何 token、金鑰或其他電腦的私有設定。
5. 完成後告訴我兩個 skill 的安裝位置、Antigravity 辨識結果、範例網頁路徑、離線發布預演結果，以及未來如何直接呼叫 `stem-problem-solver`。

請以繁體中文（台灣）回覆。
