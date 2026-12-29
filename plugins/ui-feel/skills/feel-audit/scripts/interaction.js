// These probes supplement ui-feel/1. Run them after collecting the scored observations.
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function inspectControls({ drawer, panel, selection, disclosure }) {
  const visible = el => el?.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && el.getClientRects().length;
  const checks = [];
  const probe = (name, selector, states) => {
    if (!selector) return;
    const items = [...document.querySelectorAll(selector)].filter(visible);
    const missing = items.filter(el => !states.some(attr => ['true', 'false', 'mixed'].includes(el.getAttribute(attr)))
      && !el.matches('input[type=radio], input[type=checkbox], summary'));
    checks.push({ check: name, level: !items.length ? 'skip' : missing.length ? 'warn' : 'pass',
      detail: items.length ? missing.length + ' of ' + items.length + ' controls missing state.' : 'No visible matches.',
      items: missing.slice(0, 10).map(el => el.id || el.textContent.trim().slice(0, 40) || el.tagName) });
  };
  probe('Selection', selection, ['aria-pressed', 'aria-selected', 'aria-checked']);
  probe('Disclosure', disclosure, ['aria-expanded']);
  if (!drawer) return { checks };
  const triggers = [...document.querySelectorAll(drawer)].filter(visible);
  const trigger = triggers[0];
  if (triggers.length !== 1 || !trigger.matches('button:enabled') || trigger.form ||
      visible(document.querySelector(panel)) || trigger.getAttribute('aria-expanded') === 'true') {
    checks.push({ check: 'Drawer', level: 'skip', detail: 'Expected one visible, enabled, non-form button and a closed drawer.' });
    return { checks };
  }
  trigger.focus();
  trigger.click();
  return { checks, opened: true };
}

function drawerState({ drawer, panel }) {
  const el = document.querySelector(panel);
  const trigger = document.querySelector(drawer);
  return {
    visible: !!(el?.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true }) && el.getClientRects().length),
    inside: !!el?.contains(document.activeElement),
    restored: trigger === document.activeElement,
    expanded: trigger?.getAttribute('aria-expanded'),
    body: document.activeElement === document.body,
  };
}

// WCAG 2.4.11 Focus Not Obscured (Minimum): Tab stops entirely covered by fixed or sticky
// content. Partial cover passes at AA, so only stops with no visible sample point are listed.
export function focusObscured(steps) {
  const hits = steps.filter(st => st.coveredBy).map(st => st.label + ' under ' + st.coveredBy);
  if (!steps.some(st => !st.body)) return null;
  return { check: 'Focus obscured', level: hits.length ? 'warn' : 'pass',
    detail: hits.length ? hits.length + ' focus stop(s) hidden behind fixed or sticky content (WCAG 2.4.11). Add scroll-padding for the bar to the scroll container.'
      : 'No focus stop was hidden behind fixed or sticky content.', items: hits.slice(0, 10) };
}

export async function supplemental(send, evalv, options, started) {
  // Selectors are serialized as data. Never interpolate a selector as executable code.
  const evaluate = async fn => {
    const result = await evalv('(' + fn.toString() + ')(' + JSON.stringify(options) + ')');
    if (!result) throw new Error('Interaction probe failed. Check the selectors and page state.');
    return result;
  };
  const key = async (key, code) => {
    for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: code });
    await wait(60);
  };
  const { checks, opened } = await evaluate(inspectControls);
  if (opened) {
    await wait(400);
    const before = await evaluate(drawerState);
    const issues = [];
    if (!before.visible) issues.push('Panel did not appear.');
    if (before.expanded !== 'true') issues.push('Trigger lacks aria-expanded=true while open.');
    if (!before.inside) issues.push('Focus did not move into the panel.');
    if (before.visible) {
      for (let i = 0; i < options.tabs; i++) {
        await key('Tab', 9);
        const stop = await evaluate(drawerState);
        if (!stop.inside && !stop.body) {
          issues.push('Focus escaped the panel after ' + (i + 1) + ' Tab presses.');
          break;
        }
      }
    }
    await key('Escape', 27);
    await wait(400);
    const after = await evaluate(drawerState);
    if (after.visible) issues.push('Panel remains open after Escape.');
    if (after.expanded !== 'false') issues.push('Trigger lacks aria-expanded=false after Escape.');
    if (!after.restored) issues.push('Focus did not return to the trigger.');
    checks.push({ check: 'Drawer', level: issues.length ? 'fail' : 'pass',
      detail: issues.length ? 'Modal navigation needs review.' : 'Open, focus, Tab and Escape passed.', items: issues });
  }
  if (options.narrow) {
    await send('Emulation.setDeviceMetricsOverride', { width: 320, height: 720, deviceScaleFactor: 2, mobile: true });
    await wait(500);
    const overflow = await evalv('document.scrollingElement.scrollWidth - 320');
    if (!Number.isFinite(overflow)) throw new Error('Unable to measure 320px layout');
    checks.push({ check: 'Narrow layout', level: overflow > 1 ? 'fail' : 'pass', detail: overflow + 'px overflow at 320px.' });
  }
  if (started.length) checks.push({ check: 'Early motion', level: 'warn',
    detail: 'Infinite CSS animations started during reduced-motion load. Check transient loaders.', items: started });
  return checks;
}
