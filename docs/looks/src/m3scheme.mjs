import { argbFromHex, hexFromArgb, Hct, SchemeTonalSpot, MaterialDynamicColors } from '@material/material-color-utilities';
const s = new SchemeTonalSpot(Hct.fromInt(argbFromHex('#3567a8')), false, 0);
const names = ['primary','onPrimary','primaryContainer','onPrimaryContainer','secondary','secondaryContainer','onSecondaryContainer','tertiary','tertiaryContainer','onTertiaryContainer','error','surface','surfaceDim','surfaceContainerLowest','surfaceContainerLow','surfaceContainer','surfaceContainerHigh','surfaceContainerHighest','onSurface','onSurfaceVariant','outline','outlineVariant','inverseSurface','inverseOnSurface'];
const o = {}; for (const n of names) o[n] = hexFromArgb(MaterialDynamicColors[n].getArgb(s));
console.log(JSON.stringify(o, null, 1));
