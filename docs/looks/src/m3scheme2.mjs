import { argbFromHex, hexFromArgb, Hct, SchemeTonalSpot, MaterialDynamicColors } from '@material/material-color-utilities';
const names = ['primary','onPrimary','primaryContainer','onPrimaryContainer','inversePrimary','secondary','onSecondary','secondaryContainer','onSecondaryContainer','tertiary','tertiaryContainer','onTertiaryContainer','error','onError','errorContainer','onErrorContainer','surface','surfaceDim','surfaceContainerLowest','surfaceContainerLow','surfaceContainer','surfaceContainerHigh','surfaceContainerHighest','onSurface','onSurfaceVariant','outline','outlineVariant','inverseSurface','inverseOnSurface'];
const out = {};
for (const dark of [false, true]) { const s = new SchemeTonalSpot(Hct.fromInt(argbFromHex('#3567a8')), dark, 0); const o = {}; for (const n of names) o[n] = hexFromArgb(MaterialDynamicColors[n].getArgb(s)); out[dark ? 'dark' : 'light'] = o; }
console.log(JSON.stringify(out, null, 1));
