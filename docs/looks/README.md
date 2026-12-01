# Look mockups

Mockups of the candidate looks for the UI, kept as reference. They are not part of the build.

- `looks.pdf`: the board, one page per screen and look.
- `screens/`: the raw screens of the board, PNG, 1440 x 900.
- `src/`: the Node scripts that generate the mockups (Playwright, Inter, Lucide, Tabler, Material Symbols). Kept for their values; run `npm install` there to regenerate. `build3.mjs` assembles the board.

Naming: `fm` is the look `mac`, `fg` the look `material`, `fi` the look `craft`, `dense` the captures of the real app. Screens: `A` list, `B` detail, `D` dashboard, `E` time entry, `K` component sheet.
