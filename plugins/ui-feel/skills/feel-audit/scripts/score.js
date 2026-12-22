// v1: one vote per dimension, independent of the number of findings.
const groups = {
  Keyboard: ['Keyboard', 'Focus visible', 'Focus hidden', 'Focus lost', 'Focus baseline'],
  Names: ['Names'],
  'Target size': ['Target size'],
  Layout: ['Overflow', 'Text size', 'Input zoom', 'Zoom'],
  'Layout shift': ['Layout shift'],
  'Main thread': ['Main thread'],
  'Reduced motion': ['Reduced motion'],
};
const points = { pass: 1, warn: 0.5, fail: 0 };

export function score(checks) {
  const dimensions = Object.entries(groups).map(([name, keys]) => {
    const evidence = checks.filter(c => keys.includes(c.check) && c.level !== 'skip');
    if (!evidence.length) return { name, level: 'skip', points: null, checks: [] };
    const worst = evidence.reduce((a, b) => points[a.level] <= points[b.level] ? a : b);
    return { name, level: worst.level, points: points[worst.level], checks: evidence.map(c => c.check) };
  });
  const measured = dimensions.filter(d => d.level !== 'skip').length;
  const earned = dimensions.reduce((sum, d) => sum + (d.points ?? 0), 0);
  return { version: 'ui-feel/1', value: measured ? Math.round(100 * earned / measured) : null,
    earned, measured, total: dimensions.length, dimensions };
}

export function verdicts({ page, steps, loops }, VW, CPU) {
  const out = [];
  const add = (level, check, detail, items = []) => out.push({ level, check, detail, items });
  const noRing = steps.filter((x) => x.changed === false && !x.hidden).map((x) => x.label);
  const hiddenFocus = steps.filter((x) => x.hidden || x.offscreen).map((x) => x.label);
  const bodyAt = steps.findIndex((x) => x.body);
  const reached = steps.filter((x) => !x.body).length;
  if (!reached && !page.controls) add('skip', 'Keyboard', 'No visible controls or focus stops.');
  else if (!reached) add('fail', 'Keyboard', 'Tab never reached a control. Check that the page has focusable controls and nothing traps or removes focus.');
  else {
    const unknown = steps.filter(x => !x.body && x.changed === null);
    if (unknown.length) add('warn', 'Focus baseline', 'Some focus stops appeared after the initial snapshot.', unknown.map(x => x.label));
    noRing.length ? add('fail', 'Focus visible', `${noRing.length} of ${reached} focus stops show no visible change when focused (WCAG 2.4.7).`, noRing) : add('pass', 'Focus visible', `No missing focus indicator detected in ${reached} sampled stops.`);
    if (hiddenFocus.length) add('warn', 'Focus hidden', `Focus lands on ${hiddenFocus.length} element(s) that are invisible or off-screen without scrolling into view.`, hiddenFocus);
    if (bodyAt > 0 && bodyAt < steps.length - 1) add('warn', 'Focus lost', `Focus dropped to <body> after ${bodyAt} Tab presses, then continued. Something removes or hides the focused element.`);
  }
  if (!page.controls) {
    add('skip', 'Names', 'No visible controls.');
    add('skip', 'Target size', 'No visible controls.');
  } else {
    page.unnamed.length ? add('fail', 'Names', `${page.unnamed.length} visible control(s) have no accessible name.`, page.unnamed) : add('pass', 'Names', `All ${page.controls} visible controls have a name.`);
    page.small.length ? add(page.small.length > 5 ? 'fail' : 'warn', 'Target size', `${page.small.length} control(s) are smaller than 24×24 px (WCAG 2.5.8); aim for 44×44 on touch.`, page.small) : add('pass', 'Target size', 'Every control is at least 24×24 px.');
  }
  page.overflow > 1 ? add('fail', 'Overflow', `The page is ${page.overflow}px wider than a ${VW}px screen, so it scrolls sideways.`) : add('pass', 'Overflow', `No horizontal scrolling at ${VW}px.`);
  if (page.tiny.length) add('warn', 'Text size', `${page.tiny.length} text element(s) under 12px.`, page.tiny);
  if (page.inputsZoom.length && VW < 768) add('warn', 'Input zoom', `${page.inputsZoom.length} field(s) use text under 16px, so iOS Safari zooms in on focus.`, page.inputsZoom);
  if (page.zoomDisabled) add('fail', 'Zoom', 'The viewport meta disables pinch zoom. Remove user-scalable=no and maximum-scale=1.');
  if (!Number.isFinite(page.cls)) add('skip', 'Layout shift', 'Layout shift observation unavailable.');
  else page.cls >= 0.1 ? add('fail', 'Layout shift', `Load shift sum ${page.cls.toFixed(4)} during load.`, page.shifts) : page.cls >= 0.01 ? add('warn', 'Layout shift', `Load shift sum ${page.cls.toFixed(4)} during load.`, page.shifts) : add('pass', 'Layout shift', `Load shift sum ${page.cls.toFixed(4)}.`);
  if (!Number.isFinite(page.tbt)) add('skip', 'Main thread', 'Long task observation unavailable.');
  else page.tbt >= 600 ? add('fail', 'Main thread', `${page.tbt} ms of blocking time during load at ${CPU}× CPU slowdown; taps in that window feel dead.`) : page.tbt >= 200 ? add('warn', 'Main thread', `${page.tbt} ms of blocking time during load at ${CPU}× CPU slowdown.`) : add('pass', 'Main thread', `${page.tbt} ms blocking time during load.`);
  loops.length ? add('warn', 'Reduced motion', `${loops.length} infinite animation(s) keep running with prefers-reduced-motion: reduce.`, loops) : add('pass', 'Reduced motion', 'No infinite animations run with reduced motion on.');
  return out;
}
