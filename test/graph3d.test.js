'use strict';

// 3D graph: data extraction, colour-group matching, start positions, and layout invariants.
// The view itself needs WebGL and a running Obsidian; scripts/input-smoke.js and the release checks cover it.

const assert = require('assert');
const Module = require('module');
const path = require('path');

global.window = { localStorage: { getItem: () => '' } };
Object.defineProperty(global, 'navigator', { value: { language: 'en' }, configurable: true });
global.document = { head: { createEl: () => ({ remove() {} }) } };

const notices = [];
const originalLoad = Module._load;
Module._load = function load(request, parent, isMain) {
  if (request === 'obsidian') {
    return { Plugin: class {}, ItemView: class {}, Notice: class { constructor(text) { notices.push(text); } },
      Keymap: { isModEvent: (evt) => (evt && evt.mod) || false }, FuzzySuggestModal: class { setPlaceholder() {} } };
  }
  return originalLoad.call(this, request, parent, isMain);
};
const GraphStyler = require(path.join(__dirname, '..', 'main.js'));
Module._load = originalLoad;
const { graphData3d, graphDataFromRenderer3d, graphRenderer3d, colorGroupTest3d, initialPositions3d, forceLayout3d, LAYOUT_WORKER_3D, applyCssFilter, Graph3DView, parseCssColor,
  displayRatio3d, lineMode3d, forceCurve3d, layoutParams3d, validGraph3dOptions, orbitalCenterIndex3d, orbitalPositions3d, globePositions3d, globeLineGeometry3d, globeGuideGeometry3d, packGlobeThickPairs3d,
  neighborhood3d, subgraph3d, landmarks3d, nameAlpha3d, placeNames3d, fitCamera3d } = GraphStyler;

(async () => {
  let release;
  const delayed = new Promise(resolve => { release = resolve; });
  const plugin = new GraphStyler();
  plugin.views3d = () => [{ applyStyle: () => delayed }, { applyStyle: async () => 'second' }];
  let completed = false;
  const refresh = plugin.refresh3d().then(values => { completed = true; return values; });
  await Promise.resolve();
  assert.strictEqual(completed, false, 'refresh waits for all 3D views');
  release('first');
  assert.deepStrictEqual(await refresh, ['first', 'second']);
  plugin.views3d = () => [{ applyStyle: async () => { throw new Error('GPU update failed'); } }];
  await assert.rejects(plugin.refresh3d(), /GPU update failed/, 'render failure reaches the applying caller');
})().catch(error => { console.error(error); process.exitCode = 1; });

{
  const plugin = new GraphStyler();
  let refreshed = 0;
  Object.assign(plugin, {
    settings: { keepColorGroups: true },
    ensureLiveStyle() {}, liveStyle: {},
    app: { workspace: { getLeavesOfType: () => [] } },
    refresh3d() { refreshed++; },
  });
  const preset = GraphStyler.presetFromRaw({ id: 'preview', label: 'Preview', forces: { dist: 400, node: 0.5 } });
  plugin.previewLive(preset);
  assert.strictEqual(refreshed, 1, 'preview reaches 3D even with no open 2D leaf');
  assert.strictEqual(plugin.previewGraphOptions.linkDistance, 400);
  assert.strictEqual(plugin.previewGraphOptions.nodeSizeMultiplier, 0.5);
  assert(!Object.hasOwn(plugin.previewGraphOptions, 'colorGroups'), 'preview preserves existing groups');
}

{
  const files = ['한글 폴더/a & b.md', 'other/a & b.md'].map((path) => ({ path, basename: 'a & b', type: 'file' }));
  const data = { deg: [2, 1] };
  assert.deepStrictEqual(GraphStyler.orbitalCenterStatus3d(files, data, ''), { path: files[0].path, fallback: false });
  assert.deepStrictEqual(GraphStyler.orbitalCenterStatus3d(files, data, files[1].path), { path: files[1].path, fallback: false });
  assert.deepStrictEqual(GraphStyler.orbitalCenterStatus3d(files, data, 'deleted.md'), { path: files[0].path, fallback: true });
  assert.deepStrictEqual(GraphStyler.orbitalCenterStatus3d([], { deg: [] }, 'deleted.md'), { path: '', fallback: true });
  const chosen = [];
  const plugin = { app: { vault: { getMarkdownFiles: () => files, getAbstractFileByPath: (path) => files.find((f) => f.path === path) } }, setGraph3dOptions: (patch) => chosen.push(patch) };
  const modal = GraphStyler.OrbitalCenterModal(plugin);
  assert.deepStrictEqual(modal.getItems(), files);
  assert.notStrictEqual(modal.getItemText(files[0]), modal.getItemText(files[1]));
  assert.deepStrictEqual(chosen, [], 'opening/searching/cancelling does not save');
  modal.onChooseItem(files[1]);
  assert.deepStrictEqual(chosen, [{ centerPath: files[1].path }]);
  modal.onChooseItem({ path: 'deleted.md' });
  assert.strictEqual(chosen.length, 1, 'stale selections do not save');
  assert.strictEqual(GraphStyler.orbitalCenterStatus3d([files[0]], { deg: [0] }, files[1].path).fallback, true);
  assert.strictEqual(GraphStyler.orbitalCenterStatus3d(files, data, files[1].path).fallback, false, 'restored graph restores preferred center');
}

// Rotation controls share the persisted panel setting without resetting the camera.
{
  const plugin = new GraphStyler();
  plugin.settings = { rotate3d: true };
  plugin.rotate3d = true;
  plugin.rotate3dSpeed = 0.12;
  const view = new Graph3DView({}, plugin);
  view.rotationButton = {};
  view.contentEl = { win: { performance: { now: () => 10000 } } };
  view.kick = () => {};
  plugin.views3d = () => [view];
  let refreshes = 0;
  plugin.refreshViews = () => { refreshes += 1; };
  const saved = [];
  plugin.saveData = async (settings) => { saved.push(settings.rotate3d); };
  const camera = JSON.stringify(view.cam);
  view.syncRotationControl();
  assert.strictEqual(view.rotationButton.textContent, 'Pause rotation');
  view.toggleRotation();
  assert.strictEqual(view.rotationSpeed(10000), 0, 'pause stops rotation immediately');
  assert.strictEqual(view.rotationButton.textContent, 'Start rotation');
  assert.strictEqual(view.rotationButton.ariaPressed, 'false');
  view.toggleRotation();
  assert.strictEqual(view.rotationButton.textContent, 'Pause rotation');
  assert.strictEqual(view.rotationButton.ariaPressed, 'true');
  assert.ok(view.rotationSpeed(15000) > 0, 'start resumes rotation');
  assert.deepStrictEqual(saved, [false, true], 'both actions persist the shared setting');
  assert.strictEqual(refreshes, 2, 'both actions synchronize the panel');
  assert.strictEqual(JSON.stringify(view.cam), camera, 'start and pause preserve camera');
}

// A Graph3DView with just enough of Obsidian and the DOM stubbed to drive its pointer handlers and frame().
// draw() and pick() are replaced by recorders; the handlers come from bindInput() through registerDomEvent.
// The view runs in whatever window holds its tab (a popout has its own), so the stub window is only reachable
// through contentEl.win / contentEl.doc; the main-window globals throw if the view touches them.
const mainWindowUse = () => { throw new Error('the 3D view used the main window instead of its own'); };
Object.assign(global.window, { requestAnimationFrame: mainWindowUse, cancelAnimationFrame: mainWindowUse,
  setTimeout: mainWindowUse, clearTimeout: mainWindowUse });
function stubView() {
  const rafs = [];
  const win = {
    performance: { now: () => performance.now() },
    devicePixelRatio: 2,
    requestAnimationFrame: (cb) => { rafs.push(cb); return rafs.length; },
    cancelAnimationFrame() {},
    setTimeout: () => 1,
    clearTimeout() {},
  };
  const doc = { hidden: false };
  const view = new Graph3DView({}, { settings: {}, rotate3d: true, rotate3dSpeed: 0.12 });
  view.contentEl = { win, doc };
  const handlers = {};
  const targets = {};
  view.registerDomEvent = (el, type, cb) => { handlers[type] = cb; targets[type] = el; };
  view.canvas = { width: 800, height: 600, clientWidth: 400, clientHeight: 300,
    setPointerCapture() {}, hasPointerCapture: () => true, releasePointerCapture() {} };
  view.gl = { isContextLost: () => false };
  view.prog = {};
  view.layoutDone = true;
  view.shownDist = view.cam.dist;
  view.fit = { r: 100, max: 120 };
  const calls = { pick: 0, draw: 0, opened: [] };
  view.draw = () => { calls.draw += 1; };
  view.pick = () => { calls.pick += 1; };
  view.openNode = (i) => calls.opened.push(i);
  view.bindInput();
  const pointer = (type, x, y, extra = {}) => handlers[type](Object.assign({
    clientX: x, clientY: y, offsetX: x, offsetY: y, button: 0, pointerId: 1, shiftKey: false,
  }, extra));
  return { view, handlers, targets, calls, rafs, win, doc, pointer };
}

// ---------------------------------------------------------------- hover during a drag
// The scene turns under a still cursor while dragging; re-picking every frame flipped the hover from node to node.
{
  const { view, calls, pointer } = stubView();
  pointer('pointermove', 50, 50);
  assert.deepStrictEqual(view.mouse, [50, 50]);
  pointer('pointerdown', 50, 50);
  pointer('pointermove', 80, 60);
  assert.deepStrictEqual(view.mouse, [80, 60], 'the cursor point stays current during a drag');
  const before = calls.pick;
  view.frame(1000);
  view.frame(1016);
  assert.strictEqual(calls.pick, before, 'no re-pick while dragging');
  pointer('pointerup', 80, 60);
  view.frame(1032);
  assert.strictEqual(calls.pick, before + 1, 'picking resumes when the drag ends');
}

// ---------------------------------------------------------------- cancelled pointers and touch taps
// A pointer the system cancels (touch gesture, lost capture) ends the drag without opening a note; otherwise the
// drag stayed set, Auto-rotate never resumed and the graph kept turning with no button held. A tap opens the note
// under it even with no pointermove before it.
{
  for (const type of ['pointercancel', 'lostpointercapture']) {
    const { view, calls, pointer } = stubView();
    view.hover = 3;
    pointer('pointerdown', 50, 50);
    pointer('pointermove', 52, 50);
    pointer(type, 52, 50);
    assert.strictEqual(view.drag, null, `${type} ends the drag`);
    pointer('pointerup', 52, 50);
    assert.deepStrictEqual(calls.opened, [], `${type} never opens a note`);
    view.lastInput = performance.now() - 10000;
    assert.ok(view.rotationSpeed(performance.now()) > 0, `rotation resumes after ${type}`);
  }
  const { view, calls, pointer } = stubView();
  view.pick = () => { calls.pick += 1; view.hover = view.mouse[0] === 70 ? 7 : -1; };
  pointer('pointerdown', 70, 40, { pointerType: 'touch' });
  assert.deepStrictEqual(view.mouse, [70, 40], 'pointerdown records the point (touch has no hover move)');
  pointer('pointerup', 70, 40, { pointerType: 'touch' });
  assert.deepStrictEqual(calls.opened, [7], 'a tap picks where it lands and opens that note');
}

// ---------------------------------------------------------------- fitting tiny vaults
// A fresh vault has one note. With the fit radius floored at 1 world unit that note filled the canvas as one disc.
{
  const proto = Graph3DView.prototype;
  const nodeShare = (positions) => {
    const n = positions.length / 3;
    const fit = proto.measureFit.call({ data: { n }, pos: Float32Array.from(positions) });
    const cam = { fov: 0.9 };
    const dist = proto.fitDistance.call({ canvas: { clientWidth: 540, clientHeight: 675 }, cam, fit });
    const pxScale = 1350 / (2 * Math.tan(cam.fov / 2));
    return { fit, share: 2.2 * pxScale / dist / 1350 };
  };
  for (const [name, positions] of [['one note', [0, 0, 0]], ['two linked notes', [-12, 0, 0, 12, 0, 0]]]) {
    const { fit, share } = nodeShare(positions);
    assert.ok(fit.r >= 30 && share < 0.06, `${name}: node radius is ${(share * 100).toFixed(1)}% of the canvas height (fit.r ${fit.r})`);
  }
  // a real-sized graph keeps its own fit
  const ring = [];
  for (let i = 0; i < 100; i++) ring.push(Math.cos(i) * 200, Math.sin(i) * 200, 0);
  assert.ok(Math.abs(nodeShare(ring).fit.r - 200) < 1, 'graphs larger than the floor are fitted as before');

  const remoteShells = new Float32Array(100 * 3);
  for (let i = 0; i < 100; i++) remoteShells[i * 3] = i < 93 ? 100 : 500;
  const measured = (graphLayout) => proto.measureFit.call({ data: { n: 100 }, pos: remoteShells, graphLayout });
  assert.strictEqual(measured('force').r, 100, 'force layout keeps the distant-island fit policy');
  assert.strictEqual(measured('orbital').r, 500, 'orbital fits every hop shell so its outer notes remain in view');
}

// ---------------------------------------------------------------- wheel over the "no notes" message
// With no notes there is no layout and no fit radius; every wheel tick threw a TypeError.
{
  const { view, handlers } = stubView();
  view.fit = undefined;
  const dist = view.cam.dist;
  let prevented = false;
  assert.doesNotThrow(() => handlers.wheel({ deltaY: 100, deltaMode: 0, ctrlKey: false, preventDefault: () => { prevented = true; } }));
  assert.deepStrictEqual([view.cam.dist, prevented], [dist, false], 'nothing to zoom, the page scroll is left alone');
  view.fit = { r: 100, max: 120 };
  handlers.wheel({ deltaY: -100, deltaMode: 0, ctrlKey: false, preventDefault: () => { prevented = true; } });
  assert.ok(view.cam.dist < dist && prevented, 'with a graph the wheel zooms');
}

// ---------------------------------------------------------------- CSS colour formats
// Community themes and color-mix() give colours as color(srgb …), oklch(), lab() …; those used to parse as opaque
// black, making nodes, lines or the background disappear.
{
  const near = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
  for (const [css, want] of [
    ['#336699', [0.2, 0.4, 0.6, 1]],
    ['rgb(10, 20, 30)', [10 / 255, 20 / 255, 30 / 255, 1]],
    ['rgba(37,67,92,0.9)', [37 / 255, 67 / 255, 92 / 255, 0.9]],
    ['rgb(10 20 30 / 50%)', [10 / 255, 20 / 255, 30 / 255, 0.5]],
    ['color(srgb 0.5 0.25 1 / 0.5)', [0.5, 0.25, 1, 0.5]],
    ['color(srgb 50% 25% 100%)', [0.5, 0.25, 1, 1]],
  ]) assert.ok(near(parseCssColor(css), want), `${css} -> ${parseCssColor(css)}`);
  // anything else goes through a 1x1 canvas, which converts it to sRGB
  const filled = [];
  let created = 0;
  global.document.createElement = (tag) => {
    assert.strictEqual(tag, 'canvas');
    created += 1;
    const ctx = { clearRect() {}, fillRect() { filled.push(this.fillStyle); }, getImageData: () => ({ data: [51, 102, 153, 255] }) };
    return { getContext: () => ctx };
  };
  assert.ok(near(parseCssColor('oklch(0.6 0.15 250)'), [0.2, 0.4, 0.6, 1]));
  assert.deepStrictEqual(filled, ['oklch(0.6 0.15 250)']);
  parseCssColor('lab(50 40 20)');
  assert.deepStrictEqual([filled, created], [['oklch(0.6 0.15 250)', 'lab(50 40 20)'], 1], 'one canvas, reused');
}

// ---------------------------------------------------------------- WebGL context restore
// After a restore the link-highlight buffer is new and empty; a hover kept from before lit the node but not its
// links. Objects from the lost context must not be deleted on the new one (that only raises GL errors).
{
  const { view } = stubView();
  view.hover = 5;
  view.hi = new Float32Array(8);
  view.hi[5] = 1;
  view.prog = { stale: true };
  view.buf = { stale: true };
  view.vaoLine = {};
  view.vaoNode = {};
  let labelShown = true;
  view.label = { toggleClass: (cls, on) => { labelShown = on; } };
  view.clearMessage = () => {};
  let seen = null;
  view.initGL = () => {
    seen = { prog: view.prog, buf: view.buf, vao: view.vaoLine || view.vaoNode, hover: view.hover, lit: view.hi.reduce((a, b) => a + b, 0) };
    view.prog = {};
  };
  view.restoreGL();
  assert.deepStrictEqual(seen, { prog: null, buf: null, vao: null, hover: -1, lit: 0 });
  assert.strictEqual(labelShown, false);
  assert.ok(view.inputPending, 'redrawn at once, so the hover is picked again under the cursor');
}

// ---------------------------------------------------------------- the view's own window (popouts)
// In a popout the canvas lives in another document. Frames, timers, visibility and pixel ratio must come from that
// window: with the main window's, a minimised main window stopped the popout's graph and DPR was wrong on another display.
{
  const { view, calls, rafs, win, doc } = stubView();
  win.devicePixelRatio = 3;
  view.kick();
  assert.strictEqual(rafs.length, 1, 'frames are requested from the view window');
  view.frame(1000);
  assert.deepStrictEqual([view.canvas.width, view.canvas.height], [1200, 900], 'canvas follows the view window pixel ratio');
  doc.hidden = true;
  const draws = calls.draw;
  view.frame(1100);
  assert.strictEqual(calls.draw, draws, 'a hidden view document does not draw');
  view.touch();
  view.stopLoop();
}
{
  const { view, win } = stubView();
  win.performance.now = () => 10000;
  view.touch();
  assert.strictEqual(view.lastInput, 10000, 'input uses the popout time origin');
  view.resumeRotation();
  assert.strictEqual(view.lastInput, 7000, 'rotation resumes against the popout RAF clock');
  assert.ok(view.rotationSpeed(11500) > 0, 'rotation cannot wait for the main window clock');
}
{
  // onOpen wires its listeners and the resize observer to the view's own document and window
  const { view, handlers, targets, win, doc } = stubView();
  const observed = [];
  win.ResizeObserver = class { constructor(cb) { this.cb = cb; } observe(el) { observed.push(el); } disconnect() {} };
  const el = (tag) => ({ tag, remove() {}, getContext: () => ({}), createEl: el, createDiv: () => el('div') });
  Object.assign(view.contentEl, { empty() {}, addClass() {}, createEl: (tag) => el(tag), createDiv: () => el('div') });
  view.app = { workspace: { on: () => ({}) }, vault: { on: () => ({}) } };
  view.registerEvent = () => {};
  let built = 0;
  view.build = async () => { built += 1; };
  let restored = 0;
  view.restoreGL = () => { restored += 1; };
  view.onOpen().then(() => {
    assert.strictEqual(targets.visibilitychange, doc, 'visibilitychange is watched on the view document');
    assert.deepStrictEqual([observed.length, observed[0] === view.canvas, built], [1, true, 1]);
    // the canvas's restore event goes to restoreGL()
    assert.strictEqual(targets.webglcontextrestored, view.canvas);
    handlers.webglcontextrestored();
    assert.strictEqual(restored, 1);
  });
}

// ---------------------------------------------------------------- click or drag
// A click is a press that never moved 5 px or more from where it started (straight-line distance). The old summed
// |dx|+|dy| turned a 3,3 wobble (4.2 px) into a drag; a drag that comes back to its start is still a drag.
{
  const run = (path) => {
    const { view, calls, pointer } = stubView();
    view.pick = () => { view.hover = 9; };
    pointer('pointerdown', 50, 50);
    for (const [x, y] of path) pointer('pointermove', x, y);
    const [ex, ey] = path.length ? path[path.length - 1] : [50, 50];
    pointer('pointerup', ex, ey);
    return calls.opened.length;
  };
  assert.strictEqual(run([]), 1, 'still press opens');
  assert.strictEqual(run([[53, 53]]), 1, '3,3 wobble (4.2 px) is still a click');
  assert.strictEqual(run([[54, 52]]), 1, '4.5 px is a click');
  assert.strictEqual(run([[55, 50]]), 0, '5 px is a drag');
  assert.strictEqual(run([[80, 50], [60, 50], [51, 50]]), 0, 'a drag that comes back near its start is not a click');
}

// ---------------------------------------------------------------- which input moves the camera
// Dragging past the click threshold, the wheel and a pinch move the camera; a click (opening a note) does not, so a
// camera the user has not moved keeps fitting the graph when it grows or shrinks. Every input pauses the rotation.
{
  const run = (steps) => {
    const { view, handlers, pointer } = stubView();
    view.userMoved = false;
    view.lastInput = 0;
    for (const step of steps) step(pointer, handlers);
    return { moved: view.userMoved, paused: view.lastInput > 0 };
  };
  const press = (x, y, extra) => (p) => p('pointerdown', x, y, extra);
  const move = (x, y, extra) => (p) => p('pointermove', x, y, extra);
  const lift = (x, y, extra) => (p) => p('pointerup', x, y, extra);
  const wheel = (extra) => (p, h) => h.wheel(Object.assign({ deltaY: -40, deltaMode: 0, ctrlKey: false, preventDefault() {} }, extra));
  const right = { button: 2 };
  assert.deepStrictEqual(run([press(50, 50), lift(50, 50)]), { moved: false, paused: true }, 'click');
  assert.deepStrictEqual(run([press(50, 50), move(53, 53), lift(53, 53)]), { moved: false, paused: true }, 'click with a 4 px wobble');
  assert.deepStrictEqual(run([press(50, 50), move(80, 60), lift(80, 60)]), { moved: true, paused: true }, 'drag');
  assert.deepStrictEqual(run([press(50, 50, right), move(80, 60, right), lift(80, 60, right)]), { moved: true, paused: true }, 'right drag (pan)');
  assert.deepStrictEqual(run([wheel()]), { moved: true, paused: true }, 'wheel');
  assert.deepStrictEqual(run([wheel({ ctrlKey: true, deltaY: -3 })]), { moved: true, paused: true }, 'pinch');
}
{
  // a resized tab refits an untouched camera and leaves a moved one alone
  const { view, win } = stubView();
  let resized = null;
  win.ResizeObserver = class { constructor(cb) { resized = cb; } observe() {} disconnect() {} };
  view.app = { workspace: { on: () => ({}) }, vault: { on: () => ({}) } };
  view.registerEvent = () => {};
  const el = (tag) => ({ tag, remove() {}, getContext: () => ({}), createEl: el, createDiv: () => el('div') });
  Object.assign(view.contentEl, { empty() {}, addClass() {}, createEl: (tag) => el(tag), createDiv: () => el('div') });
  view.build = async () => {};
  view.onOpen().then(() => {
    view.canvas = { width: 800, height: 600, clientWidth: 400, clientHeight: 300 };
    view.userMoved = false;
    view.cam.dist = 1;
    resized();
    assert.strictEqual(view.cam.dist, view.fitDistance(), 'untouched: refitted');
    view.userMoved = true;
    view.cam.dist = 7;
    resized();
    assert.strictEqual(view.cam.dist, 7, 'moved: left alone');
  });
}

// ---------------------------------------------------------------- a tab restored before the link index is complete
// At a cold start 'resolved' fires once per batch while the index fills (37 times for a 38-note vault, measured).
// Rebuilding on the first one left a graph with 1 of 44 links. Rebuild once, when every note is indexed, and never on
// later edits. A tab restored before the layout is ready waits for it (the file list may still be filling).
{
  const { view } = stubView();
  const files = ['a.md', 'b.md', 'c.md'].map((path) => ({ path, basename: path }));
  const resolved = {};
  const listeners = [];
  let ready = false;
  const onReady = [];
  view.app = {
    vault: { getMarkdownFiles: () => files },
    metadataCache: {
      resolvedLinks: resolved,
      on: (name, cb) => { const ref = { name, cb }; listeners.push(ref); return ref; },
      offref: (ref) => { listeners.splice(listeners.indexOf(ref), 1); },
    },
    workspace: { get layoutReady() { return ready; }, onLayoutReady: (cb) => onReady.push(cb), getLeavesOfType: () => [] },
  };
  view.registerEvent = () => {};
  view.readStyle = async () => ({});
  view.initGL = () => {};
  view.startLayout = () => {};
  view.clearMessage = () => {};
  view.showMessage = () => {};
  view.label = { toggleClass() {} };
  const builds = [];
  const realBuild = view.build.bind(view);
  view.build = async () => { builds.push(Object.keys(resolved).length); return realBuild(); };
  const fire = async () => { for (const ref of listeners.slice()) ref.cb(); await new Promise((r) => setImmediate(r)); };

  (async () => {
    await view.build();
    assert.deepStrictEqual([builds.length, view.data, onReady.length], [1, undefined, 1], 'before layout-ready: waits, builds nothing');
    ready = true;
    onReady[0]();
    await new Promise((r) => setImmediate(r));
    assert.strictEqual(listeners.length, 1, 'index empty: waits for it');
    resolved['a.md'] = { 'b.md': 1 };
    await fire();
    resolved['b.md'] = {};
    await fire();
    assert.deepStrictEqual(builds, [0, 0], 'no rebuild while notes are still being indexed');
    resolved['c.md'] = { 'a.md': 1 };
    await fire();
    assert.deepStrictEqual([builds, listeners.length, view.data.links.length / 2], [[0, 0, 3], 0, 2], 'one rebuild with the whole index');
    resolved['c.md'] = { 'a.md': 1, 'b.md': 1 };
    await fire();
    assert.strictEqual(builds.length, 3, 'a later edit does not rebuild the open graph');
    // a tab opened with the index already complete never listens
    const again = stubView().view;
    again.app = view.app;
    Object.assign(again, { label: view.label, registerEvent() {}, readStyle: view.readStyle, initGL() {}, startLayout() {}, clearMessage() {}, showMessage() {} });
    await again.build();
    assert.strictEqual(listeners.length, 0);
    // one note's surroundings, and back to everything when that note is gone
    resolved['c.md'] = {};
    await again.showAround('b.md', 1);
    assert.deepStrictEqual([again.files.map((file) => file.path), again.data.n, again.centerPath], [['a.md', 'b.md'], 2, 'b.md']);
    again.renamed({ path: 'z/b2.md', basename: 'b2' }, 'b.md');
    assert.deepStrictEqual([again.local, again.files[1].basename], [{ path: 'z/b2.md', depth: 1 }, 'b2'], 'follows a rename');
    // a renamed note that is not the centre keeps its place, so its surroundings can still be opened
    await again.showAround('');
    again.renamed({ path: 'z/a2.md', basename: 'a2', name: 'a2.md', extension: 'md' }, 'a.md');
    again.renamed({ path: 'pic2.png', basename: 'pic2', name: 'pic2.png', extension: 'png' }, 'c.md');
    assert.deepStrictEqual(again.files.map((file) => file.basename), ['a2', 'b.md', 'pic2.png']);
    assert.deepStrictEqual([again.paths, again.local], [['z/a2.md', 'b.md', 'pic2.png'], null]);
    // without WebGL 2 the message stays; building would wipe it
    const noGL = stubView().view;
    let cleared = 0;
    Object.assign(noGL, { app: view.app, gl: null, clearMessage() { cleared += 1; } });
    await noGL.showAround('b.md', 1);
    assert.deepStrictEqual([cleared, noGL.data], [0, undefined]);
    // the later of two overlapping rebuilds wins, with notes and positions from the same graph
    await Promise.all([again.showAround('b.md', 1), again.showAround('')]);
    assert.deepStrictEqual([again.data.n, again.paths.length, again.pos.length], [3, 3, 9]);
    await again.showAround('gone.md', 1);
    assert.deepStrictEqual([again.local, again.data.n], [null, 3]);
  })().catch((e) => { console.error(e); process.exit(1); });
}

// ---------------------------------------------------------------- node size and link width follow the graph settings
// Every mapping is a ratio to Obsidian's own defaults (1 and 1), so a vault on the defaults draws exactly as before.

// A WebGL2 stand-in that records every call as [name, ...args]. Constants read as their own names, create* calls return
// fresh objects, shaders compile and programs link (with no active uniforms).
function recordingGl() {
  const calls = [];
  let id = 0;
  const own = { calls, isContextLost: () => false, getShaderParameter: () => true, getExtension: () => null,
    getProgramParameter: (p, what) => (what === 'ACTIVE_UNIFORMS' ? 0 : true) };
  return new Proxy(own, { get: (t, k) => {
    if (k in t) return t[k];
    if (typeof k !== 'string') return undefined;
    if (/^[A-Z0-9_]+$/.test(k)) return k;
    return (...a) => { calls.push([k, ...a]); return k.startsWith('create') ? { id: ++id, kind: k } : undefined; };
  } });
}
// What each buffer / texture received, keyed by the object bound when the data went up: buffer data, or the
// texSubImage2D arguments (target, level, x, y, w, h, format, type, src, srcOffset).
function uploads(calls) {
  const bound = {};
  const got = new Map();
  const put = (obj, v) => { if (!got.has(obj)) got.set(obj, []); got.get(obj).push(v); };
  for (const [name, ...a] of calls) {
    if (name === 'bindBuffer' || name === 'bindTexture') bound[a[0]] = a[1];
    else if (name === 'bufferSubData') put(bound[a[0]], a[2]);
    else if (name === 'bufferData') put(bound[a[0]], a[1]);
    else if (name === 'texSubImage2D') put(bound[a[0]], a);
  }
  return got;
}

{
  assert.strictEqual(displayRatio3d({ nodeSizeMultiplier: 1 }, 'nodeSizeMultiplier'), 1);
  assert.strictEqual(displayRatio3d({}, 'nodeSizeMultiplier'), 1, 'not set = Obsidian default');
  assert.strictEqual(displayRatio3d({ nodeSizeMultiplier: 2.5 }, 'nodeSizeMultiplier'), 2.5);
  assert.strictEqual(displayRatio3d({ lineSizeMultiplier: 40 }, 'lineSizeMultiplier'), 5, 'hand-edited values clamp to the slider range');
  assert.strictEqual(displayRatio3d({ lineSizeMultiplier: 0 }, 'lineSizeMultiplier'), 0.1);
  assert.strictEqual(displayRatio3d({ nodeSizeMultiplier: 'big' }, 'nodeSizeMultiplier'), 1);
  for (const bad of [NaN, Infinity, -Infinity, null, true, false, [2], '2', undefined]) {
    assert.strictEqual(displayRatio3d({ nodeSizeMultiplier: bad }, 'nodeSizeMultiplier'), 1, `${String(bad)}: the default`);
  }
  assert.deepStrictEqual(lineMode3d(1), { thick: false, alpha: 1, width: 1 }, 'default: the 1 px lines as before');
  assert.deepStrictEqual(lineMode3d(0.3), { thick: false, alpha: 0.3, width: 1 }, 'thinner = fainter 1 px lines');
  assert.deepStrictEqual(lineMode3d(3), { thick: true, alpha: 1, width: 3 }, 'thicker = 3 px quads');

  // Bounded sqrt radii follow Obsidian's shape, including the hub cap.
  const view = new Graph3DView({}, { settings: {} });
  view.data = { n: 3, deg: Uint32Array.from([0, 4, 9]) };
  view.files = [{ path: 'a.md' }, { path: 'b.md' }, { path: 'c.md' }];
  view.style = { groups: [], fill: [1, 1, 1], nodeSize: 1 };
  const size = () => Array.from(view.nodeAttributes().size).map((v) => +v.toFixed(5));
  const old = [0, 4, 9].map((d) => 1.8 * Math.max(2, Math.min(0.75 * Math.sqrt(d + 1), 7.5)));
  assert.deepStrictEqual(Array.from(view.nodeAttributes().size).map((v) => +v.toFixed(5)), old.map((v) => +v.toFixed(5)));
  view.style.nodeSize = 2;
  assert.deepStrictEqual(Array.from(view.nodeAttributes().size).map((v) => +v.toFixed(5)), old.map((v) => +(v * 2).toFixed(5)));
  view.data.deg = Uint32Array.from([99, 1000, 100000]);
  assert.deepStrictEqual(size(), [27, 27, 27], 'high-degree hubs cannot grow without bound');

  // Radii are screen pixels, so a small vault gets larger ones; from 900 notes on they are the compact ones.
  view.style.nodeSize = 1;
  for (const [n, want] of [[100, 3.6], [400, 3], [900, 2], [5000, 2]]) {
    view.data = { n, deg: new Uint32Array(n) };
    view.files = Array.from({ length: n }, (_, i) => ({ path: `${i}.md` }));
    assert.strictEqual(size()[0], want, `radius of an unlinked note among ${n}`);
  }
}
{
  // readStyle takes the ratios from the effective graph options (the core graph plugin's live options)
  const view = new Graph3DView({}, { settings: {}, activePalette: async () => null, readGraphOptions: async () => ({}) });
  const options = { colorGroups: [], nodeSizeMultiplier: 2, lineSizeMultiplier: 3, repelStrength: 15 };
  view.app = { internalPlugins: { plugins: { graph: { instance: { options } } } } };
  global.document.body = { createDiv: () => ({ style: {}, remove() {} }) };
  global.getComputedStyle = () => ({ color: 'rgb(10, 20, 30)', backgroundColor: 'rgb(0, 0, 0)' });
  view.readStyle().then((st) => {
    assert.deepStrictEqual([st.nodeSize, st.lineSize], [2, 3]);
    assert.deepStrictEqual(st.themeBg, [0, 0, 0], 'native graph look reads Obsidian theme background');
    assert.deepStrictEqual(st.forces, layoutParams3d({ repelStrength: 15 }), 'forces from the same graph options');
    options.nodeSizeMultiplier = 1;
    delete options.lineSizeMultiplier;
    return view.readStyle();
  }).then((st) => {
    assert.deepStrictEqual([st.nodeSize, st.lineSize], [1, 1], 'defaults → ratio 1');
    view.plugin.previewGraphOptions = { nodeSizeMultiplier: 0.5, linkDistance: 400 };
    return view.readStyle();
  }).then((st) => {
    assert.strictEqual(st.nodeSize, 0.5, '3D reads unsaved preview over stale core options');
    assert.deepStrictEqual(st.forces, layoutParams3d({ repelStrength: 15, linkDistance: 400 }));
  });
}
{
  // Picking uses the same fitted-camera CSS radius as the node shader.
  const { view } = stubView();
  delete view.pick;
  view.setHover = (i) => { view.hover = i; };
  view.label = { style: {} };
  view.data = view.glData = { n: 1, deg: Uint32Array.from([0]) };
  view.pos = new Float32Array([0, 0, 0]);
  view.mvp = Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  view.pxScale = 10;
  view.mvp[15] = view.fitDistance();
  view.mouse = [200 + 30, 150];
  view.size = Float32Array.from([2.2]);
  view.pick();
  assert.strictEqual(view.hover, -1, 'small node: 30 px away is a miss');
  view.size = Float32Array.from([40]);
  view.pick();
  assert.strictEqual(view.hover, -1, 'the unscaled radius would incorrectly catch this point');
  view.mouse = [200 + 28, 150];
  view.pick();
  assert.strictEqual(view.hover, 0, 'the rendered 72% node radius remains selectable');
}
{
  const { view } = stubView();
  for (const dpr of [1, 2]) {
    view.canvas.width = view.canvas.clientWidth * dpr;
    for (const r of [30, 140, 800, 5000]) {
      view.fit = { r, max: r };
      for (const nodeSize of [0.1, 0.5, 1, 2, 5]) {
        const base = 2.2 * nodeSize;
        const radiusCss = base * view.nodeProjectionScale() / view.fitDistance() / dpr;
        assert.ok(Math.abs(radiusCss - base * 0.72) < 1e-9, 'fitted radius is independent of layout scale and DPR');
        const near = base * view.nodeProjectionScale() / (view.fitDistance() * 0.8);
        const far = base * view.nodeProjectionScale() / (view.fitDistance() * 1.2);
        assert.ok(near > far, 'depth still changes apparent size');
      }
    }
  }
}
{
  // a 2D graph-settings change (graph.json rewritten) reaches an open 3D tab: a burst of writes leaves one re-style
  // pending, 200 ms after the last; other config files are ignored; the camera is untouched; closing the tab drops a
  // pending re-style
  const { view, win } = stubView();
  const timers = new Map();
  let nextTimer = 0;
  win.setTimeout = (cb, ms) => { timers.set(++nextTimer, { cb, ms }); return nextTimer; };
  win.clearTimeout = (id) => { timers.delete(id); };
  const fireAll = () => { const due = [...timers.values()]; timers.clear(); due.forEach((t) => t.cb()); };
  const raw = [];
  view.app = { workspace: { on: () => ({}) }, vault: { on: (name, cb) => { raw.push(cb); return {}; } } };
  view.plugin.graphPath = () => '.obsidian/graph.json';
  view.registerEvent = () => {};
  const el = (tag) => ({ tag, remove() {}, getContext: () => ({}), createEl: el, createDiv: () => el('div') });
  Object.assign(view.contentEl, { empty() {}, addClass() {}, createEl: (tag) => el(tag), createDiv: () => el('div') });
  win.ResizeObserver = class { observe() {} disconnect() {} };
  view.build = async () => {};
  let applied = 0;
  view.applyStyle = async () => { applied += 1; };
  view.onOpen().then(() => {
    const cam = JSON.stringify(view.cam);
    raw.forEach((cb) => cb('.obsidian/workspace.json'));
    assert.strictEqual(timers.size, 0, 'other config files are ignored');
    for (let i = 0; i < 5; i++) raw.forEach((cb) => cb('.obsidian/graph.json'));
    assert.deepStrictEqual([...timers.values()].map((t) => t.ms), [200], 'a burst of writes leaves one pending re-style');
    fireAll();
    assert.deepStrictEqual([applied, JSON.stringify(view.cam)], [1, cam], 'one re-style for the burst, camera untouched');
    raw.forEach((cb) => cb('.obsidian/graph.json'));
    view.gl = null;
    return view.onClose();
  }).then(() => {
    assert.strictEqual(timers.size, 0, 'closing the tab drops the pending re-style');
    fireAll();
    assert.strictEqual(applied, 1);
  });
}
{
  // applyStyle pushes the new colours and sizes to the GPU (vertex buffers and the thick links' colour texture) and to
  // the hover radius
  const { view } = stubView();
  const gl = view.gl = recordingGl();
  view.buf = { col: 'colBuf', size: 'sizeBuf' };
  view.tex = { col: 'colTex' };
  view.data = view.glData = { n: 2, deg: Uint32Array.from([1, 1]) };
  view.files = [{ path: 'a.md' }, { path: 'b.md' }];
  view.readStyle = async () => ({ groups: [], fill: [0.5, 0.25, 1], nodeSize: 3, lineSize: 1 });
  view.applyStyle().then(() => {
    const want = 2 * 1.8 * 3;
    const got = uploads(gl.calls);
    assert.deepStrictEqual(Array.from(got.get('sizeBuf')[0]).map((v) => +v.toFixed(5)), [want, want].map((v) => +v.toFixed(5)), 'size buffer');
    assert.deepStrictEqual(Array.from(got.get('colBuf')[0]), [0.5, 0.25, 1, 0.5, 0.25, 1], 'colour buffer');
    assert.strictEqual(got.get('colTex').length, 1, 'colour texture');
    assert.strictEqual(got.get('colTex')[0][8], got.get('colBuf')[0], 'the same colours, no copy');
    assert.ok(Math.abs(view.size[0] - want) < 1e-5, 'hover radius follows');
  });
}
{
  // initGL fills the thick links' colour texture and marks the position texture stale (filled before thick links read
  // it); a context restore builds everything anew without deleting the objects of the lost context
  const { view } = stubView();
  const gl = view.gl = recordingGl();
  view.data = graphData3d(['a.md', 'b.md', 'c.md'], { 'a.md': { 'b.md': 1 } });
  view.files = [{ path: 'a.md' }, { path: 'b.md' }, { path: 'c.md' }];
  view.pos = new Float32Array(9);
  view.hi = new Float32Array(3);
  view.style = { groups: [], fill: [1, 1, 1], nodeSize: 1, lineSize: 1 };
  view.label = { toggleClass() {} };
  view.initGL();
  assert.strictEqual(view.posTexStale, true, 'a new position texture is filled before thick links read it');
  const got = uploads(gl.calls);
  assert.deepStrictEqual(got.get(view.tex.col).map((a) => a[8]), [got.get(view.buf.col)[0]], 'colour texture filled with the colours');
  const old = { tex: view.tex, vaoThick: view.vaoThick, buf: view.buf };
  gl.calls.length = 0;
  view.restoreGL();
  // (deleteShader only frees the new shaders once linked)
  assert.deepStrictEqual(gl.calls.filter(([n]) => n.startsWith('delete') && n !== 'deleteShader').map(([n]) => n), [], 'nothing of the lost context is deleted');
  assert(view.tex !== old.tex && view.vaoThick !== old.vaoThick && view.buf !== old.buf, 'all rebuilt');
}
{
  // a style change while the tab is still opening (build() waiting on readStyle, no GPU resources yet) does not touch
  // the missing buffers and is applied once initGL has run
  const { view } = stubView();
  const gl = view.gl = recordingGl();
  view.data = graphData3d(['a.md', 'b.md', 'c.md'], { 'a.md': { 'b.md': 1 } });
  view.files = [{ path: 'a.md' }, { path: 'b.md' }, { path: 'c.md' }];
  view.pos = new Float32Array(9);
  view.hi = new Float32Array(3);
  view.readStyle = async () => ({ groups: [], fill: [1, 1, 1], nodeSize: 2, lineSize: 1 });
  view.applyStyle().then(() => {
    assert.deepStrictEqual(gl.calls, [], 'no GPU calls before initGL');
    view.style = { groups: [], fill: [1, 1, 1], nodeSize: 1, lineSize: 1 };   // build()'s own style, read before the change
    view.initGL();
    assert.strictEqual(view.glData, view.data);
    return new Promise((r) => setImmediate(r));
  }).then(() => {
    assert.strictEqual(view.style.nodeSize, 2, 'the change that came while opening is applied after initGL');
    const sizes = uploads(gl.calls).get(view.buf.size);
    assert.strictEqual(+sizes[sizes.length - 1][2].toFixed(5), 7.2, 'c.md (no links) at twice its radius');
  });
}
{
  // the same while the tab rebuilds for a larger graph (build() replaced data; the buffers are still the old size)
  const { view } = stubView();
  const gl = view.gl = recordingGl();
  view.buf = { col: 'colBuf', size: 'sizeBuf' };
  view.tex = { col: 'colTex' };
  view.glData = { n: 2, deg: Uint32Array.from([1, 1]) };
  view.data = { n: 3, deg: Uint32Array.from([1, 1, 0]) };
  view.files = [{ path: 'a.md' }, { path: 'b.md' }, { path: 'c.md' }];
  view.readStyle = async () => ({ groups: [], fill: [1, 1, 1], nodeSize: 1, lineSize: 1 });
  view.applyStyle().then(() => assert.deepStrictEqual([gl.calls, view.restyleAfterInit], [[], true], 'old-size buffers are not written'));
}
{
  // hovering uploads the node's links twice: as indices for the 1 px pass and as instance pairs for the thick pass
  const { view } = stubView();
  const gl = view.gl = recordingGl();
  view.data = graphData3d(['a.md', 'b.md', 'c.md'], { 'a.md': { 'b.md': 1, 'c.md': 1 } });
  view.files = [{ path: 'a.md', basename: 'a' }, { path: 'b.md', basename: 'b' }, { path: 'c.md', basename: 'c' }];
  view.hi = new Float32Array(3);
  view.buf = { hi: 'hiBuf', hiLinks: 'hiIdx', hiPairs: 'hiPairs' };
  view.label = { setText() {}, toggleClass() {} };
  view.hover = -1;
  view.setHover(0);
  const got = uploads(gl.calls);
  assert.deepStrictEqual(Array.from(got.get('hiIdx')[0]), [0, 1, 0, 2]);
  assert.deepStrictEqual(Array.from(got.get('hiPairs')[0]), [0, 1, 0, 2]);
  assert.strictEqual(view.hiCount, 4);
}
{
  // the link pass. Link thickness 1 or less: 1 px lines, fainter below 1 (0.4 -> alpha x0.4). Above 1: one instanced
  // quad per link, as wide as the thickness in device px, endpoints from node textures 1024 wide. A hovered node's links
  // are drawn again on top. The position texture only feeds thick links: uploaded straight from the positions array
  // (full rows, then the rest), once per layout step.
  const { view } = stubView();
  const gl = view.gl = recordingGl();
  const prog = (name) => ({ p: name, u: new Proxy({}, { get: (t, k) => k }) });
  view.prog = { bg: prog('bg'), line: prog('line'), thick: prog('thick'), halo: prog('halo'), core: prog('core') };
  view.buf = { pos: 'posBuf', links: 'linkIdx', hiLinks: 'hiIdx', linkPairs: 'pairs', hiPairs: 'hiPairs' };
  view.tex = { pos: 'posTex', col: 'colTex' };
  view.data = { n: 1500, links: Uint32Array.from([0, 1, 1, 2, 2, 3]) };
  view.pos = new Float32Array(1500 * 3);
  view.userMoved = true;
  view.posTexStale = true;
  view.hover = -1;
  view.draw = Graph3DView.prototype.draw;
  view.style = { bg: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], line: [1, 1, 1], light: false, lineSize: 0.4 };
  // the calls made while a program is in use
  const pass = (name) => { const out = []; let cur = null; for (const c of gl.calls) { if (c[0] === 'useProgram') cur = c[1]; else if (cur === name) out.push(c); } return out; };
  const draws = (calls) => calls.filter(([n]) => n.startsWith('draw'));
  const uniform = (calls, u) => calls.filter(([n, loc]) => n.startsWith('uniform') && loc === u).map((c) => c[2]);
  const frame = (hover, hiCount) => { gl.calls.length = 0; view.hover = hover; view.hiCount = hiCount; view.draw(); };
  const posUploads = () => uploads(gl.calls).get('posTex') || [];

  view.posDirty = true;
  frame(-1, 0);
  assert.deepStrictEqual(uniform(pass('bg'), 'uC1'), [view.style.bg[0]], 'Original uses the active graph background, not only the Obsidian pane background');
  assert.deepStrictEqual(uniform(pass('bg'), 'uC2'), [view.style.bg[1]], 'the graph background gradient follows the active preset');
  assert.deepStrictEqual([view.fit.r, view.cam.dist], [30, view.shownDist], 'camera held, but fog and zoom limits follow the layout size');
  assert.deepStrictEqual(uniform(pass('halo'), 'uScale'), [3], 'dark-theme halo stays close to the 3D node core');
  assert.deepStrictEqual(uniform(pass('halo'), 'uGain'), [0], 'native look has no ornamental glow');
  assert.deepStrictEqual(uniform(pass('core'), 'uPx'), [view.nodeProjectionScale()], 'GPU uses layout-normalized CSS radii');
  assert.deepStrictEqual(uniform(pass('halo'), 'uPx'), [view.nodeProjectionScale()], 'halo shares core normalization');
  const dpr = view.canvas.width / view.canvas.clientWidth;
  assert.deepStrictEqual(uniform(pass('core'), 'uMinPx'), [1.6 * dpr * 0.72], 'minimum radius receives the same perspective correction');
  for (const nodeSize of [0.1, 0.5, 1, 2, 5]) {
    view.style.nodeSize = nodeSize;
    frame(-1, 0);
    for (const name of ['core', 'halo']) {
      assert.deepStrictEqual(uniform(pass(name), 'uMinPx'), [1.6 * dpr * 0.72 * nodeSize], 'small distant nodes follow the node-size setting in both passes');
    }
  }
  delete view.style.nodeSize;
  view.graphLook = 'deep-space';
  view.posDirty = true;
  frame(-1, 0);
  assert.deepStrictEqual(uniform(pass('halo'), 'uGain'), [0.22], 'Deep Space retains only a restrained glow');
  view.graphLook = 'original';
  const held = view.cam.dist;
  view.userMoved = false;
  view.posDirty = true;
  frame(-1, 0);
  view.userMoved = true;
  assert(view.cam.dist !== held && view.cam.dist === view.fitDistance(), 'an untouched camera keeps fitting the layout');

  view.posDirty = true;
  frame(-1, 0);
  assert.deepStrictEqual(draws(pass('line')), [['drawElements', 'LINES', 6, 'UNSIGNED_INT', 0]]);
  assert.deepStrictEqual(uniform(pass('line'), 'uAlpha'), [0.22 * 0.4], 'thinner = fainter');
  assert.deepStrictEqual([pass('thick').length, posUploads().length], [0, 0], 'no thick pass, no position texture');
  frame(1, 4);
  assert.deepStrictEqual(draws(pass('line')), [['drawElements', 'LINES', 6, 'UNSIGNED_INT', 0], ['drawElements', 'LINES', 4, 'UNSIGNED_INT', 0]]);
  assert.deepStrictEqual(uniform(pass('line'), 'uAlpha'), [0.22 * 0.4 * 0.3, 0.9], 'hover: the rest dimmed, its links bright');

  view.style.lineSize = 3;
  frame(-1, 0);
  const thick = pass('thick');
  assert.deepStrictEqual(draws(thick), [['drawArraysInstanced', 'TRIANGLE_STRIP', 0, 4, 3]], 'one quad per link');
  assert.deepStrictEqual([uniform(thick, 'uWidth'), uniform(thick, 'uTexW'), uniform(thick, 'uAlpha')], [[3], [1024], [0.22]]);
  assert.strictEqual(pass('line').length, 0, 'no 1 px pass');
  assert.deepStrictEqual(posUploads().map((a) => [a[3], a[4], a[5], a[8] === view.pos, a[9]]), [[0, 1024, 1, true, 0], [1, 476, 1, true, 1024 * 3]],
    'one full row of 1024 nodes, then the last 476 in row 1');
  frame(1, 4);
  const hov = pass('thick');
  assert.deepStrictEqual(draws(hov), [['drawArraysInstanced', 'TRIANGLE_STRIP', 0, 4, 3], ['drawArraysInstanced', 'TRIANGLE_STRIP', 0, 4, 2]],
    'the hovered node: its 2 links again');
  const second = hov.indexOf(draws(hov)[1]);
  const lastPairs = hov.slice(0, second).filter(([n, t]) => n === 'bindBuffer' && t === 'ARRAY_BUFFER').pop();
  assert.strictEqual(lastPairs[2], 'hiPairs', 'from the highlight pairs');
  assert.deepStrictEqual(uniform(hov, 'uAlpha'), [0.22 * 0.3, 0.9]);
  assert.strictEqual(posUploads().length, 0, 'nodes did not move: no upload');
  view.posDirty = true;
  frame(-1, 0);
  assert.strictEqual(posUploads().length, 2, 'next layout step: uploaded again');
}

// ---------------------------------------------------------------- data extraction
{
  const paths = ['A.md', 'B.md', 'C.md', 'D.md'];
  const resolved = {
    'A.md': { 'B.md': 2, 'A.md': 1, 'img.png': 1 },   // self link and attachment are dropped
    'B.md': { 'A.md': 1, 'C.md': 1 },                 // B→A duplicates A→B
    'C.md': { 'gone.md': 1 },                         // target not in the vault
    'X.md': { 'A.md': 1 },                            // source not a listed note
  };
  const d = graphData3d(paths, resolved);
  assert.strictEqual(d.n, 4);
  assert.deepStrictEqual(Array.from(d.links), [0, 1, 1, 2], 'one link per pair, notes only');
  assert.deepStrictEqual(Array.from(d.deg), [1, 2, 1, 0]);
  // neighbour lists agree with the links
  const neighbours = (i) => Array.from(d.adj.slice(d.start[i], d.start[i + 1])).sort();
  assert.deepStrictEqual(neighbours(1), [0, 2]);
  assert.deepStrictEqual(neighbours(3), [], 'orphans stay as nodes without neighbours');
  for (let i = 0; i < d.n; i++) {
    for (let p = d.start[i]; p < d.start[i + 1]; p++) {
      const e = d.adjLink[p];
      const ends = [d.links[e * 2], d.links[e * 2 + 1]];
      assert(ends.includes(i) && ends.includes(d.adj[p]), 'adjLink points at the link joining the pair');
    }
  }
}
{
  const empty = graphData3d([], {});
  assert.strictEqual(empty.n, 0);
  assert.strictEqual(empty.links.length, 0);
  assert.strictEqual(graphData3d(['A.md'], undefined).links.length, 0, 'missing resolvedLinks is an empty graph');
}

// ---------------------------------------------------------------- filtered renderer snapshot
{
  const rendered = graphDataFromRenderer3d([
    { id: 'A.md', type: 'file' }, { id: '#paper', type: 'tag' }, { id: 'image.png', type: 'attachment' },
    { id: 'missing.md', type: 'unresolved' }, { id: 'hidden.md', type: 'file' },
  ], [
    { source: { id: 'A.md' }, target: { id: '#paper' } },
    { source: '#paper', target: 'A.md' },
    { source: 'A.md', target: 'image.png' },
    { source: 'missing.md', target: 'hidden.md' },
    { source: 'A.md', target: 'outside.md' },
    { source: 'A.md', target: 'A.md' },
  ]);
  assert.strictEqual(rendered.n, 5, 'visible files, tags, attachments and unresolved nodes are retained');
  assert.deepStrictEqual(Array.from(rendered.links), [0, 1, 0, 2, 3, 4], 'only visible, unique non-self links survive');
  assert.deepStrictEqual(Array.from(rendered.deg), [2, 1, 1, 1, 1]);
  const dedupedNodes = graphDataFromRenderer3d([{ id: 'A.md' }, { id: 'A.md' }, null], []);
  assert.strictEqual(dedupedNodes.n, 1, 'invalid and duplicate renderer nodes are ignored');
  const emptyRenderer = { nodes: [], links: [] };
  assert.strictEqual(graphRenderer3d({ getLeavesOfType: () => [{ view: { renderer: emptyRenderer } }] }), emptyRenderer,
    'an initialized global graph with zero visible nodes stays an empty snapshot instead of falling back to all notes');
  assert.strictEqual(graphRenderer3d({ getLeavesOfType: () => [{ view: { renderer: { nodes: [] } } }] }), null,
    'an incomplete renderer without its link list is not treated as a published snapshot');
  const recentVisible = { nodes: [], links: [] };
  const oldVisible = { nodes: [{ id: 'old.md' }], links: [] };
  const hiddenNewer = { nodes: [{ id: 'hidden.md' }], links: [] };
  const renderer = graphRenderer3d({ getLeavesOfType: () => [
    { activeTime: 4, view: { renderer: oldVisible, contentEl: { clientWidth: 500 } } },
    { activeTime: 9, view: { renderer: hiddenNewer, contentEl: { clientWidth: 0 } } },
    { activeTime: 7, view: { renderer: recentVisible, contentEl: { clientWidth: 300 } } },
  ] });
  assert.strictEqual(renderer, recentVisible, 'most recently used visible graph wins over a newer hidden tab');
  assert.strictEqual(graphRenderer3d({ getLeavesOfType: () => [
    { activeTime: 1, view: { renderer: hiddenNewer, contentEl: { clientWidth: 0 } } },
  ] }), hiddenNewer, 'when none are visible, the most recent valid renderer remains a usable fallback');
}

// ---------------------------------------------------------------- 3D settings and deterministic layouts
{
  assert.deepStrictEqual(validGraph3dOptions({}), { look: 'original', layout: 'force', centerPath: '' });
  assert.deepStrictEqual(validGraph3dOptions({ graph3dLook: 'bad', graph3dLayout: 'bad', orbitalCenterPath: 42 }),
    { look: 'original', layout: 'force', centerPath: '' }, 'invalid persisted values fall back without throwing');
  assert.deepStrictEqual(validGraph3dOptions({ graph3dLook: 'deep-space', graph3dLayout: 'globe', orbitalCenterPath: 'A.md' }),
    { look: 'deep-space', layout: 'globe', centerPath: 'A.md' });

  const paths = ['A.md', 'B.md', 'C.md', 'D.md', 'E.md', 'F.md'];
  const graph = graphData3d(paths, {
    'A.md': { 'B.md': 1 }, 'B.md': { 'C.md': 1 }, 'C.md': { 'D.md': 1 }, 'E.md': { 'F.md': 1 },
  });
  const files = paths.map((path) => ({ path, type: 'file' }));
  assert.strictEqual(orbitalCenterIndex3d(files, graph, 'missing.md'), 1, 'highest-degree Markdown center; path tie-break is stable');
  assert.strictEqual(orbitalCenterIndex3d(files, graph, 'D.md'), 3, 'manual center path wins when present');
  assert.strictEqual(orbitalCenterIndex3d([], graph, ''), -1, 'empty graph has no center');
  const orbital = orbitalPositions3d(graph, paths, 0);
  assert.deepStrictEqual(Array.from(orbital.slice(0, 3)), [0, 0, 0], 'selected center is at the origin');
  assert(Math.hypot(...orbital.slice(3, 6)) < Math.hypot(...orbital.slice(6, 9)), 'shorter hop bands sit inside longer ones');
  assert.notStrictEqual(orbital[13], 0, 'nodes on the disconnected outer shell occupy real 3D latitude, not a flattened ring');
  assert(Math.hypot(...orbital.slice(12, 15)) > 100, 'disconnected nodes occupy the separate outer band');
  assert(Array.from(orbital).every(Number.isFinite), 'orbital positions remain finite');
  assert.deepStrictEqual(Array.from(orbital), Array.from(orbitalPositions3d(graph, paths, 0)), 'orbital positions are deterministic');
  assert.strictEqual(orbitalPositions3d(graphData3d([], {}), [], -1).length, 0, 'empty orbital graph is safe');

  const longPaths = ['A.md', 'B.md', 'C.md', 'D.md', 'E.md', 'F.md', 'G.md', 'Z.md'];
  const longLinks = Object.fromEntries(longPaths.slice(0, 6).map((path, i) => [path, { [longPaths[i + 1]]: 1 }]));
  const longGraph = graphData3d(longPaths, longLinks);
  const longOrbital = orbitalPositions3d(longGraph, longPaths, 0);
  const longRadii = longPaths.map((_, i) => Math.hypot(...longOrbital.slice(i * 3, i * 3 + 3)));
  for (let i = 1; i < 6; i++) assert(longRadii[i] > longRadii[i - 1], `hop ${i + 1} is outside hop ${i}`);
  assert(longRadii[7] > longRadii[6], 'disconnected nodes remain outside the furthest reachable hop');

  const crowdedPaths = ['center.md', 'next.md', 'after.md', ...Array.from({ length: 40 }, (_, i) => `leaf-${i}.md`)];
  const crowdedLinks = {
    'center.md': { 'next.md': 1, ...Object.fromEntries(crowdedPaths.slice(3).map((path) => [path, 1])) },
    'next.md': { 'after.md': 1 },
  };
  const crowdedGraph = graphData3d(crowdedPaths, crowdedLinks);
  const crowdedOrbital = orbitalPositions3d(crowdedGraph, crowdedPaths, 0);
  const crowdedRadii = crowdedPaths.map((_, i) => Math.hypot(...crowdedOrbital.slice(i * 3, i * 3 + 3)));
  assert(crowdedRadii[2] > Math.max(...crowdedRadii.slice(3)), 'a crowded nearer band cannot push nodes past the next hop band');

  const gp = globePositions3d(paths, [0, 0, 1, 1, -1, -1]);
  const reversePaths = paths.slice().reverse();
  const reversePos = globePositions3d(reversePaths, [-1, -1, 1, 1, 0, 0]);
  for (let i = 0; i < paths.length; i++) {
    const j = reversePaths.indexOf(paths[i]);
    assert.deepStrictEqual(Array.from(gp.slice(i * 3, i * 3 + 3)), Array.from(reversePos.slice(j * 3, j * 3 + 3)),
      `${paths[i]} keeps its globe position if input order changes`);
  }
  for (let i = 0; i < paths.length; i++) {
    const r = Math.hypot(gp[i * 3], gp[i * 3 + 1], gp[i * 3 + 2]);
    assert(Math.abs(r - 140) < 1e-4, `globe node ${i} lies on the sphere`);
  }
  assert.strictEqual(globePositions3d([], []).length, 0, 'empty globe graph is safe');
  const antipodalPos = Float32Array.from([140, 0, 0, -140, 0, 0]);
  const arc = globeLineGeometry3d(antipodalPos, Uint32Array.from([0, 1]), Float32Array.from([1, 0, 0, 0, 0, 1]), 6);
  assert.strictEqual(arc.positions.length, 36, 'six geodesic segments produce twelve line vertices');
  assert.strictEqual(arc.edgeOffsets[1], 12, 'edge offsets map to the twelve segment vertices');
  assert(Array.from(arc.positions).every(Number.isFinite), 'antipodal links have a deterministic finite fallback arc');
  for (let i = 0; i < arc.positions.length; i += 3) {
    assert(Math.abs(Math.hypot(...arc.positions.slice(i, i + 3)) - 140) < 1e-3, 'geodesic samples stay on the globe');
  }
  const guides = globeGuideGeometry3d();
  assert.strictEqual(guides.positions.length, guides.colors.length);
  assert(Array.from(guides.positions).every(Number.isFinite), 'guide lines remain finite');
  const thick = packGlobeThickPairs3d(arc);
  const highlighted = packGlobeThickPairs3d(arc, [0]);
  assert.strictEqual(thick.length, 72, 'each of six geodesic segments has its own thick-line quad endpoints and colours');
  assert.deepStrictEqual(Array.from(highlighted), Array.from(thick), 'hover geometry selects the same geodesic segments');
}
{
  const angle = 179 * Math.PI / 180;
  const positions = Float32Array.from([140, 0, 0, 140 * Math.cos(angle), 140 * Math.sin(angle), 0]);
  const colors = Float32Array.from([1, 0, 0, 0, 0, 1]);
  const links = Uint32Array.from([0, 1]);
  const arc = globeLineGeometry3d(positions, links, colors);
  assert(Math.hypot(...arc.positions.slice(-3).map((v, k) => v - positions[k + 3])) < 1e-4,
    'a nearly antipodal arc still terminates at its actual destination node');
  for (let vertex = 0; vertex < arc.positions.length; vertex += 6) {
    const midpoint = [0, 1, 2].map(k => (arc.positions[vertex + k] + arc.positions[vertex + k + 3]) / 2);
    assert(140 - Math.hypot(...midpoint) < 0.15, 'long globe links stay smooth instead of forming six visible corners');
    if (vertex) assert.deepStrictEqual(Array.from(arc.positions.slice(vertex, vertex + 3)),
      Array.from(arc.positions.slice(vertex - 3, vertex)), 'adjacent arc segments meet without gaps');
  }
  const short = 10 * Math.PI / 180;
  const mixed = globeLineGeometry3d(Float32Array.from([140, 0, 0, 140 * Math.cos(short), 140 * Math.sin(short), 0, -140, 0, 0]),
    Uint32Array.from([0, 1, 0, 2]), Float32Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1]));
  assert(mixed.edgeOffsets[1] < mixed.edgeOffsets[2] - mixed.edgeOffsets[1], 'short links use fewer segments than long links');
  const second = packGlobeThickPairs3d(mixed, [1]);
  assert.strictEqual(second.length, (mixed.edgeOffsets[2] - mixed.edgeOffsets[1]) * 6,
    'thick hover selects all and only the segments of a variable-length arc');
  assert.deepStrictEqual(Array.from(second.slice(0, 3)), [140, 0, 0]);
  assert.deepStrictEqual(Array.from(second.slice(-9, -6)), [-140, 0, 0]);
  const empty = globeLineGeometry3d(new Float32Array(0), new Uint32Array(0), new Float32Array(0));
  assert.deepStrictEqual([empty.positions.length, empty.colors.length, ...empty.edgeOffsets], [0, 0, 0]);
}
{
  const paths = ['A.md', 'B.md', 'C.md'];
  const view = Object.create(Graph3DView.prototype);
  view.data = graphData3d(paths, { 'A.md': { 'B.md': 1 }, 'B.md': { 'C.md': 1 } });
  view.files = paths.map((path) => ({ path, type: 'file' }));
  view.paths = paths;
  view.groupIndex = Int32Array.from([0, 0, -1]);
  view.graphLayout = 'force';
  view.graphLook = 'original';
  view.centerPath = '';
  view.pos = Float32Array.from([4, 0, 0, -4, 0, 0, 0, 4, 0]);
  view.forcePos = view.pos.slice();
  view.hi = new Float32Array(3);
  view.hover = -1;
  view.layoutDone = false;
  view.layoutAlpha = 0.4;
  view.gl = { isContextLost: () => false };
  view.cam = { theta: 1.2, phi: 0.3, dist: 200, target: [8, 9, 10] };
  view.label = { toggleClass() {} };
  const calls = { stopped: 0, initialized: 0, force: 0, kicked: 0 };
  view.stopLayout = () => { calls.stopped++; view.worker = null; };
  view.initGL = () => { calls.initialized++; };
  view.measureFit = () => ({ r: 100, max: 140 });
  view.fitDistance = () => 300;
  view.startLayout = () => { calls.force++; };
  view.kick = () => { calls.kicked++; };
  view.applyGraph3dOptions({ look: 'deep-space', layout: 'orbital', centerPath: 'B.md' });
  assert.strictEqual(view.graphLook, 'deep-space');
  assert.strictEqual(view.graphLayout, 'orbital');
  assert.deepStrictEqual([view.cam.theta, view.cam.phi], [1.2, 0.3], 'camera orientation survives layout changes');
  assert.deepStrictEqual(view.cam.target, [0, 0, 0], 'layout change recenters the camera');
  assert.strictEqual(view.pos[3], 0, 'manual orbital center is placed at the origin');
  assert.strictEqual(calls.force, 0, 'static layout does not start the force worker');
  view.applyGraph3dOptions({ look: 'deep-space', layout: 'globe', centerPath: 'B.md' });
  assert(Math.abs(Math.hypot(view.pos[0], view.pos[1], view.pos[2]) - 140) < 1e-4, 'globe mode switches to spherical coordinates');
  view.applyGraph3dOptions({ look: 'original', layout: 'force', centerPath: 'B.md' });
  assert.deepStrictEqual(Array.from(view.pos), Array.from(view.forcePos), 'returning to force restores its per-view coordinates');
  assert.strictEqual(calls.force, 1, 'returning to force restarts the force worker');
  assert.strictEqual(calls.initialized, 3, 'each layout change rebuilds GPU geometry');
}

// ---------------------------------------------------------------- colour groups (the queries Graph Styler writes)
{
  const folder = colorGroupTest3d('path:"AI tools"');
  assert(folder('AI tools/Agents.md', []));
  assert(folder('ai TOOLS/x.md', []), 'path: is case-insensitive like Obsidian search');
  assert(!folder('Writing/AI.md', []));
  const quoted = colorGroupTest3d('path:"Say \\"hi\\""');
  assert(quoted('Say "hi"/a.md', []), 'escaped quotes from getColorQueries are unescaped');
  const tag = colorGroupTest3d('tag:#paper');
  assert(tag('a.md', ['#paper']));
  assert(tag('a.md', ['#Paper/draft']), 'nested tags match their parent');
  assert(!tag('a.md', ['#papers']), 'a longer tag is a different tag');
  assert(colorGroupTest3d('tag:paper')('a.md', ['#paper']), 'tag: without # also works');
  assert(!colorGroupTest3d('file:foo')('foo.md', []), 'unsupported queries match nothing');
  assert(!colorGroupTest3d('')('a.md', []));
}

// ---------------------------------------------------------------- CSS filter on colours
{
  // CSS clamps after every filter step. Clamping only at the end gives mint R 0.705 and pink G 0.476 instead.
  const neon = 'brightness(1.25) contrast(1.15) saturate(1.5)';
  const mint = applyCssFilter([0xa7 / 255, 0xf3 / 255, 0xd0 / 255], neon);
  assert(Math.abs(mint[0] - 0.814) < 0.005 && mint[1] === 1 && mint[2] === 1, `mint under Neon: ${mint}`);
  const pink = applyCssFilter([0xf4 / 255, 0x72 / 255, 0xb6 / 255], neon);
  assert(pink[0] === 1 && pink[2] === 1 && Math.abs(pink[1] - 0.508) < 0.005, `pink under Neon: ${pink}`);
  assert.deepStrictEqual(applyCssFilter([0.2, 0.4, 0.6], 'none').map((v) => +v.toFixed(6)), [0.2, 0.4, 0.6]);
}

// ---------------------------------------------------------------- start positions
{
  const a = initialPositions3d(['x.md', 'y.md', 'z.md']);
  const b = initialPositions3d(['z.md', 'x.md', 'y.md']);
  assert.deepStrictEqual(Array.from(a.slice(0, 3)), Array.from(b.slice(3, 6)), 'a note starts at the same place whatever the file order');
  assert(Array.from(a).every(Number.isFinite));
}

// ---------------------------------------------------------------- layout invariants
// Four clusters of 60 notes (a hub plus random links inside) and a few links between clusters.
function clustered(seed) {
  let s = seed;
  const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const paths = [];
  const pairs = [];
  for (let c = 0; c < 4; c++) {
    const base = c * 60;
    for (let i = 0; i < 60; i++) {
      paths.push(`c${c}/n${i}.md`);
      if (i) pairs.push(base, base + i);
      if (i > 2) pairs.push(base + i, base + 1 + Math.floor(rand() * (i - 1)));
    }
  }
  for (let c = 1; c < 4; c++) pairs.push(0, c * 60);
  return { paths, links: Uint32Array.from(pairs) };
}

function run(paths, links, params) {
  const layout = forceLayout3d(paths.length, links, initialPositions3d(paths), params);
  let guard = 0;
  while (!layout.done && guard++ < 1000) layout.tick();
  return layout;
}

{
  const { paths, links } = clustered(7);
  const layout = run(paths, links);
  const pos = layout.positions;
  const n = paths.length;
  assert(layout.done && layout.ticks <= 301 && layout.ticks >= 299, `cools in ~300 ticks (${layout.ticks})`);
  assert(Array.from(pos).every(Number.isFinite), 'no NaN or Infinity');
  const mean = [0, 1, 2].map((k) => { let t = 0; for (let i = 0; i < n; i++) t += pos[i * 3 + k]; return t / n; });
  const dist = (i, j) => Math.hypot(pos[i * 3] - pos[j * 3], pos[i * 3 + 1] - pos[j * 3 + 1], pos[i * 3 + 2] - pos[j * 3 + 2]);
  const radius = Math.max(...Array.from({ length: n }, (_, i) => Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])));
  assert(Math.hypot(...mean) < radius * 1e-3, 'centred on the origin');
  const median = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
  const linkLen = median(Array.from({ length: links.length / 2 }, (_, e) => dist(links[e * 2], links[e * 2 + 1])));
  const sameCluster = [];
  const otherCluster = [];
  for (let i = 0; i < n; i += 7) {
    for (let j = i + 3; j < n; j += 11) (Math.floor(i / 60) === Math.floor(j / 60) ? sameCluster : otherCluster).push(dist(i, j));
  }
  assert(linkLen < median(otherCluster) * 0.5, `linked notes end up close (${linkLen.toFixed(1)} vs ${median(otherCluster).toFixed(1)})`);
  assert(median(sameCluster) < median(otherCluster) * 0.8, 'a folder cluster stays together');

  const again = run(paths, links);
  assert.deepStrictEqual(Array.from(again.positions), Array.from(pos), 'deterministic for the same input');
}

{
  // Disconnected notes are held by the weak centre pull instead of drifting away for ever.
  const paths = Array.from({ length: 50 }, (_, i) => `o${i}.md`);
  const layout = run(paths, new Uint32Array(0));
  const pos = layout.positions;
  const far = Math.max(...Array.from({ length: 50 }, (_, i) => Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])));
  // with the pull: ~130; without it they spread to ~380
  assert(Number.isFinite(far) && far < 250, `orphans stay close (${far.toFixed(0)})`);
}

{
  // Every note on the same spot (worst case for the octree) and a single note: no NaN, no endless subdivision.
  const pos = new Float32Array(30 * 3);
  const links = Uint32Array.from([0, 1, 1, 2, 2, 3]);
  const layout = forceLayout3d(30, links, pos);
  for (let i = 0; i < 40; i++) layout.tick();
  assert(Array.from(layout.positions).every(Number.isFinite), 'coincident start positions stay finite');
  const one = forceLayout3d(1, new Uint32Array(0), new Float32Array([5, 5, 5]));
  one.tick();
  assert(Array.from(one.positions).every((v) => v === 0), 'a single note sits at the centre');
  const none = forceLayout3d(0, new Uint32Array(0), new Float32Array(0));
  none.tick();
  assert(none.done, 'an empty graph is done at once');
}

// ---------------------------------------------------------------- forces follow the graph settings
// graph.json stores slider positions. Obsidian 1.11.7 (app.js) turns the centre / link force positions into forces with
// L1(e, .01) = (0.01^(1-e) - 0.01) / 0.99, the repel position into its cube (at least 1), and uses link distance as is.
// Its defaults: centre I1(.1, .01) (force 0.1), repel 10 (1000), link force 1 (1), link distance 250.
const obsidianDefaultCentre = 1 - Math.log(0.1 * 0.99 + 0.01) / Math.log(0.01);
const obsidianDefaults = { centerStrength: obsidianDefaultCentre, repelStrength: 10, linkStrength: 1, linkDistance: 250 };
{
  assert.strictEqual(forceCurve3d(0), 0);
  assert.strictEqual(forceCurve3d(1), 1);
  assert(Math.abs(forceCurve3d(obsidianDefaultCentre) - 0.1) < 1e-12);
  const before = { gravity: 0.06, charge: -30, linkStrength: 1, linkDistance: 24 };
  assert.deepStrictEqual(layoutParams3d({}), before, 'no force settings: the layout as before');
  assert.deepStrictEqual(layoutParams3d(JSON.parse(JSON.stringify(obsidianDefaults))), before,
    "Obsidian's defaults as graph.json stores them: exactly the layout as before");
  const p = (o) => layoutParams3d(o);
  assert.strictEqual(p({ repelStrength: 20 }).charge, -240, 'repel 20 = 8000 against 1000: 8x');
  for (const low of [0, 2, 5, 7.5]) assert.strictEqual(p({ repelStrength: low }).charge, -30 * 0.44, `repel ${low}: held at 0.44x (2D stops shrinking there)`);
  assert.strictEqual(p({ repelStrength: 8 }).charge, -30 * 0.512, 'above the floor: the plain ratio');
  assert.strictEqual(p({ centerStrength: 0 }).gravity, 0);
  assert.strictEqual(p({ centerStrength: 1 }).gravity, 0.6, 'centre 1 = force 1 against 0.1: 10x');
  assert.strictEqual(p({ linkStrength: 0 }).linkStrength, 0);
  assert.strictEqual(p({ linkDistance: 500 }).linkDistance, 24 * Math.pow(2, 1.5), 'link distance 2x: 2^1.5 (calibrated against 2D)');
  assert.strictEqual(p({ linkDistance: 9999 }).linkDistance, 24 * Math.pow(2, 1.5), 'hand-edited values clamp to the slider range');
  assert.strictEqual(p({ linkDistance: 'far' }).linkDistance, 24, 'not a number: the default');
  // hand-edited values outside the sliders clamp to their ends
  assert.deepStrictEqual([p({ centerStrength: -1 }).gravity, p({ centerStrength: 2 }).gravity], [0, 0.6]);
  assert.deepStrictEqual([p({ repelStrength: -5 }).charge, p({ repelStrength: 25 }).charge], [-30 * 0.44, -240]);
  assert.deepStrictEqual([p({ linkStrength: -1 }).linkStrength, p({ linkStrength: 2 }).linkStrength], [0, 1]);
  assert.strictEqual(p({ linkDistance: 0 }).linkDistance, 24 * Math.pow(30 / 250, 1.5));
  for (const bad of [NaN, Infinity, -Infinity, null, true, [2], '250', undefined]) {
    assert.deepStrictEqual(p({ centerStrength: bad, repelStrength: bad, linkStrength: bad, linkDistance: bad }), before, `${String(bad)}: the defaults`);
  }
}
{
  // Obsidian's defaults lay out bit for bit as without force settings
  const { paths, links } = clustered(5);
  assert.deepStrictEqual(Array.from(run(paths, links, layoutParams3d(obsidianDefaults)).positions), Array.from(run(paths, links).positions));
}
{
  // a restart at alpha 0.3 (what Obsidian does on a change) starts from the given positions and cools in ~248 ticks
  const { paths, links } = clustered(5);
  const settled = run(paths, links).positions;
  const restart = forceLayout3d(paths.length, links, settled.slice(), { alpha: 0.3 });
  assert.strictEqual(restart.alpha, 0.3);
  while (!restart.done) restart.tick();
  assert(restart.ticks >= 246 && restart.ticks <= 250, `${restart.ticks} ticks`);
  const n = paths.length;
  let moved = 0;
  for (let i = 0; i < n; i++) moved += Math.hypot(...[0, 1, 2].map((k) => restart.positions[i * 3 + k] - settled[i * 3 + k]));
  const radius = Math.max(...Array.from({ length: n }, (_, i) => Math.hypot(settled[i * 3], settled[i * 3 + 1], settled[i * 3 + 2])));
  assert(moved / n < radius * 0.1, `same forces: the settled layout barely moves (${(moved / n).toFixed(1)} of ${radius.toFixed(0)})`);
}
{
  // each slider changes the layout the way it changes Obsidian's 2D graph (settled default, restarted at alpha 0.3)
  const { paths, links } = clustered(11);
  const base = run(paths, links).positions;
  const n = paths.length;
  const m = links.length / 2;
  const at = (o) => {
    const L = forceLayout3d(n, links, base.slice(), Object.assign(layoutParams3d(Object.assign({}, obsidianDefaults, o)), { alpha: 0.3 }));
    while (!L.done) L.tick();
    const pos = L.positions;
    let link = 0;
    for (let e = 0; e < m; e++) {
      const a = links[e * 2] * 3, b = links[e * 2 + 1] * 3;
      link += Math.hypot(pos[a] - pos[b], pos[a + 1] - pos[b + 1], pos[a + 2] - pos[b + 2]);
    }
    const d = Float32Array.from({ length: n }, (_, i) => Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])).sort();
    return { link: link / m, radius: d[Math.floor(n * 0.92)] };
  };
  const series = (key, values, field) => values.map((v) => at({ [key]: v })[field]);
  const rising = (a) => a.every((x, i) => !i || x > a[i - 1]);
  const falling = (a) => a.every((x, i) => !i || x < a[i - 1]);
  assert(rising(series('repelStrength', [5, 10, 20], 'radius')), 'more repel force: wider');
  assert(falling(series('centerStrength', [0, obsidianDefaultCentre, 1], 'radius')), 'more centre force: tighter');
  assert(falling(series('linkStrength', [0, 0.5, 1], 'link')), 'more link force: shorter links');
  assert(rising(series('linkDistance', [30, 250, 500], 'link')), 'longer link distance: longer links');
  // weak repel: like Obsidian's 2D graph (held by its collision force) the layout stops shrinking instead of
  // collapsing into an overlapping lump, even with the strongest centre force
  const def = at({});
  const low = at({ repelStrength: 0 });
  const lump = at({ repelStrength: 0, centerStrength: 1 });
  // (without the floor: 0.31 and 0.04 of the default radius; with it 0.71 and 0.24)
  assert(low.radius > def.radius * 0.5 && lump.radius > def.radius * 0.15, `no collapse (${low.radius.toFixed(0)}, ${lump.radius.toFixed(0)} of ${def.radius.toFixed(0)})`);
}
{
  // in the view: a forces change restarts the layout from where the nodes are, keeps the camera, ends the old worker
  // (fast slider moves leave one worker) and ignores positions an ended worker sent before it stopped
  const workers = [];
  global.Worker = class {
    constructor() { this.sent = []; this.terminated = false; workers.push(this); }
    // like a real worker: transferred arrays are moved, the sender's copies are left empty
    postMessage(msg, transfer) { this.sent.push(structuredClone(msg, { transfer })); }
    terminate() { this.terminated = true; }
  };
  const { view } = stubView();
  view.gl = { isContextLost: () => false, ARRAY_BUFFER: 1, bindBuffer() {}, bufferSubData() {}, bindTexture() {}, texSubImage2D() {} };
  view.buf = { col: {}, size: {} };
  view.tex = { col: {} };
  view.data = view.glData = { n: 2, deg: Uint32Array.from([1, 1]), links: Uint32Array.from([0, 1]) };
  view.files = [{ path: 'a.md' }, { path: 'b.md' }];
  view.pos = Float32Array.from([1, 2, 3, 4, 5, 6]);
  let options = {};
  view.readStyle = async () => ({ groups: [], fill: [1, 1, 1], nodeSize: 1, lineSize: 1, forces: layoutParams3d(options) });
  const live = () => workers.filter((w) => !w.terminated);
  view.readStyle().then((st) => {
    view.style = st;
    view.startLayout();
    assert.strictEqual(workers[0].sent[0].params.alpha, 1, 'a new tab lays out from scratch');
    assert.deepStrictEqual([view.pos.length, view.data.links.length], [6, 2], 'the view keeps its own positions and links');
    view.raf = 0;
    workers[0].onmessage({ data: { pos: Float32Array.from([1, 0, 0, -1, 0, 0]), alpha: 0.8, done: false } });
    assert(view.posDirty && view.raf, 'a layout step is drawn');
    options = { repelStrength: 15 };
    view.userMoved = false;
    view.raf = 0;
    return view.applyStyle();
  }).then(() => {
    assert.strictEqual(workers.length, 2);
    assert(workers[0].terminated, 'the running layout is ended');
    const msg = workers[1].sent[0];
    assert.strictEqual(msg.params.alpha, 0.8, 'changed during the first layout: keeps its heat');
    assert.strictEqual(msg.params.charge, layoutParams3d(options).charge);
    assert.deepStrictEqual(Array.from(msg.pos), [1, 0, 0, -1, 0, 0], 'from the current positions');
    assert.strictEqual(view.userMoved, false, 'a camera the user never moved keeps fitting the layout');
    assert(view.raf, 'and a frame is requested');
    assert.deepStrictEqual([view.pos.length, view.data.links.length], [6, 2], 'still its own positions and links after a restart');
    workers[1].onmessage({ data: { pos: Float32Array.from([2, 0, 0, -2, 0, 0]), alpha: 0.0009, done: true } });
    assert(view.layoutDone && workers[1].terminated, 'settled: no worker left');
    view.cam.theta = 1.25;
    view.cam.dist = 333;
    view.userMoved = true;
    return view.applyStyle();
  }).then(() => {
    assert.strictEqual(workers.length, 2, 'same forces (a colour or size change): no new layout');
    options = { repelStrength: 16 };
    return view.applyStyle();
  }).then(() => {
    assert.strictEqual(workers[2].sent[0].params.alpha, 0.3, 'settled graph: restarts at 0.3 like Obsidian');
    assert.deepStrictEqual(Array.from(workers[2].sent[0].pos), [2, 0, 0, -2, 0, 0]);
    assert.deepStrictEqual([view.cam.theta, view.cam.dist, view.userMoved], [1.25, 333, true], 'a camera the user moved stays where it is');
    options = { repelStrength: 17 };
    return view.applyStyle().then(() => { options = { repelStrength: 18 }; return view.applyStyle(); });
  }).then(() => {
    assert.strictEqual(live().length, 1, 'fast slider moves: one live worker');
    assert.strictEqual(live()[0], workers[4]);
    assert.strictEqual(workers[4].sent[0].params.charge, layoutParams3d({ repelStrength: 18 }).charge, 'the latest value wins');
    const pos = view.pos;
    workers[3].onmessage({ data: { pos: Float32Array.from([9, 9, 9, 9, 9, 9]), alpha: 0.2, done: false } });
    assert.strictEqual(view.pos, pos, 'a late message from an ended worker is ignored');
    // each force on its own restarts the layout (one more setting changed at a time, the others kept)
    let chain = Promise.resolve();
    for (const change of [{ centerStrength: 0.8 }, { linkStrength: 0.5 }, { linkDistance: 400 }]) {
      chain = chain.then(() => {
        const before = workers.length;
        options = Object.assign({}, options, change);
        return view.applyStyle().then(() => assert.strictEqual(workers.length, before + 1, `${Object.keys(change)[0]} alone restarts`));
      });
    }
    return chain;
  }).then(() => {
    // closing the tab ends a running layout
    const running = live()[0];
    view.gl = null;
    Object.assign(view.contentEl, { empty() {} });
    return view.onClose().then(() => assert(running.terminated, 'closing ends the layout'));
  }).then(() => {
    delete global.Worker;
  });
}

// ---------------------------------------------------------------- the worker source runs on its own
(async () => {
  const messages = [];
  const self = { postMessage: (msg) => messages.push(msg) };
  // eslint-disable-next-line no-new-func
  new Function('self', LAYOUT_WORKER_3D)(self);
  const { paths, links } = clustered(3);
  self.onmessage({ data: { n: paths.length, links, pos: initialPositions3d(paths) } });
  for (let i = 0; i < 400 && !(messages.length && messages[messages.length - 1].done); i++) {
    await new Promise((r) => setTimeout(r, 5));
  }
  const last = messages[messages.length - 1];
  assert(last && last.done, 'the worker reports done');
  assert(messages.length > 1, 'positions arrive in steps, so the view can draw the layout settling');
  assert.strictEqual(last.pos.length, paths.length * 3);
  assert.deepStrictEqual(Array.from(last.pos), Array.from(run(paths, links).positions), 'the worker computes the same layout');
  // with forces and a restart heat from the view: the worker lays out exactly what forceLayout3d does with them
  const params = Object.assign(layoutParams3d({ repelStrength: 15, centerStrength: 0.8, linkStrength: 0.5, linkDistance: 400 }), { alpha: 0.3 });
  messages.length = 0;
  self.onmessage({ data: { n: paths.length, links, pos: initialPositions3d(paths), params } });
  for (let i = 0; i < 400 && !(messages.length && messages[messages.length - 1].done); i++) {
    await new Promise((r) => setTimeout(r, 5));
  }
  const withForces = messages[messages.length - 1];
  assert(withForces && withForces.done);
  assert.deepStrictEqual(Array.from(withForces.pos), Array.from(run(paths, links, params).positions), 'the worker uses the forces and the heat');
  assert.notDeepStrictEqual(Array.from(withForces.pos), Array.from(last.pos), 'and they change the layout');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

// ---------------------------------------------------------------- one note's surroundings
{
  // a - b - c - d, e alone, a - d
  const paths = ['a', 'b', 'c', 'd', 'e'];
  const data = graphData3d(paths, { a: { b: 1, d: 1 }, b: { c: 1 }, c: { d: 1 } });
  assert.deepStrictEqual(neighborhood3d(data, 1, 1), [0, 1, 2]);
  assert.deepStrictEqual(neighborhood3d(data, 1, 2), [0, 1, 2, 3]);
  assert.deepStrictEqual(neighborhood3d(data, 4, 3), [4], 'a note without links stands alone');
  const near = subgraph3d(paths, data, [0, 1, 2]);
  assert.deepStrictEqual([near.n, [...near.links], [...near.deg]], [3, [0, 1, 1, 2], [1, 2, 1]], 'only links between shown notes, renumbered');
  const star = graphData3d(['hub', 'a', 'b', 'c'], { hub: { a: 1, b: 1, c: 1 } });
  assert.deepStrictEqual(landmarks3d(star, ['hub', 'a', 'b', 'c']), [0], 'a note with one or two links is no landmark');
  // every note lands inside the margins, above the caption, and one of them touches a margin
  const pos = Float32Array.from([100, 0, 40, -60, 30, 0, 0, -80, -20, 10, 55, 90]);
  const [theta, phi, tanX, tanY, band] = [0.6, 0.25, 0.4, 0.5, 0.06];
  const cam = fitCamera3d(pos, theta, phi, tanX, tanY, band);
  const eye = [Math.cos(phi) * Math.sin(theta), Math.sin(phi), Math.cos(phi) * Math.cos(theta)];
  const right = [Math.cos(theta), 0, -Math.sin(theta)];
  const up = [-Math.sin(phi) * Math.sin(theta), Math.cos(phi), -Math.sin(phi) * Math.cos(theta)];
  let edge = 0;
  for (let i = 0; i < pos.length; i += 3) {
    const d = [0, 1, 2].map((k) => pos[i + k] - cam.target[k]);
    const dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
    const depth = cam.dist - dot(eye);
    const sx = dot(right) / depth / tanX, sy = (dot(up) / depth / tanY - band) / (1 - band);
    assert.ok(Math.abs(sx) <= 0.861 && sy > -0.95 && sy < 0.95, `note ${i / 3} at ${sx}, ${sy}`);
    edge = Math.max(edge, Math.abs(sx), Math.abs(sy));
  }
  assert.ok(edge > 0.8, `the graph fills the picture (${edge})`);
}

// ---------------------------------------------------------------- note names
{
  assert.strictEqual(nameAlpha3d(2, 0), 0, 'small nodes have no name until zoomed in');
  assert.strictEqual(nameAlpha3d(4, 0), 1);
  assert.strictEqual(nameAlpha3d(4, 1), 0, 'a higher 2D text fade needs twice the zoom');
  assert.strictEqual(nameAlpha3d(2, -1), 1, 'a lower one shows names earlier');
  const box = (i, score, left) => ({ i, score, left, right: left + 10, top: 0, bottom: 10 });
  assert.deepStrictEqual(placeNames3d([box(0, 1, 0), box(1, 5, 5), box(2, 3, 20)], 40, []).map((b) => b.i), [1, 2], 'the stronger of two overlapping names stays');
  assert.strictEqual(placeNames3d([box(0, 1, 0), box(1, 5, 50)], 1, []).length, 1, 'the number of names is capped');
  const big = [{ x: 5, y: 5, radius: 4 }];
  assert.strictEqual(placeNames3d([box(0, 1, 0)], 40, big).length, 0, 'a small note never writes over a landmark');
  assert.strictEqual(placeNames3d([{ ...box(0, 1, 0), hub: true }], 40, big).length, 1);
}

// ---------------------------------------------------------------- finding a note
// A found note stays lit without a cursor on it, so a click on empty space must let it go, never open it.
{
  const { view, calls, pointer } = stubView();
  delete view.pick;
  view.setHover = (i) => { view.hover = i; };
  view.data = view.glData = { n: 1, deg: Uint32Array.from([0]) };
  view.files = [{ path: 'a.md', basename: 'a', type: 'file' }];
  view.pos = new Float32Array([0, 0, 0]);
  view.size = Float32Array.from([4]);
  view.mvp = Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, view.fitDistance()]);
  view.focusNode(0);
  assert.ok(view.cam.dist < view.fitDistance() * 0.41, 'the camera moves in');
  view.mouse = [10, 10];
  view.pick();
  assert.strictEqual(view.hover, 0, 'still lit with the cursor elsewhere');
  pointer('pointerdown', 10, 10);
  pointer('pointerup', 10, 10);
  assert.deepStrictEqual([calls.opened, view.found], [[], -1], 'empty space lets it go');
  pointer('pointerdown', 200, 150);
  pointer('pointerup', 200, 150);
  assert.deepStrictEqual(calls.opened, [0], 'the note itself still opens');
}

// ---------------------------------------------------------------- opening a note
// A click shows the note: in the tab beside the 3D graph if there is one, else by bringing a tab forward. Pinned tabs stay.
{
  const kept = { path: 'kept.md' };
  const root = {};
  const click = (tabs, { evt, file = kept, type = 'file' } = {}) => {
    const opened = [];
    const leaf = (name, { pinned = false, shown = false, at = root } = {}) => ({
      getRoot: () => at, getViewState: () => ({ pinned }), view: { containerEl: { isShown: () => shown } },
      openFile: (target, state) => { opened.push([name, target.path, !!(state && state.active)]); },
    });
    const { view } = stubView();
    delete view.openNode;
    view.files = [{ path: file.path, basename: 'note', type, file }];
    view.app = {
      vault: { getAbstractFileByPath: (path) => (path === kept.path ? kept : null) },
      workspace: { rootSplit: root, getLeavesOfType: () => tabs.map(([name, options]) => leaf(name, options)),
        getLeaf: (kind) => leaf(`new ${kind}`), openLinkText: (path) => { opened.push(['link', path]); } },
    };
    view.openNode(0, evt);
    return opened;
  };
  assert.deepStrictEqual(click([['behind', {}]]), [['behind', 'kept.md', true]], 'a tab behind the 3D graph comes forward');
  assert.deepStrictEqual(click([['behind', {}], ['beside', { shown: true }]]), [['beside', 'kept.md', true]]);
  assert.deepStrictEqual(click([['pinned', { pinned: true, shown: true }], ['free', {}]]), [['free', 'kept.md', true]]);
  assert.deepStrictEqual(click([['pinned', { pinned: true }], ['sidebar', { at: {} }]]), [['new tab', 'kept.md', true]]);
  assert.deepStrictEqual(click([['behind', {}]], { evt: { mod: 'split' } }), [['new split', 'kept.md', false]]);
  // the 3D graph is a snapshot, so it can still hold a note deleted since
  notices.length = 0;
  assert.deepStrictEqual(click([['behind', {}]], { file: { path: 'gone.md' } }), []);
  assert.deepStrictEqual(click([['behind', {}]], { file: { path: 'gone.png' }, type: 'attachment' }), []);
  assert.strictEqual(notices.length, 2);
}

// ---------------------------------------------------------------- saving the 3D graph as an image
// The screen's own size, camera and target must come back even when drawing the image fails.
{
  const { view, win } = stubView();
  win.devicePixelRatio = 2;
  view.data = view.glData = { n: 1, deg: Uint32Array.from([0]) };
  view.pos = new Float32Array(3);
  view.plugin.names3d = false;
  view.userMoved = true;
  view.shownDist = 77;
  view.cam.target = [1, 2, 3];
  let lost = false;
  const drawn = [];
  Object.assign(view.gl, { getParameter: () => 16384, isContextLost: () => lost });
  // the browser silently gives a smaller buffer than asked: at most 2000 px here
  for (const [key, side] of [['drawingBufferWidth', 'width'], ['drawingBufferHeight', 'height']]) {
    Object.defineProperty(view.gl, key, { get: () => Math.min(2000, view.canvas[side]) });
  }
  let shotDist = 0;
  view.draw = () => { drawn.push([view.canvas.width, view.canvas.height, !!view.shot]); if (view.shot) shotDist = view.shownDist; };
  const originalCreate = global.document.createElement;
  global.document.createElement = () => ({ getContext: () => ({ drawImage() {} }) });
  const options = { fit: false, aspect: '4:5', caption: {} };
  const shot = view.capture(4, options, false);
  assert.deepStrictEqual([shot.canvas.width, shot.canvas.height, shot.scale], [1600, 2000, 2], '4:5, reduced from 4x to the scale that fits');
  assert.deepStrictEqual(drawn, [[1600, 2000, true], [800, 600, false]], 'the screen is drawn again at its own size');
  assert.deepStrictEqual([view.shownDist, view.cam.target, view.shot], [77, [1, 2, 3], null]);
  assert.ok(Math.abs(shotDist - 77 * (400 / 300) / (4 / 5)) < 1e-6, 'a narrower picture of a close-up keeps what was visible at the sides');
  view.shownDist = 1e4;
  view.capture(1, options, false);
  assert.strictEqual(shotDist, 1e4, 'no further back when the whole graph is already in view');
  view.shownDist = 77;
  view.draw = () => { lost = true; };
  assert.throws(() => view.capture(1, options, false), /context lost/);
  assert.deepStrictEqual([view.canvas.width, view.canvas.height, view.shot], [800, 600, null], 'restored after a failure');
  global.document.createElement = originalCreate;
}
