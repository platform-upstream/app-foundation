/**
 * Design-language rules for the phone audit (app-foundation registry module `design`).
 * Registry-owned: do not edit in an application; `frontend-registry check` fails on any change.
 * Run with the `phone-audit` module:
 *
 *   import { designAudit } from './design-audit.js';
 *   const findings = await auditPage(page, designAudit({ skip: ['…app skips'] }));
 *
 *   ds-small-text    text under 14 px, except the module's 12 px places (tab labels, badges,
 *                    sidebar counts); replaces the built-in small-text check
 *   ds-text-inset    text closer than 8 px to the side of its visible box (filled, framed or
 *                    ringed; a line under a band is not a box); round marks (badges, chips with initials, avatars) are left out;
 *                    in a box that scrolls sideways the side with more content beyond is no edge
 *   ds-overlap       the visible text of two elements overlaps (text clipped by an overflow box
 *                    counts only where it shows, transparent text not at all; floating layers such
 *                    as the tab capsule, the top bar and sticky heads cover the content by design)
 *   ds-contrast      text against its opaque background under WCAG AA (4.5:1, 3:1 from 24 px or
 *                    19 px bold); text over images, gradients or glass is left to axe, transparent
 *                    text (a placeholder that holds a width) is not read
 *   ds-head-overlap  the top bar's title text under Back or a head button
 *   ds-sheet-foot    a sheet's foot in another tone than the sheet, or more room under its last
 *                    button than the bottom space once
 *   ds-sheet-overflow an open sheet's body wider inside than its box (it would swipe sideways)
 *   ds-field-overflow a form field wider than its box (iOS date inputs)
 *   ds-overlay       an open dialog or [aria-modal] layer with a shell part (head, tab bar,
 *                    sidebar, footer) on top of it (elementFromPoint at the shell's parts)
 *   ds-overlay-scroll an open overlay that scrolls sideways or shows a scrollbar although its
 *                    content fits the window (a tall sheet keeps its height by design)
 *   ds-double-scroll an element that scrolls both ways (two scrollbars)
 *   ds-glued-text    two texts side by side on one line with no space between ("StandCloudflare");
 *                    read-out-only text (.ds-sr, clipped copies), letters cut off by an
 *                    ellipsis and the parts of a picture (role="img", a rolling number) do not count
 *   ds-segment-cut   a segment (or radiogroup) with an option outside its track, a clipped
 *                    label, or a track past the window
 *   ds-text-on-image text of a row, link or button over its own image, photo or avatar (a name
 *                    that starts inside the photo); badges placed on purpose (absolute) excepted,
 *                    as text or as the picture over a face's initials; text an ellipsis or a line
 *                    clamp cuts off counts only where it shows
 *   ds-segment-parts a segment of 3 or more options where two neighbours that are not chosen
 *                    have no visible line between them (they read as loose words)
 *   ds-label-break   a word in a label (button, option, entry, row title, menu item) torn
 *                    across two lines without hyphenation
 *   ds-desktop-block beside the sidebar: the content block off-centre (±8; not with
 *                    data-ds-align="start" or .ds-page--wide), the footer slot's content off the
 *                    block's centre, a settings page outside .ds-content, anything past the
 *                    window, columns more than 48 apart
 *   ds-no-glass      glass: a visible element with a backdrop-filter, or an open sheet, dialog or
 *                    [aria-modal] layer with a translucent fill (an app that chooses glass sheets
 *                    or the tab capsule skips it)
 *   ds-shadow-clip   a box's shadow (an elevation step, F164) cut by an ancestor that clips or
 *                    scrolls: past its padding box, or past the end of what it scrolls (a shadow
 *                    adds nothing to the scroll area); visible means at least 2 % opacity, the
 *                    window's own edge does not count. A scroller locked with overflow: hidden
 *                    (a sheet's scroll lock, data-scroll-locked) still counts as a scroller, the
 *                    nearest scroller is the last ancestor asked (what lies outside it is its own
 *                    matter), and a modal dialog or an open popover ends the search (the top
 *                    layer: F172)
 *   ds-lead-air      a row lead (36 px or higher) whose air to the hover/selection surface differs
 *                    left and top by more than 2 px
 *   ds-action-gap    two text actions side by side (no fill, no frame) closer than 16 px text to
 *                    text, or their hover surfaces closer than 8 px (also on a wrapped line); not
 *                    inside a dense grid ([data-ds-grid])
 *   ds-table-reach   a table wider than its box: the box scrolls sideways, the last column can be
 *                    scrolled into view, the end fades (data-more-end or a mask), the scrollbar
 *                    is not hidden (useTableReach, scroll-edges)
 *   ds-page-margin   page content (groups, sections, search, figures, panes) closer than 20 px
 *                    to the window side on a phone (under 900 px), also boxes outside .ds-content,
 *                    and a chip row whose first chip does not start on the content's text edge
 *                    (20 px on a phone; a wrapping row in a box or a row keeps its parent's edge)
 *
 * The audit's `ignore` selector holds for these rules too (an app's own marks, such as an initial
 * in a small circle, go there or carry aria-hidden).
 */
import type { AuditOptions, Finding, PlatformRule } from './phone-audit.js';

/** Where 12 px text is part of the design (the audit's 14 px floor does not apply). */
export const DESIGN_SMALL_TEXT_OK = '.ds-datelead__month, .ds-tiles[data-fit] .ds-tile__label, .ds-choices--compact .ds-choice__hint, .ds-tab__label, .ds-tab__count, .ds-badge, .ds-media__badge, .ds-segment--stacked .ds-segment__label, .nav-badge, .ds-sidebar__count, .ds-swatch, .ds-ichip';
/** Controls of the module judged like buttons (tap targets, text overflow). */
export const DESIGN_CONTROLS = '.ds-chip, .ds-segment__option, .ds-tabs__tab, .ds-tab, .ds-tile, .ds-row, .ds-option, .ds-menu__item, .ds-textaction, .ds-headbtn';
/** Round marks and the inside of fields: no text-inset rule. */
const INSET_SKIP = '.ds-datelead, .ds-pagelead, .ds-ichip, .ds-avatar, .ds-initials, .ds-badge, .nav-badge, .ds-sidebar__count, .ds-logo, .ds-check, .ds-switch, .ds-dot, input, textarea, select, .ds-swatch, .ds-skel, .ds-prose code';
/** Layers that float over or stick above the content and cover it by design. */
const FLOATING = '.ds-dock, .app-shell-nav, .ds-topbar, .ds-monthhead, .ds-actionbar, .ds-toasts, .ds-search--sticky';
/** Content that must keep the page margin; full-bleed rows (chips, tabs, month head) are separate. */
const MARGIN_BLOCKS = '.ds-content > :is(.ds-group, .ds-kv, .ds-section, .ds-search:not(.ds-search--sticky), .ds-search--sticky > .ds-search__box, .ds-stats, .ds-pane, .ds-suggest, .ds-ki, .ds-stack, .ds-empty, .ds-hero, .ds-dayhead, .ds-prose, .ds-table-wrap, .ds-actions)';

// An open modal sheet is always judged, also when `ignore` names its ancestor (an app's sheet
// route ignores '#root', the page under the scrim, and the <dialog> sits inside it); ':not(*)'
// matches nothing, so `el.closest(ignore)` is null
const ignoring = (ignore: string) => (ignore ? `:is(${ignore}):not(:has(dialog[open]))` : ':not(*)');

function baseRule(name: string, fn: (args: { name: string; ok: string; insetSkip: string; blocks: string; floating: string; ignore: string }) => Finding[], ignore: string): PlatformRule {
  return {
    name,
    // `ignore` given when the rules were built and the audit run's own (a route's ignore reaches
    // rules built once for every route)
    run: (page, context) => page.evaluate(fn, { name, ok: DESIGN_SMALL_TEXT_OK, insetSkip: INSET_SKIP, blocks: MARGIN_BLOCKS, floating: FLOATING, ignore: ignoring([...new Set([ignore, context?.ignore].filter(Boolean))].join(', ')) }),
  };
}

/** The rules alone (for apps that compose their own options); `ignore` (the audit's option,
 *  `designAudit` passes it) leaves an app's own marks out. The audit run's `ignore` (a route's)
 *  is added when the rules run. */
export function designRules(ignore?: string): PlatformRule[] {
  const rule = (name: string, fn: Parameters<typeof baseRule>[1]) => baseRule(name, fn, ignore ?? '');
  return [
    rule('ds-small-text', ({ name, ok, ignore }) => {
      const out: Finding[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const seen = new Set<Element>();
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!el || seen.has(el) || !n.textContent?.trim()) continue;
        seen.add(el);
        if (el.closest(ok) || el.closest(ignore) || el.closest('[aria-hidden="true"], .ds-sr, script, style, noscript')) continue;
        if (!el.checkVisibility({ visibilityProperty: true })) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        if (size < 13.99) out.push({ check: name, selector: el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : ''), text: n.textContent.trim().slice(0, 40), detail: `font-size ${size}px under 14px` });
      }
      return out;
    }),
    rule('ds-text-inset', ({ name, insetSkip, ignore }) => {
      const out: Finding[] = [];
      const vw = window.innerWidth;
      // A band in the page colour (a sticky month head over the page) is not a visible box
      const page = getComputedStyle(document.body).backgroundColor;
      const visibleBox = (s: CSSStyleDeclaration) => {
        const bg = s.backgroundColor;
        const filled = bg && bg !== 'transparent' && bg !== page && !/rgba\([^)]*,\s*0\)$/.test(bg) && !/\/\s*0\)$/.test(bg);
        const framed = parseFloat(s.borderLeftWidth) > 0 && s.borderLeftStyle !== 'none';
        // A ring is a shadow without offset that spreads (a frame); a line under a band is not.
        const ring = s.boxShadow !== 'none' && s.boxShadow.split(/,(?![^(]*\))/).some((shadow) => {
          const n = (shadow.replace(/(rgba?|color|oklab|oklch|lab|lch|hsla?)\([^)]*\)/g, '').match(/-?[\d.]+px/g) ?? []).map(parseFloat);
          return n.length >= 4 && n[0] === 0 && n[1] === 0 && (n[3] ?? 0) > 0;
        });
        return filled || framed || ring;
      };
      for (const el of document.querySelectorAll<HTMLElement>('body *')) {
        if (el.closest(insetSkip) || el.closest(ignore) || el.closest('[aria-hidden="true"], .ds-sr')) continue;
        if (!el.checkVisibility({ visibilityProperty: true })) continue;
        const s = getComputedStyle(el);
        if (!visibleBox(s)) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1 || r.width >= vw - 1) continue;
        // A box that scrolls sideways itself: text cut by its edge is scrolled away, not too close
        const scrolls = s.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1;
        // The box itself inside a scroller (inline code in a code block, a table cell): a side
        // the scroller cuts off, or one on its edge with more content beyond, is no edge
        // (read only when a text comes near a side)
        let cut: { left: boolean; right: boolean } | null = null;
        const cutSides = () => {
          if (cut) return cut;
          cut = { left: false, right: false };
          for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
            const acs = getComputedStyle(a);
            if (acs.overflowX === 'visible') continue;
            const ar = a.getBoundingClientRect();
            const more = /(auto|scroll)/.test(acs.overflowX) && a.scrollWidth > a.clientWidth + 1;
            if (r.right > ar.right + 0.5 || (more && a.scrollLeft + a.clientWidth < a.scrollWidth - 1 && ar.right - r.right < 8)) cut.right = true;
            if (r.left < ar.left - 0.5 || (more && a.scrollLeft > 0.5 && r.left - ar.left < 8)) cut.left = true;
          }
          return cut;
        };
        const range = document.createRange();
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          if (!n.textContent?.trim()) continue;
          const owner = n.parentElement;
          // Read-out-only text (a field's sr-only sign word) draws nothing near the side
          if (!owner || owner.closest(insetSkip) || owner.closest('[aria-hidden="true"], .ds-sr') || owner.closest(ignore)) continue;
          // The nearest visible box owns this text; deeper boxes are checked on their own.
          let box: HTMLElement | null = owner;
          while (box && box !== el && !visibleBox(getComputedStyle(box))) box = box.parentElement;
          if (box !== el) continue;
          range.selectNodeContents(n);
          // Only the part that shows: an overflow box between the text and `el` clips it. A box
          // that scrolls sideways (the text's own code block, a table, `el` itself) has no edge
          // where more content lies beyond it: text cut there, or ending just before it with
          // more columns behind, is scrolled, not too close.
          let clipLeft = -Infinity;
          let clipRight = Infinity;
          const scrollers: DOMRect[] = scrolls ? [r] : [];
          let openLeft = false;
          let openRight = false;
          if (scrolls) { openLeft ||= el.scrollLeft > 0.5; openRight ||= el.scrollLeft + el.clientWidth < el.scrollWidth - 1; }
          for (let e: HTMLElement | null = owner; e && e !== el; e = e.parentElement) {
            const cs = getComputedStyle(e);
            if (cs.overflowX === 'visible') continue;
            const cr = e.getBoundingClientRect();
            clipLeft = Math.max(clipLeft, cr.left);
            clipRight = Math.min(clipRight, cr.right);
            if (/(auto|scroll)/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 1) {
              scrollers.push(cr);
              openLeft ||= e.scrollLeft > 0.5;
              openRight ||= e.scrollLeft + e.clientWidth < e.scrollWidth - 1;
            }
          }
          for (const t of range.getClientRects()) {
            if (scrollers.some((sr) => t.left < sr.left - 0.5 || t.right > sr.right + 0.5)) continue;
            const tl = Math.max(t.left, clipLeft);
            const tr = Math.min(t.right, clipRight);
            if (tr - tl < 1) continue;
            let left = openLeft ? Infinity : tl - r.left;
            let right = openRight ? Infinity : r.right - tr;
            if (left < 7.5 && cutSides().left) left = Infinity;
            if (right < 7.5 && cutSides().right) right = Infinity;
            if (left < 7.5 || right < 7.5) {
              out.push({ check: name, selector: el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : ''), text: n.textContent.trim().slice(0, 40), detail: `text ${Math.round(Math.min(left, right))}px from the box side (8px)` });
              break;
            }
          }
        }
      }
      return out;
    }),
    rule('ds-overlap', ({ name, floating, ignore }) => {
      const out: Finding[] = [];
      const boxes: Array<{ el: Element; r: { left: number; right: number; top: number; bottom: number }; text: string; layer: Element | null }> = [];
      // The part of the window where an element's content shows: its overflow ancestors clip it.
      const clip = (el: Element) => {
        let c = { left: -Infinity, right: Infinity, top: -Infinity, bottom: Infinity };
        for (let e: Element | null = el; e && e !== document.documentElement; e = e.parentElement) {
          const s = getComputedStyle(e);
          if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
          const r = e.getBoundingClientRect();
          c = { left: Math.max(c.left, r.left), right: Math.min(c.right, r.right), top: Math.max(c.top, r.top), bottom: Math.min(c.bottom, r.bottom) };
        }
        return c;
      };
      // With a modal open, the rest of the page is inert under its backdrop: judge the modal only.
      const modal = [...document.querySelectorAll('dialog[open]')].find((d) => d.matches(':modal'));
      const walker = document.createTreeWalker(modal ?? document.body, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let n = walker.nextNode(); n && boxes.length < 600; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!el || !n.textContent?.trim() || el.closest(ignore) || el.closest('[aria-hidden="true"], .ds-sr, dialog:not([open]), [popover]:not(:popover-open)')) continue;
        // The body of a closed <details> has boxes (Chromium lays it out under content-visibility:
        // hidden) but is not shown: only its summary counts (F147)
        const fold = el.closest('details:not([open])');
        if (fold && !el.closest('summary')?.parentElement?.isSameNode(fold)) continue;
        if (!el.checkVisibility()) continue;
        const s = getComputedStyle(el);
        // Hidden, or drawn transparent (a placeholder that holds a width, as in a rolling number)
        if (s.visibility === 'hidden' || parseFloat(s.opacity) === 0 || s.color === 'transparent' || /^rgba\([^,]+,[^,]+,[^,]+,\s*0\)$|\/\s*0\)$/.test(s.color)) continue;
        range.selectNodeContents(n);
        const c = clip(el);
        // The floating layer the text is in (null: the content). Different layers cover each other
        // by design (a sticky month head passes under the tab capsule); within one layer they may not.
        const layer = el.closest(floating);
        for (const t of range.getClientRects()) {
          const r = { left: Math.max(t.left, c.left), right: Math.min(t.right, c.right), top: Math.max(t.top, c.top), bottom: Math.min(t.bottom, c.bottom) };
          if (r.right - r.left >= 1 && r.bottom - r.top >= 1) boxes.push({ el, r, text: n.textContent.trim().slice(0, 30), layer });
        }
      }
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i];
          const b = boxes[j];
          if (!a || !b) continue;
          if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el) || a.layer !== b.layer) continue;
          const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
          const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
          if (w > 2 && h > 2) out.push({ check: name, detail: `"${a.text}" overlaps "${b.text}"` });
        }
      }
      return out.slice(0, 20);
    }),
    rule('ds-contrast', ({ name, ignore }) => {
      const out: Finding[] = [];
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      const rgba = (css: string): [number, number, number, number] => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = '#000';
        ctx.fillStyle = css;
        ctx.fillRect(0, 0, 1, 1);
        const d = ctx.getImageData(0, 0, 1, 1).data;
        return [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0, (d[3] ?? 0) / 255];
      };
      const lum = ([r = 0, g = 0, b = 0]: number[]) => {
        const f = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const over = (top: number[], bottom: number[]) => { const a = top[3] ?? 1; return top.slice(0, 3).map((v, i) => v * a + (bottom[i] ?? 0) * (1 - a)); };
      const background = (el: Element | null): number[] | null => {
        const layers: number[][] = [];
        for (let e = el; e; e = e.parentElement) {
          const s = getComputedStyle(e);
          if (s.backgroundImage !== 'none' || (s.backdropFilter && s.backdropFilter !== 'none') || parseFloat(s.opacity) < 1) return null;
          const c = rgba(s.backgroundColor);
          if (c[3] > 0) layers.push(c);
          if (c[3] >= 0.999) break;
        }
        let base = [255, 255, 255];
        for (const layer of layers.reverse()) base = over(layer, base);
        return base;
      };
      const seen = new Set<Element>();
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!el || seen.has(el) || !n.textContent?.trim()) continue;
        seen.add(el);
        if (el.closest(ignore) || el.closest('[aria-hidden="true"], .ds-sr, [disabled], [aria-disabled="true"], dialog:not([open]), [popover]:not(:popover-open)')) continue;
        if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        const s = getComputedStyle(el);
        const bg = background(el);
        if (!bg) continue;
        const fg = rgba(s.color);
        // Text drawn transparent holds a place (a rolling number's width digit): nothing to read
        if (fg[3] === 0) continue;
        const f = fg[3] < 1 ? over(fg, bg) : fg.slice(0, 3);
        const l1 = lum(f);
        const l2 = lum(bg);
        const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        const size = parseFloat(s.fontSize);
        const large = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700);
        const min = large ? 3 : 4.5;
        if (ratio < min - 0.005) out.push({ check: name, selector: el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : ''), text: n.textContent.trim().slice(0, 40), detail: `contrast ${ratio.toFixed(2)}:1 under ${min}:1` });
      }
      return out;
    }),
    rule('ds-page-margin', ({ name, blocks, ignore }) => {
      const out: Finding[] = [];
      const vw = document.documentElement.clientWidth;
      if (vw >= 900) return out;
      for (const el of document.querySelectorAll<HTMLElement>(blocks)) {
        if (el.closest(ignore) || el.closest('dialog, .ds-sidebar, .ds-kit-mode')) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        if (r.left < 19.5 || vw - r.right < 19.5) out.push({ check: name, selector: el.tagName.toLowerCase() + '.' + el.className.trim().split(/\s+/)[0], detail: `${Math.round(Math.min(r.left, vw - r.right))}px from the window side (20px)` });
      }
      // A page without its content column (.ds-content): boxes and settings flush with the window
      const loose = new Set<string>();
      for (const el of document.querySelectorAll<HTMLElement>('.ds-group, .ds-settings, .ds-kv, .ds-pane')) {
        if (el.closest(ignore) || el.closest('.ds-content, dialog, [popover], .ds-sheet, .ds-sidebar, .pf-menu, .ds-kit-mode, .ds-swipe__acts') || !el.checkVisibility({ visibilityProperty: true })) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1 || (r.left >= 19.5 && vw - r.right >= 19.5)) continue;
        const key = el.tagName.toLowerCase() + '.' + el.className.trim().split(/\s+/)[0];
        if (loose.has(key)) continue;
        loose.add(key);
        out.push({ check: name, selector: key, detail: `${Math.round(Math.min(r.left, vw - r.right))}px from the window side (20px) outside the content column (.ds-content)` });
      }
      for (const row of document.querySelectorAll<HTMLElement>('.ds-chips, .ds-tabs')) {
        if (row.closest('dialog') || row.scrollLeft > 0) continue;
        // A wrapping chip row in a box or a row (ChipRow wrap) stays in its parent: only one
        // directly in the content column starts on its text edge
        if (row.classList.contains('ds-chips--wrap') && row.parentElement?.parentElement !== row.closest('.ds-content')) continue;
        const first = row.firstElementChild?.getBoundingClientRect();
        // The page's text edge: the content column's left padding (20 on a phone; on an iPad the
        // column is centred, so its edge moves with it).
        const content = row.closest<HTMLElement>('.ds-content');
        const edge = content ? content.getBoundingClientRect().left + parseFloat(getComputedStyle(content).paddingLeft) : 20;
        if (first && Math.abs(first.left - edge) > 0.5) out.push({ check: name, selector: '.' + row.className.trim().split(/\s+/)[0], detail: `first item at ${Math.round(first.left)}px (${Math.round(edge)}px)` });
      }
      return out;
    }),
    rule('ds-head-overlap', ({ name, ignore }) => {
      // The top bar's title text keeps clear of Back and the head buttons (a title under a button
      // has no text of its own to collide with, so ds-overlap does not see it)
      const out: Finding[] = [];
      for (const bar of document.querySelectorAll<HTMLElement>('.ds-topbar')) {
        if (bar.closest(ignore)) continue;
        const title = bar.querySelector<HTMLElement>('.ds-topbar__title');
        if (!title || !title.textContent?.trim() || !title.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
        const range = document.createRange();
        range.selectNodeContents(title);
        const clip = title.getBoundingClientRect();
        const texts = [...range.getClientRects()].map((t) => ({ left: Math.max(t.left, clip.left), right: Math.min(t.right, clip.right), top: t.top, bottom: t.bottom })).filter((t) => t.right - t.left > 1);
        for (const control of bar.querySelectorAll<HTMLElement>('a, button, [role="button"], input')) {
          if (title.contains(control) || !control.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
          const c = control.getBoundingClientRect();
          if (c.width < 1 || c.height < 1) continue;
          const hit = texts.some((t) => Math.min(t.right, c.right) - Math.max(t.left, c.left) > 1 && Math.min(t.bottom, c.bottom) - Math.max(t.top, c.top) > 1);
          if (hit) out.push({ check: name, selector: '.ds-topbar__title', text: title.textContent.trim().slice(0, 40), detail: `the title runs under ${control.getAttribute('aria-label') ?? control.textContent?.trim().slice(0, 20) ?? control.tagName.toLowerCase()}` });
        }
      }
      return out;
    }),
    rule('ds-sheet-foot', ({ name, ignore }) => {
      // A sheet's foot is its own surface (no band in another tone), and under its last button there
      // is no more room than the bottom space once (16 or the safe area, plus 1 px slack)
      const out: Finding[] = [];
      for (const sheet of document.querySelectorAll<HTMLElement>('dialog.ds-sheet[open]')) {
        const foot = sheet.querySelector<HTMLElement>(':scope > .ds-sheet__foot');
        if (!foot || sheet.closest(ignore)) continue;
        const bg = getComputedStyle(foot).backgroundColor;
        if (bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent' && bg !== getComputedStyle(sheet).backgroundColor) out.push({ check: name, selector: '.ds-sheet__foot', detail: `foot background ${bg} differs from the sheet` });
        const buttons = [...foot.querySelectorAll<HTMLElement>('button, a')].filter((b) => b.checkVisibility());
        if (!buttons.length) continue;
        const last = Math.max(...buttons.map((b) => b.getBoundingClientRect().bottom));
        const space = sheet.getBoundingClientRect().bottom - last;
        const allowed = Math.max(16, parseFloat(getComputedStyle(foot).paddingBottom) || 0) + 1;
        if (space > allowed) out.push({ check: name, selector: '.ds-sheet__foot', detail: `${Math.round(space)}px under the last button (${Math.round(allowed)}px)` });
      }
      return out;
    }),
    rule('ds-sheet-overflow', ({ name, ignore }) => {
      // Nothing in an open sheet is wider than its body: the body would swipe sideways on a phone
      // and an iPad (the body clips, the content is cut instead). A visually hidden box (React
      // Aria's hidden date input for autofill: a 1 px clipped wrapper, fixed at the window's edge)
      // and what is in it draw nothing and do not count
      const out: Finding[] = [];
      const hiddenBox = (el: Element, body: Element) => {
        for (let n: Element | null = el; n && n !== body; n = n.parentElement) {
          const s = getComputedStyle(n);
          const r = n.getBoundingClientRect();
          if (r.width <= 1 && r.height <= 1 && (s.overflow !== 'visible' || s.clipPath !== 'none' || s.clip !== 'auto')) return true;
        }
        return false;
      };
      for (const body of document.querySelectorAll<HTMLElement>('dialog[open] .ds-sheet__body')) {
        if (body.closest(ignore)) continue;
        const box = body.getBoundingClientRect();
        let widest: HTMLElement | null = null;
        let over = body.scrollWidth - body.clientWidth;
        for (const el of body.querySelectorAll<HTMLElement>('*')) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || !el.checkVisibility() || hiddenBox(el, body)) continue;
          // Inside a sideways scroller of its own (a chip row) it may run past the edge
          let clipped = false;
          for (let p = el.parentElement; p && p !== body; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') { clipped = true; break; }
          if (clipped) continue;
          const by = Math.max(r.right - box.right, box.left - r.left);
          if (by > 1 && by >= over) { over = by; widest = el; }
        }
        if (over > 1) out.push({ check: name, selector: widest ? widest.tagName.toLowerCase() + (typeof widest.className === 'string' && widest.className ? `.${widest.className.trim().split(/\s+/)[0]}` : '') : '.ds-sheet__body', detail: `${Math.round(over)}px wider than the sheet's body` });
      }
      return out;
    }),
    rule('ds-field-overflow', ({ name, ignore }) => {
      // A form field stays inside its box (iOS date inputs ignore width and grow past it). A field
      // in a visually hidden box (React Aria's hidden date input for autofill: a 1 px clipped
      // wrapper) draws nothing and does not count
      const out: Finding[] = [];
      const clippedAway = (el: Element) => {
        for (let n: Element | null = el.parentElement; n && n !== document.body; n = n.parentElement) {
          const s = getComputedStyle(n);
          const r = n.getBoundingClientRect();
          if (r.width <= 1 && r.height <= 1 && (s.overflow !== 'visible' || s.clipPath !== 'none' || s.clip !== 'auto')) return true;
        }
        return false;
      };
      for (const field of document.querySelectorAll<HTMLElement>('input:not([type="hidden"], [type="checkbox"], [type="radio"]), select, textarea')) {
        if (field.closest(ignore) || !field.checkVisibility({ visibilityProperty: true }) || clippedAway(field)) continue;
        const box = field.parentElement?.closest<HTMLElement>('.ds-field, .ds-sheet__body, .ds-group, form, .ds-content');
        if (!box) continue;
        const f = field.getBoundingClientRect();
        const b = box.getBoundingClientRect();
        if (f.width < 1) continue;
        if (f.right > b.right + 1 || f.left < b.left - 1) out.push({ check: name, selector: field.tagName.toLowerCase() + (field.getAttribute('type') ? `[type=${field.getAttribute('type')}]` : ''), detail: `${Math.round(Math.max(f.right - b.right, b.left - f.left))}px outside its box` });
      }
      return out;
    }),
    rule('ds-lead-air', ({ name, ignore }) => {
      // The hover or selection surface of a row keeps the same air round its lead on the left as
      // above it (a calendar leaf with 12 at the side and 6 above looks pushed against the edge)
      const out: Finding[] = [];
      for (const li of document.querySelectorAll<HTMLElement>('.ds-group > li')) {
        const lead = li.querySelector<HTMLElement>(':scope > .ds-row > .ds-row__lead > :first-child');
        if (!lead || li.closest(ignore) || !lead.checkVisibility()) continue;
        const after = getComputedStyle(li, '::after');
        if (after.content === 'none') continue;
        const l = lead.getBoundingClientRect();
        if (l.height < 36) continue;
        const r = li.getBoundingClientRect();
        const left = l.left - (r.left + (parseFloat(after.left) || 0));
        const top = l.top - (r.top + (parseFloat(after.top) || 0));
        if (Math.abs(left - top) > 2) out.push({ check: name, selector: lead.className && typeof lead.className === 'string' ? `.${lead.className.trim().split(/\s+/)[0]}` : lead.tagName.toLowerCase(), text: li.textContent?.trim().slice(0, 40), detail: `lead air ${Math.round(left)}px left, ${Math.round(top)}px above` });
      }
      return out;
    }),
    rule('ds-action-gap', ({ name, ignore }) => {
      // Text actions side by side ("Done", "Not for me"): 16 from text to text, and their hover
      // surfaces (the button's box) never closer than 8. Tabs, segments, menus and toolbars of
      // icons are one control and keep their own spacing.
      const out: Finding[] = [];
      const group = '[role="tablist"], [role="radiogroup"], [role="menu"], [role="toolbar"], .ds-segment, .ds-tabbar, .ds-tabs, .ds-sidebar, .ds-chips, .ds-menu, .ds-topbar, .ds-pager, [data-ds-grid]';
      const plain = (el: Element) => {
        const cs = getComputedStyle(el);
        const fill = cs.backgroundColor === 'rgba(0, 0, 0, 0)' || cs.backgroundColor === 'transparent';
        const frame = parseFloat(cs.borderTopWidth) > 0 || /inset 0px 0px 0px [1-9]/.test(cs.boxShadow);
        return fill && !frame;
      };
      const textBox = (el: Element) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0);
        // One line of words: a button with stacked text (a day in a week strip) is a tile, not a text action
        if (!rects.length || Math.max(...rects.map((r) => r.top)) - Math.min(...rects.map((r) => r.top)) > 2) return null;
        return { left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)) };
      };
      for (const a of document.querySelectorAll<HTMLElement>('button, a[href], [role="button"]')) {
        const b = a.nextElementSibling as HTMLElement | null;
        if (!b || !b.matches('button, a[href], [role="button"]') || a.closest(ignore) || a.closest(group)) continue;
        if (!a.checkVisibility() || !b.checkVisibility() || !plain(a) || !plain(b)) continue;
        if (!(a.textContent?.trim()) || !(b.textContent?.trim())) continue;
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        const sameLine = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top) > Math.min(ra.height, rb.height) / 2;
        if (!sameLine) continue;
        const ta = textBox(a);
        const tb = textBox(b);
        if (!ta || !tb) continue;
        const textGap = tb.left - ta.right;
        const boxGap = rb.left - ra.right;
        if (textGap < 15.5 || boxGap < 7.5) out.push({ check: name, selector: a.tagName.toLowerCase() + (a.className && typeof a.className === 'string' ? `.${a.className.trim().split(/\s+/)[0]}` : ''), text: `${a.textContent.trim().slice(0, 20)} | ${b.textContent.trim().slice(0, 20)}`, detail: `${Math.round(textGap)}px text to text, ${Math.round(boxGap)}px between the surfaces (16 / 8)` });
      }
      return out;
    }),
    rule('ds-sidebar-cut', ({ name, ignore }) => {
      // Every sidebar entry and section title reads whole: no ellipsis, no clipped word (the
      // sidebar is wide enough for the app's names with their counts; a shorter name otherwise).
      const out: Finding[] = [];
      for (const el of document.querySelectorAll<HTMLElement>('.ds-sidebar__item > span:not(.ds-sidebar__count, .ds-sidebar__dot, .ds-sr), .ds-sidebar__head > span')) {
        if (el.closest(ignore) || !el.checkVisibility() || el.getBoundingClientRect().width <= 2) continue;
        if (el.scrollWidth > el.clientWidth + 1) out.push({ check: name, selector: '.ds-sidebar__item', text: el.textContent?.trim().slice(0, 40), detail: `cut by ${el.scrollWidth - el.clientWidth}px (sidebar ${Math.round(el.closest('.ds-sidebar')?.getBoundingClientRect().width ?? 0)}px)` });
      }
      return out;
    }),
    rule('ds-tab-shift', ({ name, ignore }) => {
      // A tab label that turns bold when chosen keeps its width: it reserves the bold word (an
      // invisible copy, data-label), so choosing a tab moves no other label.
      const out: Finding[] = [];
      for (const el of document.querySelectorAll<HTMLElement>('.ds-tab__label')) {
        if (el.closest(ignore) || !el.checkVisibility()) continue;
        const text = el.textContent?.trim() ?? '';
        const tab = el.closest('.ds-tab');
        const chosen = !!tab?.matches('[aria-current], [data-active]');
        const other = [...(tab?.parentElement?.closest('.ds-tabbar')?.querySelectorAll<HTMLElement>('.ds-tab__label') ?? [])].find((l) => l !== el && l.closest('.ds-tab')?.matches('[aria-current], [data-active]') !== chosen);
        if (!other || getComputedStyle(other).fontWeight === getComputedStyle(el).fontWeight) continue;
        const reserve = getComputedStyle(el, '::after').content;
        if (reserve !== JSON.stringify(text)) out.push({ check: name, selector: '.ds-tab__label', text, detail: `the label changes weight (${getComputedStyle(el).fontWeight} / ${getComputedStyle(other).fontWeight}) without reserving its bold width (data-label)` });
      }
      return out;
    }),
    rule('ds-hover-radius', ({ name, ignore }) => {
      // A hover or selection surface near a box corner is concentric with it: its radius is the
      // box's minus its distance to the edge (6 inside: 10 → 4), or the box's own when it fills
      // the box. Never a surface that runs into the corner with another rounding.
      const out: Finding[] = [];
      for (const el of document.querySelectorAll<HTMLElement>('.ds-group > li, .ds-disclosure__head, :is(button, a).ds-kv__row')) {
        if (el.closest(ignore) || !el.checkVisibility()) continue;
        const box = el.closest<HTMLElement>('.ds-disclosures') ?? el.closest<HTMLElement>('.ds-group, .ds-disclosure, .ds-kv');
        const after = getComputedStyle(el, '::after');
        if (!box || after.content === 'none' || after.position !== 'absolute') continue;
        const R = parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0;
        if (R <= 0) continue;
        const e = el.getBoundingClientRect();
        const b = box.getBoundingClientRect();
        const top = e.top + (parseFloat(after.top) || 0);
        const bottom = e.bottom - (parseFloat(after.bottom) || 0);
        const dx = e.left + (parseFloat(after.left) || 0) - b.left;
        const dy = Math.min(top - b.top, b.bottom - bottom);
        if (dy >= R) continue; // no corner near: any radius
        const want = Math.max(0, R - Math.min(dx, dy));
        const r = parseFloat(after.borderTopLeftRadius) || 0;
        if (Math.abs(r - want) > 2) out.push({ check: name, selector: el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/)[0]}` : el.tagName.toLowerCase(), text: el.textContent?.trim().slice(0, 40), detail: `surface radius ${Math.round(r)}px ${Math.round(dx)}px inside a box of ${Math.round(R)}px (concentric: ${Math.round(want)}px)` });
      }
      return out;
    }),
    rule('ds-head-actions', ({ name, ignore }) => {
      // Actions beside a title (page head, detail head) sit centred on the title's first line (a
      // wrapped title keeps them there), and end on the right content edge of their column or
      // panel, where its boxes and tables end; only running text may end earlier.
      const out: Finding[] = [];
      // The first line of a title from its text (an element's own box spans every line)
      const firstLine = (el: Element) => {
        const rects: DOMRect[] = [];
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          if (!n.textContent?.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(n);
          rects.push(...[...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0));
        }
        if (!rects.length) return null;
        const top = Math.min(...rects.map((r) => r.top));
        const line = rects.filter((r) => r.top < top + 4);
        return { top, bottom: Math.max(...line.map((r) => r.bottom)) };
      };
      for (const head of document.querySelectorAll<HTMLElement>('.ds-largetitle, .ds-hero')) {
        // A title that took its own line under the actions (LargeTitle data-stacked) has no line beside them
        if (head.hasAttribute('data-stacked')) continue;
        const title = head.querySelector<HTMLElement>(':scope > :is(h1, h2, h3, h4), :scope > .ds-hero__title');
        const actions = head.querySelector<HTMLElement>(':scope > .ds-largetitle__actions, :scope > .ds-hero__actions');
        if (!title || !actions || head.closest(ignore) || !actions.checkVisibility() || !title.checkVisibility()) continue;
        const items = [...actions.children].filter((c) => (c as HTMLElement).checkVisibility?.());
        if (!items.length) continue;
        const line = firstLine(title);
        const a = items[0]!.getBoundingClientRect();
        if (!line || a.top >= line.bottom) continue; // the actions under the title (narrow): no line to share
        const mid = (line.top + line.bottom) / 2;
        const amid = (a.top + a.bottom) / 2;
        const sel = head.classList.contains('ds-hero') ? '.ds-hero__actions' : '.ds-largetitle__actions';
        if (Math.abs(mid - amid) > 2) out.push({ check: name, selector: sel, text: title.textContent?.trim().slice(0, 40), detail: `actions centred ${Math.round(amid - mid)}px off the title's first line` });
        // The right edge: where the panel's boxes and tables end. A detail head (in a column, a
        // split detail, a sheet) measures its own column; a page head the whole content (its
        // columns, side column, list and detail). Running text may end earlier and is not counted.
        // Round head buttons keep their icon on the edge (their box reaches 4 past it): text buttons only.
        if (!items.every((i) => i.matches('.ds-btn'))) continue;
        const columns = '.ds-layout__main, .ds-layout__aside, .ds-layout__extra, .ds-split__detail, .ds-sheet__body, .ds-content';
        const boxSel = '.ds-group, .ds-kv, .ds-table-wrap, .ds-pane, .ds-split__detail';
        const page = head.classList.contains('ds-largetitle');
        const panel = page
          ? (head.closest<HTMLElement>('.ds-content') ?? (head.nextElementSibling?.matches('.ds-content') ? (head.nextElementSibling as HTMLElement) : null))
          : head.closest<HTMLElement>(columns);
        if (!panel) continue;
        const blocks = page ? `${boxSel}, .ds-cols, .ds-layout, .ds-split, .ds-tabs-wrap` : boxSel;
        const boxes = [...panel.querySelectorAll<HTMLElement>(blocks)]
          .filter((b) => b.checkVisibility() && !b.parentElement?.closest(boxSel) && (page || b.closest(columns) === panel));
        if (!boxes.length) continue;
        const edge = Math.max(...boxes.map((b) => b.getBoundingClientRect().right));
        const right = Math.max(...items.map((i) => i.getBoundingClientRect().right));
        if (Math.abs(edge - right) > 2) out.push({ check: name, selector: sel, text: title.textContent?.trim().slice(0, 40), detail: `actions end ${Math.round(right - edge)}px from the panel's right content edge` });
      }
      // A section head's action (button, round button, segment, text action) on its title's line
      for (const head of document.querySelectorAll<HTMLElement>('.ds-section')) {
        const title = head.querySelector<HTMLElement>(':scope > h2');
        const item = [...head.querySelectorAll<HTMLElement>(':scope > .ds-section__end > :is(.ds-btn, .ds-headbtn, .ds-segment, .ds-textaction)')].find((c) => c.checkVisibility());
        if (!title || !item || head.closest(ignore) || !head.checkVisibility()) continue;
        const ts = getComputedStyle(title);
        const t = title.getBoundingClientRect();
        const lineTop = t.top + parseFloat(ts.paddingTop);
        const line = parseFloat(ts.lineHeight);
        const a = item.getBoundingClientRect();
        if (a.top >= lineTop + line) continue;
        const off = (a.top + a.bottom) / 2 - (lineTop + line / 2);
        if (Math.abs(off) > 2) out.push({ check: name, selector: '.ds-section__end', text: title.textContent?.trim().slice(0, 40), detail: `section action centred ${Math.round(off)}px off the title's line` });
      }
      return out;
    }),
    rule('ds-section-proximity', ({ name, ignore }) => {
      // Nearness: a section head belongs to the box under it. Its title's text keeps about 8 to
      // that box (at most 12, with a compact button), the box above keeps at least 20 and twice as
      // much; a head is as high as --ds-section-head whatever it holds (an action with an icon, a
      // sum, a fold, an info button), as long as its title is one line. Measured on the title's
      // line boxes; an end that moved under the title is the head's last line.
      const out: Finding[] = [];
      const boxes = '.ds-group, .ds-kv, .ds-table-wrap, .ds-pane, .ds-disclosure, .ds-disclosures, .ds-ki, .ds-suggest, .ds-figure';
      for (const head of document.querySelectorAll<HTMLElement>('.ds-section')) {
        if (head.closest(ignore) || !head.checkVisibility()) continue;
        const cs = getComputedStyle(head);
        // A head drawn inside its box (--brand-head: inside) is the box's own top
        if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') continue;
        const title = head.querySelector<HTMLElement>(':scope > h2');
        if (!title) continue;
        // The title's line boxes (not its glyphs: a display face overhangs its line)
        const ts = getComputedStyle(title);
        const t = title.getBoundingClientRect();
        const line = parseFloat(ts.lineHeight);
        const pad = parseFloat(ts.paddingBottom);
        const text = { top: t.top + parseFloat(ts.paddingTop), bottom: t.bottom - pad, lines: 1 };
        text.lines = Math.max(1, Math.round((text.bottom - text.top) / line));
        // An end that moved under the title: its line is the head's last
        const end = [...head.querySelectorAll<HTMLElement>(':scope > .ds-section__end')].find((e) => e.checkVisibility());
        const er = end?.getBoundingClientRect();
        const wrapped = !!er && er.top >= text.bottom - 1;
        if (wrapped) text.bottom = Math.max(text.bottom, er!.bottom - (er!.height - line) / 2);
        const label = title.textContent?.trim().slice(0, 40);
        let want = line + parseFloat(ts.paddingTop) + pad;
        // A hint under the title (SectionHead hint) belongs to the head: its last line is the
        // head's last, and the head grows by it
        const hint = head.querySelector<HTMLElement>(':scope > .ds-section__hint');
        if (hint?.checkVisibility()) {
          const hr = hint.getBoundingClientRect();
          const hpad = parseFloat(getComputedStyle(hint).paddingBottom);
          want += hr.height - pad;
          text.bottom = Math.max(text.bottom, hr.bottom - hpad);
        }
        const h = head.getBoundingClientRect();
        if (text.lines === 1 && !wrapped && h.height > want + 1) out.push({ check: name, selector: '.ds-section', text: label, detail: `head ${Math.round(h.height)}px high, not ${Math.round(want)}` });
        const next = head.nextElementSibling;
        if (next?.matches(boxes) && next.checkVisibility()) {
          const below = next.getBoundingClientRect().top - text.bottom;
          if (below > 12 || below < 2) out.push({ check: name, selector: '.ds-section', text: label, detail: `title ${Math.round(below)}px from its box (about 8)` });
          let prev = head.previousElementSibling;
          if (!prev && head.parentElement?.matches('section')) prev = head.parentElement.previousElementSibling;
          if (prev?.matches('section')) prev = prev.lastElementChild;
          const pr = prev?.matches(boxes) && prev.checkVisibility() ? prev.getBoundingClientRect() : null;
          if (pr && pr.bottom <= text.top) {
            const above = text.top - pr.bottom;
            if (above < 19.5 || above < 2 * below - 0.5) out.push({ check: name, selector: '.ds-section', text: label, detail: `box above ${Math.round(above)}px, own box ${Math.round(below)}px: the head reads as the upper box's` });
          }
        }
      }
      return out;
    }),
    rule('ds-overlay', ({ name, ignore }) => {
      // An open overlay (dialog, [aria-modal], role=dialog) lies above the shell: where a part of
      // the head, the tab bar, the sidebar or the footer meets it, the overlay is on top.
      const out: Finding[] = [];
      const shell = '.ds-topbar, .app-shell-nav, .ds-dock, .ds-sidebar, .app-shell-footer';
      const layers = [...document.querySelectorAll<HTMLElement>('dialog[open], [aria-modal="true"], [role="dialog"], [role="alertdialog"]')]
        .filter((el) => !el.closest(ignore) && !el.closest(shell) && el.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
      const vw = document.documentElement.clientWidth;
      const vh = document.documentElement.clientHeight;
      for (const layer of layers) {
        const r = layer.getBoundingClientRect();
        const box = { left: Math.max(r.left, 0), right: Math.min(r.right, vw), top: Math.max(r.top, 0), bottom: Math.min(r.bottom, vh) };
        if (box.right - box.left < 2 || box.bottom - box.top < 2) continue;
        const hits = new Set<string>();
        // Points on each visible shell part where it meets the overlay: the part must not be on top
        for (const part of document.querySelectorAll<HTMLElement>(shell)) {
          if (layer.contains(part) || !part.checkVisibility({ visibilityProperty: true })) continue;
          for (const el of [part, ...part.querySelectorAll<HTMLElement>('*')].slice(0, 80)) {
            const p = el.getBoundingClientRect();
            const x = (p.left + p.right) / 2;
            const y = (p.top + p.bottom) / 2;
            if (p.width < 1 || p.height < 1 || x < box.left || x > box.right || y < box.top || y > box.bottom) continue;
            const top = document.elementFromPoint(x, y);
            if (top && !layer.contains(top) && part.contains(top)) { hits.add(part.tagName.toLowerCase() + '.' + (part.className.toString().trim().split(/\s+/)[0] ?? '')); break; }
          }
        }
        for (const hit of hits) out.push({ check: name, selector: layer.tagName.toLowerCase() + (layer.className && typeof layer.className === 'string' ? '.' + layer.className.trim().split(/\s+/)[0] : ''), detail: `${hit} lies over the open overlay (use <dialog>.showModal() or a body portal with --ds-z-overlay)` });
      }
      return out;
    }),
    rule('ds-overlay-scroll', ({ name, ignore }) => {
      // An open overlay (sheet, dialog, menu) never scrolls sideways, and it scrolls up and down
      // only when its content is taller than the window: a scrollbar on content that fits is a
      // layout fault (a squeezed menu, a cut segment).
      const out: Finding[] = [];
      const vh = document.documentElement.clientHeight;
      const label = (el: Element) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '');
      const layers = [...document.querySelectorAll<HTMLElement>('dialog[open], [aria-modal="true"], [role="dialog"], [role="alertdialog"], .pf-menu')]
        .filter((el) => !el.closest(ignore) && el.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
      const sideways = '.ds-chips, .ds-chips-wrap, .ds-tabs, .ds-tabs-wrap, .ds-table-wrap, [data-ds-scroll-x]';
      for (const layer of layers) {
        const outer = layer.getBoundingClientRect();
        // The room the layer may take: the window, or less where its own max-height says so (a
        // centred dialog stops short of the window by design)
        const cap = parseFloat(getComputedStyle(layer).maxHeight);
        // A tall sheet (Sheet tall) has its height by design: its body scrolls within it
        const room = layer.matches('.ds-sheet--tall') ? outer.height : Math.min(vh - 16, Number.isFinite(cap) ? cap : vh);
        for (const el of [layer, ...layer.querySelectorAll<HTMLElement>('*')]) {
          const cs = getComputedStyle(el);
          const sx = /(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1;
          const sy = /(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1;
          if (sx && !el.closest(sideways)) out.push({ check: name, selector: label(el), detail: `scrolls sideways by ${el.scrollWidth - el.clientWidth}px inside an open overlay (${label(layer)})` });
          if (sy && outer.height + (el.scrollHeight - el.clientHeight) <= room - 1) out.push({ check: name, selector: label(el), detail: `a scrollbar although the content (${Math.round(outer.height + el.scrollHeight - el.clientHeight)}px) fits the room (${Math.round(room)}px)` });
        }
      }
      return out;
    }),
    rule('ds-double-scroll', ({ name, ignore }) => {
      // A box scrolls one way (the page down, a strip sideways); one that scrolls both ways shows
      // two bars where at most one belongs (a size feeds back on itself).
      const out: Finding[] = [];
      const label = (el: Element) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '');
      for (const el of document.querySelectorAll<HTMLElement>('body *')) {
        if (el.closest(ignore) || el.closest('dialog:not([open])')) continue;
        const cs = getComputedStyle(el);
        if (!/(auto|scroll)/.test(cs.overflowX) || !/(auto|scroll)/.test(cs.overflowY)) continue;
        if (el.scrollWidth > el.clientWidth + 1 && el.scrollHeight > el.clientHeight + 1 && el.checkVisibility()) out.push({ check: name, selector: label(el), detail: `scrolls both ways (${el.scrollWidth}×${el.scrollHeight} in ${el.clientWidth}×${el.clientHeight})` });
      }
      return out;
    }),
    rule('ds-glued-text', ({ name, ignore }) => {
      // Two pieces of text that touch with no space between ("Alles auf StandCloudflare"):
      // adjacent elements on one line, letters on both sides of the seam, no gap.
      const out: Finding[] = [];
      const word = /[\p{L}\p{N}]/u;
      const label = (el: Element) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '');
      const edge = (el: Element, last: boolean): { node: Text; rect: DOMRect } | null => {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let found: Text | null = null;
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          if (!(n.textContent ?? '').trim()) continue;
          found = n as Text;
          if (!last) break;
        }
        if (!found) return null;
        const t = found.textContent ?? '';
        const r = document.createRange();
        const i = last ? t.trimEnd().length - 1 : t.length - t.trimStart().length;
        r.setStart(found, i);
        r.setEnd(found, i + 1);
        const rects = r.getClientRects();
        const rect = rects[last ? rects.length - 1 : 0];
        if (!rect || rect.width <= 0) return null;
        // Only a letter that shows: not read-out-only text (clipped to nothing: .ds-sr, a MathML
        // copy), not one cut off by an overflow box (an ellipsis shows "…" there instead), not one
        // scrolled out of a scroller above or below its edge (F181: a sheet's last row under the
        // body's end beside the foot's button)
        for (let e = found.parentElement; e && e !== document.body; e = e.parentElement) {
          const cs = getComputedStyle(e);
          if (cs.clipPath.startsWith('inset(50%') || (cs.clip !== 'auto' && cs.clip !== '' && /absolute|fixed/.test(cs.position))) return null;
          const clipX = cs.overflowX !== 'visible';
          const clipY = cs.overflowY !== 'visible';
          if (!clipX && !clipY) continue;
          const box = e.getBoundingClientRect();
          if (box.width <= 1 || box.height <= 1) return null;
          if (clipX && (rect.right > box.right + 0.5 || rect.left < box.left - 0.5)) return null;
          if (clipY && (rect.bottom <= box.top + 0.5 || rect.top >= box.bottom - 0.5)) return null;
        }
        return { node: found, rect };
      };
      for (const a of document.querySelectorAll('body *')) {
        const b = a.nextElementSibling;
        // Inside a picture (role="img": a rolling number's digit columns) the parts are one image
        if (!b || a.closest(ignore) || a.closest('[aria-hidden="true"], [role="img"], dialog:not([open]), .pf-sr, .ds-sr')) continue;
        let between = '';
        for (let n = a.nextSibling; n && n !== b; n = n.nextSibling) between += n.textContent ?? '';
        if (between.length > 0) continue;
        const x = edge(a, true);
        const y = edge(b, false);
        if (!x || !y) continue;
        const tx = x.node.textContent ?? '';
        const ty = y.node.textContent ?? '';
        if (/\s$/.test(tx) || /^\s/.test(ty)) continue;
        if (!word.test(tx.trimEnd().slice(-1)) || !word.test(ty.trimStart()[0] ?? '')) continue;
        const sameLine = Math.abs(x.rect.top + x.rect.height / 2 - (y.rect.top + y.rect.height / 2)) < Math.min(x.rect.height, y.rect.height) / 2;
        const gap = y.rect.left - x.rect.right;
        if (sameLine && gap >= -1 && gap < 2) out.push({ check: name, selector: label(a), text: `${tx.trim().slice(-20)}|${ty.trim().slice(0, 20)}`, detail: `two texts touch with ${gap.toFixed(1)}px between them` });
      }
      return out;
    }),
    rule('ds-segment-cut', ({ name, ignore }) => {
      // A segment (the module's, the profile menu's, any radiogroup of buttons) shows every option
      // whole: no option beyond the track, no label cut, no track beyond the window.
      const out: Finding[] = [];
      const vw = document.documentElement.clientWidth;
      for (const seg of document.querySelectorAll<HTMLElement>('.ds-segment, .pf-seg, [role="radiogroup"]')) {
        if (seg.closest(ignore) || !seg.checkVisibility({ visibilityProperty: true })) continue;
        const r = seg.getBoundingClientRect();
        if (r.width < 1) continue;
        const opts = [...seg.querySelectorAll<HTMLElement>('button, [role="radio"]')];
        if (opts.length === 0) continue;
        const text = seg.getAttribute('aria-label') ?? opts.map((o) => o.textContent?.trim()).join('/');
        if (r.right > vw + 0.5 || r.left < -0.5) { out.push({ check: name, selector: '.ds-segment', text, detail: `the segment runs past the window (${Math.round(r.left)}–${Math.round(r.right)} of ${vw})` }); continue; }
        // A wider scroll box alone is no cut: read-out-only text (.ds-sr, an app's own sr class:
        // absolute, 1 px, clipped) and a hit area drawn past the button (::after with a negative
        // inset) widen it without showing. Only shown text past the box, or a shown box that clips
        // its own text, is.
        const srOnly = (e: Element) => {
          if (e.matches('.ds-sr, .pf-sr')) return true;
          const s = getComputedStyle(e);
          const eb = e.getBoundingClientRect();
          return s.position === 'absolute' && eb.width <= 1 && eb.height <= 1 && (s.overflow === 'hidden' || s.clipPath !== 'none' || s.clip !== 'auto');
        };
        const hiddenIn = (e: Element | null, box: Element) => { for (let a = e; a && a !== box.parentElement; a = a.parentElement) if (srOnly(a)) return true; return false; };
        const shownBeyond = (box: HTMLElement) => {
          const bb = box.getBoundingClientRect();
          const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            if (!n.textContent?.trim() || hiddenIn(n.parentElement, box)) continue;
            const range = document.createRange();
            range.selectNodeContents(n);
            const t = range.getBoundingClientRect();
            if (t.width > 0 && (t.right > bb.right + 1 || t.left < bb.left - 1)) return true;
          }
          return [...box.querySelectorAll<HTMLElement>('*')].some((c) => getComputedStyle(c).overflowX !== 'visible' && c.scrollWidth > c.clientWidth + 1 && !hiddenIn(c, box));
        };
        const cut = opts.find((o) => {
          const b = o.getBoundingClientRect();
          if (b.right > r.right + 0.5 || b.left < r.left - 0.5) return true;
          const lab = o.querySelector<HTMLElement>('.ds-segment__label') ?? o;
          if (hiddenIn(lab, o)) return false;
          return lab.scrollWidth > lab.clientWidth + 1 && (lab !== o || shownBeyond(o));
        });
        if (cut) out.push({ check: name, selector: '.ds-segment', text, detail: `option "${cut.textContent?.trim()}" is cut (outside the track or its label clipped)` });
        else if (seg.scrollWidth > seg.clientWidth + 1 && shownBeyond(seg)) out.push({ check: name, selector: '.ds-segment', text, detail: 'the track scrolls: an option is hidden' });
      }
      return out;
    }),
    rule('ds-text-on-image', ({ name, ignore }) => {
      // A row's text never lies over the row's own picture: the lead column must hold the photo.
      const out: Finding[] = [];
      const pictures = 'img, [role="img"], .ds-avatar, .pf-avatar, .ds-ichip, .ds-logo';
      // A face: a picture or the initials that stand for one
      const faces = `${pictures}, .ds-initials`;
      const placedWithin = (el: HTMLElement, stop: HTMLElement) => {
        for (let a: HTMLElement | null = el; a && a !== stop; a = a.parentElement) if (/absolute|fixed/.test(getComputedStyle(a).position)) return true;
        return false;
      };
      // The part of a text's line boxes that shows: an overflow box (an ellipsis, a line clamp)
      // cuts off the rest, which lies under the row's end or the next line without being seen
      const shown = (host: HTMLElement, t: DOMRect) => {
        let c = { left: t.left, right: t.right, top: t.top, bottom: t.bottom };
        for (let e: HTMLElement | null = host; e && e !== document.body; e = e.parentElement) {
          const s = getComputedStyle(e);
          if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
          const r = e.getBoundingClientRect();
          if (s.overflowX !== 'visible') c = { ...c, left: Math.max(c.left, r.left), right: Math.min(c.right, r.right) };
          if (s.overflowY !== 'visible') c = { ...c, top: Math.max(c.top, r.top), bottom: Math.min(c.bottom, r.bottom) };
        }
        return c;
      };
      for (const pic of document.querySelectorAll<HTMLElement>(pictures)) {
        if (pic.closest(ignore) || pic.parentElement?.closest(pictures) || !pic.checkVisibility({ visibilityProperty: true })) continue;
        const p = pic.getBoundingClientRect();
        if (p.width < 16 || p.height < 16) continue;
        const box = pic.closest<HTMLElement>('.ds-row, li, a, button, [role="button"]') ?? pic.parentElement;
        if (!box) continue;
        // A badge placed over a face on purpose (a crown, an app's corner): the face's own
        // initials under it are not text over the badge
        const badge = placedWithin(pic, box);
        const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const host = n.parentElement;
          if (!host || !n.textContent?.trim() || pic.contains(host) || host.closest('.ds-sr, .pf-sr')) continue;
          // Badges and marks placed over the picture on purpose
          if (placedWithin(host, box)) continue;
          if (badge && host.closest(faces)) continue;
          const range = document.createRange();
          range.selectNodeContents(n);
          const hit = [...range.getClientRects()].map((t) => shown(host, t)).find((t) => t.right - t.left > 2 && Math.min(t.right, p.right) - Math.max(t.left, p.left) > 2 && Math.min(t.bottom, p.bottom) - Math.max(t.top, p.top) > 2);
          if (hit) { out.push({ check: name, selector: pic.tagName.toLowerCase() + (typeof pic.className === 'string' && pic.className.trim() ? '.' + pic.className.trim().split(/\s+/)[0] : ''), text: n.textContent.trim().slice(0, 40), detail: `text over the picture (${Math.round(Math.min(hit.right, p.right) - Math.max(hit.left, p.left))}px)` }); break; }
        }
      }
      return out;
    }),
    rule('ds-segment-parts', ({ name, ignore }) => {
      // From three options on, the options a person can pick read as parts of one control: a
      // visible hairline (or an own surface) between two neighbours that are not chosen.
      const out: Finding[] = [];
      const visible = (c: string) => { const m = c.match(/[\d.]+/g); return !!m && (m.length < 4 || Number(m[3]) > 0.05); };
      for (const seg of document.querySelectorAll<HTMLElement>('.ds-segment')) {
        if (seg.closest(ignore) || !seg.checkVisibility({ visibilityProperty: true })) continue;
        const opts = [...seg.querySelectorAll<HTMLElement>(':scope > .ds-segment__option')];
        if (opts.length < 3) continue;
        const chosen = (o: HTMLElement) => o.getAttribute('aria-pressed') === 'true' || o.getAttribute('aria-checked') === 'true';
        for (let i = 1; i < opts.length; i++) {
          const a = opts[i - 1]!, b = opts[i]!;
          if (chosen(a) || chosen(b)) continue;
          const line = getComputedStyle(b, '::after');
          const own = getComputedStyle(b).backgroundColor;
          const parted = (line.content !== 'none' && parseFloat(line.width) >= 0.5 && Number(line.opacity) > 0.1 && visible(line.backgroundColor)) || visible(own);
          if (!parted) { out.push({ check: name, selector: '.ds-segment', text: seg.getAttribute('aria-label') ?? '', detail: `no line between "${a.textContent?.trim()}" and "${b.textContent?.trim()}"` }); break; }
        }
      }
      return out;
    }),
    rule('ds-label-break', ({ name, ignore }) => {
      // A label (a button, a segment option, an entry, a row or field title, a menu item) never
      // breaks inside a word ("Persone-nliste"): it wraps between words or the control grows.
      const out: Finding[] = [];
      const labels = 'button, [role="button"], [role="radio"], [role="tab"], [role="menuitem"], a, label, .ds-row__title, .ds-sidebar__item, .ds-tab__label, .ds-segment__label, .ds-section h2, .pf-item-text > span, .pf-row-label, legend';
      const seen = new Set<string>();
      let words = 0;
      for (const el of document.querySelectorAll<HTMLElement>(labels)) {
        if (el.closest(ignore) || !el.checkVisibility({ visibilityProperty: true })) continue;
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const t = n.textContent ?? '';
          // A long compound hyphenated at a syllable (hyphens: auto, a row title or a tile on a
          // phone) is the design; a word torn apart anywhere (overflow-wrap) is not
          if (n.parentElement && getComputedStyle(n.parentElement).hyphens === 'auto') continue;
          for (const m of t.matchAll(/[^\s­\-–/]{4,}(?:­[^\s­\-–/]+)*/g)) {
            if (++words > 3000) return out;
            const range = document.createRange();
            range.setStart(n, m.index!);
            range.setEnd(n, m.index! + m[0].length);
            const rects = [...range.getClientRects()].filter((q) => q.width > 0.5);
            const tops = new Set(rects.map((q) => Math.round(q.top)));
            // A row title or subtitle may tear a compound longer than its whole line (a narrow
            // column at text +2); any other label is torn because its control was squeezed
            const line = n.parentElement?.getBoundingClientRect().width ?? 0;
            const wide = rects.reduce((sum, q) => sum + q.width, 0);
            const rowText = !!n.parentElement?.closest('.ds-row__title, .ds-row__subtitle');
            if (tops.size > 1 && (!rowText || wide < line - 1)) {
              const word = m[0].replace(/­/g, '');
              if (seen.has(word)) continue;
              seen.add(word);
              out.push({ check: name, selector: el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : ''), text: word, detail: `"${word}" breaks inside the word (no room: let the control grow or wrap between words)` });
            }
          }
        }
      }
      return out;
    }),
    rule('ds-desktop-block', ({ name, ignore }) => {
      // Beside the sidebar (from 900): the content block stands in the middle of the room
      // (equal room left and right, ±8; not with data-ds-align="start" or .ds-page--wide), nothing
      // runs past the window, and columns side by side are at most 48 apart.
      const out: Finding[] = [];
      const vw = document.documentElement.clientWidth;
      if (vw < 900) return out;
      const label = (el: Element) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '');
      const start = document.documentElement.getAttribute('data-ds-align') === 'start';
      for (const content of document.querySelectorAll<HTMLElement>('.ds-content')) {
        if (content.closest(ignore) || content.closest('dialog, .ds-sheet, .ds-page--wide, .ds-kit-mode') || !content.checkVisibility()) continue;
        const box = content.parentElement!.getBoundingClientRect();
        const room = content.parentElement!.clientWidth;
        const r = content.getBoundingClientRect();
        const left = r.left - box.left;
        const right = box.left + room - r.right;
        if (!start && r.width < room - 1 && Math.abs(left - right) > 8) out.push({ check: name, selector: '.ds-content', detail: `the content block is off-centre: ${Math.round(left)}px left, ${Math.round(right)}px right of it` });
      }
      // The footer slot's content (a composer, a banner) stands on the content block: centred on
      // it (±8) unless it is as wide as the slot
      const block = [...document.querySelectorAll<HTMLElement>('.app-shell-main .ds-content')].find((c) => !c.closest(ignore) && !c.closest('dialog, .ds-sheet, .ds-kit-mode') && c.checkVisibility());
      if (block && !start && !block.closest('.ds-page--wide')) {
        const b = block.getBoundingClientRect();
        for (const foot of document.querySelectorAll<HTMLElement>('.app-shell-footer')) {
          const slot = foot.getBoundingClientRect();
          for (const part of foot.querySelectorAll<HTMLElement>(':scope > *, :scope > * > .ds-footcol')) {
            if (part.closest(ignore) || !part.checkVisibility()) continue;
            const p = part.getBoundingClientRect();
            if (p.width < 1 || p.width >= slot.width - 1) continue;
            const off = (p.left + p.right) / 2 - (b.left + b.right) / 2;
            if (Math.abs(off) > 8) out.push({ check: name, selector: label(part), detail: `the footer's content is ${Math.round(off)}px off the content block's centre (wrap it in .ds-footcol)` });
          }
        }
      }
      // Settings outside the content column: no page margin, not in the block
      for (const el of document.querySelectorAll<HTMLElement>('.ds-settings')) {
        if (el.closest(ignore) || el.closest('.ds-content, dialog, .ds-sheet, .ds-kit-mode') || !el.checkVisibility()) continue;
        out.push({ check: name, selector: '.ds-settings', detail: 'the settings page stands outside the content column (.ds-content): put it in the page container' });
      }
      // Nothing past the window (unless a clipping or scrolling box holds it)
      const flagged = new Set<string>();
      for (const el of document.querySelectorAll<HTMLElement>('.ds-content *, .ds-largetitle *, .ds-sidebar *')) {
        if (el.closest(ignore) || el.closest('.ds-swipe__acts, .ds-sheet, dialog')) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || (r.right <= vw + 1 && r.left >= -1)) continue;
        let held = false;
        for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
          if (getComputedStyle(a).overflowX !== 'visible') { const ar = a.getBoundingClientRect(); if (ar.right <= vw + 1 && ar.left >= -1) { held = true; break; } }
        }
        if (held || !el.checkVisibility({ visibilityProperty: true })) continue;
        const key = label(el);
        if (flagged.has(key)) continue;
        flagged.add(key);
        out.push({ check: name, selector: key, detail: `runs past the window (${Math.round(r.left)}–${Math.round(r.right)} of ${vw})` });
      }
      // Columns side by side: at most 48 apart
      for (const grid of document.querySelectorAll<HTMLElement>('.ds-layout, .ds-cols, .ds-split')) {
        if (grid.closest(ignore) || !grid.checkVisibility()) continue;
        const kids = [...grid.children].filter((k) => (k as HTMLElement).checkVisibility?.()).map((k) => k.getBoundingClientRect()).filter((k) => k.width > 1).sort((a, b) => a.left - b.left);
        for (let i = 1; i < kids.length; i++) {
          const a = kids[i - 1]!;
          const b = kids[i]!;
          if (b.top >= a.bottom || a.top >= b.bottom) continue;
          const gap = b.left - a.right;
          if (gap > 48.5) out.push({ check: name, selector: label(grid), detail: `columns ${Math.round(gap)}px apart (at most 48)` });
        }
      }
      return out;
    }),
    rule('ds-table-reach', ({ name, ignore }) => {
      // A table wider than its box (useTableReach marks it data-wide) scrolls sideways in that
      // box: its last column can be scrolled into the box, the end fades while more lies beyond
      // (scroll-edges' data-more-end, or a mask) and the scrollbar is not hidden.
      const out: Finding[] = [];
      const label = (el: Element) => el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '');
      for (const table of document.querySelectorAll<HTMLTableElement>('table')) {
        if (table.closest(ignore) || table.closest('[aria-hidden="true"], dialog:not([open])') || !table.checkVisibility({ visibilityProperty: true })) continue;
        // The box that holds the table: its nearest ancestor that cuts or scrolls sideways
        let box: HTMLElement | null = null;
        for (let a = table.parentElement; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible') { box = a; break; }
        if (!box || box.clientWidth < 1 || box.scrollWidth <= box.clientWidth + 1) continue;
        const cs = getComputedStyle(box);
        const where = label(box);
        const over = `${box.scrollWidth - box.clientWidth}px`;
        if (!/(auto|scroll)/.test(cs.overflowX)) { out.push({ check: name, selector: where, detail: `the table runs ${over} past its box, which does not scroll (overflow-x: ${cs.overflowX}): the last column cannot be reached` }); continue; }
        if (cs.scrollbarWidth === 'none') out.push({ check: name, selector: where, detail: 'the sideways scrollbar is hidden (scrollbar-width: none): nothing shows that the table goes on' });
        const mask = (cs as unknown as Record<string, string>).maskImage || (cs as unknown as Record<string, string>).webkitMaskImage || 'none';
        const before = box.scrollLeft;
        box.scrollTo({ left: 0, behavior: 'instant' });
        if (!box.hasAttribute('data-more-end') && mask === 'none') out.push({ check: name, selector: where, detail: `the table runs ${over} past its box without an end fade (scroll-edges data-more-end or a mask)` });
        box.scrollTo({ left: box.scrollWidth, behavior: 'instant' });
        const row = table.rows[0];
        const last = row?.cells[row.cells.length - 1]?.getBoundingClientRect();
        // Where the box shows: cut by the boxes around it and the window
        const r = box.getBoundingClientRect();
        const b = { left: Math.max(0, r.left), right: Math.min(document.documentElement.clientWidth, r.right) };
        for (let a = box.parentElement; a && a !== document.body; a = a.parentElement) {
          if (getComputedStyle(a).overflowX === 'visible') continue;
          const ar = a.getBoundingClientRect();
          b.left = Math.max(b.left, ar.left);
          b.right = Math.min(b.right, ar.right);
        }
        if (last && (last.right > b.right + 1 || last.left < b.left - 1)) out.push({ check: name, selector: where, detail: `scrolled to the end, the last column (${Math.round(last.left)}–${Math.round(last.right)}) is still outside the visible box (${Math.round(b.left)}–${Math.round(b.right)})` });
        box.scrollTo({ left: before, behavior: 'instant' });
      }
      return out;
    }),
    rule('ds-shadow-clip', ({ name, ignore }) => {
      // How far each side of a box's shadow stays visible (2 % opacity): per layer the offset,
      // the spread and the blur's Gaussian (sigma = blur / 2) where alpha * tail falls under 2 %.
      const out: Finding[] = [];
      const visible = 0.02;
      const erf = (x: number) => {
        const t = 1 / (1 + 0.3275911 * Math.abs(x));
        const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
        return x >= 0 ? y : -y;
      };
      const tail = (z: number) => 0.5 * (1 - erf(z / Math.SQRT2));
      const reachOf = (shadow: string) => {
        const reach = { top: 0, right: 0, bottom: 0, left: 0 };
        if (!shadow || shadow === 'none') return reach;
        for (const layer of shadow.split(/,(?![^(]*\))/)) {
          if (/\binset\b/.test(layer)) continue;
          const colour = /(?:rgba?|color|oklab|oklch|lab|lch|hsla?)\([^)]*\)/.exec(layer)?.[0] ?? '';
          const parts = colour.replace(/^[a-z]+\(/, '').replace(/\)$/, '').split(/[\s,/]+/).filter(Boolean);
          const alpha = /transparent/.test(layer) ? 0 : colour.startsWith('rgba') || colour.includes('/') ? parseFloat(parts[parts.length - 1] ?? '1') : 1;
          if (!(alpha >= visible)) continue;
          const [x = 0, y = 0, blur = 0, spread = 0] = (layer.replace(/(?:rgba?|color|oklab|oklch|lab|lch|hsla?)\([^)]*\)/g, '').match(/-?[\d.]+px/g) ?? []).map(parseFloat);
          let d = 0;
          if (blur > 0) {
            // the distance past the spread edge where the tail falls under 2 % / alpha (bisection)
            let lo = 0;
            let hi = 8;
            for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (alpha * tail(mid) > visible) lo = mid; else hi = mid; }
            d = lo * (blur / 2);
          }
          reach.top = Math.max(reach.top, spread + d - y);
          reach.bottom = Math.max(reach.bottom, spread + d + y);
          reach.left = Math.max(reach.left, spread + d - x);
          reach.right = Math.max(reach.right, spread + d + x);
        }
        return reach;
      };
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      for (const el of document.querySelectorAll<HTMLElement>('.ds-group, .ds-kv, .ds-disclosures, .ds-disclosure, .ds-table-wrap, .ds-pane, .ds-split__detail, .ds-actiontile')) {
        if (el.closest(ignore) || !el.checkVisibility({ visibilityProperty: true })) continue;
        if (el.parentElement?.closest('.ds-disclosures') && el.matches('.ds-disclosure')) continue;
        const reach = reachOf(getComputedStyle(el).boxShadow);
        if (reach.bottom <= 1 && reach.top <= 1 && reach.left <= 1 && reach.right <= 1) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
          // A box in the top layer (an open modal dialog, a popover) is not cut by the dialog's
          // ancestors in the page (a sheet rendered inside a settings group, F172): the dialog is
          // the last one asked
          const top = a.matches(':modal, :popover-open');
          const cs = getComputedStyle(a);
          if (cs.overflowX === 'visible' && cs.overflowY === 'visible') { if (top) break; continue; }
          const ar = a.getBoundingClientRect();
          const left0 = ar.left + a.clientLeft;
          const top0 = ar.top + a.clientTop;
          // A scroller locked by the sheet (data-scroll-locked: overflow hidden on the page's
          // main, F172) clips at the end of what it scrolls, like any scroller; any other
          // overflow: hidden is a clip at its padding box
          const locked = a.hasAttribute('data-scroll-locked');
          const scrollsX = cs.overflowX === 'auto' || cs.overflowX === 'scroll' || (locked && cs.overflowX === 'hidden');
          const scrollsY = cs.overflowY === 'auto' || cs.overflowY === 'scroll' || (locked && cs.overflowY === 'hidden');
          // A scroller clips at the end of what it scrolls, a clipping box at its padding box
          const box = {
            left: scrollsX ? left0 - a.scrollLeft : left0,
            right: scrollsX ? left0 - a.scrollLeft + a.scrollWidth : left0 + a.clientWidth,
            top: scrollsY ? top0 - a.scrollTop : top0,
            bottom: scrollsY ? top0 - a.scrollTop + a.scrollHeight : top0 + a.clientHeight,
          };
          const cuts: string[] = [];
          const edge = (v: number, limit: number) => Math.abs(v - limit) <= 1; // the window's own edge
          if (cs.overflowY !== 'visible') {
            if (r.bottom + reach.bottom > box.bottom + 1 && !edge(box.bottom, vh)) cuts.push(`bottom by ${Math.round(r.bottom + reach.bottom - box.bottom)}px`);
            if (r.top - reach.top < box.top - 1 && !edge(box.top, 0)) cuts.push(`top by ${Math.round(box.top - r.top + reach.top)}px`);
          }
          if (cs.overflowX !== 'visible') {
            if (r.right + reach.right > box.right + 1 && !edge(box.right, vw)) cuts.push(`right by ${Math.round(r.right + reach.right - box.right)}px`);
            if (r.left - reach.left < box.left - 1 && !edge(box.left, 0)) cuts.push(`left by ${Math.round(box.left - r.left + reach.left)}px`);
          }
          if (cuts.length) {
            const label = (e: Element) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '');
            out.push({ check: name, selector: label(el), text: el.textContent?.trim().slice(0, 40), detail: `its shadow is cut ${cuts.join(', ')} by ${label(a)} (overflow ${cs.overflowX} ${cs.overflowY})` });
            break;
          }
          // The nearest scroller decides: an ancestor outside it sees the box somewhere in the
          // scrolled content (below the fold of a locked page), not where it shows
          if (scrollsX || scrollsY || top) break;
        }
      }
      return out;
    }),
    rule('ds-no-glass', ({ name, ignore }) => {
      // No glass: no visible element blurs what lies behind it (backdrop-filter), and an open
      // sheet, dialog or [aria-modal] layer is opaque (a translucent fill lets the page show
      // through). A transparent wrapper is fine: its panel carries the surface.
      const out: Finding[] = [];
      const label = (el: Element) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '');
      const alpha = (c: string) => {
        if (!c || c === 'transparent') return 0;
        const slash = c.match(/\/\s*([\d.]+)(%?)\s*\)$/);
        if (slash) return parseFloat(slash[1] ?? '1') / (slash[2] ? 100 : 1);
        const rgba = c.match(/^rgba\([^)]*,\s*([\d.]+)\)$/);
        return rgba ? parseFloat(rgba[1] ?? '1') : 1;
      };
      const seen = new Set<string>();
      for (const el of document.querySelectorAll<HTMLElement>('body *')) {
        if (el.closest(ignore)) continue;
        const cs = getComputedStyle(el);
        const filter = cs.backdropFilter || (cs as unknown as Record<string, string>).webkitBackdropFilter || 'none';
        if (filter === 'none' || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        const key = label(el);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ check: name, selector: key, detail: `backdrop-filter: ${filter} (glass); use an opaque surface` });
      }
      const layers = document.querySelectorAll<HTMLElement>('dialog[open], [aria-modal="true"], [role="dialog"], [role="alertdialog"]');
      for (const layer of layers) {
        if (layer.closest(ignore) || !layer.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
        const a = alpha(getComputedStyle(layer).backgroundColor);
        if (a > 0 && a < 0.99) out.push({ check: name, selector: label(layer), detail: `the open layer's fill is ${Math.round(a * 100)} % opaque: the page shows through (glass)` });
      }
      return out;
    }),
  ];
}

/** Audit options with the design rules: the built-in small-text gives way to ds-small-text,
 *  the module's controls are judged like buttons. The app's own options are merged in. */
export function designAudit(options: AuditOptions = {}): AuditOptions {
  return {
    ...options,
    skip: [...new Set(['small-text', ...(options.skip ?? [])])],
    controls: [DESIGN_CONTROLS, options.controls].filter(Boolean).join(', '),
    platformRules: [...designRules(options.ignore).filter((r) => !(options.skip ?? []).includes(r.name)), ...(options.platformRules ?? [])],
  };
}
