// The foundation visuals by widget id (`<!-- widget: v-… -->` in site/content/pages). Each reads the
// generated token data (with the measured facts of scripts/lib/visuals.mjs) or the icon set;
// scripts/lib/visuals-md.mjs writes the same facts into the Markdown twins.
import { useRouter } from '../router';
import type { VisualTokenData } from './shared';
import { RedlineScene, SpaceScale } from './spacing';
import { ElevationSteps, MotionCurves, ShapePresets } from './shape';
import { Margins, ScreenShots } from './screens';
import { AppIcons, IconGallery, IconGrid, IconInText, IconTiles } from './icons';
import { Numerals, TypeFloor, TypePlot } from './typography';
import { BrandDerivation, BrandPlane, BrandSheets, ColourLadder, ColourVision, ContrastMatrix, ContrastScale, MoneyColours } from './colour';

export function VisualWidget({ id, arg }: { id: string; arg: string | null }) {
  const { loaded } = useRouter();
  const data = loaded.tokens as VisualTokenData | null;
  if (!data?.visuals) return null;
  const v = data.visuals;
  const body = (() => {
    switch (id) {
      case 'v-colour-ladder': return <ColourLadder v={v} />;
      case 'v-contrast-scale': return <ContrastScale v={v} />;
      case 'v-contrast-matrix': return <ContrastMatrix v={v} />;
      case 'v-brand-derivation': return <BrandDerivation v={v} />;
      case 'v-brand-plane': return <BrandPlane v={v} brands={data.brands} />;
      case 'v-brand-sheets': return <BrandSheets v={v} brands={data.brands} />;
      case 'v-colour-vision': return <ColourVision v={v} />;
      case 'v-money-colours': return <MoneyColours v={v} />;
      case 'v-space-scale': return <SpaceScale data={data} />;
      case 'v-redline': return <RedlineScene data={data} scene={arg ?? 'row'} />;
      case 'v-type-plot': return <TypePlot data={data} />;
      case 'v-type-floor': return <TypeFloor />;
      case 'v-numerals': return <Numerals />;
      case 'v-shape-presets': return <ShapePresets data={data} />;
      case 'v-elevation': return <ElevationSteps data={data} />;
      case 'v-motion-curves': return <MotionCurves data={data} />;
      case 'v-screens': return <ScreenShots arg={arg} />;
      case 'v-margins': return <Margins />;
      case 'v-icon-gallery': return <IconGallery data={data} />;
      case 'v-icon-grid': return <IconGrid data={data} />;
      case 'v-icon-text': return <IconInText data={data} />;
      case 'v-icon-tiles': return <IconTiles />;
      case 'v-app-icons': return <AppIcons v={v} data={data} />;
      default: return <p className="docs-muted">Unknown visual {id}{arg ? ` (${arg})` : ''}.</p>;
    }
  })();
  return <div className="docs-widget docs-vwidget" data-widget={id}>{body}</div>;
}
