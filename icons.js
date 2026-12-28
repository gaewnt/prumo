(function (global) {
  'use strict';

  var SVG_PATHS = {
    'home': '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
    'compass': '<circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    'book-open': '<path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z"/>',
    'wallet': '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/><path d="M17 13h4v2h-4a1 1 0 0 1 0-2z"/>',
    'heart': '<path d="M19.5 12.572l-7.5 7.428-7.5-7.428A5 5 0 1 1 12 6.006a5 5 0 1 1 7.5 6.572"/>',
    'dumbbell': '<path d="M6.5 6.5v11"/><path d="M17.5 6.5v11"/><path d="M3.5 8.5v7"/><path d="M20.5 8.5v7"/><path d="M6.5 12h11"/><path d="M2 12h1.5"/><path d="M20.5 12H22"/>',
    'settings': '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    'smartphone': '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    'cloud': '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/>',
    'cloud-check': '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/><path d="M9 13l2 2 4-4"/>',
    'refresh': '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
    'wifi-off': '<path d="M2 2l20 20"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/><path d="M10.71 5.05A16 16 0 0 1 22.58 9"/><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/><path d="M12 20h.01"/>',
    'alert-triangle': '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    'save': '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
    'user': '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    'sun': '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="M4.93 4.93l1.41 1.41"/><path d="M17.66 17.66l1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="M6.34 17.66l-1.41 1.41"/><path d="M19.07 4.93l-1.41 1.41"/>',
    'moon': '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    'sunrise': '<path d="M17 18a5 5 0 0 0-10 0"/><path d="M12 9V2"/><path d="M4.22 10.22l1.42 1.42"/><path d="M1 18h2"/><path d="M21 18h2"/><path d="M18.36 11.64l1.42-1.42"/><path d="M23 22H1"/><path d="M8 6l4-4 4 4"/>',
    'x': '<path d="M18 6L6 18"/><path d="M6 6l12 12"/>',
    'trash': '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    'upload': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    'inbox': '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    'trending-up': '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    'trending-down': '<polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/>',
    'pie-chart': '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
    'bar-chart': '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
    'target': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    'receipt': '<path d="M5 2v20l3-2 2 2 2-2 2 2 2-2 3 2V2l-3 2-2-2-2 2-2-2-2 2z"/><path d="M9 8h6"/><path d="M9 12h6"/><path d="M9 16h4"/>',
    'calendar': '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    'clock': '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/>',
    'droplet': '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
    'bed': '<path d="M2 18v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M2 14h20"/><path d="M6 14v-3h5v3"/><path d="M2 18v2"/><path d="M22 18v2"/>',
    'utensils': '<path d="M4 3v7a2 2 0 0 0 2 2h1v9"/><path d="M7 3v5"/><path d="M10 3v7a2 2 0 0 1-2 2H7"/><path d="M16 3v18"/><path d="M16 3a4 4 0 0 1 4 4v5h-4"/>',
    'stethoscope': '<path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6 6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"/><path d="M8 15v1a6 6 0 0 0 6 6 6 6 0 0 0 6-6v-4"/><circle cx="20" cy="10" r="2"/>',
    'activity': '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    'folder': '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    'building': '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>',
    'link': '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    'arrow-up-right': '<line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/>',
    'award': '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/>',
    'ruler': '<path d="M21.3 8.7l-6-6a1 1 0 0 0-1.4 0l-11.2 11.2a1 1 0 0 0 0 1.4l6 6a1 1 0 0 0 1.4 0L21.3 10.1a1 1 0 0 0 0-1.4z"/><path d="M7.5 10.5l2 2"/><path d="M10.5 7.5l2 2"/><path d="M13.5 4.5l2 2"/><path d="M4.5 13.5l2 2"/>',
    'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/>',
    'layers': '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    'key': '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M21 2l-9.6 9.6"/><path d="M15.5 7.5l3 3L22 7l-3-3"/>',
    'sparkles': '<path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
    'check-circle': '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    'briefcase': '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    'pin': '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
    'bike': '<circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>',
    'heart-handshake': '<path d="M19.5 12.572l-7.5 7.428-7.5-7.428A5 5 0 1 1 12 6.006a5 5 0 1 1 7.5 6.572"/><path d="M9 12l2 2 4-4"/>',
    'bandaid': '<path d="M18.12 5.88a4 4 0 0 1 0 5.66l-6.58 6.58a4 4 0 0 1-5.66-5.66l6.58-6.58a4 4 0 0 1 5.66 0z"/><path d="M10 12h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M14 12h.01"/>',
    'mood-great': '<circle cx="12" cy="12" r="9"/><path d="M9 9.5h.01"/><path d="M15 9.5h.01"/><path d="M8 14a4.2 4.2 0 0 0 8 0z"/>',
    'mood-good': '<circle cx="12" cy="12" r="9"/><path d="M9 10h.01"/><path d="M15 10h.01"/><path d="M9 14.5a3.5 3.5 0 0 0 6 0"/>',
    'mood-neutral': '<circle cx="12" cy="12" r="9"/><path d="M9 10h.01"/><path d="M15 10h.01"/><line x1="9" y1="15" x2="15" y2="15"/>',
    'mood-tired': '<circle cx="12" cy="12" r="9"/><path d="M8 10h2"/><path d="M14 10h2"/><path d="M9.5 16a3 3 0 0 1 5 0"/>',
    'mood-stressed': '<circle cx="12" cy="12" r="9"/><path d="M8 9l2 1.5L8 12"/><path d="M16 9l-2 1.5L16 12"/><path d="M9 16c.8-.8 2-.8 3 0s2.2.8 3 0"/>'
  };

  var LEGACY_EMOJI_MAP = {
    '💼': 'briefcase',
    '📚': 'book-open',
    '📘': 'book-open',
    '💰': 'wallet',
    '❤️': 'heart',
    '❤': 'heart',
    '🏋️': 'dumbbell',
    '🏋': 'dumbbell',
    '🧭': 'compass',
    '🏃': 'activity',
    '🧘': 'sparkles',
    '🚴': 'bike',
    '🏅': 'award',
    '📌': 'pin',
    '✨': 'sparkles',
    '🎯': 'target',
    '🌅': 'sunrise',
    '🏠': 'home',
    '⚙️': 'settings',
    '⚙': 'settings',
    '📲': 'smartphone',
    '☁️': 'cloud',
    '☁': 'cloud',
    '🔄': 'refresh',
    '📴': 'wifi-off',
    '⚠️': 'alert-triangle',
    '⚠': 'alert-triangle',
    '💾': 'save',
    '👤': 'user',
    '📱': 'smartphone',
    '⬇️': 'download',
    '⬇': 'download',
    '⬆️': 'upload',
    '⬆': 'upload',
    '📥': 'inbox',
    '📈': 'trending-up',
    '📉': 'trending-down',
    '🍩': 'pie-chart',
    '📊': 'bar-chart',
    '🧾': 'receipt',
    '📅': 'calendar',
    '⏱️': 'clock',
    '⏱': 'clock',
    '💧': 'droplet',
    '😴': 'bed',
    '🥗': 'utensils',
    '🩺': 'stethoscope',
    '📁': 'folder',
    '📂': 'folder',
    '🏥': 'building',
    '🔗': 'link',
    '📏': 'ruler',
    '📝': 'file-text',
    '🧩': 'layers',
    '🔑': 'key',
    '✅': 'check-circle',
    '🗑️': 'trash',
    '🗑': 'trash',
    '🙏': 'heart-handshake',
    '🩹': 'bandaid',
    '🌙': 'moon',
    '☀️': 'sun',
    '☀': 'sun',
    '😄': 'mood-great',
    '🙂': 'mood-good',
    '😐': 'mood-neutral',
    '😣': 'mood-stressed'
  };

  function resolveName(nameOrEmoji) {
    if (!nameOrEmoji) return 'pin';
    var raw = String(nameOrEmoji).trim();
    if (SVG_PATHS[raw]) return raw;
    if (LEGACY_EMOJI_MAP[raw]) return LEGACY_EMOJI_MAP[raw];
    return 'pin';
  }

  function svg(nameOrEmoji, extraClass) {
    var name = resolveName(nameOrEmoji);
    var body = SVG_PATHS[name] || SVG_PATHS['pin'];
    var cls = 'ui-ico' + (extraClass ? ' ' + extraClass : '');
    return '<svg class="' + cls + '" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  var AREA_ICON_OPTIONS = [
    { key: 'briefcase', label: 'Carreira' },
    { key: 'book-open', label: 'Estudos' },
    { key: 'wallet', label: 'Finanças' },
    { key: 'heart', label: 'Saúde' },
    { key: 'dumbbell', label: 'Corpo' },
    { key: 'compass', label: 'Pessoal' },
    { key: 'sparkles', label: 'Criatividade' },
    { key: 'target', label: 'Metas' },
    { key: 'home', label: 'Casa' },
    { key: 'pin', label: 'Geral' }
  ];

  var MODALITY_ICON_OPTIONS = [
    { key: 'dumbbell', label: 'Musculação' },
    { key: 'activity', label: 'Corrida / Cardio' },
    { key: 'sparkles', label: 'Yoga / Mobilidade' },
    { key: 'bike', label: 'Ciclismo' },
    { key: 'award', label: 'Esporte' },
    { key: 'heart', label: 'Aeróbico' },
    { key: 'target', label: 'Funcional' },
    { key: 'ruler', label: 'Alongamento' }
  ];

  function renderIconPicker(inputId, selectedKey, options) {
    var current = resolveName(selectedKey || (options[0] && options[0].key));
    var html = '<input type="hidden" id="' + inputId + '" value="' + current + '">';
    html += '<div class="icon-picker-grid" data-icon-picker-for="' + inputId + '">';
    options.forEach(function (opt) {
      var active = opt.key === current;
      html += '<button type="button" class="icon-picker-btn ' + (active ? 'selected' : '') + '" data-pick-icon="' + opt.key + '" data-target="' + inputId + '" title="' + opt.label + '" aria-label="' + opt.label + '" aria-pressed="' + (active ? 'true' : 'false') + '">' + svg(opt.key, 'ui-ico-md') + '</button>';
    });
    html += '</div>';
    return html;
  }

  global.PrumoIcons = {
    svg: svg,
    resolveName: resolveName,
    AREA_ICON_OPTIONS: AREA_ICON_OPTIONS,
    MODALITY_ICON_OPTIONS: MODALITY_ICON_OPTIONS,
    renderIconPicker: renderIconPicker
  };
})(window);
