import type { CSSProperties } from 'react';
import type {
  BackgroundConfig,
  BorderConfig,
  BoxEdges,
  CornerRadii,
  ShadowConfig,
  ModalElementNode,
  ContainerStyleConfig,
} from './types';

export function formatEdges(e: BoxEdges): string {
  return `${e.top}px ${e.right}px ${e.bottom}px ${e.left}px`;
}

export function formatRadii(r: CornerRadii): string {
  return `${r.tl}px ${r.tr}px ${r.br}px ${r.bl}px`;
}

export function formatBorder(b: BorderConfig): string {
  if (b.style === 'none' || b.width <= 0) return 'none';
  return `${b.width}px ${b.style} ${b.color}`;
}

export function formatShadow(s: ShadowConfig): string {
  if (s.blur === 0 && s.spread === 0 && s.x === 0 && s.y === 0) return 'none';
  return `${s.inset ? 'inset ' : ''}${s.x}px ${s.y}px ${s.blur}px ${s.spread}px ${s.color}`;
}

export function formatBackground(bg: BackgroundConfig): string {
  if (bg.mode === 'linear-gradient') {
    return bg.gradientVia
      ? `linear-gradient(${bg.gradientAngle}deg, ${bg.gradientFrom}, ${bg.gradientVia}, ${bg.gradientTo})`
      : `linear-gradient(${bg.gradientAngle}deg, ${bg.gradientFrom}, ${bg.gradientTo})`;
  }
  if (bg.mode === 'radial-gradient') {
    return bg.gradientVia
      ? `radial-gradient(circle at top center, ${bg.gradientFrom}, ${bg.gradientVia}, ${bg.gradientTo})`
      : `radial-gradient(circle at top center, ${bg.gradientFrom}, ${bg.gradientTo})`;
  }
  return bg.solidColor;
}

export function containerToStyle(
  c: ContainerStyleConfig,
  overrideWidth?: number,
  overridePadding?: BoxEdges
): CSSProperties {
  const animMap: Record<ContainerStyleConfig['animation']['preset'], string> = {
    scale: 'mfScaleIn',
    fade: 'mfFadeIn',
    'slide-up': 'mfSlideUp',
    'slide-down': 'mfSlideDown',
    none: 'none',
  };
  const animName = animMap[c.animation.preset];

  return {
    width: `${overrideWidth ?? c.width}px`,
    maxWidth: '100%',
    height: c.height === 'auto' ? 'auto' : `${c.height}px`,
    maxHeight: `${c.maxHeight}px`,
    padding: formatEdges(overridePadding ?? c.padding),
    margin: formatEdges(c.margin),
    background: formatBackground(c.background),
    border: formatBorder(c.border),
    borderRadius: formatRadii(c.radius),
    boxShadow: formatShadow(c.shadow),
    opacity: c.opacity,
    zIndex: c.zIndex,
    position: 'relative',
    overflowY: 'auto',
    overflowX: 'hidden',
    boxSizing: 'border-box',
    animation:
      animName === 'none'
        ? undefined
        : `${animName} ${c.animation.durationMs}ms ${c.animation.easing}`,
  };
}

export function elementToStyle(el: ModalElementNode, fontScale = 1): CSSProperties {
  const base: CSSProperties = {
    width: el.width,
    height: el.height,
    padding: formatEdges(el.padding),
    margin: formatEdges(el.margin),
    background: formatBackground(el.background),
    border: formatBorder(el.border),
    borderRadius: formatRadii(el.radius),
    boxShadow: formatShadow(el.shadow),
    opacity: el.opacity,
    fontFamily: el.typography.fontFamily,
    fontSize: `${Math.round(el.typography.fontSize * fontScale * 10) / 10}px`,
    fontWeight: el.typography.fontWeight,
    letterSpacing: `${el.typography.letterSpacing}px`,
    lineHeight: el.typography.lineHeight,
    color: el.typography.color,
    textAlign: el.typography.textAlign,
    zIndex: el.zIndex,
    boxSizing: 'border-box',
    transition: 'background 150ms ease, border-color 150ms ease, transform 150ms ease',
  };

  if (el.positionMode === 'absolute') {
    base.position = 'absolute';
    base.left = `${el.x}px`;
    base.top = `${el.y}px`;
  } else {
    base.position = 'relative';
    if (el.x !== 0 || el.y !== 0) {
      base.transform = `translate(${el.x}px, ${el.y}px)`;
    }
  }

  return base;
}
