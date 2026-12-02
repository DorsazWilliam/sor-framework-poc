# Third-party assets

Fonts and icon sets bundled into the UI (SPEC §20 Looks). Each is installed from npm and embedded in the build; its licence travels with its package. The look `mac` bundles no font: it asks for the machine's system font.

| Asset | Used by | Package | Licence | Copyright | Source |
|---|---|---|---|---|---|
| Inter (variable, `woff2`) | look `craft` | `@fontsource-variable/inter` | SIL Open Font License 1.1 | 2016 The Inter Project Authors | https://github.com/rsms/inter |
| Lucide icons | look `craft` | `@iconify-json/lucide` | ISC | Lucide Contributors; portions 2013–2022 Cole Bemis, as part of Feather (MIT) | https://github.com/lucide-icons/lucide |
| Tabler Icons | look `mac` | `@iconify-json/tabler` | MIT | 2020–2024 Paweł Kuna | https://github.com/tabler/tabler-icons |
| Fluent UI System Icons | look `dense` | `@iconify-json/fluent` | MIT | Microsoft Corporation | https://github.com/microsoft/fluentui-system-icons |

- The SIL Open Font License lets the font be bundled and redistributed with software; the font itself is not sold on its own and keeps its name and licence. Full text: https://openfontlicense.org/open-font-license-official-text/
- ISC and MIT let the icons be used, copied, modified and distributed, with the copyright and licence notice kept. Full texts: https://github.com/lucide-icons/lucide/blob/main/LICENSE, https://github.com/tabler/tabler-icons/blob/main/LICENSE, https://github.com/microsoft/fluentui-system-icons/blob/main/LICENSE
