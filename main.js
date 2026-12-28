/*
 * Graph Styler — one-click aesthetic themes for the Obsidian graph view.
 * Copyright (c) 2026 Moonweave  (https://www.instagram.com/phd.ai.log/)
 * Released under the MIT License. Made by Moonweave.
 */
'use strict';

const { Plugin, ItemView, Notice, Platform, Keymap, getAllTags, FuzzySuggestModal } = require('obsidian');

const AUTHOR = 'Moonweave';
const AUTHOR_URL = 'https://github.com/moonweave';
const FEEDBACK_URL = 'https://github.com/moonweave/obsidian-graph-styler/issues/new';
const VIEW_TYPE = 'graph-styler-panel';
const LIVE_ID = '__live__';

// ---------------------------------------------------------------- i18n
function detectLang() {
  try {
    const explicit = (window.localStorage.getItem('language') || '').toLowerCase();
    if (explicit.startsWith('ko')) return 'ko';
    if (explicit) return 'en';
  } catch (_) { /* ignore */ }
  try {
    if ((navigator.language || '').toLowerCase().startsWith('ko')) return 'ko';
  } catch (_) { /* ignore */ }
  return 'en';
}

const STRINGS = {
  en: {
    title: '🎨 Graph Styler',
    desc: 'Tap a preset — colors and glow change instantly while your current graph physics stays unchanged.',
    themes: 'Themes',
    physicsNote: 'Only color and glow change; physics and sizes stay.',
    keepGroups: 'Keep my color groups',
    keepGroupsNote: 'On the next preset, keep group rules and colors, including Mono. Glow can still change brightness. This does not restore earlier groups.',
    restore: '↩︎ Restore original',
    restoreNote: 'Back to the settings saved before Graph Styler first changed this vault.',
    restoreConfirm: 'Restore the graph settings saved before Graph Styler first changed this vault? Changes made since then will be overwritten.',
    openCmd: 'Open Graph Styler panel',
    applyCmd: 'Apply',
    applied: (p) => `${p.emoji} ${p.label} applied`,
    failed: 'Apply failed — open the console (Cmd+Opt+I) to see why',
    openGraph: 'Open a graph view first',
    restored: '↩︎ Restored to original',
    noBackup: 'No backup found',
    by: 'made by ',
    feedback: 'Ideas and bug reports',
    exportTitle: '🖼️ Export image',
    exportMore: 'More options',
    exportOnlyNote: 'These options only change the saved picture, not your graph.',
    exportCmd: 'Export graph as PNG',
    exportScale: 'Scale',
    exportScaleNote: 'Image size, as a multiple of the graph on your screen. 2x suits an Instagram post.',
    exported: (path, w, h) => `🖼️ Saved ${path} (${w}×${h})`,
    exportFitNote: 'Frames every note in the image, even if you are zoomed in. Your view is not changed.',
    exportAspectNote: 'Original keeps the current shape. 1:1 and 4:5 add background around the graph so it fits a post. Notes are never cropped.',
    exportCaptionNote: 'Adds a small line at the bottom of the image: the date, how many notes, and/or the preset name.',
    exportFolder: 'Save exported images to',
    exportFolderNote: 'A folder in this vault, created when needed. Leave it empty to save at the top of the vault.',
    exportOpenAfter: 'Open the image after exporting',
    exportCopy: 'Copy image',
    exportCopyUnsupported: 'This version of Obsidian cannot put images on the clipboard',
    copiedImage: (w, h) => `📋 Image copied (${w}×${h}) — paste it anywhere`,
    copyImageFailed: 'Could not copy the image — open the console (Cmd+Opt+I) to see why',
    noticeOpen: 'Open',
    noticeReveal: (mac) => (mac ? 'Show in Finder' : 'Show in folder'),
    lastExport: 'Last export:',
    exportLowRes: 'High-resolution export unavailable — saved at screen resolution',
    exportCapped: (req, k) => `${req}x is too large for this graph view — saved at ${k}x`,
    exportFailed: 'PNG export failed — open the console (Cmd+Opt+I) to see why',
    exportOpenGraph: 'Open the graph view, a note\'s local graph or the 3D graph first',
    exportFit: 'Fit whole graph',
    exportAspect: 'Aspect',
    exportAspectOriginal: 'Original',
    exportCaption: 'Caption',
    captionDate: 'Date',
    captionNotes: 'Note count',
    captionPreset: 'Preset',
    captionNoteCount: (n) => (n === 1 ? '1 note' : `${n} notes`),
    customize: '🎛️ Customize',
    customizeNote: 'Customize changes graph physics live. Save it only if you want a reusable custom preset.',
    customize3dNote: 'In the 3D graph, physics applies to the Force layout. Orbital and Globe use size, colours, line width and text fade.',
    active: 'active',
    myPresets: 'My presets',
    shareCode: '📋 Share code',
    save: '💾 Save as preset',
    update: (n) => `Update “${n}”`,
    namePh: 'Preset name',
    includeView: 'Include filters and display',
    saved: (n) => `💾 “${n}” saved`,
    deleted: 'Preset deleted',
    copyCode: 'Copy share code',
    deletePreset: 'Delete preset',
    copied: (n) => `📋 Share code for “${n}” copied`,
    copyFailed: 'Could not copy the share code',
    codePh: 'Paste a share code (gs1.…)',
    importCode: 'Import share code',
    imported: (n) => `📥 “${n}” added to My presets`,
    badCode: 'That share code is not valid',
    open3dCmd: 'Open 3D graph',
    view3d: '3D graph',
    noWebgl3d: 'The 3D graph needs WebGL 2, which is not available here.',
    lost3d: 'Drawing paused because the graphics context was lost. It resumes when the system gives it back.',
    empty3d: 'There are no notes to show yet.',
    group3d: '🧊 3D graph',
    panel3dNote: 'A new tab with your notes and links in 3D, in the colours of the current preset.',
    rotate3d: 'Auto-rotate',
    startRotate3d: 'Start rotation',
    stopRotate3d: 'Pause rotation',
    rotate3dSpeed: 'Rotation speed',
    look3d: 'Look',
    layout3d: 'Layout',
    center3d: 'Orbital center',
    center3dAuto: 'Automatic (highest-degree note)',
    center3dChoose: 'Choose note…',
    center3dReset: 'Automatic',
    center3dSearch: 'Search note title or path',
    center3dSelected: (name) => `Selected: ${name}`,
    center3dMissing: 'Note not found',
    center3dNow: (path) => `Current center: ${path || 'None'}`,
    center3dNowAuto: ' · Automatic',
    center3dNowFallback: ' · Selected note is absent from this graph; using automatic fallback',
    refresh3d: 'Refresh from 2D graph',
    refresh3dNote: 'Reload current 2D filters, notes and links. Resets the camera.',
    names3d: 'Show note names',
    find3d: 'Find note',
    find3dSearch: 'Search a note in this 3D graph',
    around3d: 'Show only its surroundings',
    clear3d: 'Clear',
    local3dCmd: 'Open 3D graph around the current note',
    local3dNow: (name) => `Around: ${name}`,
    local3dDepth: 'Link depth',
    local3dDepthItem: (n) => (n === 1 ? '1 link away' : `${n} links away`),
    local3dAll: 'Show all notes',
    deleted3d: (name) => `"${name}" was deleted. Select Refresh from 2D graph to update the 3D graph`,
    local3dMissing: 'That note is not in the graph any more, so all notes are shown',
    save3d: 'Save image',
    look3dOriginal: 'Original',
    look3dDeepSpace: 'Deep Space',
    layout3dForce: 'Force graph',
    layout3dOrbital: 'Orbital',
    layout3dGlobe: 'Globe',
    f: {
      colors: 'Group colors', bg: 'Background', glow: 'Glow',
      repel: 'Repel', dist: 'Link distance', center: 'Center', linkS: 'Link force',
      node: 'Node size', line: 'Link width', fade: 'Text fade',
    },
  },
  ko: {
    title: '🎨 Graph Styler',
    desc: '프리셋을 누르면 색과 글로우가 바로 바뀌고, 현재 그래프 물리는 그대로 유지됩니다.',
    themes: '테마',
    physicsNote: '색과 글로우만 바뀌고 물리·크기 설정은 그대로입니다.',
    keepGroups: '내 색상 그룹 유지',
    keepGroupsNote: '다음 테마부터 Mono를 포함해 그룹 조건과 색을 유지합니다. 글로우에 따른 밝기는 바뀔 수 있으며, 이전 그룹을 복원하지는 않습니다.',
    restore: '↩︎ 원래대로 되돌리기',
    restoreNote: 'Graph Styler가 이 vault를 처음 바꾸기 전에 저장한 설정으로 돌아갑니다.',
    restoreConfirm: 'Graph Styler가 이 vault를 처음 적용하기 전의 그래프 설정으로 되돌릴까요? 그 이후의 변경은 덮어써집니다.',
    openCmd: 'Graph Styler 패널 열기',
    applyCmd: '적용',
    applied: (p) => `${p.emoji} ${p.label} 적용 완료`,
    failed: '적용 실패 — 콘솔(Cmd+Opt+I)에서 원인 확인',
    openGraph: '그래프 뷰를 먼저 열어주세요',
    restored: '↩︎ 원래대로 복구함',
    noBackup: '백업이 없어요',
    by: 'made by ',
    feedback: '의견·버그 보내기',
    exportTitle: '🖼️ 이미지 내보내기',
    exportMore: '옵션 더 보기',
    exportOnlyNote: '아래 옵션은 저장되는 그림에만 적용되고, 그래프 자체는 바뀌지 않습니다.',
    exportCmd: '그래프를 PNG로 내보내기',
    exportScale: '배율',
    exportScaleNote: '화면에 보이는 그래프의 몇 배 크기로 저장할지 정합니다. 인스타그램 게시물에는 2x면 충분합니다.',
    exported: (path, w, h) => `🖼️ ${path} 저장됨 (${w}×${h})`,
    exportFitNote: '확대해서 보고 있어도 모든 노트가 그림에 들어가게 맞춥니다. 보고 있는 화면은 그대로입니다.',
    exportAspectNote: '원래 비율은 지금 모양 그대로입니다. 1:1과 4:5는 게시물 비율에 맞게 그래프 둘레에 배경을 덧댑니다. 노트는 잘리지 않습니다.',
    exportCaptionNote: '그림 아래에 날짜, 노트 수, 프리셋 이름 중 고른 것을 작은 글씨로 넣습니다.',
    exportFolder: '이미지 저장 폴더',
    exportFolderNote: '이 vault 안의 폴더이고, 없으면 새로 만듭니다. 비워 두면 vault 맨 위에 저장합니다.',
    exportOpenAfter: '내보낸 뒤 이미지 열기',
    exportCopy: '이미지 복사',
    exportCopyUnsupported: '이 Obsidian 버전에서는 이미지를 클립보드에 복사할 수 없습니다',
    copiedImage: (w, h) => `📋 이미지 복사됨 (${w}×${h}) — 원하는 곳에 붙여넣으세요`,
    copyImageFailed: '이미지를 복사하지 못했어요 — 콘솔(Cmd+Opt+I)에서 원인 확인',
    noticeOpen: '열기',
    noticeReveal: (mac) => (mac ? 'Finder에서 보기' : '폴더에서 보기'),
    lastExport: '마지막으로 내보낸 이미지:',
    exportLowRes: '고해상도 불가, 화면 해상도로 저장',
    exportCapped: (req, k) => `${req}x는 이 그래프 화면에 너무 커서 ${k}x로 저장`,
    exportFailed: 'PNG 내보내기 실패 — 콘솔(Cmd+Opt+I)에서 원인 확인',
    exportOpenGraph: '그래프 뷰, 노트의 로컬 그래프, 3D 그래프 중 하나를 먼저 열어주세요',
    exportFit: '전체 그래프 맞추기',
    exportAspect: '비율',
    exportAspectOriginal: '원래 비율',
    exportCaption: '캡션',
    captionDate: '날짜',
    captionNotes: '노트 수',
    captionPreset: '프리셋',
    captionNoteCount: (n) => `노트 ${n}개`,
    customize: '🎛️ 커스터마이즈',
    customizeNote: '커스터마이즈는 그래프 물리를 실시간으로 바꿉니다. 다시 쓸 설정만 프리셋으로 저장하세요.',
    customize3dNote: '3D 그래프에서 물리 설정은 힘 기반 배치에만 적용됩니다. 궤도와 지구본에는 크기·색·선 굵기·텍스트 페이드만 적용됩니다.',
    active: '현재 적용됨',
    myPresets: '내 프리셋',
    shareCode: '📋 공유 코드',
    save: '💾 내 프리셋으로 저장',
    update: (n) => `“${n}” 업데이트`,
    namePh: '프리셋 이름',
    includeView: '필터·표시 설정 포함',
    saved: (n) => `💾 “${n}” 저장됨`,
    deleted: '프리셋 삭제됨',
    copyCode: '공유 코드 복사',
    deletePreset: '프리셋 삭제',
    copied: (n) => `📋 “${n}” 공유 코드 복사됨`,
    copyFailed: '공유 코드를 복사하지 못했어요',
    codePh: '공유 코드 붙여넣기 (gs1.…)',
    importCode: '공유 코드 가져오기',
    imported: (n) => `📥 “${n}” 내 프리셋에 추가됨`,
    badCode: '유효하지 않은 공유 코드입니다',
    open3dCmd: '3D 그래프 열기',
    view3d: '3D 그래프',
    noWebgl3d: '3D 그래프에는 WebGL 2가 필요한데, 여기서는 쓸 수 없어요.',
    lost3d: '그래픽 문맥을 잃어 그리기를 멈췄어요. 시스템이 돌려주면 다시 그려요.',
    empty3d: '아직 보여 줄 노트가 없어요.',
    group3d: '🧊 3D 그래프',
    panel3dNote: '새 탭에 노트와 링크를 지금 프리셋의 색으로 입체로 보여 줘요.',
    rotate3d: '자동 회전',
    startRotate3d: '회전 시작',
    stopRotate3d: '회전 멈춤',
    rotate3dSpeed: '회전 속도',
    look3d: '화면 분위기',
    layout3d: '노드 배치',
    center3d: '궤도 중심 노트',
    center3dAuto: '자동 (연결이 가장 많은 노트)',
    center3dChoose: '노트 선택…',
    center3dReset: '자동',
    center3dSearch: '노트 제목 또는 경로 검색',
    center3dSelected: (name) => `선택: ${name}`,
    center3dMissing: '노트를 찾을 수 없음',
    center3dNow: (path) => `현재 중심: ${path || '없음'}`,
    center3dNowAuto: ' · 자동',
    center3dNowFallback: ' · 선택한 노트가 이 그래프에 없어 자동 대체됨',
    refresh3d: '2D 그래프에서 새로고침',
    refresh3dNote: '현재 2D 필터와 노트·링크를 다시 불러옵니다. 카메라가 초기화됩니다.',
    names3d: '노트 이름 표시',
    find3d: '노트 찾기',
    find3dSearch: '이 3D 그래프에서 노트 검색',
    around3d: '이 노트 주변만 보기',
    clear3d: '선택 해제',
    local3dCmd: '현재 노트 주변을 3D 그래프로 열기',
    local3dNow: (name) => `주변만 보는 중: ${name}`,
    local3dDepth: '링크 단계',
    local3dDepthItem: (n) => `링크 ${n}단계`,
    local3dAll: '전체 노트 보기',
    deleted3d: (name) => `"${name}" 노트는 지워졌어요. 2D 그래프에서 새로고침을 누르면 3D 그래프에서도 사라져요`,
    local3dMissing: '그 노트가 그래프에 없어서 전체 노트를 보여 줘요',
    save3d: '이미지 저장',
    look3dOriginal: '기본',
    look3dDeepSpace: '딥 스페이스',
    layout3dForce: '힘 기반 그래프',
    layout3dOrbital: '궤도',
    layout3dGlobe: '지구본',
    f: {
      colors: '그룹 색', bg: '배경', glow: '글로우',
      repel: '반발력', dist: '링크 거리', center: '중심력', linkS: '링크력',
      node: '노드 크기', line: '링크 두께', fade: '텍스트 페이드',
    },
  },
};

const L = STRINGS[detectLang()];

// ---------------------------------------------------------------- color helpers
function rgbOf(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16));
}

function toHex(rgb) {
  return '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

function mix(a, b, t) {
  const A = rgbOf(a);
  const B = rgbOf(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * t));
}

function lighten(hex, t) {
  return mix(hex, '#ffffff', t);
}

function hexToRgbInt(hex) {
  return parseInt(hex.replace('#', ''), 16);
}

// ---------------------------------------------------------------- graph option helpers
function makeGroups(queries, colors) {
  return queries.map((query, i) => ({
    query,
    color: { a: 1, rgb: hexToRgbInt(colors[i % colors.length]) },
  }));
}

// 프리셋은 배경까지 포함한 한 벌의 룩 — 밝은 테마에서도 그래프 영역은 같은 모습으로 적용한다.
// 테마 클래스를 앞에 붙이는 건 앱 기본 색 규칙보다 우선하기 위해서다.
function themed(selector) {
  return `.theme-dark ${selector},\n.theme-light ${selector}`;
}

// Obsidian 1.x의 그래프 영역은 그래프·로컬 그래프 leaf의 .view-content다.
// (.graph-view-content는 지금 앱에 없는 요소라 배경·필터가 적용되지 않았다.)
// 창 제목줄은 건드리지 않는다.
function graphPane(suffix) {
  return ['graph', 'localgraph']
    .map((type) => themed(`.workspace-leaf-content[data-type="${type}"] .view-content${suffix}`))
    .join(',\n');
}

// 노드·선·글자 색은 렌더러가 body 아래에 잠깐 만드는 .graph-view.color-* 요소에서 읽는다.
// 글로우 filter는 그래프를 실제로 그리는 iframe에 건다. 1.11.7·1.14.4에서 .view-content의 canvas는
// 입력만 받는 투명 오버레이라 filter가 화면을 바꾸지 않는다(그 앞 버전이 canvas에 직접 그렸는지는
// 확인하지 못해 선택자는 남겨 둔다).
// filter가 걸린 요소는 쌓임 맥락이 되어 DOM 순서상 앞의 오버레이 canvas(absolute) 위로 올라온다.
// 그러면 휠·드래그가 모두 iframe으로 가서 확대·이동이 멈췄다(0.2.0–0.3.0). 오버레이가 있을 때만
// iframe이 입력을 통과시키게 해 filter 전과 같은 곳이 입력을 받게 한다.
function makeGlowCss(p) {
  return `/* graph-styler :: ${p.id} (auto-generated) */
${graphPane('')} {
  background: radial-gradient(circle at 50% 42%, ${p.bg1} 0%, ${p.bg2} 48%, ${p.bg3} 100%) !important;
}
${themed('.graph-view.color-circle')} { color: ${p.circle}; }
${themed('.graph-view.color-fill')} { color: ${p.fill}; }
${themed('.graph-view.color-fill-tag')} { color: ${p.tag}; }
${themed('.graph-view.color-fill-unresolved')} { color: ${p.unresolved}; }
${themed('.graph-view.color-fill-focused')} { color: #ffffff; }
${themed('.graph-view.color-line')} { color: ${p.line}; }
${themed('.graph-view.color-text')} { color: ${p.text}; }
${graphPane(' > iframe')},
${graphPane(' > canvas')} { filter: ${p.filter}; }
${graphPane(' > canvas ~ iframe')} { pointer-events: none; }
`;
}

// 폴더 색이 노트 대부분을 덮을 때 나머지 노트가 받는 색. 프리셋의 fill은 대부분 폴더 색 하나와 같아서
// 색 그룹이 없는 노트가 그 폴더의 노트처럼 보였다. 선 색이 조금 도는 회색을, 글로우 filter를 거친 뒤의
// 배경 대비가 4:1에 가장 가깝게 고른다(filter가 채도를 키우므로 거치기 전 색으로는 맞출 수 없다).
function quietPalette(palette) {
  const light = (rgb) => rgb
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0.05);
  const bg = palette.bg1.startsWith('#') ? rgbOf(palette.bg1) : palette.bg1.match(/[\d.]+/g).slice(0, 3).map(Number);
  const back = light(bg.map((v) => v / 255));
  let fill = palette.fill;
  let miss = Infinity;
  for (let v = 0; v < 256; v += 1) {
    const candidate = mix(toHex([v, v, v]), palette.line, 0.25);
    const front = light(applyCssFilter(rgbOf(candidate).map((c) => c / 255), palette.filter));
    const off = Math.abs(Math.max(front, back) / Math.min(front, back) - 4);
    if (off < miss) {
      miss = off;
      fill = candidate;
    }
  }
  return Object.assign({}, palette, { fill });
}

// 테마 관련 옵션만. 구조적 사용자 설정(hideUnresolved/showAttachments/showArrow)은
// 일부러 건드리지 않아 사용자 선호를 보존한다.
const BASE_GRAPH = {
  showTags: true,
  'collapse-color-groups': false, 'collapse-display': false, 'collapse-forces': false,
};

const CUSTOM_GRAPH_KEYS = [
  'textFadeMultiplier', 'nodeSizeMultiplier', 'lineSizeMultiplier',
  'centerStrength', 'repelStrength', 'linkStrength', 'linkDistance',
];

function pick(value, fallback) {
  return value === undefined ? fallback : value;
}

function graph(o) {
  o = o || {};
  return Object.assign({}, BASE_GRAPH, {
    showTags: pick(o.tags, true),
    textFadeMultiplier: pick(o.fade, 1.2),
    nodeSizeMultiplier: pick(o.node, 2.2),
    lineSizeMultiplier: pick(o.line, 0.3),
    centerStrength: pick(o.center, 0.05),
    repelStrength: pick(o.repel, 17),
    linkStrength: pick(o.linkS, 0.2),
    linkDistance: pick(o.dist, 140),
  });
}

const FORCE_KEYS = ['centerStrength', 'repelStrength', 'linkStrength', 'linkDistance'];

function forceOptionsFromGraph(graphOptions) {
  const forces = {};
  for (const key of FORCE_KEYS) {
    if (graphOptions[key] !== undefined) forces[key] = graphOptions[key];
  }
  return forces;
}

// Built-in presets are visual-only. Custom presets explicitly opt into saved forces.
function graphOptionsForPreset(preset) {
  // Built-in presets are visual-only. Their graph values are kept as
  // reference data for customisation, but must not be sent to Obsidian.
  if (!preset.applyForces) return {};
  const options = CUSTOM_GRAPH_KEYS.reduce((picked, key) => {
    if (preset.graph[key] !== undefined) picked[key] = preset.graph[key];
    return picked;
  }, {});
  return preset.view ? Object.assign(options, preset.view) : options;
}

// id, label, emoji, palette colors[], forces, background[3], theme colors, options
function P(id, label, emoji, colors, forces, bg, theme, options) {
  const palette = {
    id, bg1: bg[0], bg2: bg[1], bg3: bg[2],
    circle: theme.circle, fill: theme.fill, tag: theme.tag,
    unresolved: theme.unresolved || '#1e293b', line: theme.line,
    text: theme.text, filter: theme.filter,
  };
  return {
    id, label, emoji, colors,
    swatch: colors.length ? colors : [theme.circle, theme.fill, theme.tag, theme.line],
    applyForces: !!(options && options.applyForces),
    graph: graph(forces || {}),
    view: options && options.view ? Object.assign({}, options.view) : null,
    palette,
  };
}

function safeHex(hex, fallback) {
  return typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : fallback;
}

function finiteRange(value, fallback, min, max) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function safePresetId(id) {
  const rawId = typeof id === 'string' ? id.trim() : '';
  const safe = rawId.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  return safe || 'custom-invalid';
}

// 필터·표시 설정. 저장할 때 '필터·표시 설정 포함'을 고른 프리셋만 이 graph.json 키를 담는다.
// 글자 페이드·노드 크기·선 두께는 원래부터 커스텀 프리셋의 슬라이더 값으로 들어간다.
const VIEW_BOOL_KEYS = ['showTags', 'showAttachments', 'hideUnresolved', 'showOrphans', 'showArrow'];
const SEARCH_MAX = 500;

// 타입이 맞는 키만 남긴다. 검색어는 제어 문자를 지우고 길이를 자른다. 남는 게 없으면 null.
function sanitizeView(view) {
  if (!view || typeof view !== 'object' || Array.isArray(view)) return null;
  const out = {};
  if (typeof view.search === 'string') out.search = view.search.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, SEARCH_MAX);
  for (const key of VIEW_BOOL_KEYS) {
    if (typeof view[key] === 'boolean') out[key] = view[key];
  }
  return Object.keys(out).length ? out : null;
}

// 사용자 커스텀 raw({id,label,colors[4],bg,glow,forces,view?,base?})의 hex·범위 검증.
// data.json 손편집과 남이 준 공유 코드 모두 이걸 거친다.
function sanitizeRaw(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const sourceColors = Array.isArray(source.colors) ? source.colors.slice(0, 4) : [];
  const colors = sourceColors.map((c, i) => safeHex(c, DEFAULT_CUSTOM.colors[i] || '#8899aa'));
  while (colors.length < 4) colors.push('#8899aa');
  const bgHex = safeHex(source.bg, DEFAULT_CUSTOM.bg);
  const g = finiteRange(source.glow, DEFAULT_CUSTOM.glow, 0, 100);
  const sourceForces = source.forces && typeof source.forces === 'object' && !Array.isArray(source.forces)
    ? source.forces : {};
  const forces = {
    node: finiteRange(sourceForces.node, DEFAULT_CUSTOM.forces.node, 0.1, 5),
    repel: finiteRange(sourceForces.repel, DEFAULT_CUSTOM.forces.repel, 0, 20),
    dist: finiteRange(sourceForces.dist, DEFAULT_CUSTOM.forces.dist, 30, 500),
    center: finiteRange(sourceForces.center, DEFAULT_CUSTOM.forces.center, 0, 1),
    linkS: finiteRange(sourceForces.linkS, DEFAULT_CUSTOM.forces.linkS, 0, 1),
    line: finiteRange(sourceForces.line, DEFAULT_CUSTOM.forces.line, 0.1, 5),
    fade: finiteRange(sourceForces.fade, DEFAULT_CUSTOM.forces.fade, -3, 3),
  };
  const label = typeof source.label === 'string' ? source.label.trim() : '';
  const clean = { id: safePresetId(source.id), label: label || 'Custom', colors, bg: bgHex, glow: g, forces };
  const view = sanitizeView(source.view);
  if (view) clean.view = view;
  if (Object.prototype.hasOwnProperty.call(PRESETS, source.base)) clean.base = source.base;
  return clean;
}

// 사용자 커스텀 raw → 프리셋으로 재구성. base는 색·배경·글로우를 바꾸지 않고 저장한 기본 프리셋이다.
// 그 룩은 네 가지 색에서 다시 계산할 수 없어(Mono는 색 그룹도 없다) 기본 프리셋 것을 그대로 쓴다.
function presetFromRaw(raw) {
  const { id, label, colors, bg: bgHex, glow: g, forces, view, base } = sanitizeRaw(raw);
  const bg = [mix(bgHex, colors[0], 0.2), mix(bgHex, colors[0], 0.08), bgHex];
  const theme = {
    circle: colors[0], fill: colors[1], tag: colors[2],
    line: mix(colors[0], bgHex, 0.55), text: lighten(colors[0], 0.72),
    unresolved: mix(bgHex, '#ffffff', 0.1),
    filter: `brightness(${(1 + g / 280).toFixed(2)}) contrast(1.06) saturate(${(1 + g / 110).toFixed(2)})`,
  };
  const preset = Object.assign(P(id, label, '🎛️', colors, forces, bg, theme, { applyForces: true, view }), { glow: g });
  if (!base) return preset;
  const { colors: baseColors, swatch, palette } = PRESETS[base];
  return Object.assign(preset, { base, colors: baseColors, swatch, palette: Object.assign({}, palette, { id }) });
}

const DEFAULT_CUSTOM = {
  colors: ['#7dd3fc', '#34d399', '#fbbf24', '#f472b6'],
  bg: '#0b1624',
  glow: 40,
  forces: { node: 2.2, repel: 17, dist: 140, center: 0.05, linkS: 0.2, line: 0.3, fade: 1.2 },
};

// 공유 코드 = 'gs1.' 또는 'gs2.' + base64url(JSON). 붙여넣기 쉬운 한 줄이고, 라벨의 한글도 UTF-8로 보존한다.
// id는 담지 않는다 — 가져오는 쪽 vault에서 새로 정한다.
// gs2.는 필터·표시 설정(view)을 담은 프리셋에만 쓴다. 나머지는 지금도 gs1.이라 0.2.0도 가져올 수 있고,
// 0.2.0은 gs2.를 모르는 접두사로 거절한다.
const SHARE_PREFIXES = ['gs1.', 'gs2.'];

function encodeShareCode(raw) {
  const { label, colors, bg, glow, forces, view, base } = sanitizeRaw(raw);
  const v = view ? 2 : 1;
  const payload = view ? { v, label, colors, bg, glow, forces, view } : { v, label, colors, bg, glow, forces };
  // base를 모르는 0.4.2 이하는 이 키를 무시하고 네 가지 색으로 비슷하게 그린다.
  if (base) payload.base = base;
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return SHARE_PREFIXES[v - 1] + btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeShareCode(code) {
  const text = typeof code === 'string' ? code.trim() : '';
  const v = SHARE_PREFIXES.findIndex((prefix) => text.startsWith(prefix)) + 1;
  if (!v) return null;
  const body = text.slice(SHARE_PREFIXES[v - 1].length);
  if (!/^[A-Za-z0-9_-]+$/.test(body)) return null;
  try {
    const binary = atob(body.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!data || data.v !== v) return null;
    const { label, colors, bg, glow, forces, view, base } = sanitizeRaw(data);
    const shared = { label, colors, bg, glow, forces };
    if (base) shared.base = base;
    // gs1.에 view가 끼어 있어도 버린다 — gs1. 코드는 예전과 똑같이 가져온다.
    return v === 2 && view ? Object.assign(shared, { view }) : shared;
  } catch (_) {
    return null;
  }
}

function draftFromGraph(options) {
  const o = options || {};
  return {
    colors: [...DEFAULT_CUSTOM.colors],
    bg: DEFAULT_CUSTOM.bg,
    glow: DEFAULT_CUSTOM.glow,
    forces: {
      node: pick(o.nodeSizeMultiplier, DEFAULT_CUSTOM.forces.node),
      repel: pick(o.repelStrength, DEFAULT_CUSTOM.forces.repel),
      dist: pick(o.linkDistance, DEFAULT_CUSTOM.forces.dist),
      center: pick(o.centerStrength, DEFAULT_CUSTOM.forces.center),
      linkS: pick(o.linkStrength, DEFAULT_CUSTOM.forces.linkS),
      line: pick(o.lineSizeMultiplier, DEFAULT_CUSTOM.forces.line),
      fade: pick(o.textFadeMultiplier, DEFAULT_CUSTOM.forces.fade),
    },
    includeView: false,
    name: '',
    base: null,      // 룩을 바꾸지 않은 기본 프리셋 id
    customId: null,  // 편집 중인 내 프리셋 id
  };
}

const PRESETS = {
  neon: P('neon', 'Neon', '⚡',
    ['#7dd3fc', '#34d399', '#fbbf24', '#f472b6'], { node: 2.4, repel: 18, dist: 140 },
    ['rgba(37,67,92,0.9)', 'rgba(18,38,58,0.96)', '#0b1624'],
    { circle: '#7dd3fc', fill: '#34d399', tag: '#fb7fc8', line: '#315b7a', text: '#e5eefc',
      filter: 'brightness(1.25) contrast(1.15) saturate(1.5)' }),

  galaxy: P('galaxy', 'Galaxy', '🌌',
    ['#93c5fd', '#a78bfa', '#e879f9', '#fb7185'],
    { node: 1.8, repel: 20, dist: 200, center: 0.05, linkS: 0.12, fade: 1.6 },
    ['rgba(48,40,86,0.9)', 'rgba(25,24,55,0.97)', '#0b0b1f'],
    { circle: '#bfdbfe', fill: '#a78bfa', tag: '#e879f9', line: '#51447d', text: '#f3f0ff',
      unresolved: '#2b2545', filter: 'brightness(1.28) contrast(1.12) saturate(1.25)' }),

  aurora: P('aurora', 'Aurora', '🌠',
    ['#6ee7b7', '#5eead4', '#67e8f9', '#a78bfa'],
    { node: 1.9, repel: 19, dist: 180, linkS: 0.15 },
    ['rgba(6,40,36,0.92)', 'rgba(5,26,46,0.97)', '#02080f'],
    { circle: '#6ee7b7', fill: '#5eead4', tag: '#a78bfa', line: '#225a52', text: '#d7fff4',
      unresolved: '#10241f', filter: 'brightness(1.3) contrast(1.12) saturate(1.5)' }),

  sunset: P('sunset', 'Sunset', '🌅',
    ['#fb923c', '#ec4899', '#fbbf24', '#f43f5e'], { node: 2.3, repel: 16, dist: 135 },
    ['rgba(59,31,43,0.92)', 'rgba(42,20,32,0.97)', '#160a10'],
    { circle: '#fdba74', fill: '#fb7185', tag: '#f9a8d4', line: '#7c3f52', text: '#ffe8d6',
      unresolved: '#2a1c22', filter: 'brightness(1.25) contrast(1.1) saturate(1.45)' }),

  vapor: P('vapor', 'Vaporwave', '🌴',
    ['#ff7ad9', '#7afcff', '#b39dff', '#7aa2ff'], { node: 2.2, repel: 18, dist: 160 },
    ['rgba(42,10,63,0.92)', 'rgba(26,10,51,0.97)', '#0c0518'],
    { circle: '#ff7ad9', fill: '#7afcff', tag: '#b39dff', line: '#5b2f7a', text: '#ffe6fb',
      unresolved: '#241033', filter: 'brightness(1.35) contrast(1.1) saturate(1.6)' }),

  ocean: P('ocean', 'Ocean', '🌊',
    ['#38bdf8', '#14b8a6', '#06b6d4', '#a78bfa'], { node: 2.1, repel: 17, dist: 150 },
    ['rgba(6,32,51,0.92)', 'rgba(4,22,42,0.97)', '#020a16'],
    { circle: '#67e8f9', fill: '#0ea5e9', tag: '#a78bfa', line: '#245b78', text: '#dff6ff',
      unresolved: '#0c2030', filter: 'brightness(1.2) contrast(1.14) saturate(1.35)' }),

  forest: P('forest', 'Forest', '🌲',
    ['#84cc16', '#16a34a', '#2dd4bf', '#eab308'],
    { node: 2.0, repel: 13, dist: 115, center: 0.08, linkS: 0.35 },
    ['rgba(17,36,15,0.92)', 'rgba(12,26,11,0.97)', '#060d06'],
    { circle: '#84cc16', fill: '#16a34a', tag: '#eab308', line: '#315a2a', text: '#e8ffd8',
      unresolved: '#16240f', filter: 'brightness(1.12) contrast(1.08) saturate(1.25)' }),

  candy: P('candy', 'Candy', '🍬',
    ['#f9a8d4', '#a7f3d0', '#c4b5fd', '#fde68a'],
    { node: 2.1, repel: 13, dist: 115, center: 0.08, linkS: 0.35 },
    ['rgba(42,35,54,0.92)', 'rgba(31,26,43,0.97)', '#14111c'],
    { circle: '#f9a8d4', fill: '#a7f3d0', tag: '#c4b5fd', line: '#5a4f6b', text: '#fff0fa',
      unresolved: '#241f2e', filter: 'brightness(1.25) contrast(1.05) saturate(1.35)' }),

  gold: P('gold', 'Gold', '✨',
    ['#fde047', '#fb923c', '#fda4af', '#fef3c7'], { node: 2.5, repel: 16, dist: 140 },
    ['rgba(36,27,8,0.92)', 'rgba(24,18,10,0.97)', '#0c0904'],
    { circle: '#fde047', fill: '#fb923c', tag: '#fda4af', line: '#6b5320', text: '#fff6dc',
      unresolved: '#241b08', filter: 'brightness(1.28) contrast(1.15) saturate(1.4)' }),

  cyber: P('cyber', 'Cyberpunk', '👾',
    ['#39ff14', '#ff2bd6', '#16f0ff', '#a855f7'], { node: 2.4, repel: 18, dist: 150 },
    ['rgba(0,16,5,0.95)', 'rgba(0,10,8,0.98)', '#000000'],
    { circle: '#16f0ff', fill: '#39ff14', tag: '#ff2bd6', line: '#0c5a3a', text: '#d8ffe8',
      unresolved: '#07140d', filter: 'brightness(1.4) contrast(1.25) saturate(1.7)' }),

  nord: P('nord', 'Nord', '❄️',
    ['#88c0d0', '#5e81ac', '#a3be8c', '#b48ead'],
    { node: 2.0, repel: 16, dist: 145, fade: 1.3 },
    ['rgba(46,52,64,0.92)', 'rgba(40,46,58,0.97)', '#21262f'],
    { circle: '#88c0d0', fill: '#a3be8c', tag: '#b48ead', line: '#56657a', text: '#eceff4',
      unresolved: '#434c5e', filter: 'brightness(1.16) contrast(1.08) saturate(1.2)' }),

  dracula: P('dracula', 'Dracula', '🧛',
    ['#bd93f9', '#ff79c6', '#50fa7b', '#8be9fd'], { node: 2.2, repel: 17, dist: 150 },
    ['rgba(40,42,54,0.92)', 'rgba(30,31,42,0.97)', '#191a21'],
    { circle: '#bd93f9', fill: '#50fa7b', tag: '#ff79c6', line: '#44475a', text: '#f8f8f2',
      unresolved: '#383a4a', filter: 'brightness(1.18) contrast(1.08) saturate(1.3)' }),

  catppuccin: P('catppuccin', 'Catppuccin', '🐈',
    ['#cba6f7', '#f38ba8', '#a6e3a1', '#89b4fa'], { node: 2.1, repel: 16, dist: 145 },
    ['rgba(49,50,68,0.92)', 'rgba(30,30,46,0.97)', '#181825'],
    { circle: '#89b4fa', fill: '#a6e3a1', tag: '#f38ba8', line: '#585b70', text: '#dce3f7',
      unresolved: '#45475a', filter: 'brightness(1.16) contrast(1.08) saturate(1.2)' }),

  mono: P('mono', 'Mono', '⚪',
    [], { tags: false, node: 1.6, repel: 12, dist: 100, center: 0.1, linkS: 0.4, fade: 1.0, line: 0.2 },
    ['rgba(24,24,27,0.9)', 'rgba(15,15,17,0.97)', '#0a0a0b'],
    { circle: '#e4e4e7', fill: '#a1a1aa', tag: '#71717a', line: '#3f3f46', text: '#fafafa',
      unresolved: '#27272a', filter: 'brightness(1.1) contrast(1.05) saturate(1.0)' }),
};

// 범위는 Obsidian 그래프 설정의 슬라이더와 같다(1.15.1). 좁으면 사용자가 쓰던 값이 미리보기만 해도 잘린다.
const SLIDERS = [
  ['node', 0.1, 5, 0.1], ['repel', 0, 20, 0.5], ['dist', 30, 500, 5],
  ['center', 0, 1, 0.02], ['linkS', 0, 1, 0.02], ['line', 0.1, 5, 0.05], ['fade', -3, 3, 0.1],
];

function sliderStep(value, min, step) {
  const offset = (Number(value) - min) / step;
  return Number.isFinite(offset) && Math.abs(offset - Math.round(offset)) < 1e-9
    ? String(step) : 'any';
}

// ---------------------------------------------------------------- PNG export
const EXPORT_SCALES = [1, 2, 3, 4];

// 그래프 캔버스는 이미 화면 픽셀(DPR) 크기다. 배율은 그 위에 곱하고 GL 최대 치수 안으로 줄인다.
function exportScaleLimit(maxTexture, width, height, requested) {
  const max = Number.isFinite(maxTexture) && maxTexture > 0 ? maxTexture : 16384;
  const limit = Math.floor(max / Math.max(width, height, 1));
  return Math.max(1, Math.min(requested, limit));
}

// 로컬 그래프는 노트 이름을 파일 이름에 넣는다. 한글 등은 그대로 두고, 파일 시스템과 Obsidian 링크가
// 막는 문자·공백만 '-'로 바꾼다.
function exportNoteName(name) {
  if (typeof name !== 'string') return '';
  return name.replace(/[\\/:*?"<>|#^[\]\s\u0000-\u001f]+/g, '-').replace(/-{2,}/g, '-')
    .slice(0, 60).replace(/^[-.]+|[-.]+$/g, '');
}

// 내보낸 이미지 폴더. 노트 사이에 섞여 잃어버리지 않게 기본은 전용 폴더이고, 비우면 vault 맨 위다.
// 슬래시를 정리하고 '.'·'..' 조각은 버려 vault 밖으로 나가지 않게 한다.
// 점으로 시작하는 폴더는 Obsidian이 색인하지 않고 ':'는 이름에 쓸 수 없어, 그대로 두면 저장이 늘 실패했다.
const DEFAULT_EXPORT_FOLDER = 'Graph Styler exports';

function exportFolderPath(folder) {
  if (typeof folder !== 'string') return DEFAULT_EXPORT_FOLDER;
  return folder.replace(/\\/g, '/').split('/')
    .map((part) => {
      const name = part.trim().replace(/^[.\s]+/, '').replace(/:/g, '-');
      return Platform.isWin ? name.replace(/[*?"<>|]/g, '-').replace(/[.\s]+$/, '') : name;
    })
    .filter(Boolean).join('/');
}

function exportFileName(presetId, date, existing, noteName) {
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`
    + `-${pad(date.getHours())}${pad(date.getMinutes())}`;
  const note = exportNoteName(noteName);
  const base = `graph-${presetId ? safePresetId(presetId) : 'graph'}${note ? `-${note}` : ''}-${stamp}`;
  const taken = new Set(existing);
  let name = `${base}.png`;
  for (let i = 2; taken.has(name); i++) name = `${base}-${i}.png`;
  return name;
}

// 그래프 렌더러의 비공개 API(Obsidian 1.11.7·1.14.4에서 확인). 하나라도 없으면 고해상도 재렌더를 시도하지 않는다.
function canRenderHighRes(renderer) {
  const px = renderer && renderer.px;
  return !!(px && px.renderer && px.renderer.view && typeof px.renderer.resize === 'function'
    && typeof renderer.renderCallback === 'function'
    && typeof renderer.setScale === 'function' && typeof renderer.setPan === 'function'
    && typeof renderer.fLineSizeMult === 'number'
    && Array.isArray(renderer.nodes) && renderer.nodes.some((node) => node && node.text));
}

// 브라우저는 너무 큰 WebGL 버퍼를 말없이 줄인다(Chromium은 면적 기준 — 1.14.4에서 6368×6576 요청이
// 5668×5853이 됐다). 그대로 그리면 그래프가 한쪽으로 밀리고 잘리므로 버퍼가 다 들어갈 때까지 배율을 낮춘다.
function drawingBufferFits(R) {
  const gl = R.gl;
  if (!gl || typeof gl.drawingBufferWidth !== 'number') return true;
  return gl.drawingBufferWidth >= R.view.width && gl.drawingBufferHeight >= R.view.height;
}

// 렌더러를 k배 크기로 한 번 다시 그리고, 그 순간의 버퍼를 draw(view)에 넘긴다. 실제로 쓴 배율을 돌려준다.
// frame({width, height}, 1x 기기 픽셀)을 주면 그 크기로 그리면서 모든 노드가 여백 안에 들어오게 맞춘다.
// 노드·글자 크기는 화면에서 그 확대율일 때와 같게 둔다. frame이 없으면 지금 화면 그대로다.
// preserveDrawingBuffer가 꺼져 있어 버퍼는 같은 태스크 안에서만 읽힌다.
// setScale은 nodeScale = sqrt(1/scale)로 노드·글자를 다시 줄이므로 원래 값으로 고정하고,
// 선 두께와 글자 래스터 해상도만 k배 한다.
function renderGraphAt(r, k, draw, frame) {
  const R = r.px.renderer;
  const baseSetScale = r.setScale;
  const ownSetScale = Object.prototype.hasOwnProperty.call(r, 'setScale');
  const save = {
    W: R.width, H: R.height, width: r.width, height: r.height,
    scale: r.scale, targetScale: r.targetScale, panX: r.panX, panY: r.panY,
    nodeScale: r.nodeScale, textAlpha: r.textAlpha, line: r.fLineSizeMult, idleFrames: r.idleFrames,
  };
  const texts = r.nodes.filter((node) => node && node.text).map((node) => [node.text, node.text.resolution]);
  const W = frame ? frame.width : save.W;
  const H = frame ? frame.height : save.H;
  const fitted = frame ? fitView(r.nodes, W, H) : null;
  try {
    R.resize(W * k, H * k);
    while (k > 1 && !drawingBufferFits(R)) {
      k -= 1;
      R.resize(W * k, H * k);
    }
    const dpr = save.width ? save.W / save.width : 1;
    r.width = (frame ? W / dpr : save.width) * k;
    r.height = (frame ? H / dpr : save.height) * k;
    r.fLineSizeMult = save.line * k;
    let pin = { nodeScale: save.nodeScale, textAlpha: save.textAlpha };
    if (fitted) {
      baseSetScale.call(r, fitted.scale);
      pin = { nodeScale: r.nodeScale, textAlpha: r.textAlpha };
    }
    r.setScale = function (scale) {
      baseSetScale.call(this, scale);
      this.nodeScale = pin.nodeScale;
      this.textAlpha = pin.textAlpha;
    };
    const scale = (fitted ? fitted.scale : save.scale) * k;
    r.targetScale = scale;
    r.setScale(scale);
    if (fitted) r.setPan(fitted.panX * k, fitted.panY * k);
    else r.setPan(save.panX * k, save.panY * k);
    for (const [text, resolution] of texts) text.resolution = resolution * k;
    // Obsidian은 보이는 선만 프레임마다 조금씩 새 색으로 바꾼다. 여기서는 한 프레임만 그리므로, 화면 밖에
    // 있던 선은 프리셋을 바꾸기 전 색으로 찍혔다.
    for (const { line } of r.links || []) {
      if (line && !line.visible) line.tint = r.colors.line.rgb;
    }
    r.idleFrames = 0;
    r.renderCallback();
    draw(R.view);
    return k;
  } finally {
    if (ownSetScale) r.setScale = baseSetScale;
    else delete r.setScale;
    R.resize(save.W, save.H);
    r.width = save.width;
    r.height = save.height;
    r.fLineSizeMult = save.line;
    r.targetScale = save.targetScale;
    r.setScale(save.scale);
    r.setPan(save.panX, save.panY);
    r.nodeScale = save.nodeScale;
    r.textAlpha = save.textAlpha;
    for (const [text, resolution] of texts) text.resolution = resolution;
    r.idleFrames = save.idleFrames;
    r.changed();
  }
}

// 프리셋 배경은 makeGlowCss의 radial-gradient(circle at 50% 42%, …)와 같은 모양으로 칠한다.
// circle의 기본 반지름은 가장 먼 모서리까지다.
function paintGraphBackground(ctx, w, h, base, palette) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  if (!palette) return;
  const cx = w * 0.5;
  const cy = h * 0.42;
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)));
  gradient.addColorStop(0, palette.bg1);
  gradient.addColorStop(0.48, palette.bg2);
  gradient.addColorStop(1, palette.bg3);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

// 모든 노드를 frame(1x 기기 픽셀) 안에 여백을 두고 넣는 확대율과 이동. 화면 좌표 = 노드 좌표 × scale + pan.
const FIT_MARGIN = 0.07;

function fitView(nodes, width, height) {
  const placed = nodes.filter((node) => node && Number.isFinite(node.x) && Number.isFinite(node.y));
  if (!placed.length) return { scale: 1, panX: width / 2, panY: height / 2 };
  const xs = placed.map((node) => node.x);
  const ys = placed.map((node) => node.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const inner = 1 - 2 * FIT_MARGIN;
  const scale = Math.min((width * inner) / Math.max(maxX - minX, 1), (height * inner) / Math.max(maxY - minY, 1));
  return { scale, panX: width / 2 - ((minX + maxX) / 2) * scale, panY: height / 2 - ((minY + maxY) / 2) * scale };
}

const EXPORT_ASPECTS = { original: 0, '1:1': 1, '4:5': 4 / 5 };
const DEFAULT_EXPORT_OPTIONS = { fit: false, aspect: 'original', caption: { date: false, notes: false, preset: false } };

function sanitizeExportOptions(raw) {
  const o = raw && typeof raw === 'object' ? raw : {};
  const c = o.caption && typeof o.caption === 'object' ? o.caption : {};
  return {
    fit: o.fit === true,
    aspect: Object.prototype.hasOwnProperty.call(EXPORT_ASPECTS, o.aspect) ? o.aspect : 'original',
    caption: { date: c.date === true, notes: c.notes === true, preset: c.preset === true },
  };
}

function isPlainExport(options) {
  const c = options.caption;
  return !options.fit && options.aspect === 'original' && !c.date && !c.notes && !c.preset;
}

// 1x 기기 픽셀 기준 배치. 비율을 맞출 때는 배경으로 덧대고 노드는 자르지 않는다. 캡션 띠는 맨 아래.
// fit이면 그래프를 띠 위 영역 크기로 다시 그리고, 아니면 화면 그대로의 그림을 가운데 둔다.
function exportLayout(width, height, options, hasCaption) {
  const ratio = EXPORT_ASPECTS[options.aspect] || 0;
  const band = hasCaption ? Math.round(width * 0.07) : 0;
  if (options.fit) {
    const canvasH = ratio ? Math.round(width / ratio) : height + band;
    return { canvasW: width, canvasH, graphX: 0, graphY: 0, graphW: width, graphH: canvasH - band, band };
  }
  let canvasW = width;
  let canvasH = height + band;
  if (ratio) {
    canvasW = Math.max(width, Math.ceil(canvasH * ratio));
    canvasH = Math.max(canvasH, Math.round(canvasW / ratio));
  }
  return {
    canvasW, canvasH, band, graphW: width, graphH: height,
    graphX: Math.round((canvasW - width) / 2), graphY: Math.round((canvasH - band - height) / 2),
  };
}

function captionText(options, info) {
  const parts = [];
  if (options.caption.preset && info.preset) parts.push(info.preset);
  if (options.caption.notes) parts.push(L.captionNoteCount(info.notes));
  if (options.caption.date) {
    const d = info.date;
    parts.push(`${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`);
  }
  return parts.join('   ·   ');
}

function drawCaption(ctx, canvas, caption, band, color, font) {
  const size = Math.round(band * 0.34);
  ctx.font = `400 ${size}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(size * 0.06)}px`;
  ctx.fillStyle = color;
  ctx.fillText(caption, canvas.width / 2, canvas.height - band * 0.55);
}

function hexA(hex, alpha) {
  const [r, g, b] = rgbOf(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// 전체를 맞추면 Obsidian은 그 확대율에서 라벨을 숨긴다. 가장 많이 이어진 노트 몇 개만 겹치지 않게 직접 쓴다.
// 허브는 연결 수가 가장 많은 노트의 40% 이상인 것만 — 그 아래는 이름을 붙여도 의미 없는 보통 노트다.
// 라벨은 배경색 테두리(halo)를 둘러 선·노드 위에서도 읽히게 하고, 노드 아래 자리가 다른 허브의 원에
// 걸리면 노드 위로 옮긴다(지도 라벨의 흔한 방식).
function drawHubLabels(ctx, r, offsetX, offsetY, k, size, color, font, halo) {
  const ranked = r.nodes.filter((node) => node && node.id && Number.isFinite(node.x))
    .sort((a, b) => (b.weight || 0) - (a.weight || 0));
  const top = ranked.length ? ranked[0].weight || 0 : 0;
  const hubs = ranked.filter((node) => top > 0 && (node.weight || 0) >= top * 0.4).slice(0, 20);
  const circle = (node) => ({
    x: offsetX + node.x * r.scale + r.panX,
    y: offsetY + node.y * r.scale + r.panY,
    radius: (typeof node.getSize === 'function' ? node.getSize() : 8) * r.nodeScale * r.scale,
  });
  const circles = hubs.map((node) => [node, circle(node)]);
  const labelOf = (node) => (typeof node.getDisplayText === 'function' ? node.getDisplayText() : String(node.id).replace(/\.md$/, ''));
  const hitsCircle = (box, c) => {
    const dx = c.x - Math.max(box.left, Math.min(c.x, box.right));
    const dy = c.y - Math.max(box.top, Math.min(c.y, box.bottom));
    return dx * dx + dy * dy < c.radius * c.radius;
  };
  const placed = [];
  ctx.font = `500 ${size}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2, size * 0.28);
  ctx.strokeStyle = halo;
  ctx.fillStyle = color;
  for (const node of hubs) {
    if (placed.length >= 8) break;
    const text = labelOf(node);
    const own = circle(node);
    const w = ctx.measureText(text).width;
    const boxAt = (y) => ({ y, left: own.x - w / 2 - size * 0.4, right: own.x + w / 2 + size * 0.4, top: y - size * 0.2, bottom: y + size * 1.3 });
    const below = boxAt(own.y + own.radius + size * 0.35);
    const above = boxAt(own.y - own.radius - size * 1.45);
    const blocked = (box) => circles.some(([other, c]) => other !== node && hitsCircle(box, c));
    // 위 자리는 다른 허브의 원뿐 아니라 그 허브의 기본(아래) 라벨 자리도 비어 있을 때만 쓴다 — 아니면
    // 옮긴 라벨이 이웃 허브의 이름을 밀어낸다.
    const takesSpot = (box) => circles.some(([other, c]) => {
      if (other === node) return false;
      const half = ctx.measureText(labelOf(other)).width / 2 + size * 0.4;
      const spot = { left: c.x - half, right: c.x + half, top: c.y + c.radius + size * 0.15, bottom: c.y + c.radius + size * 1.65 };
      return box.left < spot.right && box.right > spot.left && box.top < spot.bottom && box.bottom > spot.top;
    });
    const box = blocked(below) && !blocked(above) && !takesSpot(above) ? above : below;
    if (placed.some((p) => box.left < p.right && box.right > p.left && box.top < p.bottom && box.bottom > p.top)) continue;
    placed.push(box);
    ctx.strokeText(text, own.x, box.y);
    ctx.fillText(text, own.x, box.y);
  }
  return placed.length;
}

function canCopyImages() {
  return typeof ClipboardItem === 'function' && !!navigator.clipboard && typeof navigator.clipboard.write === 'function';
}

class StylerView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this._raf = null;
  }

  getViewType() { return VIEW_TYPE; }
  getDisplayText() { return 'Graph Styler'; }
  getIcon() { return 'palette'; }

  async onOpen() { this.render(); }
  async onClose() {
    if (this._raf) window.cancelAnimationFrame(this._raf);
  }

  // 내 프리셋의 복사·삭제는 프리셋 버튼 안이 아니라 옆의 형제 버튼이다. 버튼 안 버튼은 HTML에서
  // 허용되지 않고 포커스도 받지 못했다. 형제라서 Tab 순서가 프리셋 → 복사 → 삭제이고, Enter·Space가
  // 프리셋 적용으로 번지지 않는다.
  presetButton(parent, preset, onDelete, onShare) {
    const row = onDelete || onShare ? parent.createDiv({ cls: 'gs-preset-row' }) : parent;
    const btn = row.createEl('button', { cls: 'gs-btn' });
    const active = this.plugin.currentPreset && this.plugin.currentPreset.id === preset.id;
    btn.toggleClass('is-active', !!active);
    btn.setAttr('aria-pressed', active ? 'true' : 'false');
    btn.setAttr('aria-label', `${preset.label}${active ? ` (${L.active})` : ''}`);
    btn.setAttr('title', preset.label);
    const swatch = btn.createSpan({ cls: 'gs-swatch' });
    for (const color of preset.swatch) {
      const dot = swatch.createSpan({ cls: 'gs-dot' });
      dot.style.backgroundColor = color;
      dot.style.boxShadow = `0 0 5px ${color}`;
    }
    btn.createSpan({ cls: 'gs-btn-label', text: `${preset.emoji}  ${preset.label}` });
    btn.onclick = () => this.plugin.applyPreset(preset);
    const action = (cls, text, label, run) => {
      const el = row.createEl('button', { cls, text });
      el.setAttr('type', 'button');
      el.setAttr('title', label);
      el.setAttr('aria-label', `${label}: ${preset.label}`);
      el.onclick = () => run();
    };
    if (onShare) action('gs-share', '📋', L.copyCode, onShare);
    if (onDelete) {
      action('gs-del', '✕', L.deletePreset, async () => {
        await onDelete();
        // 지운 행은 다시 그리면서 사라지므로 포커스가 문서 맨 위로 빠진다. 남은 첫 내 프리셋, 없으면 그 아래 첫 그룹 머리글로 옮긴다.
        const next = this.contentEl.querySelector('.gs-preset-row .gs-btn') || this.contentEl.querySelector('.gs-group > summary');
        if (next) next.focus();
      });
    }
    return btn;
  }

  render() {
    const c = this.contentEl;
    c.empty();
    c.addClass('graph-styler-panel');
    c.createEl('h3', { text: L.title });
    c.createEl('p', { text: L.desc, cls: 'setting-item-description' });

    // built-in presets
    c.createEl('div', { cls: 'gs-section', text: L.themes });
    c.createEl('p', { text: L.physicsNote, cls: 'gs-note' });
    this.buildGroupPreservation(c);
    const list = c.createDiv({ cls: 'gs-list gs-grid' });
    for (const key of Object.keys(PRESETS)) this.presetButton(list, PRESETS[key]);

    // user presets
    const custom = this.plugin.settings.custom || [];
    if (custom.length) {
      c.createEl('div', { cls: 'gs-section', text: L.myPresets });
      const myList = c.createDiv({ cls: 'gs-list' });
      for (const raw of custom) {
        this.presetButton(myList, presetFromRaw(raw),
          () => this.plugin.deleteCustom(raw.id),
          () => this.plugin.copyShareCode(raw));
      }
    }

    this.buildCustomize(c);
    this.buildShare(c);
    this.buildExport(c);
    this.build3d(c);

    // Restore acts on the whole vault, so it sits apart from the groups as a quiet footer action.
    const footer = c.createDiv({ cls: 'gs-footer' });
    const restore = footer.createEl('button', { cls: 'gs-restore', text: L.restore });
    restore.setAttr('title', L.restoreNote);
    restore.onclick = () => this.plugin.restore();
    footer.createEl('p', { text: L.restoreNote, cls: 'gs-note gs-restore-note' });

    const credit = c.createDiv({ cls: 'gs-credit' });
    credit.createSpan({ text: L.by });
    const link = credit.createEl('a', { text: AUTHOR, href: AUTHOR_URL });
    link.setAttr('target', '_blank');
    link.setAttr('rel', 'noopener');
    credit.createSpan({ text: ' · ' });
    const feedback = credit.createEl('a', { text: L.feedback, href: FEEDBACK_URL });
    feedback.setAttr('target', '_blank');
    feedback.setAttr('rel', 'noopener');
  }

  // 접이식 그룹. 열림 상태는 id로 plugin.openGroups에 두어 render()가 다시 그려도 유지된다 — 그룹을 더하려면
  // id와 제목을 주고 돌려받은 본문에 채우면 된다.
  group(parent, id, title, cls = 'gs-group') {
    const details = parent.createEl('details', { cls });
    details.open = this.plugin.openGroups.has(id);
    details.addEventListener('toggle', () => {
      if (details.open) this.plugin.openGroups.add(id);
      else this.plugin.openGroups.delete(id);
    });
    details.createEl('summary', { text: title });
    return details.createDiv({ cls: 'gs-group-body' });
  }

  buildGroupPreservation(parent) {
    const row = parent.createEl('label', { cls: 'gs-row gs-check' });
    const toggle = row.createEl('input');
    toggle.type = 'checkbox';
    toggle.checked = this.plugin.settings.keepColorGroups === true;
    row.createSpan({ text: L.keepGroups });
    parent.createEl('p', { text: L.keepGroupsNote, cls: 'gs-note' });
    toggle.onchange = async () => {
      await this.plugin.setKeepColorGroups(toggle.checked);
      for (const input of this._groupColorInputs || []) input.disabled = toggle.checked;
    };
  }

  // 컨트롤 값은 plugin.draft에 write-through → 재렌더/저장 후에도 유지(리셋 안 됨)
  buildCustomize(c) {
    const draft = this.plugin.draft;
    const details = this.group(c, 'customize', L.customize);
    details.createEl('p', { text: L.customizeNote, cls: 'gs-note' });
    details.createEl('p', { text: L.customize3dNote, cls: 'gs-note' });

    // group colors
    const colorRow = details.createDiv({ cls: 'gs-row' });
    colorRow.createSpan({ cls: 'gs-row-label', text: L.f.colors });
    const colorBox = colorRow.createSpan({ cls: 'gs-colors' });
    this._groupColorInputs = [];
    draft.colors.forEach((hex, i) => {
      const input = colorBox.createEl('input');
      input.type = 'color';
      input.value = hex;
      input.disabled = this.plugin.settings.keepColorGroups === true;
      this._groupColorInputs.push(input);
      input.oninput = () => { draft.colors[i] = input.value; draft.base = null; this.schedulePreview(true); };
    });

    // background color
    const bgRow = details.createDiv({ cls: 'gs-row' });
    bgRow.createSpan({ cls: 'gs-row-label', text: L.f.bg });
    const bgEl = bgRow.createEl('input');
    bgEl.type = 'color';
    bgEl.value = draft.bg;
    bgEl.oninput = () => { draft.bg = bgEl.value; draft.base = null; this.schedulePreview(true); };

    // glow + force/size sliders
    this.sliderRow(details, L.f.glow, 0, 100, 5, draft.glow, (v) => { draft.glow = v; draft.base = null; }, true);
    for (const [key, min, max, step] of SLIDERS) {
      this.sliderRow(details, L.f[key], min, max, step, draft.forces[key], (v) => { draft.forces[key] = v; });
    }

    // name + save
    const saveRow = details.createDiv({ cls: 'gs-row' });
    const nameEl = saveRow.createEl('input', { cls: 'gs-name' });
    nameEl.type = 'text';
    nameEl.placeholder = L.namePh;
    nameEl.value = draft.name;
    nameEl.oninput = () => { draft.name = nameEl.value; };
    const viewRow = details.createEl('label', { cls: 'gs-row gs-check' });
    const viewBox = viewRow.createEl('input');
    viewBox.type = 'checkbox';
    viewBox.checked = draft.includeView;
    viewBox.onchange = () => { draft.includeView = viewBox.checked; };
    viewRow.createSpan({ text: L.includeView });
    const saveBtn = details.createEl('button', { cls: 'gs-save', text: L.save });
    saveBtn.onclick = () => this.saveCurrent();
    const editing = this.plugin.settings.custom.find((raw) => raw.id === draft.customId);
    if (editing) {
      const updateBtn = details.createEl('button', { cls: 'gs-update', text: L.update(sanitizeRaw(editing).label) });
      updateBtn.onclick = () => this.updateCurrent(editing);
    }
  }

  buildShare(c) {
    const body = this.group(c, 'share', L.shareCode);
    const importRow = body.createDiv({ cls: 'gs-row' });
    const codeEl = importRow.createEl('input', { cls: 'gs-code' });
    codeEl.type = 'text';
    codeEl.placeholder = L.codePh;
    const importBtn = body.createEl('button', { cls: 'gs-import', text: L.importCode });
    importBtn.onclick = () => this.plugin.importShareCode(codeEl.value);
  }

  sliderRow(parent, label, min, max, step, value, onChange, appearanceChanged = false) {
    const row = parent.createDiv({ cls: 'gs-row' });
    row.createSpan({ cls: 'gs-row-label', text: label });
    const input = row.createEl('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = sliderStep(value, min, step);
    input.value = String(value);
    input.oninput = () => { onChange(Number(input.value)); this.schedulePreview(appearanceChanged); };
    return input;
  }

  // 처음 쓰는 사람이 '이 체크박스가 그래프를 바꾸나?', '어디에 저장됐지?'를 패널만 보고 알 수 있게
  // 옵션마다 한 줄 설명을 붙인다. 자주 쓰는 비율·버튼·마지막 결과는 그룹 안에 바로 두고, 나머지 옵션은 '옵션 더 보기'에 접는다.
  buildExport(parent) {
    const c = this.group(parent, 'export', L.exportTitle);
    c.createEl('p', { text: L.exportOnlyNote, cls: 'gs-note' });
    const hint = (el, text) => el.createEl('p', { text, cls: 'gs-note gs-export-hint' });

    const options = this.plugin.exportOptions;
    const aspectRow = c.createDiv({ cls: 'gs-row' });
    aspectRow.createSpan({ cls: 'gs-row-label', text: L.exportAspect });
    const aspectEl = aspectRow.createEl('select', { cls: 'dropdown' });
    for (const key of Object.keys(EXPORT_ASPECTS)) {
      aspectEl.createEl('option', { value: key, text: key === 'original' ? L.exportAspectOriginal : key });
    }
    aspectEl.value = options.aspect;
    aspectEl.onchange = () => this.plugin.setExportOptions({ aspect: aspectEl.value });
    hint(c, L.exportAspectNote);

    const actions = c.createDiv({ cls: 'gs-row gs-export-actions' });
    const exportBtn = actions.createEl('button', { cls: 'gs-export mod-cta', text: L.exportCmd });
    exportBtn.onclick = () => this.plugin.exportPng(this.plugin.exportScale);
    const copyBtn = actions.createEl('button', { cls: 'gs-copy-image', text: L.exportCopy });
    if (canCopyImages()) copyBtn.onclick = () => this.plugin.copyPng(this.plugin.exportScale);
    else {
      copyBtn.disabled = true;
      copyBtn.setAttr('title', L.exportCopyUnsupported);
    }

    const last = this.plugin.lastExportFile();
    if (last) {
      const lastRow = c.createEl('p', { cls: 'gs-note gs-last-export' });
      lastRow.createSpan({ text: `${L.lastExport} ` });
      const link = lastRow.createEl('a', { text: last.path, href: '#' });
      link.onclick = (ev) => { ev.preventDefault(); this.plugin.openExport(last); };
    }

    const more = this.group(c, 'exportMore', L.exportMore, 'gs-group gs-sub');
    const scaleRow = more.createDiv({ cls: 'gs-row' });
    scaleRow.createSpan({ cls: 'gs-row-label', text: L.exportScale });
    const scaleEl = scaleRow.createEl('select', { cls: 'dropdown' });
    for (const k of EXPORT_SCALES) scaleEl.createEl('option', { value: String(k), text: `${k}x` });
    scaleEl.value = String(this.plugin.exportScale);
    scaleEl.onchange = () => this.plugin.setExportScale(Number(scaleEl.value));
    hint(more, L.exportScaleNote);

    const fitRow = more.createEl('label', { cls: 'gs-row gs-export-check' });
    const fitBox = fitRow.createEl('input');
    fitBox.type = 'checkbox';
    fitBox.checked = options.fit;
    fitBox.onchange = () => this.plugin.setExportOptions({ fit: fitBox.checked });
    fitRow.createSpan({ text: L.exportFit });
    hint(more, L.exportFitNote);

    const captionRow = more.createDiv({ cls: 'gs-row gs-caption-row' });
    captionRow.createSpan({ cls: 'gs-row-label', text: L.exportCaption });
    const captionItems = captionRow.createSpan({ cls: 'gs-caption-items' });
    for (const [key, text] of [['date', L.captionDate], ['notes', L.captionNotes], ['preset', L.captionPreset]]) {
      const item = captionItems.createEl('label', { cls: 'gs-export-check' });
      const box = item.createEl('input');
      box.type = 'checkbox';
      box.checked = options.caption[key];
      box.onchange = () => this.plugin.setExportOptions({ caption: Object.assign({}, this.plugin.exportOptions.caption, { [key]: box.checked }) });
      item.createSpan({ text });
    }
    hint(more, L.exportCaptionNote);

    const folderRow = more.createDiv({ cls: 'gs-row gs-folder-row' });
    folderRow.createSpan({ cls: 'gs-row-label', text: L.exportFolder });
    const folderEl = folderRow.createEl('input', { cls: 'gs-folder' });
    folderEl.type = 'text';
    folderEl.placeholder = DEFAULT_EXPORT_FOLDER;
    folderEl.value = this.plugin.exportFolder;
    folderEl.onchange = async () => {
      await this.plugin.setExportFolder(folderEl.value);
      folderEl.value = this.plugin.exportFolder;
    };
    hint(more, L.exportFolderNote);

    const openRow = more.createEl('label', { cls: 'gs-row gs-export-check' });
    const openBox = openRow.createEl('input');
    openBox.type = 'checkbox';
    openBox.checked = this.plugin.openAfterExport;
    openBox.onchange = () => this.plugin.setOpenAfterExport(openBox.checked);
    openRow.createSpan({ text: L.exportOpenAfter });
  }

  build3d(parent) {
    const plugin = this.plugin;
    const c = this.group(parent, 'graph3d', L.group3d);
    c.createEl('p', { text: L.panel3dNote, cls: 'gs-note' });

    const openBtn = c.createEl('button', { cls: 'gs-open-3d', text: L.open3dCmd });
    openBtn.onclick = () => plugin.open3d();
    const appearance = validGraph3dOptions(plugin.settings);
    // 바꾸면 패널을 다시 그려 선택 상자가 새로 만들어지므로, 키보드 포커스를 새 상자로 옮긴다.
    const choose = async (cls, patch) => {
      const saved = plugin.setGraph3dOptions(patch);
      const again = this.contentEl.querySelector(`.${cls}`);
      if (again) again.focus();
      await saved;
    };
    const lookRow = c.createDiv({ cls: 'gs-row' });
    lookRow.createSpan({ cls: 'gs-row-label', text: L.look3d });
    const look = lookRow.createEl('select', { cls: 'dropdown gs-3d-look' });
    look.createEl('option', { value: 'original', text: L.look3dOriginal });
    look.createEl('option', { value: 'deep-space', text: L.look3dDeepSpace });
    look.value = appearance.look;
    look.onchange = () => choose('gs-3d-look', { look: look.value });
    const layoutRow = c.createDiv({ cls: 'gs-row' });
    layoutRow.createSpan({ cls: 'gs-row-label', text: L.layout3d });
    const layout = layoutRow.createEl('select', { cls: 'dropdown gs-3d-layout' });
    layout.createEl('option', { value: 'force', text: L.layout3dForce });
    layout.createEl('option', { value: 'orbital', text: L.layout3dOrbital });
    layout.createEl('option', { value: 'globe', text: L.layout3dGlobe });
    layout.value = appearance.layout;
    layout.onchange = () => choose('gs-3d-layout', { layout: layout.value });
    if (appearance.layout === 'orbital') {
      const section = c.createDiv({ cls: 'gs-3d-center-section' });
      section.createDiv({ cls: 'gs-center-label', text: L.center3d });
      const controls = section.createDiv({ cls: 'gs-center-controls' });
      const pick = controls.createEl('button', { cls: 'gs-3d-center', text: L.center3dChoose });
      pick.onclick = () => new OrbitalCenterModal(plugin).open();
      const auto = controls.createEl('button', { text: L.center3dReset });
      auto.disabled = !appearance.centerPath;
      auto.onclick = () => plugin.setGraph3dOptions({ centerPath: '' });
      const file = appearance.centerPath ? plugin.app.vault.getAbstractFileByPath(appearance.centerPath) : null;
      const status = section.createDiv({ cls: 'gs-center-status', text: appearance.centerPath
        ? L.center3dSelected(file ? file.basename : L.center3dMissing) : L.center3dAuto });
      if (appearance.centerPath) status.title = appearance.centerPath;
    }
    const namesRow = c.createEl('label', { cls: 'gs-row gs-check' });
    const namesBox = namesRow.createEl('input', { cls: 'gs-3d-names' });
    namesBox.type = 'checkbox';
    namesBox.checked = plugin.names3d;
    namesRow.createSpan({ text: L.names3d });
    namesBox.onchange = () => plugin.setNames3d(namesBox.checked);
    const rotateRow = c.createEl('label', { cls: 'gs-row gs-check' });
    const rotateBox = rotateRow.createEl('input', { cls: 'gs-3d-rotate' });
    rotateBox.type = 'checkbox';
    rotateBox.checked = plugin.rotate3d;
    rotateRow.createSpan({ text: L.rotate3d });
    const speedRow = c.createDiv({ cls: 'gs-row' });
    speedRow.createSpan({ cls: 'gs-row-label', text: L.rotate3dSpeed });
    const speed = speedRow.createEl('input');
    speed.type = 'range';
    speed.min = String(ROTATE_3D_MIN);
    speed.max = String(ROTATE_3D_MAX);
    speed.step = '0.01';
    speed.value = String(plugin.rotate3dSpeed);
    speed.disabled = !plugin.rotate3d;
    rotateBox.onchange = () => {
      speed.disabled = !rotateBox.checked;
      plugin.setRotate3d(rotateBox.checked);
    };
    // 슬라이더를 움직이는 동안에는 열린 3D 탭에만 바로 반영하고, 놓을 때 한 번 저장한다.
    speed.oninput = () => plugin.setRotate3dSpeed(Number(speed.value), false);
    speed.onchange = () => plugin.setRotate3dSpeed(Number(speed.value), true);
  }

  rawFromDraft(id) {
    const d = this.plugin.draft;
    const raw = {
      id,
      label: (d.name || 'Custom').trim() || 'Custom',
      colors: d.colors.slice(),
      bg: d.bg,
      glow: d.glow,
      forces: { ...d.forces },
    };
    if (d.base) raw.base = d.base;
    return raw;
  }

  // rAF 스로틀: 한 프레임에 한 번만, 디스크 안 건드리는 in-memory 미리보기
  schedulePreview(appearanceChanged = false) {
    this._appearanceChanged = this._appearanceChanged || appearanceChanged;
    if (this._raf) return;
    this._raf = window.requestAnimationFrame(() => {
      this._raf = null;
      const preserveAppearance = !this._appearanceChanged;
      this._appearanceChanged = false;
      this.plugin.previewLive(presetFromRaw(this.rawFromDraft(LIVE_ID)), preserveAppearance);
    });
  }

  async saveCurrent() {
    const raw = this.rawFromDraft(`custom-${Date.now()}`);
    if (this.plugin.draft.includeView) {
      const view = await this.plugin.currentViewOptions();
      if (view) raw.view = view;
    }
    await this.plugin.saveCustom(raw);
  }

  // 이름과 저장해 둔 필터는 그대로 두고 룩과 물리만 바꾼다. 필터는 체크했을 때만 지금 것으로 바꾼다.
  async updateCurrent(editing) {
    const raw = Object.assign(this.rawFromDraft(editing.id), { label: editing.label });
    const view = this.plugin.draft.includeView ? await this.plugin.currentViewOptions() : editing.view;
    if (view) raw.view = view;
    await this.plugin.saveCustom(raw);
  }
}

// ---------------------------------------------------------------- 3D graph
const VIEW_TYPE_3D = 'graph-styler-3d';
// 자동 회전과 배치 애니메이션은 60fps로 묶는다. 120Hz 화면에서 CPU를 3분의 1쯤 덜 쓴다(실측 33–45% → 23–30%).
// 드래그·확대처럼 입력이 있는 프레임은 화면 주사율대로 바로 그린다.
const FPS_3D = 60;
const ROTATE_3D = 0.12;     // rad/s, 기본 회전 속도(한 바퀴 약 52초)
const ROTATE_3D_MIN = 0.02; // 한 바퀴 약 5분
const ROTATE_3D_MAX = 0.6;  // 한 바퀴 약 10초
const IDLE_3D_MS = 3000;    // 마지막 입력 뒤 회전이 다시 시작될 때까지
const EASE_3D_MS = 1500;    // 다시 시작한 회전이 제 속도에 이를 때까지
// 화면에 맞출 반지름의 최솟값(월드 단위). 가장 작은 노드 반지름(2.2)의 열 배 남짓이라, 노트가 하나뿐인 새 vault도
// 화면을 채우는 원판이 아니라 작은 점으로 보인다.
const FIT_MIN_3D = 30;
// Obsidian 그래프 설정의 기본값(1.11.7 app.js의 표시 기본값). 3D는 이 값에 대한 배율로 따라가므로,
// 기본값이면 지금까지와 똑같이 그린다. 슬라이더 범위는 0.1–5.
const GRAPH_DISPLAY_DEFAULTS_3D = { nodeSizeMultiplier: 1, lineSizeMultiplier: 1 };
const LANDMARKS_3D = 20; // 전체 보기에서도 이름을 보여 줄 노트 수
const NAMES_3D = 40;     // 한 화면에 놓는 이름 수의 상한
const ALL_NAMES_3D = 60; // 노트가 이보다 많지 않으면 확대하지 않아도 모든 이름을 후보로 삼는다
const TEX_W_3D = 1024;  // 노드 텍스처 가로 칸 수(WebGL2가 보장하는 최대 크기 2048 안)

// 그래프 설정 값 → 기본값에 대한 배율. 숫자가 아니면 1, 손으로 고친 값은 슬라이더 범위로 자른다.
function displayRatio3d(options, key) {
  const v = options && options[key];
  if (typeof v !== 'number' || !Number.isFinite(v)) return 1;
  return Math.max(0.1, Math.min(5, v)) / GRAPH_DISPLAY_DEFAULTS_3D[key];
}

// 링크 굵기. gl.LINES는 늘 1px이라, 1배 이하는 그 선을 옅게 그리고(0.1배 = 10% 불투명) 1배를 넘으면
// 화면 공간 사각형으로 굵게 그린다(1배 = 장치 1px). 기본값 1은 지금까지의 1px 선 그대로다.
// 지금 보는 방향에서 모든 노드가 화면에 꽉 차는 카메라 자리. tanX·tanY는 화면 반폭·반높이의 시야각 탄젠트,
// band는 캡션 자리로 비울 화면 아래쪽 비율이다.
function fitCamera3d(pos, theta, phi, tanX, tanY, band) {
  const eye = [Math.cos(phi) * Math.sin(theta), Math.sin(phi), Math.cos(phi) * Math.cos(theta)];
  const right = [Math.cos(theta), 0, -Math.sin(theta)];
  const up = [-Math.sin(phi) * Math.sin(theta), Math.cos(phi), -Math.sin(phi) * Math.cos(theta)];
  const dot = (a, i) => a[0] * pos[i] + a[1] * pos[i + 1] + a[2] * pos[i + 2];
  const middle = (axis) => {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < pos.length; i += 3) { const v = dot(axis, i); lo = Math.min(lo, v); hi = Math.max(hi, v); }
    return (lo + hi) / 2;
  };
  const mx = middle(right), my = middle(up);
  const roomX = tanX * (1 - 2 * FIT_MARGIN), roomY = tanY * (1 - band) * (1 - 2 * FIT_MARGIN);
  let dist = FIT_MIN_3D / Math.min(roomX, roomY);
  for (let i = 0; i < pos.length; i += 3) {
    dist = Math.max(dist, dot(eye, i) + Math.abs(dot(right, i) - mx) / roomX, dot(eye, i) + Math.abs(dot(up, i) - my) / roomY);
  }
  const lift = tanY * dist * band;
  return { dist, target: [0, 1, 2].map((k) => right[k] * mx + up[k] * (my - lift)) };
}

function lineMode3d(lineSize) {
  return lineSize > 1 ? { thick: true, alpha: 1, width: lineSize } : { thick: false, alpha: lineSize, width: 1 };
}

// Obsidian 그래프의 장력 기본값을 힘으로 쓴 것(1.11.7 app.js). graph.json에는 슬라이더 위치가 저장되고, Obsidian은
// 중심·링크 장력 위치(0–1)를 forceCurve3d로, 반발력 위치(0–20)를 세제곱으로 힘으로 바꾸며, 링크 거리(30–500)는 그대로 쓴다.
const GRAPH_FORCE_DEFAULTS_3D = { centerStrength: 0.1, repelStrength: 1000, linkStrength: 1, linkDistance: 250 };
// 3D 배치가 위 기본값에서 쓰는 값. 3D는 각 힘을 기본값에 대한 배율로 따라가므로, 기본값이면 지금까지와 똑같이 배치한다.
const LAYOUT_DEFAULTS_3D = { gravity: 0.06, charge: -30, linkStrength: 1, linkDistance: 24 };

// Obsidian의 장력 슬라이더 곡선: 위치 0 → 0, 1 → 1, 그 사이는 로그 눈금(기본 위치 0.5187 → 0.1).
function forceCurve3d(slider) {
  return (Math.pow(0.01, 1 - slider) - 0.01) / 0.99;
}

// 그래프 설정의 장력 → 3D 배치 값.
function layoutParams3d(options) {
  const o = options || {};
  const ratio = (key, lo, hi, toForce) => {
    const v = o[key];
    if (typeof v !== 'number' || !Number.isFinite(v)) return 1;
    const r = toForce(Math.max(lo, Math.min(hi, v))) / GRAPH_FORCE_DEFAULTS_3D[key];
    // 저장된 기본 위치(0.5187…)를 곡선에 넣으면 끝자리만 어긋난다. 그 차이로 배치가 달라지지 않게 정확히 1로 둔다.
    return Math.abs(r - 1) < 1e-9 ? 1 : r;
  };
  const D = LAYOUT_DEFAULTS_3D;
  return {
    gravity: D.gravity * ratio('centerStrength', 0, 1, forceCurve3d),
    // 반발력은 기본값의 0.44배(슬라이더 약 7.6) 밑으로 내리지 않는다. 2D는 반발력이 약해져도 collide 힘(노드 반지름 60)이
    // 노드 사이를 벌려 두어 그 근처에서 더 오그라들지 않는데, 3D 배치에는 그 힘이 없어 끝까지 오그라들어 노드가 한 덩어리로
    // 겹쳤다. 0.44는 Obsidian의 실제 2D 시뮬레이션과 평균 링크 길이를 맞춰 고른 값이다(1보다 약한 반발력을 1로 올리는
    // Obsidian의 처리도 이 아래라 따로 하지 않는다).
    charge: D.charge * Math.max(0.44, ratio('repelStrength', 0, 20, (v) => v * v * v)),
    linkStrength: D.linkStrength * ratio('linkStrength', 0, 1, forceCurve3d),
    // 링크 길이는 2D·3D 모두 반발력이 정하는 몫이 커서(3D는 쉬는 길이의 약 4배, 2D는 약 2배까지 늘어난다), 같은 배율로는
    // 3D가 덜 반응한다. 1.5제곱이면 링크 거리 30–500에서 평균 링크 길이의 변화가 2D와 몇 % 안에서 맞는다.
    linkDistance: D.linkDistance * Math.pow(ratio('linkDistance', 30, 500, (v) => v), 1.5),
  };
}

// 노트 경로 목록과 metadataCache.resolvedLinks → 링크 쌍과 이웃 목록(CSR).
// 자기 링크, 양방향 중복, 노트가 아닌 대상(첨부파일·없는 파일)은 뺀다.
function graphDataFromPairs3d(paths, pairs) {
  const n = paths.length;
  const links = Uint32Array.from(pairs);
  const deg = new Uint32Array(n);
  for (const i of links) deg[i]++;
  const start = new Uint32Array(n + 1);
  for (let i = 0; i < n; i++) start[i + 1] = start[i] + deg[i];
  const next = start.slice(0, n);
  const adj = new Uint32Array(links.length);
  const adjLink = new Uint32Array(links.length);
  for (let e = 0; e < links.length / 2; e++) {
    const a = links[e * 2], b = links[e * 2 + 1];
    adj[next[a]] = b; adjLink[next[a]++] = e;
    adj[next[b]] = a; adjLink[next[b]++] = e;
  }
  return { n, links, deg, start, adj, adjLink };
}

function graphData3d(paths, resolvedLinks) {
  const index = new Map(paths.map((p, i) => [p, i]));
  const seen = new Set();
  const pairs = [];
  for (const src of Object.keys(resolvedLinks || {})) {
    const a = index.get(src);
    if (a === undefined) continue;
    for (const dst of Object.keys(resolvedLinks[src] || {})) {
      const b = index.get(dst);
      if (b === undefined || b === a) continue;
      const key = a < b ? a * paths.length + b : b * paths.length + a;
      if (seen.has(key)) continue;
      seen.add(key);
      pairs.push(a, b);
    }
  }
  return graphDataFromPairs3d(paths, pairs);
}

// The global graph renderer has already applied Obsidian's search, tag, attachment, unresolved-link and orphan filters.
// Reuse that visible graph rather than reimplementing its private search-query language.
function graphDataFromRenderer3d(nodes, renderedLinks) {
  const paths = [];
  const index = new Map();
  for (const node of nodes || []) {
    if (!node || typeof node.id !== 'string' || index.has(node.id)) continue;
    index.set(node.id, paths.length);
    paths.push(node.id);
  }
  const seen = new Set();
  const pairs = [];
  const idOf = (node) => typeof node === 'string' ? node : node && node.id;
  for (const link of renderedLinks || []) {
    const a = index.get(idOf(link && link.source));
    const b = index.get(idOf(link && link.target));
    if (a === undefined || b === undefined || a === b) continue;
    const key = a < b ? a * paths.length + b : b * paths.length + a;
    if (seen.has(key)) continue;
    seen.add(key);
    pairs.push(a, b);
  }
  return graphDataFromPairs3d(paths, pairs);
}

function graphRenderer3d(workspace) {
  const leaves = workspace.getLeavesOfType('graph').filter((item) => {
    const renderer = item.view && item.view.renderer;
    return renderer && Array.isArray(renderer.nodes) && Array.isArray(renderer.links);
  });
  const visible = leaves.filter((leaf) => {
    const el = leaf.view && leaf.view.contentEl;
    return !el || typeof el.clientWidth !== 'number' || el.clientWidth > 0;
  });
  const candidates = visible.length ? visible : leaves;
  const leaf = candidates.reduce((best, item) => {
    if (!best) return item;
    const time = (candidate) => typeof candidate.activeTime === 'number' ? candidate.activeTime : 0;
    return time(item) > time(best) ? item : best;
  }, null);
  return leaf ? leaf.view.renderer : null;
}

function validGraph3dOptions(settings) {
  const s = settings || {};
  return {
    look: s.graph3dLook === 'deep-space' ? 'deep-space' : 'original',
    layout: ['orbital', 'globe'].includes(s.graph3dLayout) ? s.graph3dLayout : 'force',
    centerPath: typeof s.orbitalCenterPath === 'string' ? s.orbitalCenterPath : '',
  };
}

function comparePath3d(a, b) {
  const left = String(a || ''), right = String(b || '');
  return left < right ? -1 : left > right ? 1 : 0;
}

// 한 노트에서 링크로 depth단계 안에 있는 노드 번호(원래 순서).
function neighborhood3d(data, center, depth) {
  const seen = new Set([center]);
  let edge = [center];
  for (let d = 0; d < depth; d++) {
    const next = [];
    for (const i of edge) {
      for (let p = data.start[i]; p < data.start[i + 1]; p++) {
        if (!seen.has(data.adj[p])) { seen.add(data.adj[p]); next.push(data.adj[p]); }
      }
    }
    edge = next;
  }
  return [...seen].sort((a, b) => a - b);
}

function subgraph3d(paths, data, nodes) {
  const index = new Map(nodes.map((old, i) => [old, i]));
  const pairs = [];
  for (let e = 0; e < data.links.length; e += 2) {
    const a = index.get(data.links[e]), b = index.get(data.links[e + 1]);
    if (a !== undefined && b !== undefined) pairs.push(a, b);
  }
  return graphDataFromPairs3d(nodes.map((i) => paths[i]), pairs);
}

// 연결이 가장 많은 노트들. 전체 보기에서도 이름이 보이는 이정표다. 링크 한두 개는 이정표로 치지 않는다.
function landmarks3d(data, paths) {
  return Array.from({ length: data.n }, (_, i) => i).filter((i) => data.deg[i] > 2)
    .sort((a, b) => data.deg[b] - data.deg[a] || comparePath3d(paths[a], paths[b])).slice(0, LANDMARKS_3D);
}

// 이름의 진하기. size는 노드의 화면 반지름(CSS px), fade는 2D 그래프의 '텍스트 페이드' 값으로 2D처럼 1마다 두 배 더
// 확대해야 보인다.
function nameAlpha3d(size, fade) {
  const t = Math.max(0, Math.min(1, (size / 2 ** fade - 2.4) / 1.2));
  return t * t * (3 - 2 * t);
}

// 점수가 높은 이름부터 자리를 준다. 이미 놓인 이름과 겹치거나, 이정표가 아닌 이름이 이정표 노드(hubs)를 가리면 건너뛴다.
function placeNames3d(candidates, limit, hubs) {
  const covers = (c) => !c.hub && hubs.some((h) => {
    const dx = h.x - Math.max(c.left, Math.min(h.x, c.right)), dy = h.y - Math.max(c.top, Math.min(h.y, c.bottom));
    return dx * dx + dy * dy < h.radius * h.radius;
  });
  const placed = [];
  const ranked = candidates.slice().sort((a, b) => b.score - a.score || a.i - b.i).slice(0, limit * 10);
  for (const c of ranked) {
    if (placed.length >= limit) break;
    if (!placed.some((p) => c.left < p.right && c.right > p.left && c.top < p.bottom && c.bottom > p.top) && !covers(c)) placed.push(c);
  }
  return placed;
}

function FindNoteModal(view) {
  return new class extends FuzzySuggestModal {
    constructor() {
      super(view.app);
      this.setPlaceholder(L.find3dSearch);
    }
    getItems() { return view.files; }
    getItemText(file) { return file.basename === file.path ? file.path : `${file.basename} — ${file.path}`; }
    onChooseItem(file) {
      const i = view.files.indexOf(file);
      if (i >= 0) view.focusNode(i);
    }
  }();
}

function OrbitalCenterModal(plugin) {
  return new class extends FuzzySuggestModal {
    constructor() {
      super(plugin.app);
      this.setPlaceholder(L.center3dSearch);
    }
    getItems() { return plugin.app.vault.getMarkdownFiles(); }
    getItemText(file) { return `${file.basename} — ${file.path}`; }
    onChooseItem(file) {
      const current = plugin.app.vault.getAbstractFileByPath(file.path);
      if (!current || current !== file) return;
      plugin.setGraph3dOptions({ centerPath: file.path });
    }
  }();
}

function orbitalCenterStatus3d(files, data, preferredPath) {
  const index = orbitalCenterIndex3d(files, data, preferredPath);
  return { path: index >= 0 ? files[index].path : '', fallback: !!preferredPath && (index < 0 || files[index].path !== preferredPath) };
}

function orbitalCenterIndex3d(files, data, preferredPath) {
  const markdown = (file) => file && file.type === 'file' && /\.md$/i.test(file.path || '');
  if (preferredPath) {
    const selected = files.findIndex((file) => file.path === preferredPath && markdown(file));
    if (selected >= 0) return selected;
  }
  const choose = (indices) => indices.sort((a, b) => data.deg[b] - data.deg[a] || comparePath3d(files[a].path, files[b].path))[0];
  const notes = files.map((file, i) => markdown(file) ? i : -1).filter((i) => i >= 0);
  if (notes.length) return choose(notes);
  return files.length ? choose(files.map((_, i) => i)) : -1;
}

function orbitalPositions3d(data, paths, centerIndex) {
  const n = data.n;
  const pos = new Float32Array(n * 3);
  if (!n) return pos;
  const center = centerIndex >= 0 && centerIndex < n ? centerIndex : 0;
  const hops = new Int32Array(n).fill(-1);
  const queue = new Uint32Array(n);
  let head = 0, tail = 0;
  hops[center] = 0;
  queue[tail++] = center;
  while (head < tail) {
    const node = queue[head++];
    for (let p = data.start[node]; p < data.start[node + 1]; p++) {
      const next = data.adj[p];
      if (hops[next] >= 0) continue;
      hops[next] = hops[node] + 1;
      queue[tail++] = next;
    }
  }
  const reachableBands = new Map();
  const disconnected = [];
  let maxHop = 0;
  for (let i = 0; i < n; i++) {
    const hop = hops[i];
    if (hop < 0) disconnected.push(i);
    else if (hop > 0) {
      if (!reachableBands.has(hop)) reachableBands.set(hop, []);
      reachableBands.get(hop).push(i);
      if (hop > maxHop) maxHop = hop;
    }
  }
  const bands = Array.from(reachableBands.entries()).sort((a, b) => a[0] - b[0]);
  bands.forEach(([, members]) => members.sort((a, b) => comparePath3d(paths[a], paths[b])));
  disconnected.sort((a, b) => comparePath3d(paths[a], paths[b]));
  pos.set([0, 0, 0], center * 3);
  const spacing = 24;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const placeBand = (members, baseRadius) => {
    let remaining = members.slice();
    let ring = 0;
    let lastRadius = 0;
    while (remaining.length) {
      const radius = baseRadius + ring * spacing;
      const capacity = Math.max(8, Math.floor(4 * Math.PI * radius * radius / (spacing * spacing)));
      const members = remaining.splice(0, capacity);
      members.forEach((index, slot) => {
        const y = 1 - 2 * (slot + 0.5) / members.length;
        const planar = Math.sqrt(Math.max(0, 1 - y * y));
        const angle = slot * goldenAngle;
        pos.set([Math.cos(angle) * planar * radius, y * radius, Math.sin(angle) * planar * radius], index * 3);
      });
      lastRadius = radius;
      ring++;
    }
    return lastRadius;
  };
  let lastReachableRadius = 0;
  for (const [hop, members] of bands) {
    const baseRadius = Math.max(hop * 36, lastReachableRadius + 36);
    lastReachableRadius = placeBand(members, baseRadius);
  }
  if (disconnected.length) placeBand(disconnected, Math.max(144, (maxHop + 1) * 36, lastReachableRadius + 36));
  return pos;
}

function globePositions3d(paths, groupIndexes, radius = 140) {
  const pos = new Float32Array(paths.length * 3);
  if (!paths.length) return pos;
  const groups = new Map();
  for (let i = 0; i < paths.length; i++) {
    const group = Number.isInteger(groupIndexes && groupIndexes[i]) ? groupIndexes[i] : -1;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(i);
  }
  const ordered = Array.from(groups.entries()).sort((a, b) => a[0] - b[0]);
  let start = 0;
  const golden = 0.6180339887498949;
  for (const [, members] of ordered) {
    members.sort((a, b) => comparePath3d(paths[a], paths[b]));
    const width = 2 * Math.PI * members.length / paths.length;
    members.forEach((index, slot) => {
      const fraction = (slot + 0.5) / members.length;
      const longitude = start + fraction * width;
      const latitudeBand = ((slot + 0.5) * golden) % 1;
      const y = 1 - 2 * latitudeBand;
      const planar = Math.sqrt(Math.max(0, 1 - y * y));
      pos.set([radius * planar * Math.cos(longitude), radius * y, radius * planar * Math.sin(longitude)], index * 3);
    });
    start += width;
  }
  return pos;
}

function globeLineGeometry3d(positions, links, colors, segments = 36, radius = 140) {
  const edgeCount = links.length / 2;
  const maxSteps = Math.max(1, Math.floor(segments));
  const edgeOffsets = new Uint32Array(edgeCount + 1);
  const angles = new Float64Array(edgeCount);
  const normalize = (v) => {
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    return v.map((x) => x / len);
  };
  // Five-degree turns keep long links smooth. Short links need fewer samples, rather than paying the
  // full cost of a half-circle; the old six segments (three on large graphs) formed visible corners.
  for (let edge = 0; edge < edgeCount; edge++) {
    const a = normalize(Array.from(positions.slice(links[edge * 2] * 3, links[edge * 2] * 3 + 3)));
    const b = normalize(Array.from(positions.slice(links[edge * 2 + 1] * 3, links[edge * 2 + 1] * 3 + 3)));
    angles[edge] = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
    edgeOffsets[edge + 1] = edgeOffsets[edge] + Math.max(1, Math.ceil(angles[edge] / Math.PI * maxSteps)) * 2;
  }
  const outPos = new Float32Array(edgeOffsets[edgeCount] * 3);
  const outCol = new Float32Array(outPos.length);
  for (let edge = 0; edge < edgeCount; edge++) {
    const aIndex = links[edge * 2], bIndex = links[edge * 2 + 1];
    const a = normalize(Array.from(positions.slice(aIndex * 3, aIndex * 3 + 3)));
    const b = normalize(Array.from(positions.slice(bIndex * 3, bIndex * 3 + 3)));
    const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
    const angle = angles[edge];
    let tangent = b.map((v, k) => v - a[k] * dot);
    if (Math.hypot(...tangent) < 1e-6) {
      const ref = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      tangent = [a[1] * ref[2] - a[2] * ref[1], a[2] * ref[0] - a[0] * ref[2], a[0] * ref[1] - a[1] * ref[0]];
    }
    tangent = normalize(tangent);
    const colorA = colors.slice(aIndex * 3, aIndex * 3 + 3);
    const colorB = colors.slice(bIndex * 3, bIndex * 3 + 3);
    const steps = (edgeOffsets[edge + 1] - edgeOffsets[edge]) / 2;
    let previous = a.map((v) => v * radius);
    let previousColor = colorA;
    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      // Nearly opposite nodes use their actual tangent. Only exact opposites need a fallback plane;
      // the last sample lands on b instead of the old fallback's -a.
      const point = step === steps ? b : angle < 1e-5
        ? normalize(a.map((v, k) => v + (b[k] - v) * t))
        : a.map((v, k) => v * Math.cos(angle * t) + tangent[k] * Math.sin(angle * t));
      const p = point.map((v) => v * radius);
      const color = colorA.map((v, k) => v + (colorB[k] - v) * t);
      const offset = (edgeOffsets[edge] + (step - 1) * 2) * 3;
      outPos.set(previous, offset); outPos.set(p, offset + 3);
      outCol.set(previousColor, offset); outCol.set(color, offset + 3);
      previous = p;
      previousColor = color;
    }
  }
  return { positions: outPos, colors: outCol, edgeOffsets };
}

function globeGuideGeometry3d(radius = 140, guideColor = [0.25, 0.32, 0.52]) {
  const positions = [], colors = [];
  const add = (a, b) => {
    positions.push(...a, ...b);
    colors.push(...guideColor, ...guideColor);
  };
  const steps = 72;
  for (const degrees of [-60, -30, 0, 30, 60]) {
    const latitude = degrees * Math.PI / 180;
    for (let i = 0; i < steps; i++) {
      const a = 2 * Math.PI * i / steps, b = 2 * Math.PI * (i + 1) / steps;
      add([radius * Math.cos(latitude) * Math.cos(a), radius * Math.sin(latitude), radius * Math.cos(latitude) * Math.sin(a)],
        [radius * Math.cos(latitude) * Math.cos(b), radius * Math.sin(latitude), radius * Math.cos(latitude) * Math.sin(b)]);
    }
  }
  for (let meridian = 0; meridian < 12; meridian++) {
    const longitude = 2 * Math.PI * meridian / 12;
    for (let i = 0; i < steps; i++) {
      const a = -Math.PI / 2 + Math.PI * i / steps, b = -Math.PI / 2 + Math.PI * (i + 1) / steps;
      add([radius * Math.cos(a) * Math.cos(longitude), radius * Math.sin(a), radius * Math.cos(a) * Math.sin(longitude)],
        [radius * Math.cos(b) * Math.cos(longitude), radius * Math.sin(b), radius * Math.cos(b) * Math.sin(longitude)]);
    }
  }
  return { positions: Float32Array.from(positions), colors: Float32Array.from(colors) };
}

function packGlobeThickPairs3d(geometry, edgeIndexes) {
  const edges = edgeIndexes || Array.from({ length: geometry.edgeOffsets.length - 1 }, (_, i) => i);
  let segments = 0;
  for (const edge of edges) segments += (geometry.edgeOffsets[edge + 1] - geometry.edgeOffsets[edge]) / 2;
  const packed = new Float32Array(segments * 12);
  let out = 0;
  for (const edge of edges) {
    for (let vertex = geometry.edgeOffsets[edge]; vertex < geometry.edgeOffsets[edge + 1]; vertex += 2) {
      const a = vertex * 3, b = a + 3;
      packed.set(geometry.positions.subarray(a, a + 3), out);
      packed.set(geometry.positions.subarray(b, b + 3), out + 3);
      packed.set(geometry.colors.subarray(a, a + 3), out + 6);
      packed.set(geometry.colors.subarray(b, b + 3), out + 9);
      out += 12;
    }
  }
  return packed;
}

// Graph Styler가 만드는 색 그룹 쿼리(path:"폴더", tag:#태그)만 해석한다. 그 밖의 검색 문법은 어느 노트와도
// 맞지 않는 것으로 보고 기본 색을 쓴다.
function colorGroupTest3d(query) {
  const q = String(query || '').trim();
  const path = q.match(/^path:\s*(?:"((?:[^"\\]|\\.)*)"|(\S+))$/);
  if (path) {
    const needle = (path[1] !== undefined ? path[1].replace(/\\(.)/g, '$1') : path[2]).toLowerCase();
    return (notePath) => notePath.toLowerCase().includes(needle);
  }
  const tag = q.match(/^tag:\s*#?([^\s#]+)$/);
  if (tag) {
    const want = `#${tag[1].toLowerCase()}`;
    return (notePath, tags) => tags.some((t) => {
      const low = t.toLowerCase();
      return low === want || low.startsWith(`${want}/`);
    });
  }
  return () => false;
}

function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 시작 위치는 노트 경로로 정한다. 파일 순서가 바뀌어도 같은 노트는 같은 곳에서 출발한다.
function initialPositions3d(paths) {
  const pos = new Float32Array(paths.length * 3);
  const r0 = 12 * Math.cbrt(Math.max(1, paths.length));
  paths.forEach((p, i) => {
    let h = 2166136261;
    for (let k = 0; k < p.length; k++) h = Math.imul(h ^ p.charCodeAt(k), 16777619);
    const rand = mulberry32(h >>> 0);
    let x, y, z;
    do { x = rand() * 2 - 1; y = rand() * 2 - 1; z = rand() * 2 - 1; } while (x * x + y * y + z * z > 1);
    pos[i * 3] = x * r0; pos[i * 3 + 1] = y * r0; pos[i * 3 + 2] = z * r0;
  });
  return pos;
}

// Barnes–Hut 3D 힘 배치. d3-force와 같은 식(다체 반발 + 링크 스프링 + 약한 중심 인력)이고 300번에 식는다.
// 이 함수의 소스를 그대로 Worker에 넣으므로 바깥 이름을 쓰면 안 된다.
function forceLayout3d(n, links, pos, params) {
  const P = Object.assign({
    charge: -30, theta: 0.9, linkDistance: 24, gravity: 0.06, linkStrength: 1, velocityKeep: 0.6, alphaMin: 0.001, ticks: 300,
    alpha: 1,
  }, params);
  const EMPTY = -1;
  const INTERNAL = -2;
  const alphaDecay = 1 - Math.pow(P.alphaMin, 1 / P.ticks);
  const m = links.length / 2;
  const vel = new Float32Array(n * 3);
  const deg = new Float32Array(n);
  for (let e = 0; e < links.length; e++) deg[links[e]]++;
  const bias = new Float32Array(m);
  const strength = new Float32Array(m);
  for (let e = 0; e < m; e++) {
    const a = deg[links[e * 2]], b = deg[links[e * 2 + 1]];
    bias[e] = a / (a + b);
    strength[e] = P.linkStrength / Math.min(a, b);
  }
  // 팔진 트리는 평평한 배열에 둔다. 칸이 모자라면 두 배로 늘린다.
  let cap = 0;
  let cells = 0;
  let child, body, cnt, sx, sy, sz, ox, oy, oz, hs;
  const stack = new Int32Array(8192);
  const grow = (A, T, k, c) => {
    const B = new T(c * k);
    if (A) B.set(A.subarray(0, Math.min(A.length, c * k)));
    return B;
  };
  const alloc = (c) => {
    child = grow(child, Int32Array, 8, c);
    body = grow(body, Int32Array, 1, c);
    cnt = grow(cnt, Float64Array, 1, c);
    sx = grow(sx, Float64Array, 1, c); sy = grow(sy, Float64Array, 1, c); sz = grow(sz, Float64Array, 1, c);
    ox = grow(ox, Float64Array, 1, c); oy = grow(oy, Float64Array, 1, c); oz = grow(oz, Float64Array, 1, c);
    hs = grow(hs, Float64Array, 1, c);
    cap = c;
  };
  const cell = (x, y, z, h) => {
    if (cells === cap) alloc(cap * 2);
    const c = cells++;
    child.fill(-1, c * 8, c * 8 + 8);
    body[c] = EMPTY; cnt[c] = 0; sx[c] = 0; sy[c] = 0; sz[c] = 0;
    ox[c] = x; oy[c] = y; oz[c] = z; hs[c] = h;
    return c;
  };
  const sub = (c, k) => {
    const h = hs[c] / 2;
    return cell(ox[c] + (k & 1 ? h : -h), oy[c] + (k & 2 ? h : -h), oz[c] + (k & 4 ? h : -h), h);
  };
  const octant = (c, x, y, z) => (x >= ox[c] ? 1 : 0) | (y >= oy[c] ? 2 : 0) | (z >= oz[c] ? 4 : 0);
  const insert = (i, x, y, z) => {
    let c = 0;
    for (let depth = 0; ; depth++) {
      sx[c] += x; sy[c] += y; sz[c] += z; cnt[c] += 1;
      const b = body[c];
      if (b === EMPTY) { body[c] = i; return; }
      if (b >= 0) {
        if (depth >= 24) return; // 겹친 점은 무거운 잎 하나로 둔다
        body[c] = INTERNAL;
        const bx = pos[b * 3], by = pos[b * 3 + 1], bz = pos[b * 3 + 2];
        const kb = octant(c, bx, by, bz);
        const nb = sub(c, kb);
        child[c * 8 + kb] = nb;
        body[nb] = b; sx[nb] = bx; sy[nb] = by; sz[nb] = bz; cnt[nb] = 1;
      }
      const k = octant(c, x, y, z);
      let nc = child[c * 8 + k];
      if (nc < 0) { nc = sub(c, k); child[c * 8 + k] = nc; }
      c = nc;
    }
  };
  const manyBody = (alpha) => {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    cells = 0;
    cell((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, y1 - y0, z1 - z0) / 2 + 1e-3);
    for (let i = 0; i < n; i++) insert(i, pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    const theta2 = P.theta * P.theta;
    const k = P.charge * alpha;
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      let fx = 0, fy = 0, fz = 0, sp = 0;
      stack[sp++] = 0;
      while (sp) {
        const c = stack[--sp];
        const w = cnt[c];
        if (!w) continue;
        const b = body[c];
        if (b === i && w === 1) continue;
        const dx = sx[c] / w - x, dy = sy[c] / w - y, dz = sz[c] / w - z;
        let l2 = dx * dx + dy * dy + dz * dz;
        const width = hs[c] * 2;
        if (b !== INTERNAL || width * width < theta2 * l2) {
          if (l2 < 1e-6) continue;
          if (l2 < 1) l2 = Math.sqrt(l2);
          const f = k * w / l2;
          fx += dx * f; fy += dy * f; fz += dz * f;
        } else {
          for (let q = 0; q < 8; q++) {
            const cc = child[c * 8 + q];
            if (cc >= 0) stack[sp++] = cc;
          }
        }
      }
      vel[i * 3] += fx; vel[i * 3 + 1] += fy; vel[i * 3 + 2] += fz;
    }
  };
  const linkForce = (alpha) => {
    for (let e = 0; e < m; e++) {
      const s = links[e * 2] * 3, t = links[e * 2 + 1] * 3;
      let x = pos[t] + vel[t] - pos[s] - vel[s];
      let y = pos[t + 1] + vel[t + 1] - pos[s + 1] - vel[s + 1];
      let z = pos[t + 2] + vel[t + 2] - pos[s + 2] - vel[s + 2];
      let l = Math.sqrt(x * x + y * y + z * z) || 1e-6;
      l = (l - P.linkDistance) / l * alpha * strength[e];
      x *= l; y *= l; z *= l;
      const b = bias[e];
      vel[t] -= x * b; vel[t + 1] -= y * b; vel[t + 2] -= z * b;
      vel[s] += x * (1 - b); vel[s + 1] += y * (1 - b); vel[s + 2] += z * (1 - b);
    }
  };
  alloc(n * 4 + 64);
  let alpha = P.alpha;
  let ticks = 0;
  return {
    positions: pos,
    get alpha() { return alpha; },
    get ticks() { return ticks; },
    get done() { return alpha < P.alphaMin; },
    tick() {
      if (!n) { alpha = 0; return; }
      alpha += (0 - alpha) * alphaDecay;
      linkForce(alpha);
      manyBody(alpha);
      const g = P.gravity * alpha;
      let mx = 0, my = 0, mz = 0;
      for (let i = 0; i < n * 3; i += 3) {
        vel[i] -= pos[i] * g; vel[i + 1] -= pos[i + 1] * g; vel[i + 2] -= pos[i + 2] * g;
        pos[i] += (vel[i] *= P.velocityKeep);
        pos[i + 1] += (vel[i + 1] *= P.velocityKeep);
        pos[i + 2] += (vel[i + 2] *= P.velocityKeep);
        mx += pos[i]; my += pos[i + 1]; mz += pos[i + 2];
      }
      mx /= n; my /= n; mz /= n;
      for (let i = 0; i < n * 3; i += 3) { pos[i] -= mx; pos[i + 1] -= my; pos[i + 2] -= mz; }
      ticks++;
    },
  };
}

// Worker 본체: 12ms씩 계산하고 위치를 보낸 뒤 쉬어, 메시지(종료)를 받을 틈을 둔다.
function layoutWorker3d() {
  let layout = null;
  const step = () => {
    const t0 = performance.now();
    do layout.tick(); while (!layout.done && performance.now() - t0 < 12);
    const pos = layout.positions.slice();
    self.postMessage({ pos, alpha: layout.alpha, ticks: layout.ticks, done: layout.done }, [pos.buffer]);
    if (!layout.done) setTimeout(step, 0);
  };
  self.onmessage = (event) => {
    const msg = event.data;
    layout = forceLayout3d(msg.n, msg.links, msg.pos, msg.params);
    step();
  };
}

const LAYOUT_WORKER_3D = `${forceLayout3d.toString()}\n(${layoutWorker3d.toString()})();`;

// CSS 색 → [r, g, b, a] (0–1). '#rrggbb', 'rgb(…)'/'rgba(…)', 'color(srgb …)'는 바로 읽는다. 그 밖의 표기
// (oklch(), lab(), color(display-p3 …), 테마의 color-mix 결과)는 1×1 캔버스에 칠해 sRGB로 바꾼다.
// 모르는 표기를 검정으로 두면 그 테마에서 노드·선·배경이 보이지 않았다.
let colorCanvas3d = null;
function parseCssColor(css) {
  const s = String(css || '').trim();
  if (/^#[0-9a-f]{6}$/i.test(s)) return rgbOf(s).map((v) => v / 255).concat(1);
  const unit = (v, scale) => (v.endsWith('%') ? parseFloat(v) / 100 : parseFloat(v) / scale);
  const alpha = (v) => (v === undefined ? 1 : unit(v.trim(), 1));
  let m = s.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean);
    return [unit(p[0], 255), unit(p[1], 255), unit(p[2], 255), alpha(p[3])];
  }
  m = s.match(/^color\(srgb\s+([^)]+)\)$/);
  if (m) {
    const [rgb, a] = m[1].split('/');
    const p = rgb.trim().split(/\s+/);
    return [unit(p[0], 1), unit(p[1], 1), unit(p[2], 1), alpha(a)];
  }
  if (!colorCanvas3d) {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    colorCanvas3d = canvas.getContext('2d', { willReadFrequently: true });
  }
  const ctx = colorCanvas3d;
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = '#000';
  ctx.fillStyle = s;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255];
}

function overColor(top, base) {
  return [0, 1, 2].map((i) => top[i] * top[3] + base[i] * (1 - top[3]));
}

function luminance(rgb) {
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

// 2D 그래프가 iframe에 거는 CSS filter(brightness → contrast → saturate)를 색에 미리 적용한다.
// CSS filter처럼 단계마다 0–1로 잘라야 2D 그래프에 보이는 색과 같다(끝에서 한 번만 자르면 밝은 색이 더 진해진다).
function applyCssFilter(rgb, filter) {
  const amount = (name) => {
    const m = String(filter || '').match(new RegExp(`${name}\\(([0-9.]+)\\)`));
    return m ? parseFloat(m[1]) : 1;
  };
  const b = amount('brightness');
  const c = amount('contrast');
  const s = amount('saturate');
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const [r, g, bl] = rgb.slice(0, 3).map((v) => clamp((clamp(v * b) - 0.5) * c + 0.5));
  return [
    (0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * g + (0.072 - 0.072 * s) * bl,
    (0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * g + (0.072 - 0.072 * s) * bl,
    (0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * g + (0.072 + 0.928 * s) * bl,
  ].map(clamp);
}

function perspective3d(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}

function lookAt3d(e, t) {
  let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2];
  const l = Math.hypot(zx, zy, zz);
  zx /= l; zy /= l; zz /= l;
  const lx = Math.hypot(zz, zx) || 1;
  const xx = zz / lx, xz = -zx / lx; // 위쪽 (0,1,0) × z
  const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
  return [xx, yx, zx, 0, 0, yy, zy, 0, xz, yz, zz, 0,
    -(xx * e[0] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1];
}

function mat4Mul3d(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  return o;
}

// 셰이더. 노드는 인스턴스 사각형 하나에 심(불투명 원)과 halo(빛 번짐)를 따로 그린다.
// 어두운 배경의 halo는 MAX 합성이라 겹쳐도 더해지지 않는다. 큰 묶음이 하얀 덩어리로 뭉개지지 않고 심이 보인다.
// 밝은 배경에서는 빛이 아니라 옅은 색 번짐(일반 알파 합성)으로 그린다.
const GL3D = {
  bg: [`#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`, `#version 300 es
precision highp float;
in vec2 vUv;
uniform vec3 uC1, uC2, uC3;
uniform vec2 uRes;
uniform float uDeepSpace, uCell, uDither;
out vec4 o;
void main() {
  vec2 d = (vUv - vec2(0.5, 0.58)) * uRes;
  float r = length(d) / length(vec2(0.5, 0.58) * uRes);
  vec3 c = r < 0.48 ? mix(uC1, uC2, r / 0.48) : mix(uC2, uC3, (r - 0.48) / 0.52);
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  vec2 cell = floor(gl_FragCoord.xy / uCell);
  float seed = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
  vec2 local = fract(gl_FragCoord.xy / uCell) - vec2(fract(seed * 19.19), fract(seed * 71.73));
  float star = (1.0 - smoothstep(0.012, 0.045, length(local))) * step(0.965, seed);
  vec3 space = mix(vec3(0.012, 0.018, 0.055), vec3(0.055, 0.035, 0.12), smoothstep(0.0, 1.0, r));
  c = mix(c, space, uDeepSpace);
  c += vec3(0.62, 0.72, 1.0) * star * uDeepSpace * 0.8;
  o = vec4(c + (n - 0.5) / 255.0 * uDither, 1.0);
}`],
  line: [`#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aCol;
uniform mat4 uMvp;
uniform vec2 uFog;
uniform vec3 uLine;
uniform vec3 uEye, uCenter;
uniform float uAlpha;
uniform float uGlobe;
out vec3 vCol;
out float vA, vFade;
void main() {
  vec4 c = uMvp * vec4(aPos, 1.0);
  vCol = mix(uLine, aCol, 0.55);
  vA = uAlpha * (1.0 - smoothstep(uFog.x, uFog.y, c.w) * 0.75);
  vec3 normal = aPos - uCenter;
  float side = length(normal) < 1e-5 ? 1.0 : dot(normalize(normal), normalize(uEye - uCenter));
  vFade = mix(1.0, mix(0.12, 1.0, smoothstep(-0.2, 0.2, side)), uGlobe);
  gl_Position = c;
}`, `#version 300 es
precision mediump float;
in vec3 vCol;
in float vA, vFade;
uniform float uLight;
out vec4 o;
void main() { float a = vA * vFade; o = vec4(vCol * a, uLight * a); }`],
  // 굵은 링크: 링크마다 사각형 하나(인스턴스). 끝점 위치·색은 노드 텍스처에서 읽어, 노드 버퍼를 링크마다 복사하지 않는다.
  thick: `#version 300 es
layout(location=4) in vec2 aCorner;
layout(location=5) in uvec2 aEnds;
uniform highp sampler2D uPosTex, uColTex;
uniform int uTexW;
uniform mat4 uMvp;
uniform vec2 uView, uFog;
uniform vec3 uLine;
uniform float uAlpha, uWidth;
out vec3 vCol;
out float vA, vFade;
vec4 node(highp sampler2D t, uint i) { return texelFetch(t, ivec2(int(i) % uTexW, int(i) / uTexW), 0); }
void main() {
  vec4 a = uMvp * vec4(node(uPosTex, aEnds.x).xyz, 1.0);
  vec4 b = uMvp * vec4(node(uPosTex, aEnds.y).xyz, 1.0);
  vec3 ca = node(uColTex, aEnds.x).rgb, cb = node(uColTex, aEnds.y).rgb;
  // 카메라 앞면(near 평면, z = -w) 뒤로 넘어간 끝은 그 평면에서 자른다. GPU가 1px 선을 자르는 것과 같다.
  // 끝 하나가 뒤에 있다고 선을 버리면, 그래프 속으로 확대했을 때 화면을 지나는 부분까지 굵은 선만 사라졌다.
  float da = a.z + a.w, db = b.z + b.w;
  if (da < 0.0 && db < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  if (da < 0.0) {
    float t = da / (da - db);
    a = mix(a, b, t);
    ca = mix(ca, cb, t);
  } else if (db < 0.0) {
    float t = db / (db - da);
    b = mix(b, a, t);
    cb = mix(cb, ca, t);
  }
  vec2 d = b.xy / b.w * uView - a.xy / a.w * uView;
  vec2 nrm = normalize(vec2(-d.y, d.x) + vec2(0.0, 1e-6));
  bool atB = aCorner.x > 0.0;
  vec4 p = atB ? b : a;
  gl_Position = p + vec4(nrm * aCorner.y * uWidth / uView * p.w, 0.0, 0.0);
  vCol = mix(uLine, atB ? cb : ca, 0.55);
  vA = uAlpha * (1.0 - smoothstep(uFog.x, uFog.y, p.w) * 0.75);
  vFade = 1.0;
}`,
  globeThick: `#version 300 es
layout(location=4) in vec2 aCorner;
layout(location=5) in vec3 aStart;
layout(location=6) in vec3 aEnd;
layout(location=7) in vec3 aStartCol;
layout(location=8) in vec3 aEndCol;
uniform mat4 uMvp;
uniform vec2 uView, uFog;
uniform vec3 uLine, uEye, uCenter;
uniform float uAlpha, uWidth;
out vec3 vCol;
out float vA, vFade;
void main() {
  vec4 a = uMvp * vec4(aStart, 1.0), b = uMvp * vec4(aEnd, 1.0);
  vec3 ca = aStartCol, cb = aEndCol;
  float da = a.z + a.w, db = b.z + b.w;
  if (da < 0.0 && db < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vFade = 0.0; return; }
  if (da < 0.0) { float t = da / (da - db); a = mix(a, b, t); ca = mix(ca, cb, t); }
  else if (db < 0.0) { float t = db / (db - da); b = mix(b, a, t); cb = mix(cb, ca, t); }
  vec2 d = b.xy / b.w * uView - a.xy / a.w * uView;
  vec2 nrm = normalize(vec2(-d.y, d.x) + vec2(0.0, 1e-6));
  bool atB = aCorner.x > 0.0;
  vec4 p = atB ? b : a;
  vec3 world = atB ? aEnd : aStart;
  float side = dot(normalize(world - uCenter), normalize(uEye - uCenter));
  vFade = mix(0.12, 1.0, smoothstep(-0.2, 0.2, side));
  vCol = mix(uLine, atB ? cb : ca, 0.55);
  vA = uAlpha * (1.0 - smoothstep(uFog.x, uFog.y, p.w) * 0.75);
  gl_Position = p + vec4(nrm * aCorner.y * uWidth / uView * p.w, 0.0, 0.0);
}`,
  node: `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aCol;
layout(location=2) in float aSize;
layout(location=3) in float aHi;
layout(location=4) in vec2 aCorner;
uniform mat4 uMvp;
uniform vec2 uView, uFog;
uniform vec3 uEye, uCenter;
uniform float uPx, uScale, uMinPx, uHover;
uniform float uGlobe;
out vec2 vUv;
out vec3 vCol;
out float vMix, vPx, vHi, vFade;
void main() {
  vec4 c = uMvp * vec4(aPos, 1.0);
  if (c.w <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float px = max(aSize * uPx / c.w, uMinPx) * (1.0 + 0.4 * aHi);
  vPx = px;
  vUv = aCorner;
  vCol = aCol;
  vHi = aHi;
  vec3 normal = aPos - uCenter;
  float side = length(normal) < 1e-5 ? 1.0 : dot(normalize(normal), normalize(uEye - uCenter));
  vFade = mix(1.0, mix(0.12, 1.0, smoothstep(-0.2, 0.2, side)), uGlobe);
  float fog = smoothstep(uFog.x, uFog.y, c.w) * 0.72;
  vMix = max(fog, uHover * (1.0 - aHi) * 0.7);
  gl_Position = c + vec4(aCorner * px * uScale / uView * 2.0 * c.w, 0.0, 0.0);
}`,
  halo: `#version 300 es
precision mediump float;
in vec2 vUv;
in vec3 vCol;
in float vMix, vPx, vHi, vFade;
uniform float uGain, uLight;
out vec4 o;
void main() {
  float d2 = dot(vUv, vUv);
  if (d2 > 1.0) discard;
  float g = (exp(-d2 * 5.0) - 0.0067) * uGain * (1.0 - vMix) * vFade;
  o = vec4(vCol * g, uLight * g);
}`,
  core: `#version 300 es
precision mediump float;
in vec2 vUv;
in vec3 vCol;
in float vMix, vPx, vHi, vFade;
uniform vec3 uFogColor;
uniform float uSheen, uOnlyHi;
out vec4 o;
void main() {
  if (uOnlyHi > 0.5 && vHi < 0.5) discard;
  float d = length(vUv);
  float a = (1.0 - smoothstep(1.0 - 1.5 / max(vPx, 1.0), 1.0, d)) * vFade;
  if (a <= 0.01) discard;
  vec3 normal = vec3(vUv, sqrt(max(0.0, 1.0 - d * d)));
  float diffuse = max(0.0, dot(normal, normalize(vec3(-0.35, 0.45, 0.82))));
  float shade = mix(1.0, 0.56 + 0.44 * diffuse, smoothstep(2.0, 5.0, vPx));
  vec3 c = mix(mix(vCol * shade, vec3(1.0), uSheen * (1.0 - d * d)), uFogColor, vMix);
  o = vec4(c * a, a);
}`,
};

class Graph3DView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.cam = { theta: 0.6, phi: 0.25, dist: 400, target: [0, 0, 0], fov: 0.9 };
    this.hover = -1;
    this.found = -1;
    this.follow = false;
    this.local = null;
    this.names = new Map();
    this.raf = 0;
    this.resumeTimer = 0;
  }

  getViewType() { return VIEW_TYPE_3D; }
  getDisplayText() { return L.view3d; }
  getIcon() { return 'box'; }

  async onOpen() {
    const el = this.contentEl;
    el.empty();
    el.addClass('gs3d-view');
    this.canvas = el.createEl('canvas', { cls: 'gs3d-canvas' });
    this.gl = this.canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!this.gl) {
      this.canvas.remove();
      this.canvas = null;
      this.showMessage(L.noWebgl3d);
      return;
    }
    this.nameCanvas = el.createEl('canvas', { cls: 'gs3d-names' });
    this.label = el.createDiv({ cls: 'gs3d-label' });
    this.centerStatus = el.createDiv({ cls: 'gs3d-center-status', attr: { role: 'status' } });
    const toolbar = el.createDiv({ cls: 'gs3d-toolbar' });
    this.bar = toolbar.createDiv({ cls: 'gs3d-bar' });
    const findButton = toolbar.createEl('button', { cls: 'gs3d-find', text: L.find3d, attr: { type: 'button' } });
    this.registerDomEvent(findButton, 'click', () => { if (this.data && this.data.n) new FindNoteModal(this).open(); });
    const saveButton = toolbar.createEl('button', { cls: 'gs3d-save', text: L.save3d, attr: { type: 'button' } });
    this.registerDomEvent(saveButton, 'click', async () => {
      saveButton.disabled = true;
      try { await this.plugin.exportPng(this.plugin.exportScale, this.leaf); }
      finally { saveButton.disabled = false; }
    });
    const refreshButton = toolbar.createEl('button', { cls: 'gs3d-refresh', text: L.refresh3d, attr: { type: 'button', title: L.refresh3dNote } });
    this.rotationButton = toolbar.createEl('button', { cls: 'gs3d-rotation', attr: { type: 'button' } });
    this.syncRotationControl();
    this.registerDomEvent(this.rotationButton, 'click', () => this.toggleRotation());
    this.registerDomEvent(refreshButton, 'click', async () => {
      refreshButton.disabled = true;
      try { await this.build(); }
      finally { refreshButton.disabled = false; }
    });
    this.registerDomEvent(this.canvas, 'webglcontextlost', (e) => {
      e.preventDefault();
      this.stopLoop();
      if (this.graphLayout === 'force') this.forcePos = this.pos.slice();
      this.stopLayout();
      this.showMessage(L.lost3d);
    });
    this.registerDomEvent(this.canvas, 'webglcontextrestored', () => this.restoreGL());
    // 팝아웃 창에 열리면 캔버스는 그 창의 문서에 있다. 화면 갱신·가시성·DPR은 메인 창이 아니라 이 뷰가 있는 창을 따른다.
    // 메인 창 것을 쓰면 메인 창이 최소화됐을 때 팝아웃의 그래프가 멈추고, 다른 모니터에서는 해상도가 틀린다.
    this.registerDomEvent(el.doc, 'visibilitychange', () => this.kick());
    this.registerEvent(this.app.workspace.on('css-change', () => this.applyStyle()));
    this.registerEvent(this.app.vault.on('raw', (path) => { if (path === this.plugin.graphPath()) this.scheduleStyle(); }));
    this.bindInput();
    this.resizeObserver = new el.win.ResizeObserver(() => {
      if (!this.userMoved && this.fit) this.cam.dist = this.shownDist = this.fitDistance();
      this.kick();
    });
    this.resizeObserver.observe(this.canvas);
    await this.build();
  }

  async onClose() {
    this.disposed = true;
    this.stopLoop();
    this.contentEl.win.clearTimeout(this.resumeTimer);
    this.contentEl.win.clearTimeout(this.styleTimer);
    this.stopLayout();
    if (this.resizeObserver) this.resizeObserver.disconnect();
    this.resizeObserver = null;
    // 탭을 닫는 즉시 GPU 메모리를 돌려준다. Chromium은 동시에 살아 있는 WebGL 문맥 수를 제한한다.
    const lose = this.gl && this.gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    this.gl = null;
    this.canvas = null;
    this.contentEl.empty();
  }

  restoreGL() {
    this.clearMessage();
    // 잃기 전의 GPU 객체는 새 문맥에서 무효라, 지우려 하면 GL 오류만 난다. 버리고 새로 만든다.
    this.prog = this.buf = this.vaoLine = this.vaoNode = this.vaoThick = this.vaoGlobe = this.vaoGlobeHi = this.vaoGlobeGuide = this.vaoGlobeThick = this.vaoGlobeThickHi = this.tex = this.glData = null;
    // 링크 강조 버퍼도 새로 만들어지므로 호버를 처음부터 다시 고르게 한다. 그대로 두면 노드만 밝고 링크는 어두웠다.
    this.hover = -1;
    if (this.hi) this.hi.fill(0);
    this.hiGlobeCount = 0;
    this.label.toggleClass('is-shown', false);
    this.initGL();
    if (this.graphLayout === 'force' && !this.layoutDone) this.startLayout(Math.max(0.3, this.layoutAlpha || 1));
    this.kick(true);
  }

  showMessage(text) {
    this.clearMessage();
    this.message = this.contentEl.createDiv({ cls: 'gs3d-message', text });
  }

  clearMessage() {
    if (this.message) this.message.remove();
    this.message = null;
  }

  // 이름을 load()로 하면 View.open이 부르는 Component.load()를 덮는다. 그러면 뷰가 로드된 상태가 되지 않아
  // 닫을 때 registerDomEvent·registerEvent로 건 것이 풀리지 않는다.
  async build() {
    // WebGL 2가 없으면 안내문만 보인다. 만들기 시작하면 그 안내문을 지우고 빈 화면을 남겼다.
    if (!this.gl) return;
    const { vault, metadataCache, workspace } = this.app;
    // 시작할 때 복원된 탭은 레이아웃이 준비되기 전에 열린다. 그때는 파일 목록도 덜 찼을 수 있어 준비된 뒤에 만든다.
    if (!workspace.layoutReady) {
      workspace.onLayoutReady(() => { if (!this.disposed) this.build(); });
      return;
    }
    const revision = this.buildRevision = (this.buildRevision || 0) + 1;
    const renderer = graphRenderer3d(workspace);
    let paths;
    if (renderer) {
      const seen = new Set();
      const renderedNodes = renderer.nodes.filter((node) => {
        if (!node || typeof node.id !== 'string' || seen.has(node.id)) return false;
        seen.add(node.id);
        return true;
      });
      this.files = renderedNodes.map((node) => {
        const path = node.id;
        const file = vault.getAbstractFileByPath(path) || null;
        return {
          path,
          basename: (typeof node.text === 'string' && node.text) || (file && file.basename)
            || path.split('/').pop().replace(/\.[^.]+$/, ''),
          type: node.type || 'file',
          file,
        };
      });
      this.data = graphDataFromRenderer3d(renderedNodes, renderer.links);
      paths = this.files.map((file) => file.path);
    } else {
      const files = vault.getMarkdownFiles();
      paths = files.map((f) => f.path);
      this.files = files.map((file) => ({ path: file.path, basename: file.basename, type: 'file', file }));
      this.data = graphData3d(paths, metadataCache.resolvedLinks);
    }
    // 링크 색인이 덜 된 채 열렸으면, 모든 노트가 색인됐을 때 한 번만 다시 만든다. 'resolved'는 처음 색인하는 동안에도
    // 여러 번 온다(노트 38개 vault를 처음 열 때 37번). 첫 번째에 다시 만들면 링크가 거의 없는 그래프가 그대로 남았다.
    // 색인이 다 차면 resolvedLinks에는 노트마다 항목이 있다(제외 폴더·빈 노트 포함, 실측). 그 뒤의 노트 변경은
    // 반영하지 않는다(열 때의 그래프를 보여 준다).
    const indexed = () => Object.keys(metadataCache.resolvedLinks || {}).length >= vault.getMarkdownFiles().length;
    if (!this.waitingIndex && !indexed()) {
      this.waitingIndex = true;
      const ref = metadataCache.on('resolved', () => {
        if (!indexed()) return;
        metadataCache.offref(ref);
        if (!this.disposed) this.build();
      });
      this.registerEvent(ref);
    }
    if (this.local) {
      let center = paths.indexOf(this.local.path);
      if (center < 0) {
        // 2D 필터가 숨긴 노트라도 주변을 볼 수 있게 vault 전체 링크에서 찾는다.
        const files = vault.getMarkdownFiles();
        center = files.findIndex((file) => file.path === this.local.path);
        if (center >= 0) {
          paths = files.map((file) => file.path);
          this.files = files.map((file) => ({ path: file.path, basename: file.basename, type: 'file', file }));
          this.data = graphData3d(paths, metadataCache.resolvedLinks);
        }
      }
      if (center >= 0) {
        const nodes = neighborhood3d(this.data, center, this.local.depth);
        this.data = subgraph3d(paths, this.data, nodes);
        this.files = nodes.map((i) => this.files[i]);
        paths = nodes.map((i) => paths[i]);
      } else {
        this.local = null;
        new Notice(L.local3dMissing);
      }
    }
    this.found = -1;
    this.follow = false;
    this.names.clear();
    this.syncBar();
    if (!this.data.n) {
      this.stopLayout();
      this.showMessage(L.empty3d);
      return;
    }
    this.clearMessage();
    this.stopLayout();
    const style = await this.readStyle();
    // 기다리는 사이 다시 만들기가 시작됐으면 그쪽이 끝낸다. 두 그래프의 노트와 좌표가 섞이지 않게.
    if (this.disposed || revision !== this.buildRevision) return;
    this.style = style;
    const options = validGraph3dOptions(this.plugin.settings);
    this.graphLook = options.look;
    this.graphLayout = options.layout;
    this.centerPath = this.local ? this.local.path : options.centerPath;
    this.paths = paths;
    this.landmarks = new Set(landmarks3d(this.data, paths));
    if (this.local) this.landmarks.add(paths.indexOf(this.local.path));
    this.forcePos = initialPositions3d(paths);
    this.groupIndex = this.nodeAttributes().groupIndex;
    this.pos = this.positionsForLayout(options.layout, this.centerPath);
    this.hi = new Float32Array(this.data.n);
    this.hover = -1;
    this.label.toggleClass('is-shown', false);
    this.initGL();
    this.fit = this.measureFit();
    this.cam.target = [0, 0, 0];
    this.cam.dist = this.shownDist = this.fitDistance();
    this.userMoved = false;
    if (this.graphLayout === 'force') this.startLayout();
    else this.layoutDone = true;
    this.kick();
  }

  positionsForLayout(layout, centerPath) {
    if (this.centerStatus) {
      const status = orbitalCenterStatus3d(this.files, this.data, centerPath);
      const how = status.fallback ? L.center3dNowFallback : centerPath ? '' : L.center3dNowAuto;
      this.centerStatus.setText(layout === 'orbital' ? L.center3dNow(status.path) + how : '');
    }
    if (layout === 'orbital') {
      const center = orbitalCenterIndex3d(this.files, this.data, centerPath);
      this.orbitalCenter = center;
      return orbitalPositions3d(this.data, this.paths, center);
    }
    if (layout === 'globe') return globePositions3d(this.paths, this.groupIndex);
    this.orbitalCenter = -1;
    return this.forcePos ? this.forcePos.slice() : initialPositions3d(this.paths);
  }

  applyGraph3dOptions(options) {
    const oldLayout = this.graphLayout;
    const oldCenter = this.centerPath;
    this.graphLook = options.look;
    this.graphLayout = options.layout;
    this.centerPath = this.local ? this.local.path : options.centerPath;
    const layoutChanged = oldLayout !== this.graphLayout;
    const centerChanged = oldCenter !== this.centerPath && this.graphLayout === 'orbital';
    if (!this.data || !this.data.n) return;
    if (!layoutChanged && !centerChanged) { this.kick(true); return; }
    if (oldLayout === 'force') this.forcePos = this.pos.slice();
    this.stopLayout();
    this.pos = this.positionsForLayout(this.graphLayout, this.centerPath);
    this.clearFound();
    if (this.hover >= 0) this.setHover(-1);
    this.hi.fill(0);
    this.hover = -1;
    this.label.toggleClass('is-shown', false);
    this.layoutDone = this.graphLayout !== 'force';
    this.fit = this.measureFit();
    this.cam.target = [0, 0, 0];
    this.userMoved = false;
    this.cam.dist = this.shownDist = this.fitDistance();
    if (!this.gl || this.gl.isContextLost()) return;
    this.initGL();
    if (this.graphLayout === 'force') this.startLayout();
    this.kick(true);
  }

  // 색은 지금 화면의 2D 그래프와 같은 곳에서 읽는다: 노드·선 기본색은 테마/프리셋이 칠하는 .graph-view.color-*,
  // 그룹 색은 코어 그래프 설정의 colorGroups, 배경과 글로우 filter는 적용 중인 프리셋. 프리셋이 없으면 테마 배경.
  async readStyle() {
    const plugin = this.plugin;
    const palette = await plugin.activePalette();
    const probe = (cls, prop) => {
      const el = document.body.createDiv({ cls });
      const color = parseCssColor(getComputedStyle(el)[prop]);
      el.remove();
      return color;
    };
    const filter = palette ? palette.filter : 'none';
    const backgroundEl = document.body.createDiv();
    backgroundEl.style.backgroundColor = 'var(--background-primary)';
    const themeBg = parseCssColor(getComputedStyle(backgroundEl).backgroundColor).slice(0, 3);
    backgroundEl.remove();
    let bg;
    if (palette) {
      const base = parseCssColor(palette.bg3);
      const mid = overColor(parseCssColor(palette.bg2), base);
      bg = [overColor(parseCssColor(palette.bg1), mid), mid, base.slice(0, 3)];
    } else {
      const el = document.body.createDiv();
      el.style.backgroundColor = 'var(--background-primary)';
      const base = parseCssColor(getComputedStyle(el).backgroundColor).slice(0, 3);
      el.remove();
      bg = [base, base, base];
    }
    const textEl = document.body.createDiv();
    textEl.style.color = 'var(--text-normal)';
    const text = parseCssColor(palette ? palette.text : getComputedStyle(textEl).color).slice(0, 3);
    textEl.remove();
    const core = this.app.internalPlugins && this.app.internalPlugins.plugins && this.app.internalPlugins.plugins.graph;
    const baseOptions = core && core.instance && core.instance.options && Array.isArray(core.instance.options.colorGroups)
      ? core.instance.options : await plugin.readGraphOptions();
    const options = Object.assign({}, baseOptions, plugin.previewGraphOptions);
    const groups = (Array.isArray(options.colorGroups) ? options.colorGroups : [])
      .filter((g) => g && g.color && typeof g.color.rgb === 'number')
      .map((g) => ({
        test: colorGroupTest3d(g.query),
        tags: /^\s*tag:/.test(String(g.query || '')),
        rgb: applyCssFilter([(g.color.rgb >> 16) & 255, (g.color.rgb >> 8) & 255, g.color.rgb & 255].map((v) => v / 255), filter),
      }));
    return {
      bg,
      themeBg,
      light: luminance(themeBg) > 0.5,
      nodeSize: displayRatio3d(options, 'nodeSizeMultiplier'),
      lineSize: displayRatio3d(options, 'lineSizeMultiplier'),
      forces: layoutParams3d(options),
      fade: finiteRange(options.textFadeMultiplier, 0, -3, 3),
      text,
      fill: applyCssFilter(probe('graph-view color-fill', 'color'), filter),
      tagFill: applyCssFilter(probe('graph-view color-fill-tag', 'color'), filter),
      unresolvedFill: applyCssFilter(probe('graph-view color-fill-unresolved', 'color'), filter),
      line: applyCssFilter(probe('graph-view color-line', 'color'), filter),
      groups,
    };
  }

  // 노드 색과 크기. 크기는 2D 그래프처럼 연결 수의 제곱근을 따르고, 그래프 설정의 노드 크기 배율을 곱한다.
  nodeAttributes() {
    const { n, deg } = this.data;
    const groups = Array.isArray(this.style.groups) ? this.style.groups : [];
    const fill = this.style.fill || [1, 1, 1];
    const tagFill = this.style.tagFill || fill;
    const unresolvedFill = this.style.unresolvedFill || fill;
    const tagged = groups.some((g) => g.tags);
    const col = new Float32Array(n * 3);
    const size = new Float32Array(n);
    const groupIndex = new Int32Array(n).fill(-1);
    // 반지름은 화면 픽셀이라 노트가 적으면 넓은 화면에 점만 남아 색이 보이지 않았다. 900개보다 적을수록 키운다.
    const room = Math.max(1, Math.min(1.8, Math.sqrt(900 / n)));
    for (let i = 0; i < n; i++) {
      const file = this.files[i];
      const tags = file.type === 'tag'
        ? [file.path.startsWith('#') ? file.path : `#${file.path}`]
        : tagged && file.file ? (getAllTags(this.app.metadataCache.getFileCache(file.file) || {}) || []) : [];
      const group = groups.findIndex((candidate) => candidate.test(file.path, tags));
      const g = group >= 0 ? groups[group] : null;
      const base = file.type === 'tag' ? tagFill : file.type === 'unresolved' ? unresolvedFill : fill;
      col.set(g ? g.rgb : base, i * 3);
      groupIndex[i] = group;
      // Obsidian 1.14.4 caps its sqrt(weight + 1) radii at 30. Use the same
      // bounded shape at a compact CSS scale, rather than unbounded 3D hubs.
      size[i] = Math.max(2, Math.min(0.75 * Math.sqrt(deg[i] + 1), 7.5)) * room * this.style.nodeSize;
    }
    return { col, size, groupIndex };
  }

  async applyStyle() {
    if (!this.gl || !this.data || !this.data.n) return;
    const previousStyle = this.style || {};
    const previousColors = JSON.stringify([previousStyle.groups, previousStyle.fill, previousStyle.tagFill, previousStyle.unresolvedFill]);
    const revision = this.styleRevision = (this.styleRevision || 0) + 1;
    const style = await this.readStyle();
    if (revision !== this.styleRevision) return;
    this.style = style;
    const colorsChanged = previousColors !== JSON.stringify([this.style.groups, this.style.fill, this.style.tagFill, this.style.unresolvedFill]);
    if (this.disposed || !this.gl) return;
    // 탭을 여는 동안(build가 readStyle을 기다리는 사이) GPU 자원은 아직 없거나 이전 그래프 크기다. 그때 온 변경은
    // initGL이 끝난 뒤 다시 반영한다.
    if (this.glData !== this.data) {
      this.restyleAfterInit = true;
      return;
    }
    const { col, size, groupIndex } = this.nodeAttributes();
    const groupsChanged = !this.groupIndex || groupIndex.some((group, i) => group !== this.groupIndex[i]);
    this.groupIndex = groupIndex;
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf.col);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, col);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf.size);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, size);
    this.size = size;
    this.uploadNodeTexture(this.tex.col, col);
    // 장력이 바뀌면 Obsidian처럼 지금 자리에서 다시 푼다(alpha 0.3). 카메라는 건드리지 않는다: 사용자가 옮긴 카메라는
    // 그 자리에 있고, 옮기지 않았다면 처음 배치 때처럼 거리만 그래프 크기를 따라간다.
    if (this.graphLayout === 'globe' && (groupsChanged || colorsChanged)) {
      if (groupsChanged) this.pos = globePositions3d(this.paths, this.groupIndex);
      if (this.hover >= 0) this.setHover(-1);
      this.initGL();
      this.fit = this.measureFit();
      if (!this.userMoved) {
        this.cam.target = [0, 0, 0];
        this.cam.dist = this.shownDist = this.fitDistance();
      }
    } else if ((!this.graphLayout || this.graphLayout === 'force') && JSON.stringify(this.style.forces) !== JSON.stringify(this.layoutForces)) {
      this.startLayout(Math.max(0.3, this.layoutDone ? 0 : this.layoutAlpha));
    }
    this.kick();
  }

  // 2D 그래프 설정(노드 크기·링크 굵기 슬라이더)이 바뀌면 graph.json이 다시 쓰인다. 끄는 동안 여러 번 오므로 묶어서 한 번 반영한다.
  scheduleStyle() {
    const win = this.contentEl.win;
    win.clearTimeout(this.styleTimer);
    this.styleTimer = win.setTimeout(() => this.applyStyle(), 200);
  }

  // 노드별 값(위치·색)을 굵은 링크용 텍스처에 올린다. 텍스처는 가로 TEX_W_3D칸으로 접은 RGB32F.
  // 꽉 찬 줄과 마지막 줄을 원본 배열에서 바로 올려, 배치가 도는 동안 매번 새 배열을 만들지 않는다.
  uploadNodeTexture(tex, values) {
    const gl = this.gl;
    const n = this.data.n;
    const rows = Math.floor(n / TEX_W_3D);
    const rest = n - rows * TEX_W_3D;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (rows) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TEX_W_3D, rows, gl.RGB, gl.FLOAT, values, 0);
    if (rest) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, rows, rest, 1, gl.RGB, gl.FLOAT, values, rows * TEX_W_3D * 3);
  }

  // 지금 위치(this.pos)에서 배치를 시작한다. 돌던 배치는 끝내므로, 슬라이더를 빨리 끌어도 워커는 늘 하나다.
  startLayout(alpha = 1) {
    if (this.graphLayout && this.graphLayout !== 'force') return;
    this.stopLayout();
    this.layoutDone = false;
    this.layoutAlpha = alpha;
    this.layoutForces = this.style.forces;
    const url = URL.createObjectURL(new Blob([LAYOUT_WORKER_3D], { type: 'text/javascript' }));
    const worker = this.worker = new Worker(url);
    URL.revokeObjectURL(url);
    worker.onmessage = (event) => {
      // 끝낸 워커가 그 전에 보낸 위치가 늦게 도착해도 새 배치를 덮지 않게 한다.
      if (worker !== this.worker) return;
      this.pos = event.data.pos;
      this.forcePos = this.pos;
      this.posDirty = true;
      this.layoutAlpha = event.data.alpha;
      if (event.data.done) {
        this.layoutDone = true;
        this.stopLayout();
      }
      this.kick();
    };
    const pos = this.pos.slice();
    const links = this.data.links.slice();
    const params = Object.assign({}, this.style.forces, { alpha });
    worker.postMessage({ n: this.data.n, links, pos, params }, [pos.buffer, links.buffer]);
  }

  stopLayout() {
    if (this.worker) this.worker.terminate();
    this.worker = null;
  }

  initGL() {
    const gl = this.gl;
    if (!gl || gl.isContextLost() || !this.data) return;
    // 색인이 끝나 다시 만들 때 이전 GPU 자원을 먼저 돌려준다. 문맥 복구 뒤에는 이미 무효라 지워도 무해하다.
    if (this.prog) for (const P of Object.values(this.prog)) gl.deleteProgram(P.p);
    if (this.buf) for (const b of Object.values(this.buf)) gl.deleteBuffer(b);
    if (this.vaoLine) gl.deleteVertexArray(this.vaoLine);
    if (this.vaoNode) gl.deleteVertexArray(this.vaoNode);
    if (this.vaoThick) gl.deleteVertexArray(this.vaoThick);
    if (this.vaoGlobe) gl.deleteVertexArray(this.vaoGlobe);
    if (this.vaoGlobeHi) gl.deleteVertexArray(this.vaoGlobeHi);
    if (this.vaoGlobeGuide) gl.deleteVertexArray(this.vaoGlobeGuide);
    if (this.vaoGlobeThick) gl.deleteVertexArray(this.vaoGlobeThick);
    if (this.vaoGlobeThickHi) gl.deleteVertexArray(this.vaoGlobeThickHi);
    if (this.tex) for (const t of Object.values(this.tex)) gl.deleteTexture(t);
    const compile = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, text);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        gl.attachShader(p, sh);
        gl.deleteShader(sh);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {};
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
        const name = gl.getActiveUniform(p, i).name;
        u[name] = gl.getUniformLocation(p, name);
      }
      return { p, u };
    };
    this.prog = {
      bg: compile(GL3D.bg[0], GL3D.bg[1]),
      line: compile(GL3D.line[0], GL3D.line[1]),
      halo: compile(GL3D.node, GL3D.halo),
      core: compile(GL3D.node, GL3D.core),
      thick: compile(GL3D.thick, GL3D.line[1]),
      globeThick: compile(GL3D.globeThick, GL3D.line[1]),
    };
    const { col, size, groupIndex } = this.nodeAttributes();
    this.groupIndex = groupIndex;
    this.size = size;
    this.globeGeometry = this.graphLayout === 'globe'
      ? globeLineGeometry3d(this.pos, this.data.links, col)
      : null;
    const globeThickPairs = this.globeGeometry ? packGlobeThickPairs3d(this.globeGeometry) : new Float32Array(0);
    this.globeGuides = this.graphLayout === 'globe' ? globeGuideGeometry3d() : null;
    const buf = (target, data, usage) => {
      const b = gl.createBuffer();
      gl.bindBuffer(target, b);
      gl.bufferData(target, data, usage);
      return b;
    };
    this.buf = {
      pos: buf(gl.ARRAY_BUFFER, this.pos, gl.DYNAMIC_DRAW),
      col: buf(gl.ARRAY_BUFFER, col, gl.DYNAMIC_DRAW),
      size: buf(gl.ARRAY_BUFFER, size, gl.STATIC_DRAW),
      hi: buf(gl.ARRAY_BUFFER, this.hi, gl.DYNAMIC_DRAW),
      corner: buf(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW),
      links: buf(gl.ELEMENT_ARRAY_BUFFER, this.data.links, gl.STATIC_DRAW),
      hiLinks: buf(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(0), gl.DYNAMIC_DRAW),
      // 굵은 링크의 인스턴스 속성(끝점 번호 쌍). WebGL은 요소 버퍼를 다른 용도로 묶을 수 없어 따로 둔다.
      linkPairs: buf(gl.ARRAY_BUFFER, this.data.links, gl.STATIC_DRAW),
      hiPairs: buf(gl.ARRAY_BUFFER, new Uint32Array(2), gl.DYNAMIC_DRAW),
      globePos: buf(gl.ARRAY_BUFFER, this.globeGeometry ? this.globeGeometry.positions : new Float32Array(0), gl.STATIC_DRAW),
      globeCol: buf(gl.ARRAY_BUFFER, this.globeGeometry ? this.globeGeometry.colors : new Float32Array(0), gl.STATIC_DRAW),
      globeHiPos: buf(gl.ARRAY_BUFFER, new Float32Array(0), gl.DYNAMIC_DRAW),
      globeHiCol: buf(gl.ARRAY_BUFFER, new Float32Array(0), gl.DYNAMIC_DRAW),
      globeThick: buf(gl.ARRAY_BUFFER, globeThickPairs, gl.STATIC_DRAW),
      globeHiThick: buf(gl.ARRAY_BUFFER, new Float32Array(0), gl.DYNAMIC_DRAW),
      globeGuidePos: buf(gl.ARRAY_BUFFER, this.globeGuides ? this.globeGuides.positions : new Float32Array(0), gl.STATIC_DRAW),
      globeGuideCol: buf(gl.ARRAY_BUFFER, this.globeGuides ? this.globeGuides.colors : new Float32Array(0), gl.STATIC_DRAW),
    };
    this.hiCount = 0;
    this.hiGlobeCount = 0;
    this.hiGlobeThickCount = 0;
    const texture = () => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB32F, TEX_W_3D, Math.ceil(this.data.n / TEX_W_3D), 0, gl.RGB, gl.FLOAT, null);
      return t;
    };
    this.tex = { pos: texture(), col: texture() };
    this.posTexStale = true;
    this.uploadNodeTexture(this.tex.col, col);
    const attr = (loc, b, n, divisor) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(loc, divisor);
    };
    this.vaoLine = gl.createVertexArray();
    gl.bindVertexArray(this.vaoLine);
    attr(0, this.buf.pos, 3, 0);
    attr(1, this.buf.col, 3, 0);
    this.vaoNode = gl.createVertexArray();
    gl.bindVertexArray(this.vaoNode);
    attr(0, this.buf.pos, 3, 1);
    attr(1, this.buf.col, 3, 1);
    attr(2, this.buf.size, 1, 1);
    attr(3, this.buf.hi, 1, 1);
    attr(4, this.buf.corner, 2, 0);
    this.vaoThick = gl.createVertexArray();
    gl.bindVertexArray(this.vaoThick);
    attr(4, this.buf.corner, 2, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf.linkPairs);
    gl.enableVertexAttribArray(5);
    gl.vertexAttribIPointer(5, 2, gl.UNSIGNED_INT, 0, 0);
    gl.vertexAttribDivisor(5, 1);
    this.vaoGlobe = gl.createVertexArray();
    gl.bindVertexArray(this.vaoGlobe);
    attr(0, this.buf.globePos, 3, 0);
    attr(1, this.buf.globeCol, 3, 0);
    this.vaoGlobeHi = gl.createVertexArray();
    gl.bindVertexArray(this.vaoGlobeHi);
    attr(0, this.buf.globeHiPos, 3, 0);
    attr(1, this.buf.globeHiCol, 3, 0);
    this.vaoGlobeGuide = gl.createVertexArray();
    gl.bindVertexArray(this.vaoGlobeGuide);
    attr(0, this.buf.globeGuidePos, 3, 0);
    attr(1, this.buf.globeGuideCol, 3, 0);
    const thickVao = (vao, buffer) => {
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf.corner);
      gl.enableVertexAttribArray(4);
      gl.vertexAttribPointer(4, 2, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(4, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (const [location, offset] of [[5, 0], [6, 12], [7, 24], [8, 36]]) {
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 48, offset);
        gl.vertexAttribDivisor(location, 1);
      }
    };
    this.vaoGlobeThick = gl.createVertexArray();
    thickVao(this.vaoGlobeThick, this.buf.globeThick);
    this.vaoGlobeThickHi = gl.createVertexArray();
    thickVao(this.vaoGlobeThickHi, this.buf.globeHiThick);
    gl.bindVertexArray(null);
    this.glData = this.data;
    if (this.restyleAfterInit) {
      this.restyleAfterInit = false;
      this.applyStyle();
    }
  }

  bindInput() {
    const c = this.canvas;
    this.registerDomEvent(c, 'pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      this.mouse = [e.offsetX, e.offsetY];
      this.drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, far: 0, pan: e.button === 2 || e.shiftKey, button: e.button };
      this.touch();
    });
    this.registerDomEvent(c, 'pointermove', (e) => {
      const d = this.drag;
      if (d) {
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        d.x = e.clientX; d.y = e.clientY;
        // 누른 점에서 가장 멀리 간 거리(직선)로 클릭과 드래그를 가른다. 갔다가 돌아온 드래그는 클릭이 아니다.
        d.far = Math.max(d.far, Math.hypot(e.clientX - d.sx, e.clientY - d.sy));
        // 클릭(노트 열기)은 카메라를 옮긴 것이 아니다. 클릭 문턱을 넘어 끌었을 때부터 옮긴 것으로 친다.
        if (d.far >= 5) this.userMoved = true;
        if (d.pan) this.panBy(dx, dy);
        else {
          this.cam.theta -= dx * 0.006;
          this.cam.phi = Math.max(-1.45, Math.min(1.45, this.cam.phi + dy * 0.006));
        }
        this.touch();
      }
      this.mouse = [e.offsetX, e.offsetY];
      this.kick(true);
    });
    // 손을 뗀 것(pointerup)만 클릭이 될 수 있다. 시스템이 끊은 포인터(pointercancel, 캡처를 잃음)는 드래그만 끝낸다.
    // 그러지 않으면 drag가 남아 자동 회전이 영영 멈추고, 버튼을 놓은 뒤에도 마우스를 따라 돌았다.
    const endDrag = (e, click) => {
      const d = this.drag;
      if (!d) return;
      this.drag = null;
      if (c.hasPointerCapture(e.pointerId)) c.releasePointerCapture(e.pointerId);
      if (click && d.far < 5 && d.button === 0) {
        // 터치 탭에는 앞선 pointermove가 없어 호버가 없다. 뗀 자리에서 바로 골라 연다.
        this.mouse = [e.offsetX, e.offsetY];
        this.pick();
        // 찾은 노트는 커서가 없어도 강조돼 있다. 빈 곳을 누르면 열지 않고 강조만 푼다.
        if (this.hover >= 0 && this.hit !== false) this.openNode(this.hover, e);
        else this.clearFound();
      }
      this.kick(true);
    };
    this.registerDomEvent(c, 'pointerup', (e) => endDrag(e, true));
    this.registerDomEvent(c, 'pointercancel', (e) => endDrag(e, false));
    this.registerDomEvent(c, 'lostpointercapture', (e) => endDrag(e, false));
    this.registerDomEvent(c, 'pointerleave', () => {
      if (this.drag) return;
      this.mouse = null;
      this.setHover(this.found);
      this.kick(true);
    });
    // 트랙패드 핀치는 Chromium에서 ctrlKey가 붙은 wheel로 온다. 두 손가락 스크롤(작은 deltaY)도 확대로 쓴다.
    this.registerDomEvent(c, 'wheel', (e) => {
      // 노트가 없으면(안내만 보일 때) 맞출 반지름도 없다.
      if (!this.fit) return;
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      const dist = this.cam.dist * Math.exp(dy * (e.ctrlKey ? 0.01 : 0.0015));
      this.cam.dist = Math.max(this.fit.r * 0.05, Math.min(this.fit.r * 12, dist));
      this.userMoved = true;
      this.touch();
      this.kick(true);
    }, { passive: false });
    this.registerDomEvent(c, 'contextmenu', (e) => e.preventDefault());
  }

  // 입력이 있으면 회전을 멈추고, IDLE_3D_MS 동안 조용하면 다시 천천히 돌린다.
  touch() {
    const win = this.contentEl.win;
    this.lastInput = win.performance.now();
    win.clearTimeout(this.resumeTimer);
    this.resumeTimer = win.setTimeout(() => this.kick(), IDLE_3D_MS + 50);
  }

  rotationSpeed(t) {
    const base = this.plugin.rotate3d ? this.plugin.rotate3dSpeed : 0;
    if (this.drag || !base) return 0;
    if (!this.lastInput) return base;
    const k = Math.max(0, Math.min(1, (t - this.lastInput - IDLE_3D_MS) / EASE_3D_MS));
    return base * k * k * (3 - 2 * k);
  }

  syncRotationControl() {
    if (!this.rotationButton) return;
    this.rotationButton.textContent = this.plugin.rotate3d ? L.stopRotate3d : L.startRotate3d;
    this.rotationButton.ariaPressed = String(!!this.plugin.rotate3d);
  }

  toggleRotation() {
    return this.plugin.setRotate3d(!this.plugin.rotate3d);
  }

  // 자동 회전을 다시 켜면 멈춰 있던 그래프가 툭 출발하지 않게, 입력이 끝난 뒤처럼 천천히 속도를 올린다.
  resumeRotation() {
    this.syncRotationControl();
    if (this.plugin.rotate3d && !this.drag) this.lastInput = this.contentEl.win.performance.now() - IDLE_3D_MS;
    this.kick();
  }

  panBy(dx, dy) {
    const v = this.viewMatrix;
    if (!v) return;
    this.follow = false;
    const k = this.shownDist * Math.tan(this.cam.fov / 2) * 2 / Math.max(1, this.canvas.clientHeight);
    // view 행렬의 첫째·둘째 행 = 카메라의 오른쪽·위 방향
    for (let i = 0; i < 3; i++) this.cam.target[i] += (-dx * v[i * 4] + dy * v[i * 4 + 1]) * k;
  }

  openNode(i, evt) {
    const file = this.files[i];
    const ws = this.app.workspace;
    const mod = Keymap.isModEvent(evt);
    if (file.type === 'tag') {
      const search = this.app.internalPlugins && this.app.internalPlugins.getEnabledPluginById
        && this.app.internalPlugins.getEnabledPluginById('global-search');
      if (search) search.openGlobalSearch(`tag:${file.path}`);
      return;
    }
    // 3D는 열 때의 그래프라, 그 뒤에 지운 노트의 점도 남아 있다. 열면 보고 있던 노트 탭이 빈 탭이 됐다.
    if (file.file && this.app.vault.getAbstractFileByPath(file.file.path) !== file.file) {
      new Notice(L.deleted3d(file.basename));
      return;
    }
    if (!file.file || file.type === 'attachment') {
      ws.openLinkText(file.path, '', mod);
      return;
    }
    // 3D 탭은 다시 배치하는 데 몇 초가 들어서, 2D 그래프와 달리 자기 탭을 노트로 바꾸지 않는다.
    // 고정한 탭은 건드리지 않고, 3D 옆에 보이는 노트 탭을 먼저 쓴다. 3D 뒤에 가려진 탭이면 앞으로 꺼낸다(active).
    if (mod) {
      ws.getLeaf(mod).openFile(file.file);
      return;
    }
    const notes = ws.getLeavesOfType('markdown').filter((l) => l.getRoot() === ws.rootSplit && !l.getViewState().pinned);
    const leaf = notes.find((l) => l.view.containerEl.isShown()) || notes[0] || ws.getLeaf('tab');
    leaf.openFile(file.file, { active: true });
  }

  setHover(i) {
    if (i === this.hover) return;
    this.hover = i;
    const { start, adj, adjLink, links } = this.data;
    this.hi.fill(0);
    const hiLinks = [];
    const hiEdges = [];
    if (i >= 0) {
      this.hi[i] = 1;
      for (let p = start[i]; p < start[i + 1]; p++) {
        this.hi[adj[p]] = 1;
        const e = adjLink[p];
        hiLinks.push(links[e * 2], links[e * 2 + 1]);
        hiEdges.push(e);
      }
      this.label.setText(this.files[i].basename || this.files[i].path);
    }
    this.label.toggleClass('is-shown', i >= 0);
    const gl = this.gl;
    if (!gl || gl.isContextLost()) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf.hi);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.hi);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buf.hiLinks);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(hiLinks), gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf.hiPairs);
    gl.bufferData(gl.ARRAY_BUFFER, new Uint32Array(hiLinks), gl.DYNAMIC_DRAW);
    this.hiCount = hiLinks.length;
    if (this.graphLayout === 'globe' && this.globeGeometry) {
      const vertexCount = hiEdges.reduce((sum, edge) => sum + this.globeGeometry.edgeOffsets[edge + 1] - this.globeGeometry.edgeOffsets[edge], 0);
      const positions = new Float32Array(vertexCount * 3), colors = new Float32Array(vertexCount * 3);
      let offset = 0;
      for (const edge of hiEdges) {
        const from = this.globeGeometry.edgeOffsets[edge] * 3;
        const to = this.globeGeometry.edgeOffsets[edge + 1] * 3;
        positions.set(this.globeGeometry.positions.subarray(from, to), offset);
        colors.set(this.globeGeometry.colors.subarray(from, to), offset);
        offset += to - from;
      }
      const hiPos = positions, hiCol = colors;
      const hiThick = packGlobeThickPairs3d(this.globeGeometry, hiEdges);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf.globeHiPos);
      gl.bufferData(gl.ARRAY_BUFFER, hiPos, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf.globeHiCol);
      gl.bufferData(gl.ARRAY_BUFFER, hiCol, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf.globeHiThick);
      gl.bufferData(gl.ARRAY_BUFFER, hiThick, gl.DYNAMIC_DRAW);
      this.hiGlobeCount = hiPos.length / 3;
      this.hiGlobeThickCount = hiThick.length / 12;
    }
  }

  // 마우스 아래 노드를 CPU에서 투영해 고른다(5,000개에 0.1ms 안팎). 반경에 대한 거리 비율이 가장 작은 노드라,
  // 허브 바로 앞을 지나는 작은 노드보다 커서가 중심에 더 가까운 허브가 잡힌다.
  pick() {
    // 다시 만드는 동안에는 데이터와 GPU 버퍼의 크기가 다르다.
    if (this.glData !== this.data) return;
    if (!this.mouse || !this.mvp) {
      this.hit = false;
      this.setHover(this.found);
      return;
    }
    const M = this.mvp, P = this.pos, c = this.canvas;
    const dpr = c.width / Math.max(1, c.clientWidth);
    const mx = this.mouse[0] * dpr, my = this.mouse[1] * dpr;
    const minR = 6 * dpr;
    const nodeScale = this.nodeProjectionScale();
    let best = -1, bestScore = 1;
    for (let i = 0; i < this.data.n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      const w = M[3] * x + M[7] * y + M[11] * z + M[15];
      if (w <= 0) continue;
      const sx = ((M[0] * x + M[4] * y + M[8] * z + M[12]) / w * 0.5 + 0.5) * c.width;
      const sy = (0.5 - (M[1] * x + M[5] * y + M[9] * z + M[13]) / w * 0.5) * c.height;
      const r = Math.max(this.size[i] * nodeScale / w, minR);
      const score = Math.hypot(sx - mx, sy - my) / r;
      if (score <= bestScore) { best = i; bestScore = score; }
    }
    this.hit = best >= 0;
    this.setHover(this.hit ? best : this.found);
  }

  placeLabel() {
    if (this.hover < 0 || !this.mvp || this.glData !== this.data) return;
    const dpr = this.canvas.width / Math.max(1, this.canvas.clientWidth);
    const s = this.project(this.hover);
    this.label.style.transform = `translate(${s[0] / dpr + 12}px, ${s[1] / dpr - 26}px)`;
  }

  // 찾은 노트로 카메라를 옮기고, 놓아줄 때까지 그 노트를 화면 가운데에 둔다.
  focusNode(i) {
    this.found = i;
    this.follow = true;
    this.userMoved = true;
    this.cam.dist = Math.min(this.cam.dist, this.fitDistance() * 0.4);
    this.setHover(i);
    this.syncBar();
    this.touch();
    this.kick(true);
  }

  clearFound() {
    if (this.found < 0) return;
    this.found = -1;
    this.follow = false;
    this.syncBar();
  }

  // 노트의 이름이나 폴더가 바뀌면 따라간다. 옛 경로로는 그 노트의 주변을 찾을 수 없다.
  renamed(file, oldPath) {
    const i = (this.files || []).findIndex((item) => item.path === oldPath);
    if (i < 0) return;
    const name = file.extension && file.extension !== 'md' ? file.name : file.basename;
    Object.assign(this.files[i], { path: file.path, basename: name });
    if (this.paths) this.paths[i] = file.path;
    const local = !!this.local && this.local.path === oldPath;
    if (local) this.local.path = this.centerPath = file.path;
    if (local || i === this.found) this.syncBar();
    this.nameWidths = null;
    this.kick(true);
  }

  async showAround(path, depth) {
    this.local = path ? { path, depth } : null;
    await this.build();
  }

  // 도구 모음 왼쪽: 찾은 노트가 있으면 그 노트로 할 일을, 주변만 보는 중이면 단계와 돌아가기를 보여 준다.
  syncBar() {
    if (!this.bar) return;
    const bar = this.bar;
    bar.empty();
    const file = this.found >= 0 ? this.files[this.found] : null;
    if (file) {
      bar.createSpan({ cls: 'gs3d-bar-name', text: file.basename });
      if (file.type === 'file' && !(this.local && this.local.path === file.path)) {
        bar.createEl('button', { cls: 'gs3d-around', text: L.around3d, attr: { type: 'button' } })
          .onclick = () => this.showAround(file.path, this.local ? this.local.depth : 1);
      }
      bar.createEl('button', { cls: 'gs3d-clear', text: L.clear3d, attr: { type: 'button' } })
        .onclick = () => { this.clearFound(); this.kick(true); };
      return;
    }
    if (!this.local) return;
    const center = this.files.find((item) => item.path === this.local.path);
    bar.createSpan({ cls: 'gs3d-bar-name', text: L.local3dNow(center ? center.basename : this.local.path) });
    const depth = bar.createEl('select', { cls: 'dropdown gs3d-depth', attr: { 'aria-label': L.local3dDepth } });
    for (const n of [1, 2, 3]) depth.createEl('option', { value: String(n), text: L.local3dDepthItem(n) });
    depth.value = String(this.local.depth);
    depth.onchange = async () => {
      await this.showAround(this.local.path, Number(depth.value));
      const again = this.bar && this.bar.querySelector('.gs3d-depth');
      if (again) again.focus();
    };
    bar.createEl('button', { cls: 'gs3d-all', text: L.local3dAll, attr: { type: 'button' } }).onclick = () => this.showAround('');
  }

  nameWidth(ctx, i) {
    if (this.nameWidths !== this.files) { this.nameWidths = this.files; this.widthOf = new Map(); this.textOf = new Map(); }
    if (!this.widthOf.has(i)) {
      const chars = Array.from(this.files[i].basename || this.files[i].path);
      const text = chars.length > 32 ? `${chars.slice(0, 31).join('')}…` : chars.join('');
      ctx.font = `600 100px ${this.nameFont}`;
      this.textOf.set(i, text);
      this.widthOf.set(i, ctx.measureText(text).width / 100);
    }
    return this.widthOf.get(i);
  }

  // 노트 이름. 가까이 있거나 연결이 많은 노트부터 보이고, 확대하면 나머지도 나타난다. ctx는 화면 위에 겹친 캔버스이거나
  // 저장할 이미지다. 이미지(still)에서는 서서히 나타나는 효과 없이 바로 그린다. 아직 바뀌는 중인 이름이 있으면 true.
  drawNames(ctx, width, height, dpr, dt, still) {
    if (!this.mvp || this.glData !== this.data) return false;
    if (!this.nameFont) this.nameFont = this.plugin.exportFont();
    const M = this.mvp, P = this.pos, st = this.style;
    const nodeScale = this.nodeProjectionScale();
    const fit = still ? Math.max(this.fitDistance(), this.shownDist) : this.fitDistance();
    const globe = this.graphLayout === 'globe';
    const hovering = this.hover >= 0;
    const boxes = [], hubs = [];
    const at = new Map();
    const names = still ? new Map() : this.names;
    for (let i = 0; i < this.data.n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      const w = M[3] * x + M[7] * y + M[11] * z + M[15];
      if (w <= 0) continue;
      const radius = this.size[i] * nodeScale / w;
      const hub = this.landmarks.has(i);
      // 외딴 노트는 앞쪽에 떠 있기 쉬워, 그대로 두면 중심 노트보다 먼저 이름이 나온다.
      const seen = Math.max(radius / dpr / (st.nodeSize || 1) * (this.data.deg[i] < 2 ? 0.75 : 1), hub || this.data.n <= ALL_NAMES_3D || (hovering && this.hi[i]) ? 3.7 * fit / w : 0);
      let alpha = nameAlpha3d(seen, st.fade || 0) * (hub ? 1 : 0.75);
      // 강조 중에는 이어진 노트의 이름만 남긴다. 커서 옆 이름표가 있는 노트는 화면에서 다시 쓰지 않는다.
      if (hovering) alpha = this.hi[i] && (still || i !== this.hover) ? Math.max(alpha, 0.85) : 0;
      if (globe && x * (this.eye[0] - x) + y * (this.eye[1] - y) + z * (this.eye[2] - z) < 0) alpha = 0;
      const was = names.get(i) || 0;
      if (alpha < 0.2 && !was) continue;
      const sx = ((M[0] * x + M[4] * y + M[8] * z + M[12]) / w * 0.5 + 0.5) * width;
      const sy = (0.5 - (M[1] * x + M[5] * y + M[9] * z + M[13]) / w * 0.5) * height;
      if (sx < 0 || sx > width || sy < 0 || sy > height) { names.delete(i); continue; }
      const size = Math.round(Math.max(11, Math.min(hub ? 17 : 12, 9 + radius / dpr)) * 2) / 2 * dpr;
      const half = this.nameWidth(ctx, i) * size / 2 + size * 0.35;
      const top = sy + Math.max(radius, 2 * dpr) + size * 0.3;
      if (hub) hubs.push({ x: sx, y: sy, radius });
      const cx = half * 2 < width ? Math.max(half, Math.min(width - half, sx)) : sx;
      const box = { i, hub, x: cx, top, bottom: top + size * 1.25, left: cx - half, right: cx + half, size, alpha,
        score: seen * (hub ? 3 : 1) * (hovering && i === this.hover ? 100 : 1) * (was > 0.2 ? 1.3 : 1) };
      at.set(i, box);
      if (alpha >= 0.2 && box.bottom < height) boxes.push(box);
    }
    if (hovering && !still) {
      const [x, y] = this.project(this.hover);
      const label = (this.nameWidth(ctx, this.hover) * 14 + 28) * dpr;
      boxes.push({ i: -1, hub: true, alpha: 0, score: Infinity, left: x, right: x + label, top: y - 28 * dpr, bottom: y });
    }
    const placed = new Map(placeNames3d(boxes, NAMES_3D, hubs).map((box) => [box.i, box.alpha]));
    let moving = false;
    const step = still ? 1 : 1 - Math.exp(-Math.max(dt, 1 / 120) * 9);
    for (const i of new Set([...names.keys(), ...placed.keys()])) {
      const goal = placed.get(i) || 0;
      const was = names.get(i) || 0;
      const now = Math.abs(goal - was) < 0.02 ? goal : was + (goal - was) * step;
      if (now !== goal) moving = true;
      if (now && at.has(i)) names.set(i, now);
      else names.delete(i);
    }
    const deepSpace = this.graphLook === 'deep-space';
    const css = (rgb) => `rgb(${rgb.map((v) => Math.round(v * 255)).join(',')})`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = deepSpace ? 'rgb(8,10,24)' : css(st.bg[1]);
    ctx.fillStyle = deepSpace ? 'rgb(226,232,255)' : css(st.text);
    for (const [i, alpha] of names) {
      const box = at.get(i);
      ctx.font = `${box.hub ? 600 : 500} ${box.size}px ${this.nameFont}`;
      ctx.lineWidth = box.size * 0.28;
      ctx.globalAlpha = alpha * 0.8;
      ctx.strokeText(this.textOf.get(i), box.x, box.top);
      ctx.globalAlpha = alpha;
      ctx.fillText(this.textOf.get(i), box.x, box.top);
    }
    ctx.globalAlpha = 1;
    return moving;
  }

  paintNames(dt) {
    const c = this.nameCanvas;
    if (!c) return false;
    const { width, height } = this.canvas;
    if (c.width !== width || c.height !== height) { c.width = width; c.height = height; }
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, width, height);
    if (!this.plugin.names3d) { this.names.clear(); return false; }
    return this.drawNames(ctx, width, height, width / Math.max(1, this.canvas.clientWidth), dt, false);
  }

  canExport() {
    return !!(this.gl && !this.gl.isContextLost() && this.prog && this.data && this.data.n && this.glData === this.data);
  }

  // 지금 카메라로 이미지 한 장을 그린다. GL 버퍼는 같은 태스크 안에서만 읽히므로 도중에 기다리지 않는다.
  // 비율을 바꾸면 양옆이 잘리지 않게 카메라를 뒤로 물리되, 그래프 전체가 들어오면 더 물리지 않는다.
  capture(requestedScale, options, hasCaption) {
    if (this.posDirty) this.draw();
    const c = this.canvas, gl = this.gl;
    const dpr = this.contentEl.win.devicePixelRatio || 1;
    const layout = exportLayout(c.clientWidth || Math.round(c.width / dpr), c.clientHeight || Math.round(c.height / dpr),
      Object.assign({}, options, { fit: true }), hasCaption);
    const before = { width: c.width, height: c.height, shown: this.shownDist, target: this.cam.target };
    const aspect = (c.clientWidth || c.width) / (c.clientHeight || c.height);
    if (this.hover !== this.found) this.setHover(this.found);
    // 비율을 고르거나 전체를 맞춘 이미지는 휴대폰에서 볼 그림이라, 넓은 화면에서 저장해도 노드와 이름이 작아지지 않게
    // 너비 720짜리 화면으로 치고 그린다.
    const zoom = options.fit || options.aspect !== 'original' ? Math.max(1, layout.canvasW / 720) : 1;
    this.shot = { clientWidth: layout.canvasW / zoom, clientHeight: layout.canvasH / zoom, scale: zoom };
    try {
      if (options.fit) {
        const tan = Math.tan(this.cam.fov / 2);
        const whole = fitCamera3d(this.pos, this.cam.theta, this.cam.phi, tan * layout.canvasW / layout.canvasH, tan, layout.band / layout.canvasH);
        this.cam.target = whole.target;
        this.shownDist = whole.dist;
      } else {
        const wide = Math.max(1, aspect * layout.canvasH / layout.canvasW);
        this.shownDist = Math.min(before.shown * wide, Math.max(before.shown, this.fitDistance()));
      }
      let k = exportScaleLimit(gl.getParameter(gl.MAX_TEXTURE_SIZE), layout.canvasW * dpr, layout.canvasH * dpr, requestedScale);
      for (; ; k--) {
        c.width = Math.round(layout.canvasW * dpr * k);
        c.height = Math.round(layout.canvasH * dpr * k);
        if (k <= 1 || (gl.drawingBufferWidth >= c.width && gl.drawingBufferHeight >= c.height)) break;
      }
      this.shot.scale = k * zoom;
      this.draw();
      if (gl.isContextLost()) throw new Error('WebGL context lost while drawing the image');
      const canvas = document.createElement('canvas');
      canvas.width = c.width;
      canvas.height = c.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(c, 0, 0);
      const band = layout.band * dpr * k;
      if (this.plugin.names3d) this.drawNames(ctx, canvas.width, canvas.height, dpr * k * zoom, 0, true);
      return { canvas, ctx, band, scale: k };
    } finally {
      this.shot = null;
      this.shownDist = before.shown;
      this.cam.target = before.target;
      c.width = before.width;
      c.height = before.height;
      if (!gl.isContextLost()) this.draw();
      this.kick(true);
    }
  }

  project(i) {
    const M = this.mvp, P = this.pos;
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    const w = M[3] * x + M[7] * y + M[11] * z + M[15];
    return [((M[0] * x + M[4] * y + M[8] * z + M[12]) / w * 0.5 + 0.5) * this.canvas.width,
      (0.5 - (M[1] * x + M[5] * y + M[9] * z + M[13]) / w * 0.5) * this.canvas.height];
  }

  measureFit() {
    const n = this.data.n;
    const d = new Float32Array(n);
    for (let i = 0; i < n; i++) d[i] = Math.hypot(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]);
    d.sort();
    // Orbital의 바깥 hop 층도 놓치지 않게 모두 맞춘다. Force의 외딴 섬은 기존처럼 92% 지점에 맞춘다.
    const fitRadius = this.graphLayout === 'orbital' ? d[n - 1] : d[Math.floor(n * 0.92)];
    return { r: Math.max(fitRadius || 0, FIT_MIN_3D), max: Math.max(d[n - 1] || 0, FIT_MIN_3D) };
  }

  fitDistance() {
    const c = this.shot || this.canvas;
    const aspect = c && c.clientHeight ? c.clientWidth / c.clientHeight : 1;
    const half = Math.min(this.cam.fov / 2, Math.atan(Math.tan(this.cam.fov / 2) * aspect));
    return this.fit.r / Math.sin(half) * 1.02;
  }

  nodeProjectionScale() {
    // At the fitted camera, radii are CSS pixels rather than layout-world units.
    // Depth and user zoom still change apparent size, but changing layouts does not.
    const dpr = this.canvas.width / Math.max(1, (this.shot || this.canvas).clientWidth);
    return this.fitDistance() * dpr * 0.72;
  }

  // input=true: 입력에 대한 응답이라 프레임 상한 없이 바로 그린다.
  kick(input) {
    if (input) this.inputPending = true;
    if (!this.raf && this.gl && this.prog && !this.disposed) this.raf = this.contentEl.win.requestAnimationFrame((t) => this.frame(t));
  }

  stopLoop() {
    if (this.raf) this.contentEl.win.cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  frame(t) {
    this.raf = 0;
    const c = this.canvas;
    const gl = this.gl;
    if (!c || !gl || gl.isContextLost() || this.contentEl.doc.hidden || c.clientWidth === 0) return;
    const gap = this.lastFrame ? t - this.lastFrame : 0;
    if (gap > 0 && gap < 50) this.frameGap = this.frameGap ? this.frameGap * 0.9 + gap * 0.1 : gap;
    this.lastFrame = t;
    // 드래그 중이거나 입력 직후에는 화면 주사율대로 그린다. 회전·배치만 진행 중이면 FPS_3D 박자에 맞춰 건너뛴다:
    // 120Hz 화면에서는 한 번 걸러 한 번 그리고, 144Hz처럼 나누어떨어지지 않는 화면에서도 평균이 FPS_3D를 넘지 않는다.
    const interactive = this.inputPending || !!this.drag || t - (this.lastInput || -Infinity) < 300;
    const period = 1000 / FPS_3D;
    if (!interactive && this.nextDraw && t < this.nextDraw - (this.frameGap || 0) / 2) {
      this.kick();
      return;
    }
    this.nextDraw = !interactive && this.nextDraw && t - this.nextDraw < period ? this.nextDraw + period : t + period;
    const dt = this.lastDraw ? Math.min(0.1, (t - this.lastDraw) / 1000) : 0;
    this.lastDraw = t;
    this.inputPending = false;
    const dpr = this.contentEl.win.devicePixelRatio || 1;
    const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const speed = this.rotationSpeed(t);
    this.cam.theta += dt * speed;
    // 휠 한 칸에 툭 튀지 않게 확대는 목표 거리로 미끄러지듯 따라간다.
    this.shownDist += (this.cam.dist - this.shownDist) * (1 - Math.exp(-dt * 14));
    const zooming = Math.abs(this.cam.dist - this.shownDist) > this.cam.dist * 1e-3;
    let following = false;
    if (this.follow && this.found >= 0) {
      const still = this.contentEl.win.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const ease = still ? 1 : 1 - Math.exp(-dt * 7);
      let gapTo = 0;
      const target = this.cam.target.slice();
      for (let k = 0; k < 3; k++) {
        const d = this.pos[this.found * 3 + k] - target[k];
        target[k] += d * ease;
        gapTo = Math.max(gapTo, Math.abs(d));
      }
      this.cam.target = target;
      following = gapTo > this.fit.r * 1e-3;
    }
    this.draw();
    // 드래그 중에는 화면이 커서 밑에서 돌아가므로 다시 고르지 않는다. 고르면 강조가 노드마다 바뀌며 깜박인다.
    if (!this.drag) this.pick();
    this.placeLabel();
    const fading = this.paintNames(dt);
    if (speed > 0 || !this.layoutDone || zooming || interactive || following || fading) this.kick();
    else {
      this.lastDraw = 0;
      this.nextDraw = 0;
    }
  }

  draw() {
    const gl = this.gl;
    const c = this.canvas;
    const n = this.data.n;
    const m = this.data.links.length / 2;
    const st = this.style;
    if (this.posDirty) {
      this.posDirty = false;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf.pos);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pos);
      this.posTexStale = true;
      // 카메라를 사용자가 옮겼거나 장력이 바뀐 뒤에도, 안개와 확대 한계는 그래프 크기를 따라간다.
      this.fit = this.measureFit();
      if (!this.userMoved) this.cam.dist = this.shownDist = this.fitDistance();
    }
    const cam = this.cam;
    const dist = this.shownDist;
    const eye = [
      cam.target[0] + dist * Math.cos(cam.phi) * Math.sin(cam.theta),
      cam.target[1] + dist * Math.sin(cam.phi),
      cam.target[2] + dist * Math.cos(cam.phi) * Math.cos(cam.theta),
    ];
    this.eye = eye;
    const near = Math.max(0.5, dist - this.fit.max * 1.5) * 0.05;
    this.viewMatrix = lookAt3d(eye, cam.target);
    this.mvp = mat4Mul3d(perspective3d(cam.fov, c.width / c.height, near, dist + this.fit.max * 3), this.viewMatrix);
    this.pxScale = c.height / (2 * Math.tan(cam.fov / 2));
    const fog = [dist - this.fit.r * 0.8, dist + this.fit.r];
    const hovering = this.hover >= 0 ? 1 : 0;
    const deepSpace = this.graphLook === 'deep-space' ? 1 : 0;
    const globe = this.graphLayout === 'globe' ? 1 : 0;
    const light = st.light && !deepSpace ? 1 : 0;

    gl.viewport(0, 0, c.width, c.height);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    let P = this.prog.bg;
    gl.useProgram(P.p);
    // Match the background used by the live 2D graph (active preset when present, theme otherwise).
    const background = st.bg;
    gl.uniform3fv(P.u.uC1, background[0]);
    gl.uniform3fv(P.u.uC2, background[1]);
    gl.uniform3fv(P.u.uC3, background[2]);
    gl.uniform2f(P.u.uRes, c.width, c.height);
    gl.uniform1f(P.u.uDeepSpace, deepSpace);
    gl.uniform1f(P.u.uCell, 72 * (this.shot ? this.shot.scale : 1));
    gl.uniform1f(P.u.uDither, this.shot ? 0 : 1); // 잡티가 있으면 PNG가 몇 배로 커진다
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 선: 어두운 배경에서는 빛처럼 더하고, 밝은 배경에서는 옅게 덮는다.
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, light ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
    let lines = lineMode3d(st.lineSize);
    // GL의 가는 선은 늘 1픽셀이라, 배율을 올린 이미지에서는 굵은 선 경로로 같은 굵기를 만든다.
    if (this.shot && this.shot.scale > 1) lines = { thick: true, alpha: lines.alpha, width: lines.width * this.shot.scale };
    const baseAlpha = (light ? 0.35 : 0.22) * lines.alpha;
    P = globe ? (lines.thick ? this.prog.globeThick : this.prog.line) : lines.thick ? this.prog.thick : this.prog.line;
    const lineUniforms = (program, alpha) => {
      gl.useProgram(program.p);
      gl.uniformMatrix4fv(program.u.uMvp, false, this.mvp);
      gl.uniform2fv(program.u.uFog, fog);
      gl.uniform3fv(program.u.uLine, st.line);
      gl.uniform3fv(program.u.uEye, eye);
      gl.uniform3fv(program.u.uCenter, cam.target);
      gl.uniform1f(program.u.uGlobe, globe);
      gl.uniform1f(program.u.uLight, light);
      gl.uniform1f(program.u.uAlpha, alpha);
    };
    lineUniforms(P, baseAlpha * (hovering ? 0.3 : 1));
    if (globe) {
      const guideAlpha = baseAlpha * 0.24;
      lineUniforms(this.prog.line, guideAlpha);
      gl.bindVertexArray(this.vaoGlobeGuide);
      gl.drawArrays(gl.LINES, 0, this.globeGuides ? this.globeGuides.positions.length / 3 : 0);
      lineUniforms(P, baseAlpha * (hovering ? 0.3 : 1));
      if (lines.thick) {
        gl.uniform2f(P.u.uView, c.width, c.height);
        gl.uniform1f(P.u.uWidth, lines.width);
        gl.bindVertexArray(this.vaoGlobeThick);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.globeGeometry ? this.globeGeometry.positions.length / 6 : 0);
        if (hovering && this.hiGlobeThickCount) {
          gl.uniform1f(P.u.uAlpha, 0.9);
          gl.bindVertexArray(this.vaoGlobeThickHi);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.hiGlobeThickCount);
        }
      } else {
        gl.bindVertexArray(this.vaoGlobe);
        gl.drawArrays(gl.LINES, 0, this.globeGeometry ? this.globeGeometry.positions.length / 3 : 0);
        if (hovering && this.hiGlobeCount) {
          gl.uniform1f(P.u.uAlpha, 0.9);
          gl.bindVertexArray(this.vaoGlobeHi);
          gl.drawArrays(gl.LINES, 0, this.hiGlobeCount);
        }
      }
    } else if (lines.thick) {
      // 위치 텍스처는 굵은 선에만 쓰므로, 기본 굵기에서는 배치가 도는 동안에도 올리지 않는다.
      if (this.posTexStale) {
        this.posTexStale = false;
        this.uploadNodeTexture(this.tex.pos, this.pos);
      }
      gl.uniform2f(P.u.uView, c.width, c.height);
      gl.uniform1f(P.u.uWidth, lines.width);
      gl.uniform1i(P.u.uTexW, TEX_W_3D);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex.pos);
      gl.uniform1i(P.u.uPosTex, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.tex.col);
      gl.uniform1i(P.u.uColTex, 1);
      gl.bindVertexArray(this.vaoThick);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf.linkPairs);
      gl.vertexAttribIPointer(5, 2, gl.UNSIGNED_INT, 0, 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m);
      if (hovering && this.hiCount) {
        gl.uniform1f(P.u.uAlpha, 0.9);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buf.hiPairs);
        gl.vertexAttribIPointer(5, 2, gl.UNSIGNED_INT, 0, 0);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.hiCount / 2);
      }
    } else {
      gl.bindVertexArray(this.vaoLine);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buf.links);
      gl.drawElements(gl.LINES, m * 2, gl.UNSIGNED_INT, 0);
      if (hovering && this.hiCount) {
        gl.uniform1f(P.u.uAlpha, 0.9);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buf.hiLinks);
        gl.drawElements(gl.LINES, this.hiCount, gl.UNSIGNED_INT, 0);
      }
    }

    gl.bindVertexArray(this.vaoNode);
    const dpr = c.width / Math.max(1, (this.shot || c).clientWidth);
    for (const name of ['halo', 'core']) {
      P = this.prog[name];
      gl.useProgram(P.p);
      gl.uniformMatrix4fv(P.u.uMvp, false, this.mvp);
      gl.uniform2f(P.u.uView, c.width, c.height);
      gl.uniform1f(P.u.uPx, this.nodeProjectionScale());
      gl.uniform1f(P.u.uMinPx, 1.6 * dpr * 0.72 * (st.nodeSize ?? 1));
      gl.uniform1f(P.u.uHover, hovering);
      gl.uniform2fv(P.u.uFog, fog);
      gl.uniform3fv(P.u.uEye, eye);
      gl.uniform3fv(P.u.uCenter, cam.target);
      gl.uniform1f(P.u.uGlobe, globe);
      if (name === 'halo') {
        // 3D perspective already changes apparent size with depth. Keep the glow close to the node core so hubs
        // do not read as several times larger than their 2D counterparts.
        gl.uniform1f(P.u.uScale, light ? 2.4 : 3.0);
        gl.uniform1f(P.u.uGain, deepSpace ? (light ? 0.08 : 0.22) : 0);
        gl.uniform1f(P.u.uLight, light);
        if (light) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        else gl.blendEquation(gl.MAX);
      } else {
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.enable(gl.DEPTH_TEST);
        gl.uniform1f(P.u.uScale, 1);
        gl.uniform3fv(P.u.uFogColor, deepSpace ? [0.02, 0.028, 0.07] : st.bg[1]);
        gl.uniform1f(P.u.uSheen, light ? 0 : 0.15);
        gl.uniform1f(P.u.uOnlyHi, 0);
      }
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    }
    // 호버 중에는 강조된 노드를 한 번 더, 깊이 검사 없이 위에 그린다. 앞을 지나는 흐린 노드가 가려 반달처럼 먹히지 않게.
    if (hovering) {
      gl.disable(gl.DEPTH_TEST);
      gl.uniform1f(this.prog.core.u.uOnlyHi, 1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    }
    gl.bindVertexArray(null);
  }
}

module.exports = class GraphStyler extends Plugin {
  // 플러그인 로더는 클래스만 쓴다. 내보내기 계산 함수는 테스트용으로 붙여 둔다.
  static exportScaleLimit = exportScaleLimit;
  static exportFileName = exportFileName;
  static exportNoteName = exportNoteName;
  static exportFolderPath = exportFolderPath;
  static exportLayout = exportLayout;
  static fitView = fitView;
  static drawHubLabels = drawHubLabels;
  static sanitizeExportOptions = sanitizeExportOptions;

  async onload() {
    // 업데이트·제자리 재시작 때 Obsidian은 이전 인스턴스의 onunload를 기다리지 않고 이 onload를 부른다.
    // 이전 인스턴스가 스니펫을 끄고 resumeSnippet을 쓰는 게 아래 loadData보다 늦으면 테마가 꺼진 채
    // 남았다. 그 늦은 기록은 data.json 변경으로 보이므로, 첫 복원이 끝난 뒤에 다시 읽어 복원한다.
    // 첫 await 전에 등록해야 loadData와 첫 복원 사이에 온 기록도 놓치지 않는다.
    let resumed;
    const firstResume = new Promise((resolve) => { resumed = resolve; });
    // onunload는 이 첫 복원이 끝나기를 기다린다 — 복원 도중에 끄면 아직 켜지지 않은 스니펫을 읽는다.
    this._restored = firstResume;
    const dataPath = this.manifest && this.manifest.dir ? `${this.manifest.dir}/data.json` : null;
    if (dataPath) {
      this.registerEvent(this.app.vault.on('raw', (path) => {
        if (path === dataPath) firstResume.then(() => this.resumeLateSnippet());
      }));
    }
    this.settings = Object.assign({ custom: [] }, await this.loadData());
    if (!Array.isArray(this.settings.custom)) this.settings.custom = [];
    this.currentForceOptions = {};
    try {
      this.currentForceOptions = forceOptionsFromGraph(JSON.parse(await this.app.vault.adapter.read(this.graphPath())));
    } catch (_) { /* graph.json may not exist yet */ }
    this.draft = draftFromGraph(await this.readGraphOptions());
    this.openGroups = new Set();
    // 2x면 인스타그램 1080px에 충분하고, 3x는 vault에 20MB 안팎을 쓴다. 마지막으로 고른 배율을 기억한다.
    this.exportScale = EXPORT_SCALES.includes(this.settings.exportScale) ? this.settings.exportScale : 2;
    this.exportOptions = sanitizeExportOptions(this.settings.exportOptions);
    this.exportFolder = exportFolderPath(this.settings.exportFolder);
    this.openAfterExport = this.settings.openAfterExport !== false;
    // 정하지 않았으면 켜 둔다. 운영체제에서 '동작 줄이기'를 켠 사람에게는 꺼 둔다.
    this.rotate3d = typeof this.settings.rotate3d === 'boolean' ? this.settings.rotate3d
      : !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.names3d = this.settings.names3d !== false;
    this.rotate3dSpeed = finiteRange(this.settings.rotate3dSpeed, ROTATE_3D, ROTATE_3D_MIN, ROTATE_3D_MAX);
    const graph3d = validGraph3dOptions(this.settings);
    this.settings.graph3dLook = graph3d.look;
    this.settings.graph3dLayout = graph3d.layout;
    if (graph3d.centerPath) this.settings.orbitalCenterPath = graph3d.centerPath;
    else delete this.settings.orbitalCenterPath;
    this.currentPreset = null;

    // 업데이트/재활성화 때 onunload가 끈 글로우 스니펫을 복원 (레지스트리 로드 후)
    const restoreSnippet = () => this.resumeSnippet().finally(resumed);
    const workspace = this.app.workspace;
    if (workspace && typeof workspace.onLayoutReady === 'function') workspace.onLayoutReady(restoreSnippet);
    else restoreSnippet();

    // 새로 연 로컬 그래프는 graph.json이 아니라 기본값에서 시작해 색 그룹이 없다(1.14.4).
    this._seenLocalGraphs = new WeakSet();
    if (workspace && typeof workspace.on === 'function') {
      const colorLocals = () => this.colorNewLocalGraphs();
      if (typeof workspace.onLayoutReady === 'function') workspace.onLayoutReady(colorLocals);
      this.registerEvent(workspace.on('layout-change', colorLocals));
    }

    // 3D 코드는 3D 탭을 열기 전에는 아무것도 돌지 않는다.
    this.registerView(VIEW_TYPE_3D, (leaf) => new Graph3DView(leaf, this));
    this.addCommand({
      id: 'open-3d-graph',
      name: L.open3dCmd,
      callback: () => this.open3d(),
    });
    this.addCommand({
      id: 'open-local-3d-graph',
      name: L.local3dCmd,
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!file || file.extension !== 'md') return false;
        if (!checking) this.openLocal3d(file.path);
        return true;
      },
    });
    this.registerView(VIEW_TYPE, (leaf) => new StylerView(leaf, this));
    this.addRibbonIcon('palette', 'Graph Styler', () => this.activateView());
    this.addCommand({
      id: 'open-graph-styler',
      name: L.openCmd,
      callback: () => this.activateView(),
    });
    this.addCommand({
      id: 'export-graph-png',
      name: L.exportCmd,
      callback: () => this.exportPng(this.exportScale),
    });
    for (const key of Object.keys(PRESETS)) {
      const preset = PRESETS[key];
      this.addCommand({
        id: `apply-${key}`,
        name: `${L.applyCmd}: ${preset.label}`,
        callback: () => this.applyPreset(preset),
      });
    }
    // 폴더 구조가 바뀌면 색-그룹 캐시 무효화
    const invalidate = () => { this._queries = null; };
    this.registerEvent(this.app.vault.on('create', invalidate));
    this.registerEvent(this.app.vault.on('delete', (file) => {
      invalidate();
      if (file && file.path === this.settings.orbitalCenterPath) this.setGraph3dOptions({ centerPath: '' });
    }));
    this.registerEvent(this.app.vault.on('rename', (file, oldPath) => {
      invalidate();
      for (const view of this.views3d()) view.renamed(file, oldPath);
      if (oldPath && oldPath === this.settings.orbitalCenterPath) this.setGraph3dOptions({ centerPath: file.path });
    }));
  }

  async onunload() {
    try {
      // 켜자마자 끄면 로드 때 시작한 복원이 아직 돌고 있다. 그 전에 읽으면 '켜진 것 없음'으로 보고 복원 기록을 null로
      // 덮어써 테마가 꺼진 채 남는다. 복원이 끝난 뒤의 상태에서 끈다.
      if (this._restored) await this._restored;
      if (this._applying && this._applyIdle) await this._applyIdle;
      // 사용자가 직접 끈 스니펫은 기록하지 않는다 — 다시 켤 때 되살리는 건 여기서 끈 것뿐.
      // 끄기를 먼저 해 새 버전의 로드와 겹치는 구간을 줄인다.
      const resumeId = await this.enabledSnippetId();
      try {
        await this.setActiveSnippet('__none__');
      } finally {
        await this.saveResumeSnippet(resumeId);
      }
    } catch (e) {
      console.warn('[graph-styler] style cleanup on unload skipped', e);
    }
    if (this.liveStyle) {
      this.liveStyle.textContent = '';
      this.liveStyle.remove();
      this.liveStyle = null;
    }
  }

  async activateView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE)[0];
    if (!leaf) {
      leaf = workspace.getRightLeaf(false);
      if (!leaf) return;
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    workspace.revealLeaf(leaf);
  }

  refreshViews() {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
      if (leaf.view && typeof leaf.view.render === 'function') leaf.view.render();
    }
  }

  // 3D 탭(= WebGL 문맥)은 하나만 연다. 이미 있으면 그 탭을 보여 주고, 여는 중에 다시 누르면 같은 열기를 기다린다.
  async open3d() {
    if (!this.opening3d) {
      this.opening3d = (async () => {
        const { workspace } = this.app;
        let leaf = workspace.getLeavesOfType(VIEW_TYPE_3D)[0];
        if (!leaf) {
          leaf = workspace.getLeaf('tab');
          await leaf.setViewState({ type: VIEW_TYPE_3D, active: true });
        }
        await workspace.revealLeaf(leaf);
      })();
    }
    try {
      await this.opening3d;
    } finally {
      this.opening3d = null;
    }
  }

  async openLocal3d(path) {
    await this.open3d();
    const view = this.views3d()[0];
    if (view) await view.showAround(path, view.local ? view.local.depth : 1);
  }

  async setNames3d(on) {
    this.names3d = !!on;
    this.settings.names3d = this.names3d;
    for (const view of this.views3d()) view.kick(true);
    await this.saveData(this.settings);
  }

  async setRotate3d(on) {
    this.rotate3d = !!on;
    this.settings.rotate3d = this.rotate3d;
    for (const view of this.views3d()) view.resumeRotation();
    this.refreshViews();
    await this.saveData(this.settings);
  }

  // 열린 3D 탭은 매 프레임 이 값을 읽는다. 각도에 속도를 쌓아 가므로 값을 바꿔도 화면이 튀지 않는다.
  // 0이나 음수도 최솟값으로 올린다. 회전을 멈추는 스위치는 자동 회전 하나뿐이다.
  async setRotate3dSpeed(value, save) {
    this.rotate3dSpeed = finiteRange(value, ROTATE_3D, ROTATE_3D_MIN, ROTATE_3D_MAX);
    this.settings.rotate3dSpeed = this.rotate3dSpeed;
    for (const view of this.views3d()) view.kick();
    if (save) await this.saveData(this.settings);
  }

  async setGraph3dOptions(patch) {
    const current = validGraph3dOptions(this.settings);
    const next = validGraph3dOptions({
      graph3dLook: Object.prototype.hasOwnProperty.call(patch, 'look') ? patch.look : current.look,
      graph3dLayout: Object.prototype.hasOwnProperty.call(patch, 'layout') ? patch.layout : current.layout,
      orbitalCenterPath: Object.prototype.hasOwnProperty.call(patch, 'centerPath') ? patch.centerPath : current.centerPath,
    });
    this.settings.graph3dLook = next.look;
    this.settings.graph3dLayout = next.layout;
    if (next.centerPath) this.settings.orbitalCenterPath = next.centerPath;
    else delete this.settings.orbitalCenterPath;
    for (const view of this.views3d()) view.applyGraph3dOptions(next);
    this.refreshViews();
    const prior = this._save3dSettings || Promise.resolve();
    this._save3dSettings = prior.catch(() => {}).then(() => this.saveData(this.settings));
    await this._save3dSettings;
  }

  views3d() {
    return this.app.workspace.getLeavesOfType(VIEW_TYPE_3D).map((leaf) => leaf.view).filter((view) => view instanceof Graph3DView);
  }

  // 프리셋을 바꾸면 열린 3D 그래프도 새 색을 쓴다(테마 전환은 3D 뷰가 css-change로 직접 받는다).
  async refresh3d() {
    return Promise.all(this.views3d().map((view) => view.applyStyle()));
  }

  // 찍을 그래프: 활성 leaf가 그래프·로컬 그래프면 그것(명령 팔레트), 아니면 가장 최근에 활성이던 것
  // (패널 버튼을 누르면 패널이 활성이 된다). 숨은 탭의 그래프는 크기가 0이라 보이는 것을 먼저 고른다.
  // activeTime이 없으면 0.2.0처럼 전역 그래프가 먼저다.
  exportTarget() {
    const workspace = this.app.workspace;
    const leaves = workspace.getLeavesOfType('graph').concat(workspace.getLeavesOfType('localgraph'))
      .filter((leaf) => leaf && leaf.view && leaf.view.renderer)
      .concat(this.views3d().filter((view) => view.canExport()).map((view) => view.leaf));
    const visible = (leaf) => {
      const el = leaf.view.contentEl;
      return !el || typeof el.clientWidth !== 'number' || el.clientWidth > 0;
    };
    const shown = leaves.filter(visible);
    const candidates = shown.length ? shown : leaves;
    if (candidates.includes(workspace.activeLeaf)) return workspace.activeLeaf;
    const time = (leaf) => (typeof leaf.activeTime === 'number' ? leaf.activeTime : 0);
    return candidates.reduce((best, leaf) => (best === null || time(leaf) > time(best) ? leaf : best), null);
  }

  // 그래프를 PNG로 그려 { blob, width, height, leaf }를 돌려준다. 그래프가 없으면 null.
  async renderPng(requestedScale, target) {
    const leaf = target || this.exportTarget();
    if (leaf && leaf.view instanceof Graph3DView) return this.renderPng3d(leaf, requestedScale);
    const renderer = leaf && leaf.view.renderer;
    if (!renderer) {
      new Notice(L.exportOpenGraph);
      return null;
    }
    const palette = await this.activePalette();
    const base = this.graphBaseColor(leaf.view.contentEl);
    const filter = this.graphFilter(leaf.view.contentEl, renderer);
    const options = this.exportOptions || sanitizeExportOptions(null);
    const plain = isPlainExport(options);
    const highRes = canRenderHighRes(renderer);
    const fit = options.fit && highRes;
    let canvas = null;
    let layout = null;
    let caption = '';
    if (!plain) {
      caption = captionText(options, {
        preset: palette ? this.presetLabel(palette.id) : '',
        notes: (renderer.nodes || []).filter((node) => node && typeof node.id === 'string' && node.id.endsWith('.md')).length,
        date: new Date(),
      });
      const R = renderer.px && renderer.px.renderer;
      const size = R ? [R.width, R.height] : null;
      layout = exportLayout(size ? size[0] : 0, size ? size[1] : 0, Object.assign({}, options, { fit }), !!caption);
    }
    const paint = (source) => {
      canvas = document.createElement('canvas');
      if (plain) {
        canvas.width = source.width;
        canvas.height = source.height;
        const ctx = canvas.getContext('2d');
        paintGraphBackground(ctx, canvas.width, canvas.height, base, palette);
        ctx.filter = filter;
        ctx.drawImage(source, 0, 0);
        ctx.filter = 'none';
        return;
      }
      // 저해상도 대체 경로에서도 같은 배치를 쓰도록 실제 그림 크기에서 배율을 다시 잰다.
      const graphW = layout.graphW || source.width;
      const kk = source.width / graphW;
      const L2 = layout.graphW ? layout : exportLayout(source.width, source.height, options, !!caption);
      canvas.width = Math.round(L2.canvasW * kk);
      canvas.height = Math.round(L2.canvasH * kk);
      const ctx = canvas.getContext('2d');
      paintGraphBackground(ctx, canvas.width, canvas.height, base, palette);
      const gx = Math.round(L2.graphX * kk);
      const gy = Math.round(L2.graphY * kk);
      ctx.filter = filter;
      ctx.drawImage(source, gx, gy);
      ctx.filter = 'none';
      const textColor = palette ? palette.text : this.graphTextColor(renderer);
      const font = this.exportFont();
      if (fit && renderer.textAlpha < 0.3) {
        drawHubLabels(ctx, renderer, gx, gy, kk, Math.round(canvas.width * 0.017), hexA(textColor, 0.92), font,
          palette ? palette.bg2 : base);
      }
      if (caption) {
        drawCaption(ctx, canvas, caption, L2.band * kk, hexA(textColor, 0.7), font);
      }
    };
    if (highRes) {
      const R = renderer.px.renderer;
      const gl = R.gl;
      const maxTexture = gl && typeof gl.getParameter === 'function' ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : undefined;
      const frame = fit ? { width: layout.graphW, height: layout.graphH } : undefined;
      const limitW = frame ? frame.width : R.width;
      const limitH = frame ? frame.height : R.height;
      const used = renderGraphAt(renderer, exportScaleLimit(maxTexture, limitW, limitH, requestedScale), paint, frame);
      if (used < requestedScale) new Notice(L.exportCapped(requestedScale, used));
    } else if (typeof renderer.getTransparentScreenshot === 'function') {
      paint(renderer.getTransparentScreenshot());
      new Notice(L.exportLowRes);
    } else if (typeof renderer.getBackgroundScreenshot === 'function') {
      paint(renderer.getBackgroundScreenshot());
      new Notice(L.exportLowRes);
    } else {
      throw new Error('graph renderer exposes no screenshot API');
    }
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('canvas.toBlob returned no image');
    return { blob, width: canvas.width, height: canvas.height, leaf };
  }

  async exportPng(requestedScale, target) {
    try {
      const png = await this.renderPng(requestedScale, target);
      if (!png) return;
      const presetId = this.currentPreset ? this.currentPreset.id : await this.enabledSnippetId();
      const localFile = png.leaf.view.getViewType && png.leaf.view.getViewType() === 'localgraph' ? png.leaf.view.file : null;
      const note = png.view3d ? `3D ${png.view3d.local ? png.view3d.local.path.split('/').pop().replace(/\.md$/, '') : ''}` : localFile && localFile.basename;
      const folder = this.exportFolder;
      await this.ensureFolder(folder);
      const prefix = folder ? `${folder}/` : '';
      const taken = this.app.vault.getFiles().map((file) => file.path)
        .filter((path) => path.startsWith(prefix)).map((path) => path.slice(prefix.length));
      const name = exportFileName(presetId === LIVE_ID ? null : presetId, new Date(), taken, note);
      const file = await this.app.vault.createBinary(prefix + name, await png.blob.arrayBuffer());
      this.settings.lastExport = file.path;
      await this.saveData(this.settings);
      this.refreshViews();
      this.exportedNotice(file, png.width, png.height);
      if (this.openAfterExport) await this.openExport(file, true);
    } catch (e) {
      console.error('[graph-styler] PNG export failed', e);
      new Notice(L.exportFailed);
    }
  }

  // 클립보드로 바로 보낸다 — 인스타그램 웹 작성 창, 채팅, 문서에 그대로 붙여넣을 수 있다. 파일은 만들지 않는다.
  async renderPng3d(leaf, requestedScale) {
    const view = leaf.view;
    const palette = await this.activePalette();
    if (!view.canExport()) {
      new Notice(L.exportOpenGraph);
      return null;
    }
    const options = this.exportOptions || sanitizeExportOptions(null);
    const caption = captionText(options, {
      preset: palette ? this.presetLabel(palette.id) : '',
      notes: view.files.filter((file) => file.path.endsWith('.md') && file.type !== 'unresolved').length,
      date: new Date(),
    });
    const { canvas, ctx, band, scale } = view.capture(requestedScale, options, !!caption);
    if (caption) {
      const rgb = view.graphLook === 'deep-space' ? [0.89, 0.91, 1] : view.style.text;
      drawCaption(ctx, canvas, caption, band, `rgba(${rgb.map((v) => Math.round(v * 255)).join(',')},0.7)`, this.exportFont());
    }
    if (scale < requestedScale) new Notice(L.exportCapped(requestedScale, scale));
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('canvas.toBlob returned no image');
    return { blob, width: canvas.width, height: canvas.height, leaf, view3d: view };
  }

  async copyPng(requestedScale) {
    try {
      const png = await this.renderPng(requestedScale);
      if (!png) return;
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png.blob })]);
      new Notice(L.copiedImage(png.width, png.height));
    } catch (e) {
      console.error('[graph-styler] image copy failed', e);
      new Notice(L.copyImageFailed);
    }
  }

  async ensureFolder(folder) {
    if (!folder) return;
    let path = '';
    for (const part of folder.split('/')) {
      path = path ? `${path}/${part}` : part;
      if (!this.app.vault.getAbstractFileByPath(path)) await this.app.vault.createFolder(path);
    }
  }

  // 알림은 금방 사라지므로 길게(12초) 띄우고, 경로와 함께 '열기'·'Finder에서 보기'를 단다.
  exportedNotice(file, width, height) {
    const content = createFragment((frag) => {
      frag.createDiv({ text: L.exported(file.path, width, height) });
      const buttons = frag.createDiv({ cls: 'gs-notice-actions' });
      const open = buttons.createEl('button', { text: L.noticeOpen });
      open.onclick = () => this.openExport(file);
      if (typeof this.app.showInFolder === 'function') {
        const reveal = buttons.createEl('button', { text: L.noticeReveal(Platform.isMacOS) });
        reveal.onclick = () => this.app.showInFolder(file.path);
      }
    });
    new Notice(content, 12000);
  }

  // 그래프 옆 분할 창에 연다(새 탭이면 그래프가 가려진다). 같은 창을 다시 쓰고, 파일 탐색기에서도 보여 준다.
  async openExport(file, reveal) {
    const workspace = this.app.workspace;
    let leaf = this._exportLeaf;
    if (!leaf || !leaf.view || !workspace.getLeavesOfType(leaf.view.getViewType()).includes(leaf)) {
      leaf = workspace.getLeaf('split', 'vertical');
      this._exportLeaf = leaf;
    }
    await leaf.openFile(file);
    if (reveal) {
      const explorer = workspace.getLeavesOfType('file-explorer')[0];
      if (explorer && explorer.view && typeof explorer.view.revealInFolder === 'function') explorer.view.revealInFolder(file);
    }
  }

  lastExportFile() {
    const path = this.settings.lastExport;
    return typeof path === 'string' && path ? this.app.vault.getAbstractFileByPath(path) : null;
  }

  async setKeepColorGroups(on) {
    this.settings.keepColorGroups = on === true;
    await this.saveData(this.settings);
  }

  async setExportFolder(folder) {
    this.exportFolder = exportFolderPath(folder);
    this.settings.exportFolder = this.exportFolder;
    await this.saveData(this.settings);
  }

  async setOpenAfterExport(on) {
    this.openAfterExport = !!on;
    this.settings.openAfterExport = this.openAfterExport;
    await this.saveData(this.settings);
  }

  async setExportOptions(change) {
    this.exportOptions = sanitizeExportOptions(Object.assign({}, this.exportOptions, change));
    this.settings.exportOptions = this.exportOptions;
    await this.saveData(this.settings);
  }

  async setExportScale(scale) {
    this.exportScale = scale;
    this.settings.exportScale = scale;
    await this.saveData(this.settings);
  }

  // 그래프 영역에 보이는 프리셋 배경. 적용 중인 스니펫이 없으면 null(테마 배경만).
  async activePalette() {
    if (this.currentPreset) return this.currentPreset.palette;
    const id = await this.enabledSnippetId();
    const preset = this.findPreset(id);
    return preset ? preset.palette : null;
  }

  // 화면의 글로우는 그래프를 실제로 그리는 요소에 걸린 CSS filter다(1.11.7·1.14.4에서는 캔버스를 담은 iframe).
  // 그 요소의 계산된 filter를 그대로 써야 프리셋 스니펫이 어느 요소를 겨냥하든 파일이 화면과 같다.
  // 배경은 그 요소 밖(.view-content)에 칠해지므로 filter를 받지 않는다.
  graphFilter(contentEl, renderer) {
    const view = renderer.px && renderer.px.renderer && renderer.px.renderer.view;
    const doc = view && view.ownerDocument;
    const host = (doc && doc.defaultView && doc.defaultView.frameElement) || view
      || (contentEl && typeof contentEl.querySelector === 'function' && contentEl.querySelector('iframe'));
    if (!host) return 'none';
    const filter = window.getComputedStyle(host).filter;
    return filter && filter !== 'none' ? filter : 'none';
  }

  presetLabel(id) {
    const preset = this.findPreset(id);
    return preset ? preset.label : '';
  }

  graphTextColor(renderer) {
    const text = renderer.colors && renderer.colors.text;
    return text && typeof text.rgb === 'number' ? `#${text.rgb.toString(16).padStart(6, '0')}` : '#dadada';
  }

  exportFont() {
    const style = window.getComputedStyle(document.body);
    const font = style && typeof style.getPropertyValue === 'function' ? style.getPropertyValue('--font-interface').trim() : '';
    return font || 'ui-sans-serif, -apple-system, BlinkMacSystemFont, sans-serif';
  }

  // 그래프 캔버스는 투명하다. 그래프 영역에서 위로 올라가며 처음 칠해진 배경색을 쓴다.
  graphBaseColor(el) {
    for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
      const color = window.getComputedStyle(node).backgroundColor;
      if (color && color !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(color)) return color;
    }
    return '#ffffff';
  }

  async saveCustom(raw) {
    const index = this.settings.custom.findIndex((saved) => saved.id === raw.id);
    if (index < 0) this.settings.custom.push(raw);
    else this.settings.custom[index] = raw;
    await this.saveData(this.settings);
    await this.applyPreset(presetFromRaw(raw));   // 미리보기 상태를 디스크에 확정
    this.refreshViews();
    new Notice(L.saved(raw.label));
  }

  async deleteCustom(id) {
    this.settings.custom = this.settings.custom.filter((r) => r.id !== id);
    await this.saveData(this.settings);
    const customCss = this.app.customCss;
    if (customCss && customCss.setCssEnabledStatus) {
      customCss.setCssEnabledStatus(`graph-styler-${safePresetId(id)}`, false);
    }
    await this.removeCustomSnippet(id);
    // 쓰던 프리셋(또는 그것을 고치던 미리보기)을 지우면 스니펫만 꺼지고 주입한 스타일이 남아, 다시 시작해야 룩이 사라졌다.
    const current = this.currentPreset && this.currentPreset.id;
    const editing = !!this.draft && this.draft.customId === id;
    if (editing) this.draft.customId = null;
    if (current === safePresetId(id) || (editing && current === LIVE_ID)) {
      this.currentPreset = null;
      if (this.liveStyle) this.liveStyle.textContent = '';
      await this.refresh3d();
    }
    this.refreshViews();
    new Notice(L.deleted);
  }

  // 지금 그래프의 필터·표시 설정. 코어 그래프 플러그인의 메모리 값이 graph.json보다 새것일 수 있어 위에 덮는다.
  async currentViewOptions() {
    const internal = this.app.internalPlugins;
    const core = internal && internal.plugins && internal.plugins.graph && internal.plugins.graph.instance;
    const live = core && core.options && typeof core.options === 'object' ? core.options : {};
    return sanitizeView(Object.assign({}, await this.readGraphOptions(), live));
  }

  async copyShareCode(raw) {
    try {
      await navigator.clipboard.writeText(encodeShareCode(raw));
      new Notice(L.copied(sanitizeRaw(raw).label));
    } catch (e) {
      console.error('[graph-styler] share code copy failed', e);
      new Notice(L.copyFailed);
    }
  }

  // 가져오기는 내 프리셋에 추가만 한다 — 적용은 사용자가 누를 때.
  async importShareCode(code) {
    const shared = decodeShareCode(code);
    if (!shared) {
      new Notice(L.badCode);
      return null;
    }
    // id는 스니펫 파일 이름이 된다. 기본 프리셋·내부 id와도 겹치면 안 되고,
    // 대소문자를 구분하지 않는 파일시스템(macOS·Windows)에서는 'Neon'과 'neon'도 같은 파일이다.
    const taken = new Set(Object.keys(PRESETS).concat(LIVE_ID, '__none__')
      .concat(this.settings.custom.map((r) => safePresetId(r.id)))
      .map((id) => id.toLowerCase()));
    // 한글만 있는 라벨은 ASCII가 남지 않아 'custom-invalid'가 된다 — 스니펫 이름에 보이니 바꿔 둔다.
    const fromLabel = safePresetId(shared.label);
    const base = fromLabel === 'custom-invalid' ? 'shared' : fromLabel;
    let id = base;
    for (let n = 2; taken.has(id.toLowerCase()); n++) id = `${base}-${n}`;
    const raw = Object.assign({ id }, shared);
    this.settings.custom.push(raw);
    await this.saveData(this.settings);
    this.refreshViews();
    new Notice(L.imported(raw.label));
    return raw;
  }

  async removeCustomSnippet(id) {
    const adapter = this.app.vault.adapter;
    const path = `${this.app.vault.configDir}/snippets/graph-styler-${safePresetId(id)}.css`;
    try {
      if (!(await adapter.exists(path))) return;
      if (typeof adapter.trash === 'function') {
        try {
          await adapter.trash(path);
          return;
        } catch (_) { /* fall back to adapter removal below */ }
      }
      if (typeof adapter.remove === 'function') await adapter.remove(path);
    } catch (e) {
      console.warn('[graph-styler] generated snippet cleanup skipped', e);
    }
  }

  graphPath() {
    return `${this.app.vault.configDir}/graph.json`;
  }

  async readGraphOptions() {
    try {
      return JSON.parse(await this.app.vault.adapter.read(this.graphPath()));
    } catch (_) {
      return {};
    }
  }

  async readGraphSnapshot() {
    try {
      return { exists: true, contents: await this.app.vault.adapter.read(this.graphPath()) };
    } catch (_) {
      return { exists: false, contents: null };
    }
  }

  async snippetIds() {
    const ids = new Set(Object.keys(PRESETS));
    ids.add(LIVE_ID);
    for (const r of this.settings.custom || []) ids.add(r.id);
    const adapter = this.app.vault.adapter;
    const dir = `${this.app.vault.configDir}/snippets`;
    if (adapter && typeof adapter.list === 'function') {
      try {
        const listing = await adapter.list(dir);
        const prefix = `${dir}/graph-styler-`;
        for (const filePath of listing.files || []) {
          if (!filePath.startsWith(prefix) || !filePath.endsWith('.css')) continue;
          const id = filePath.slice(prefix.length, -'.css'.length);
          if (id) ids.add(id);
        }
      } catch (_) { /* snippets directory may not exist yet */ }
    }
    return ids;
  }

  async setActiveSnippet(activeId) {
    const customCss = this.app.customCss;
    if (!customCss || !customCss.setCssEnabledStatus) return;
    const ids = await this.snippetIds();
    if (activeId && activeId !== '__none__') ids.add(activeId);
    for (const id of ids) customCss.setCssEnabledStatus(`graph-styler-${id}`, id === activeId);
    await this.removeSentinelSnippet();
  }

  async enabledSnippetId() {
    let enabled = this.app.customCss && this.app.customCss.enabledSnippets;
    if (!enabled || typeof enabled.has !== 'function') {
      // 내부 필드가 없으면 저장된 외형 설정에서 읽는다.
      try {
        const appearance = JSON.parse(await this.app.vault.adapter.read(`${this.app.vault.configDir}/appearance.json`));
        enabled = new Set(Array.isArray(appearance.enabledCssSnippets) ? appearance.enabledCssSnippets : []);
      } catch (_) {
        return null;
      }
    }
    for (const id of await this.snippetIds()) {
      if (id !== '__none__' && enabled.has(`graph-styler-${id}`)) return id;
    }
    return null;
  }

  async saveResumeSnippet(id) {
    if (this.settings.resumeSnippet === id) return;
    this.settings.resumeSnippet = id;
    try {
      await this.saveData(this.settings);
    } catch (e) {
      console.warn('[graph-styler] snippet state was not persisted', e);
    }
  }

  async resumeSnippet() {
    try {
      let id = this.settings.resumeSnippet;
      if (id === undefined) id = await this.snippetMatchingGraph();
      if (typeof id === 'string' && id) {
        const path = `${this.app.vault.configDir}/snippets/graph-styler-${id}.css`;
        if (await this.app.vault.adapter.exists(path)) await this.setActiveSnippet(id);
      }
      // 켜진 것뿐 아니라 꺼진 생성 스니펫도 고친다 — 나중에 켜거나 Obsidian 설정에서 직접 켜도
      // 예전 CSS(0.2.0–0.3.0의 확대·클릭 막힘)가 돌아오지 않게.
      let rewritten = false;
      for (const snippetId of await this.snippetIds()) {
        if (await this.refreshSnippetFile(snippetId)) rewritten = true;
      }
      const customCss = this.app.customCss;
      if (rewritten && customCss && typeof customCss.requestLoadSnippets === 'function') customCss.requestLoadSnippets();
      else if (rewritten && customCss && typeof customCss.readSnippets === 'function') await customCss.readSnippets();
    } catch (e) {
      console.warn('[graph-styler] snippet restore skipped', e);
    }
    await this.adoptEnabledPreset();
    // 한 번 쓰고 비운다. undefined → null 저장으로 0.1.7 이전 데이터의 추정도 한 번만 한다.
    await this.saveResumeSnippet(null);
  }

  // 다시 시작하면 스니펫만 켜져 있고 어떤 프리셋인지는 잊었다. 그래서 패널에 적용 표시가 없었고,
  // 물리 슬라이더만 움직여도 색이 커스터마이즈 기본값으로 바뀌었다.
  async adoptEnabledPreset() {
    if (this.currentPreset) return;
    const preset = this.findPreset(await this.enabledSnippetId());
    if (!preset || this.currentPreset) return;
    this.currentPreset = Object.assign({}, preset, { palette: await this.snippetPalette(preset), graph: {} });
    this.syncDraftLook(preset);
    this.refreshViews();
  }

  findPreset(id) {
    return Object.values(PRESETS)
      .concat((this.settings.custom || []).map((raw) => presetFromRaw(raw)))
      .find((candidate) => candidate.id === id);
  }

  // resumeSnippet에 값을 쓰는 건 onunload뿐이다. 로드된 동안 그 값이 보이면 이전 인스턴스가 늦게 쓴 것이다.
  async resumeLateSnippet() {
    let data;
    try {
      data = await this.loadData();
    } catch (_) {
      return;
    }
    const id = data && data.resumeSnippet;
    if (typeof id !== 'string' || !id) return;
    this.settings.resumeSnippet = id;
    await this.resumeSnippet();
  }

  // 이전 버전이 만든 스니펫 파일은 적용할 때의 CSS를 그대로 담고 있다. 생성 CSS가 바뀌었으면
  // (0.1.9: 존재하지 않는 .graph-view-content 선택자 교체, 0.3.1: iframe 입력 통과) 다시 적용하지
  // 않아도 새 CSS를 쓴다. 다시 썼으면 true.
  async refreshSnippetFile(id) {
    const preset = this.findPreset(id);
    if (!preset) return false;
    const adapter = this.app.vault.adapter;
    const path = `${this.app.vault.configDir}/snippets/graph-styler-${id}.css`;
    if (!(await adapter.exists(path))) return false;
    const css = makeGlowCss(await this.snippetPalette(preset));
    const current = (await adapter.read(path)).replace(/\r\n/g, '\n');
    // 사용자가 손으로 고친 파일(생성 머리말이 없음)은 건드리지 않는다.
    if (current === css || !current.startsWith(`/* graph-styler :: ${id} (auto-generated) */`)) return false;
    await adapter.write(path, css);
    return true;
  }

  // 0.1.7 이하는 업데이트 때 자기 onunload가 스니펫을 끄고 무엇을 껐는지 남기지 않았다.
  // 지금 graph.json의 색 그룹이 프리셋 색과 그대로 일치하면 그 프리셋이 적용 중이었다.
  // 되돌렸거나 색 그룹을 손봤다면 일치하지 않으므로 아무것도 켜지 않는다.
  async snippetMatchingGraph() {
    const groups = (await this.readGraphOptions()).colorGroups;
    if (!Array.isArray(groups) || !groups.length) return null;
    const rgbs = groups.map((group) => group && group.color && group.color.rgb);
    const presets = Object.values(PRESETS).concat((this.settings.custom || []).map((raw) => presetFromRaw(raw)));
    const adapter = this.app.vault.adapter;
    let found = null;
    let newest = -Infinity;
    for (const preset of presets) {
      if (preset.colors.length < rgbs.length) continue;
      if (!rgbs.every((rgb, i) => rgb === hexToRgbInt(preset.colors[i]))) continue;
      const path = `${this.app.vault.configDir}/snippets/graph-styler-${preset.id}.css`;
      if (!(await adapter.exists(path))) continue;
      // 첫 색이 겹치는 프리셋이 여럿이면 마지막으로 다시 쓴 스니펫을 고른다.
      const stat = typeof adapter.stat === 'function' ? await adapter.stat(path) : null;
      const mtime = stat && typeof stat.mtime === 'number' ? stat.mtime : 0;
      if (found === null || mtime > newest) {
        found = preset.id;
        newest = mtime;
      }
    }
    return found;
  }

  // 저장된 스니펫이 쓰는 팔레트. 기본 노드 색은 적용할 때 정해지므로 파일에서 읽는다 — 업데이트나 재시작만으로
  // 쓰던 그래프의 색이 바뀌지 않는다.
  async snippetPalette(preset) {
    const path = `${this.app.vault.configDir}/snippets/graph-styler-${preset.id}.css`;
    if (!(await this.app.vault.adapter.exists(path))) return preset.palette;
    const quiet = quietPalette(preset.palette);
    return (await this.app.vault.adapter.read(path)).includes(`{ color: ${quiet.fill}; }`) ? quiet : preset.palette;
  }

  async removeSentinelSnippet() {
    const adapter = this.app.vault.adapter;
    const path = `${this.app.vault.configDir}/appearance.json`;
    try {
      const appearance = JSON.parse(await adapter.read(path));
      if (!Array.isArray(appearance.enabledCssSnippets)) return;
      const enabled = appearance.enabledCssSnippets.filter((id) => id !== 'graph-styler-__none__');
      if (enabled.length === appearance.enabledCssSnippets.length) return;
      appearance.enabledCssSnippets = enabled;
      await adapter.write(path, JSON.stringify(appearance, null, 2));
    } catch (_) { /* appearance.json may be unavailable during startup */ }
  }

  // 색을 줄 폴더 max개. 하위 폴더의 노트도 위 폴더 몫으로 센다. 칠해지는 노트 수의 제곱근 합이 가장 크게 느는
  // 폴더를 하나씩 고른다 — 넓게 덮을수록, 한 폴더에 몰리지 않을수록 커진다. 노트가 바로 든 폴더만 세던 때는
  // 작은 폴더가 많은 vault에서 노트의 62%까지 색이 없었다.
  detectColorFolders(max) {
    const direct = new Map();
    for (const file of this.app.vault.getMarkdownFiles()) {
      const parent = file.parent && file.parent.path;
      // node_modules 안의 문서는 사용자의 노트가 아니라 패키지에 딸린 것이다. 수백 개라 색 하나를 차지했다.
      if (!parent || parent === '/' || parent.split('/').includes('node_modules')) continue;
      direct.set(parent, (direct.get(parent) || 0) + 1);
    }
    const totals = new Map();
    for (const [parent, count] of direct) {
      for (let end = parent.length; end > 0; end = parent.lastIndexOf('/', end - 1)) {
        const folder = parent.slice(0, end);
        totals.set(folder, (totals.get(folder) || 0) + count);
      }
    }
    const inside = (folder, parent) => folder.startsWith(`${parent}/`);
    const painted = new Map(); // 고른 폴더 → 그 색으로 칠해지는 노트 수
    while (painted.size < max) {
      let best = null;
      for (const [folder, total] of totals) {
        if (painted.has(folder)) continue;
        let own = total;
        let parent = null;
        for (const [chosen, count] of painted) {
          if (inside(chosen, folder)) own -= count;
          else if (inside(folder, chosen) && (!parent || chosen.length > parent.length)) parent = chosen;
        }
        if (own <= 0) continue;
        const rest = parent ? painted.get(parent) : 0;
        const gain = Math.sqrt(own) + Math.sqrt(rest - (parent ? own : 0)) - Math.sqrt(rest);
        if (gain > 1e-9 && (!best || gain > best.gain + 1e-9)) best = { folder, own, parent, gain };
      }
      if (!best) break;
      painted.set(best.folder, best.own);
      if (best.parent) painted.set(best.parent, painted.get(best.parent) - best.own);
    }
    // Obsidian은 먼저 맞는 그룹의 색을 쓰고, 검색어를 경로 어디서나 대소문자 없이 찾는다. 'Research/'는
    // '_templates/research/'에도 맞는다. 그래서 남은 폴더의 노트를 가장 적게 가로채는 폴더부터 놓는다.
    // 하위 폴더가 위 폴더보다 앞에 오는 것도 이 규칙에서 나온다.
    const left = [...painted.keys()].sort((x, y) => painted.get(y) - painted.get(x));
    const stolen = new Map(left.map((folder) => [folder, new Map()])); // 폴더 → (주인 폴더 → 가로채는 노트 수)
    for (const [parent, count] of direct) {
      const owner = left.filter((folder) => parent === folder || inside(parent, folder))
        .reduce((deepest, folder) => (folder.length > deepest.length ? folder : deepest), '');
      if (!owner) continue;
      const path = `${parent}/`.toLowerCase();
      for (const folder of left) {
        if (folder === owner || !path.includes(`${folder}/`.toLowerCase())) continue;
        stolen.get(folder).set(owner, (stolen.get(folder).get(owner) || 0) + count);
      }
    }
    const ordered = [];
    while (left.length) {
      const cost = left.map((folder) => left.reduce((sum, owner) => sum + (stolen.get(folder).get(owner) || 0), 0));
      ordered.push(...left.splice(cost.indexOf(Math.min(...cost)), 1));
    }
    return ordered;
  }

  // 많이 쓰인 태그 순 (키에 '#' 포함)
  detectColorTags() {
    let tags = {};
    try {
      if (this.app.metadataCache && this.app.metadataCache.getTags) {
        tags = this.app.metadataCache.getTags() || {};
      }
    } catch (_) {
      tags = {};
    }
    return Object.entries(tags).sort((a, b) => b[1] - a[1]).map((entry) => entry[0]);
  }

  // 색 그룹 쿼리: 폴더(≥2) → 태그 → 폴더(1개)/빈값.
  // 한 vault에서 의미 있는 한 축으로만 칠해 조잡함 방지. (세션 캐시 + 변경 시 무효화)
  // 끝의 '/'는 이름이 그 글자로 시작하는 다른 노트·폴더(note → notes.md)까지 칠하지 않게 한다.
  getColorQueries(max) {
    if (!this._queries || this._queries.max !== max) {
      const escape = (f) => `path:"${f.replace(/"/g, '\\"')}/"`;
      const folders = this.detectColorFolders(max);
      const tags = folders.length >= 2 ? [] : this.detectColorTags();
      const files = tags.length ? [] : this.app.vault.getMarkdownFiles();
      const inGroup = files.filter((file) => file.parent && folders.some((folder) => `${file.parent.path}/`.startsWith(`${folder}/`)));
      this._queries = {
        max,
        list: tags.length ? tags.slice(0, max).map((t) => `tag:${t}`) : folders.map(escape),
        coverMost: inGroup.length * 2 > files.length,
      };
    }
    return this._queries.list;
  }

  // 색 그룹과 함께 쓸 팔레트. 폴더 색이 노트의 절반 이하만 덮으면(대부분 최상위에 있거나 태그로 나눈 vault)
  // 차분한 기본 색이 그래프 전체를 회색으로 만들므로 프리셋 색을 그대로 둔다.
  paletteWithGroups(preset) {
    return this._queries.coverMost ? quietPalette(preset.palette) : preset.palette;
  }

  // 빠른 연속 호출(라이브 드래그)을 직렬화 → graph.json 동시쓰기 레이스 방지 (latest-wins)
  async applyPreset(preset, opts) {
    if (this._applying) {
      this._next = [preset, opts];
      return this._applyIdle;
    }
    this._applying = true;
    let resolveIdle;
    const idle = new Promise((resolve) => { resolveIdle = resolve; });
    this._applyIdle = idle;
    try {
      await this._doApply(preset, opts);
    } finally {
      this._applying = false;
      if (this._next) {
        const [p, o] = this._next;
        this._next = null;
        await this.applyPreset(p, o);
      }
      resolveIdle();
    }
    return idle;
  }

  async _doApply(preset, opts) {
    this.previewGraphOptions = null;
    const live = !!(opts && opts.silent);
    const keepGroups = this.settings.keepColorGroups === true;
    try {
      await this.backupOnce();
      const graphOptions = graphOptionsForPreset(preset);
      let palette = preset.palette;
      if (keepGroups) {
        delete graphOptions.colorGroups;
      } else if (preset.colors.length === 0) {
        graphOptions.colorGroups = [];                 // mono: 강제 단색
      } else {
        const queries = this.getColorQueries(preset.colors.length);
        if (queries.length) {
          graphOptions.colorGroups = makeGroups(queries, preset.colors);
          palette = this.paletteWithGroups(preset);
        }
        // 폴더·태그 둘 다 없으면(완전 평면 vault) 기존 colorGroups 보존 — 덮어쓰지 않음
      }
      const css = makeGlowCss(palette);
      this.ensureLiveStyle();
      const merged = await this.writeGraph(graphOptions, keepGroups);
      this.liveStyle.textContent = css;                  // graph.json 확정 뒤 즉시 시각 반영
      await this.installSnippet(preset.id, css);          // 리로드 영속용
      // Built-ins may update colors in the live engine, but never send force
      // keys. Custom presets explicitly opt into the full force update.
      // 그래프가 열려 있지 않으면 '먼저 열어주세요'만 보인다. 적용은 됐지만 눈에 보이는 건 없으니 성공이라 하지 않는다.
      let shown = true;
      if (Object.keys(graphOptions).length || keepGroups) {
        shown = await this.reloadGraph(graphOptions, live, true, preset.applyForces);
      }
      this.currentForceOptions = forceOptionsFromGraph(merged);
      this.currentPreset = Object.assign({}, preset, { palette, graph: Object.assign({}, graphOptions) });
      if (!live && this.draft) {
        this.draft.forces = draftFromGraph(merged).forces;
        this.syncDraftLook(preset);
      }
      if (!live) this.refreshViews();
      if (!live) await this.refresh3d();
      if (!live && shown) new Notice(L.applied(preset));
    } catch (e) {
      console.error('[graph-styler] apply failed', e);
      if (!live) new Notice(L.failed);
    }
  }

  syncDraftLook(preset) {
    this.draft.bg = preset.palette.bg3;
    if (preset.colors.length) this.draft.colors = preset.colors.slice();
    if (preset.glow !== undefined) this.draft.glow = preset.glow;
    this.draft.base = PRESETS[preset.id] === preset ? preset.id : preset.base || null;
    const custom = this.settings.custom.find((raw) => safePresetId(raw.id) === preset.id);
    this.draft.customId = custom ? custom.id : null;
  }

  async backupOnce() {
    if (this._backedUp) return;
    const adapter = this.app.vault.adapter;
    const bak = `${this.graphPath()}.styler-bak`;
    if (await adapter.exists(bak)) {
      this._backedUp = true;
      return;
    }
    // graph.json이 아직 없으면 사용자는 Obsidian 기본값을 쓰는 중 — 빈 설정을 원본으로 남긴다.
    const original = (await adapter.exists(this.graphPath()))
      ? await adapter.read(this.graphPath())
      : '{}';
    await adapter.write(bak, original);
    this._backedUp = true;
  }

  async writeGraph(graphOptions, keepGroups = false) {
    const adapter = this.app.vault.adapter;
    const maxAttempts = 2;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const before = await this.readGraphSnapshot();
      let current = {};
      try {
        if (before.exists) current = JSON.parse(before.contents);
      } catch (_) {
        current = {};
      }
      const merged = Object.assign({}, current, graphOptions);
      const after = await this.readGraphSnapshot();
      const unchanged = before.exists === after.exists && before.contents === after.contents;
      if (!unchanged) continue;
      if (keepGroups) {
        const core = this.app.internalPlugins && this.app.internalPlugins.plugins
          && this.app.internalPlugins.plugins.graph && this.app.internalPlugins.plugins.graph.instance;
        // The core graph can hold a group edit which has not reached graph.json yet.
        if (core && core.options && Array.isArray(core.options.colorGroups)) {
          merged.colorGroups = core.options.colorGroups.map((group) =>
            Object.assign({}, group, { color: Object.assign({}, group.color) }));
        }
      }
      await adapter.write(this.graphPath(), JSON.stringify(merged, null, 2));
      this.syncCoreGraphOptions(merged);
      return merged;
    }
    throw new Error('graph.json changed while applying preset');
  }

  // 코어 그래프 플러그인은 graph.json을 메모리에 들고 있다가 그래프 leaf를 닫거나 다시 열 때 그 값을
  // 파일에 다시 쓴다. 파일 감시가 새 값을 전하기 전에 leaf를 다시 열면(커스텀 프리셋 적용, 1.14.4 실측
  // 다시 쓰기 0.8s·감시 1.1s) 방금 쓴 색 그룹·물리가 이전 값으로 덮였다. 메모리 값도 같이 맞춘다.
  // 프리셋이 적용 중일 때, 처음 보는 로컬 그래프에 자기 색 그룹이 없으면 전역 그래프의 색 그룹을 넣는다.
  // 사용자가 그 로컬 그래프에 정한 그룹은 덮지 않고, 한 로컬 그래프는 한 번만 본다 — 그 뒤에 사용자가
  // 그룹을 비워도 다시 채우지 않는다.
  async colorNewLocalGraphs() {
    if (this.settings.keepColorGroups === true) return;
    // 가려진 탭은 처음 볼 때까지 불러오지 않는다(1.7.2부터). 불러온 뒤에 본다.
    const fresh = this.app.workspace.getLeavesOfType('localgraph')
      .filter((leaf) => !leaf.isDeferred && !this._seenLocalGraphs.has(leaf));
    if (!fresh.length) return;
    for (const leaf of fresh) this._seenLocalGraphs.add(leaf);
    const enabled = this.app.customCss && this.app.customCss.enabledSnippets;
    const styled = enabled && typeof enabled.has === 'function'
      && [...enabled].some((id) => id.startsWith('graph-styler-') && id !== 'graph-styler-__none__');
    if (!styled) return;
    const internal = this.app.internalPlugins;
    const core = internal && internal.plugins && internal.plugins.graph && internal.plugins.graph.instance;
    const options = core && core.options && Array.isArray(core.options.colorGroups) ? core.options : await this.readGraphOptions();
    const groups = Array.isArray(options.colorGroups) ? options.colorGroups : [];
    if (!groups.length) return;
    for (const leaf of fresh) {
      const engine = leaf.view && (leaf.view.engine || leaf.view.dataEngine);
      if (!engine || typeof engine.setOptions !== 'function' || typeof engine.getOptions !== 'function') continue;
      const own = engine.getOptions().colorGroups;
      if (Array.isArray(own) && own.length) continue;
      try {
        engine.setOptions({ colorGroups: groups.map((group) => Object.assign({}, group, { color: Object.assign({}, group.color) })) });
        if (typeof engine.render === 'function') engine.render();
      } catch (e) {
        console.warn('[graph-styler] local graph colours skipped', e);
      }
    }
  }

  syncCoreGraphOptions(options) {
    const internal = this.app.internalPlugins;
    const core = internal && internal.plugins && internal.plugins.graph;
    const instance = core && core.instance;
    if (instance && instance.options && typeof instance.options === 'object') Object.assign(instance.options, options);
  }

  async installSnippet(presetId, css) {
    const adapter = this.app.vault.adapter;
    const dir = `${this.app.vault.configDir}/snippets`;
    if (!(await adapter.exists(dir))) await adapter.mkdir(dir);
    const path = `${dir}/graph-styler-${presetId}.css`;
    const isNew = !(await adapter.exists(path));
    await adapter.write(path, css);
    try {
      const customCss = this.app.customCss;
      // 전체 재스캔(readSnippets)은 파일을 새로 만들 때만 — registry 등록용. 재적용은 스킵.
      if (isNew && customCss && customCss.readSnippets) await customCss.readSnippets();
      await this.setActiveSnippet(presetId);
    } catch (e) {
      console.warn('[graph-styler] snippet enable failed; toggle it in Settings → CSS snippets', e);
    }
  }

  // engineOnly=true (라이브 드래그): 엔진 직접 갱신만, leaf 리로드(깜빡임) 스킵
  async reloadGraph(graphOptions, engineOnly, shouldRender = true, syncView = false) {
    const leaves = this.app.workspace
      .getLeavesOfType('graph')
      .concat(this.app.workspace.getLeavesOfType('localgraph'));
    if (!leaves.length) {
      if (!engineOnly) new Notice(L.openGraph);
      return false;
    }
    // 필터·표시 설정은 전역 그래프의 것이다. 로컬 그래프는 자기 필터(깊이·링크 방향 등)를 따로 두므로 보내지 않는다.
    const localOptions = Object.fromEntries(Object.entries(graphOptions)
      .filter(([key]) => key !== 'search' && !VIEW_BOOL_KEYS.includes(key)));
    const localGraphs = new Set(this.app.workspace.getLeavesOfType('localgraph'));
    for (const leaf of leaves) {
      const view = leaf.view;
      const engine = view && (view.engine || view.dataEngine);
      if (engine && typeof engine.setOptions === 'function') {
        try {
          engine.setOptions(localGraphs.has(leaf) ? localOptions : graphOptions);
          if (shouldRender && typeof engine.render === 'function') engine.render();
          if (syncView && !engineOnly) {
            const state = leaf.getViewState();
            await leaf.setViewState({ type: 'empty' });
            await leaf.setViewState(state);
          }
          continue;
        } catch (e) {
          console.warn('[graph-styler] engine.setOptions failed → reloading leaf', e);
        }
      }
      if (engineOnly) continue;
      const state = leaf.getViewState();
      // 가려진 채 아직 불러오지 않은 로컬 그래프는 엔진이 없다. 열 때 쓸 설정에 넣어 두지 않으면 점 색만 예전 그대로였다.
      if (leaf.isDeferred && localGraphs.has(leaf)) {
        state.state = Object.assign({}, state.state, { options: Object.assign({}, state.state && state.state.options, localOptions) });
      }
      await leaf.setViewState({ type: 'empty' });
      await leaf.setViewState(state);
    }
    return true;
  }

  ensureLiveStyle() {
    if (!this.liveStyle) {
      this.liveStyle = document.head.createEl('style', { attr: { 'data-graph-styler': 'live' } });
      this.register(() => {
        if (this.liveStyle) {
          this.liveStyle.remove();
          this.liveStyle = null;
        }
      });
    }
  }

  // 라이브 미리보기: 디스크 I/O 0. 글로우/색=주입 <style>, forces/색그룹=engine(메모리).
  previewLive(preset, preserveAppearance = false) {
    const current = preserveAppearance && this.currentPreset;
    if (current) preset = Object.assign({}, preset, { palette: current.palette, colors: current.colors });
    const graphOptions = graphOptionsForPreset(preset);
    if (this.settings.keepColorGroups === true) {
      delete graphOptions.colorGroups;
    } else if (!current && preset.colors.length) {
      const queries = this.getColorQueries(preset.colors.length);
      if (queries.length) {
        graphOptions.colorGroups = makeGroups(queries, preset.colors);
        preset = Object.assign({}, preset, { palette: this.paletteWithGroups(preset) });
      }
    }
    this.ensureLiveStyle();
    this.liveStyle.textContent = makeGlowCss(preset.palette);
    if (preset.applyForces) this.currentForceOptions = forceOptionsFromGraph(graphOptions);
    this.previewGraphOptions = Object.assign({}, graphOptions);
    this.currentPreset = Object.assign({}, preset, { graph: Object.assign({}, current && current.graph, graphOptions) });
    const leaves = this.app.workspace
      .getLeavesOfType('graph')
      .concat(this.app.workspace.getLeavesOfType('localgraph'));
    for (const leaf of leaves) {
      const engine = leaf.view && (leaf.view.engine || leaf.view.dataEngine);
      if (engine && typeof engine.setOptions === 'function') {
        try {
          engine.setOptions(graphOptions);
          if ((preset.applyForces || graphOptions.colorGroups)
            && typeof engine.render === 'function') engine.render();
        } catch (_) { /* engine API drift — preview just skips */ }
      }
    }
    Promise.resolve(this.refresh3d()).catch((error) => console.error('[graph-styler] 3D preview failed', error));
  }

  async restore() {
    if (this._applying && this._applyIdle) await this._applyIdle;
    const adapter = this.app.vault.adapter;
    const bak = `${this.graphPath()}.styler-bak`;
    if (!(await adapter.exists(bak))) {
      new Notice(L.noBackup);
      return;
    }
    if (typeof window.confirm === 'function' && !window.confirm(L.restoreConfirm)) return;
    const original = await adapter.read(bak);
    await adapter.write(this.graphPath(), original);
    this.previewGraphOptions = null;
    await this.setActiveSnippet('__none__');
    if (this.liveStyle) this.liveStyle.textContent = '';
    let originalOptions = {};
    try {
      originalOptions = JSON.parse(original);
    } catch (_) {
      originalOptions = {};
    }
    this.currentForceOptions = forceOptionsFromGraph(originalOptions);
    this.currentPreset = null;
    // 원본에 색 그룹이 없으면 열린 그래프에 프리셋 색이 남지 않도록 비운다.
    const restoredOptions = Object.assign({ colorGroups: [] }, originalOptions);
    this.syncCoreGraphOptions(restoredOptions);
    await this.reloadGraph(restoredOptions);
    this.refreshViews();
    await this.refresh3d();
    new Notice(L.restored);
  }
};

// 플러그인 로더는 module.exports(클래스)만 쓴다. 공유 코드·3D 그래프 함수는 테스트용으로 붙여 둔다.
module.exports.encodeShareCode = encodeShareCode;
module.exports.decodeShareCode = decodeShareCode;
module.exports.presetFromRaw = presetFromRaw;
module.exports.graphData3d = graphData3d;
module.exports.graphDataFromRenderer3d = graphDataFromRenderer3d;
module.exports.graphRenderer3d = graphRenderer3d;
module.exports.validGraph3dOptions = validGraph3dOptions;
module.exports.neighborhood3d = neighborhood3d;
module.exports.subgraph3d = subgraph3d;
module.exports.landmarks3d = landmarks3d;
module.exports.nameAlpha3d = nameAlpha3d;
module.exports.placeNames3d = placeNames3d;
module.exports.fitCamera3d = fitCamera3d;
module.exports.orbitalCenterIndex3d = orbitalCenterIndex3d;
module.exports.orbitalCenterStatus3d = orbitalCenterStatus3d;
module.exports.OrbitalCenterModal = OrbitalCenterModal;
module.exports.orbitalPositions3d = orbitalPositions3d;
module.exports.globePositions3d = globePositions3d;
module.exports.globeLineGeometry3d = globeLineGeometry3d;
module.exports.globeGuideGeometry3d = globeGuideGeometry3d;
module.exports.packGlobeThickPairs3d = packGlobeThickPairs3d;
module.exports.colorGroupTest3d = colorGroupTest3d;
module.exports.initialPositions3d = initialPositions3d;
module.exports.forceLayout3d = forceLayout3d;
module.exports.LAYOUT_WORKER_3D = LAYOUT_WORKER_3D;
module.exports.applyCssFilter = applyCssFilter;
module.exports.Graph3DView = Graph3DView;
module.exports.parseCssColor = parseCssColor;
module.exports.displayRatio3d = displayRatio3d;
module.exports.forceCurve3d = forceCurve3d;
module.exports.layoutParams3d = layoutParams3d;
module.exports.lineMode3d = lineMode3d;
