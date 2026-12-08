# Third-party assets

Fonts and icon sets bundled into the UI (SPEC §20 Looks) and into the documentation site. Each is installed from npm and embedded in the build; its licence travels with its package. The look `aluminium` bundles no font: it asks for the machine's system font.

| Asset | Used by | Package | Licence | Copyright | Source |
|---|---|---|---|---|---|
| Geist and Geist Mono (variable, `woff2`) | documentation site (`sor docs`), `cmd/sor/fonts/` | `geist` 1.5.1 | SIL Open Font License 1.1 | 2023 Vercel, in collaboration with basement.studio | https://github.com/vercel/geist-font |
| Inter (variable, `woff2`) | look `linen` | `@fontsource-variable/inter` | SIL Open Font License 1.1 | 2016 The Inter Project Authors | https://github.com/rsms/inter |
| Roboto (variable, `woff2`) | look `ceramic` | `@fontsource-variable/roboto` | SIL Open Font License 1.1 | 2011 The Roboto Project Authors | https://github.com/googlefonts/roboto-classic |
| Lucide icons | look `linen` | `@iconify-json/lucide` | ISC | Lucide Contributors; portions 2013–2022 Cole Bemis, as part of Feather (MIT) | https://github.com/lucide-icons/lucide |
| Tabler Icons | look `aluminium` | `@iconify-json/tabler` | MIT | 2020–2024 Paweł Kuna | https://github.com/tabler/tabler-icons |
| Material Symbols (outlined) | look `ceramic` | `@iconify-json/material-symbols` | Apache License 2.0 | Google LLC | https://github.com/google/material-design-icons |
| Fluent UI System Icons | look `graphite` | `@iconify-json/fluent` | MIT | Microsoft Corporation | https://github.com/microsoft/fluentui-system-icons |

- The SIL Open Font License lets the font be bundled and redistributed with software; the font itself is not sold on its own and keeps its name and licence. Full text: https://openfontlicense.org/open-font-license-official-text/
- ISC and MIT let the icons be used, copied, modified and distributed, with the copyright and licence notice kept. Full texts: https://github.com/lucide-icons/lucide/blob/main/LICENSE, https://github.com/tabler/tabler-icons/blob/main/LICENSE, https://github.com/microsoft/fluentui-system-icons/blob/main/LICENSE
- The Apache License 2.0 lets the icons be used, copied, modified and distributed, with the licence and its notices kept and changes stated (the icons are used as published). Full text: https://github.com/google/material-design-icons/blob/master/LICENSE
