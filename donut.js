(function() {
  if (window.__nexusAiDonutInitialized) return;
  window.__nexusAiDonutInitialized = true;

  let currentSelectedText = "";
  let hostEl = null;
  let shadow = null;
  let donutContainer = null;
  let isMenuOpen = false;
  let currentView = "main"; // "main" ou "translate"
  let loadedMenus = (typeof DEFAULT_MENUS !== 'undefined') ? DEFAULT_MENUS : [];
  let isDonutEnabled = true;
  let donutTriggerKey = (typeof DEFAULT_DONUT_KEY !== 'undefined') ? DEFAULT_DONUT_KEY : "Shift";
  let isScreenOcrEnabled = true;
  let screenOcrShortcutSetting = {
    key: 'x',
    code: 'KeyX',
    keyCode: 88,
    shiftKey: true,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    label: 'Shift + X'
  };
  let openTimestamp = 0;

  // Variables d'état pour les fonctionnalités avancées (Streaming, Diff, Audio, Historique, Refinement)
  let lastUsedPromptTemplate = "";
  let currentResultText = "";
  let currentSourceText = "";
  let currentPromptTitle = "Traitement IA";
  let isDiffMode = false;
  let isSpeaking = false;
  let currentAudio = null;
  let ttsSessionId = 0;
  let speechRateSetting = 1.0;
  let speechVoiceSetting = "";
  let lastUsedLocalModel = "";

  // Variables d'état et menus pour le mode Vision Image (Appui long clic droit sur image)
  let isImageMode = false;
  let targetImageElement = null;
  let targetImageDataUrl = null;
  let lastUsedImageUrl = null;
  let isCurrentResultOcr = false;
  let loadedImageMenus = (typeof DEFAULT_IMAGE_MENUS !== 'undefined') ? JSON.parse(JSON.stringify(DEFAULT_IMAGE_MENUS)) : [];

  // Suivi robuste des touches clavier et de la position souris
  let isAltPressed = false;
  let isCtrlPressed = false;
  let isShiftPressed = false;
  let lastMouseX = window.innerWidth / 2;
  let lastMouseY = window.innerHeight / 2;

  // Variables pour le long clic droit
  let rightClickTimer = null;
  let didTriggerLongRightClick = false;
  let rightClickStartX = 0;
  let rightClickStartY = 0;

  document.addEventListener('mousemove', (e) => {
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;

    // Annule le long clic si la souris se déplace pendant le maintien
    if (rightClickTimer) {
      const dist = Math.hypot(e.clientX - rightClickStartX, e.clientY - rightClickStartY);
      if (dist > 8) {
        clearTimeout(rightClickTimer);
        rightClickTimer = null;
      }
    }
  }, { passive: true });

  // Informations sur la zone de texte ciblée (pour remplacement sécurisé)
  let targetEditableInfo = {
    element: null,
    type: null, // "input" | "contenteditable"
    start: 0,
    end: 0,
    range: null,
    text: "",
    isEditable: false
  };

  function isElementEditable(el) {
    if (!el || !(el instanceof Element)) return false;
    if (el.tagName === 'TEXTAREA') {
      return !el.readOnly && !el.disabled;
    }
    if (el.tagName === 'INPUT') {
      const type = (el.type || 'text').toLowerCase();
      const nonTextTypes = ['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit'];
      if (nonTextTypes.includes(type)) return false;
      return !el.readOnly && !el.disabled;
    }
    if (el.isContentEditable) return true;
    if (el.closest && el.closest('[contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"]')) return true;
    if (el.ownerDocument && el.ownerDocument.designMode === 'on') return true;
    return false;
  }

  function findTargetImage(el) {
    if (!el || !(el instanceof Element)) return null;

    // 1. L'élément cliqué est directement une balise <img>
    if (el.tagName === 'IMG') return el;

    // 2. Balise <picture> ou élément enfant direct dans un <picture>
    if (el.tagName === 'PICTURE') {
      const img = el.querySelector('img');
      if (img) return img;
    }
    const closestPicture = el.closest('picture');
    if (closestPicture) {
      const img = closestPicture.querySelector('img');
      if (img) return img;
    }

    // 3. Conteneur graphique dédié (ex: <figure>, <a href="..."> ou <div class="img-box">)
    // RÈGLE STRICTE : Ne doit PAS être un conteneur éditorial ou contenir du texte
    const textContent = (el.innerText || el.textContent || "").trim();
    if (textContent.length <= 2) {
      // Si l'élément a une seule balise <img> comme enfant direct ou immédiat
      if (el.children.length === 1 && el.firstElementChild && el.firstElementChild.tagName === 'IMG') {
        return el.firstElementChild;
      }
      if (el.tagName === 'FIGURE' || el.tagName === 'A') {
        const directImg = el.querySelector(':scope > img');
        if (directImg) return directImg;
      }

      // 4. Image d'arrière-plan CSS UNIQUEMENT si l'élément est purement graphique (sans texte)
      try {
        const style = window.getComputedStyle(el);
        const bg = style.backgroundImage;
        if (bg && bg !== 'none' && bg.includes('url(')) {
          return el;
        }
      } catch (e) {}
    }

    return null;
  }

  async function getImageDataUrl(imgEl) {
    if (!imgEl) return null;

    if (imgEl.tagName === 'IMG') {
      if (imgEl.src && imgEl.src.startsWith('data:image')) {
        return imgEl.src;
      }

      // Tentative de dessin sur canvas pour récupérer le Base64
      try {
        const canvas = document.createElement('canvas');
        const maxDim = 1024;
        let w = imgEl.naturalWidth || imgEl.width || 400;
        let h = imgEl.naturalHeight || imgEl.height || 400;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = Math.max(w, 10);
        canvas.height = Math.max(h, 10);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(imgEl, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        if (dataUrl && dataUrl.startsWith('data:image')) {
          return dataUrl;
        }
      } catch (e) {
        // En cas de tainted canvas (CORS), on renvoie l'URL directe que background.js fetchera
      }

      return imgEl.currentSrc || imgEl.src;
    }

    // Élément avec background-image
    try {
      const style = window.getComputedStyle(imgEl);
      const bg = style.backgroundImage;
      const match = bg.match(/url\(['"]?(.*?)['"]?\)/);
      if (match && match[1]) {
        return match[1];
      }
    } catch (e) {}

    return null;
  }

  // Récupération universelle du texte sélectionné avec mémorisation de l'élément modifiable
  function getSelectedText() {
    // 1. Priorité absolue aux champs de saisie actifs (<textarea>, <input>)
    const activeEl = document.activeElement;
    if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA') && isElementEditable(activeEl)) {
      const s = activeEl.selectionStart;
      const e = activeEl.selectionEnd;
      if (typeof s === 'number' && typeof e === 'number' && s !== e) {
        const start = Math.min(s, e);
        const end = Math.max(s, e);
        const text = activeEl.value.substring(start, end).trim();
        if (text.length > 0) {
          targetEditableInfo = {
            element: activeEl,
            type: "input",
            start: start,
            end: end,
            range: null,
            text: text,
            isEditable: true
          };
          return text;
        }
      }
    }

    // 2. Sélection standard dans le document (DOM standard ou contenteditable)
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const text = selection.toString().trim();
      if (text.length > 0) {
        const range = selection.getRangeAt(0);
        let container = range.commonAncestorContainer;
        if (container && container.nodeType === Node.TEXT_NODE) {
          container = container.parentElement;
        }

        const isEditable = isElementEditable(container);
        targetEditableInfo = {
          element: isEditable ? container : null,
          type: isEditable ? "contenteditable" : null,
          start: 0,
          end: 0,
          range: range.cloneRange(),
          text: text,
          isEditable: isEditable
        };
        return text;
      }
    }

    return "";
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Alt') isAltPressed = true;
    if (e.key === 'Control') isCtrlPressed = true;
    if (e.key === 'Shift') isShiftPressed = true;

    // Déclenchement instantané si du texte est déjà sélectionné et qu'on appuie sur SHIFT (ou la touche configurée)
    if (isDonutEnabled && !isMenuOpen) {
      const isTriggerKey = 
        (donutTriggerKey === 'Shift' && e.key === 'Shift') ||
        (donutTriggerKey === 'Control' && (e.key === 'Control' || e.key === 'Meta')) ||
        (donutTriggerKey === 'Alt' && e.key === 'Alt');

      if (isTriggerKey) {
        const text = getSelectedText();
        if (text.length > 1) {
          currentSelectedText = text;
          openDonutAt(lastMouseX, lastMouseY);
        }
      }
    }
  }, true);

  window.addEventListener('keyup', (e) => {
    if (e.key === 'Alt') isAltPressed = false;
    if (e.key === 'Control') isCtrlPressed = false;
    if (e.key === 'Shift') isShiftPressed = false;
  }, true);

  window.addEventListener('blur', () => {
    isAltPressed = false;
    isCtrlPressed = false;
    isShiftPressed = false;
  });

  // Chargement des préférences utilisateur
  chrome.storage.local.get(['customMenus', 'customImageMenus', 'enableDonut', 'donutKey', 'enableScreenOcr', 'screenOcrShortcut', 'speechRate', 'speechVoice'], (res) => {
    if (res.customMenus && res.customMenus.length > 0) {
      loadedMenus = res.customMenus;
    }
    if (res.customImageMenus && res.customImageMenus.length > 0) {
      loadedImageMenus = res.customImageMenus;
    }
    if (res.enableDonut !== undefined) {
      isDonutEnabled = res.enableDonut;
    }
    if (res.donutKey) {
      donutTriggerKey = res.donutKey;
    }
    if (res.enableScreenOcr !== undefined) {
      isScreenOcrEnabled = !!res.enableScreenOcr;
    }
    if (res.screenOcrShortcut && res.screenOcrShortcut.key) {
      screenOcrShortcutSetting = res.screenOcrShortcut;
    }
    if (res.speechRate !== undefined) {
      speechRateSetting = parseFloat(res.speechRate) || 1.0;
    }
    if (res.speechVoice) {
      speechVoiceSetting = res.speechVoice;
    }
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local') {
      if (changes.customMenus) {
        loadedMenus = changes.customMenus.newValue || DEFAULT_MENUS;
      }
      if (changes.customImageMenus) {
        loadedImageMenus = changes.customImageMenus.newValue || (typeof DEFAULT_IMAGE_MENUS !== 'undefined' ? DEFAULT_IMAGE_MENUS : []);
      }
      if (changes.enableDonut !== undefined) {
        isDonutEnabled = changes.enableDonut.newValue;
        if (!isDonutEnabled) closeAll();
      }
      if (changes.donutKey) {
        donutTriggerKey = changes.donutKey.newValue;
      }
      if (changes.enableScreenOcr !== undefined) {
        isScreenOcrEnabled = !!changes.enableScreenOcr.newValue;
      }
      if (changes.screenOcrShortcut && changes.screenOcrShortcut.newValue) {
        screenOcrShortcutSetting = changes.screenOcrShortcut.newValue;
      }
      if (changes.speechRate !== undefined) {
        speechRateSetting = parseFloat(changes.speechRate.newValue) || 1.0;
      }
      if (changes.speechVoice) {
        speechVoiceSetting = changes.speechVoice.newValue || "";
      }
    }
  });

  function createDonutDOM() {
    if (hostEl) return;

    hostEl = document.createElement('div');
    hostEl.id = 'nexus-ai-donut-root';
    // Position fixed avec largeur et hauteur nulles pour ne JAMAIS bloquer le document sous-jacent
    hostEl.style.cssText = 'all: initial; position: fixed; top: 0; left: 0; width: 0; height: 0; pointer-events: none; z-index: 2147483647;';
    document.documentElement.appendChild(hostEl);

    shadow = hostEl.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
      
      .nexus-donut-wrap {
        position: fixed;
        width: 270px;
        height: 270px;
        transform: translate(-50%, -50%) scale(0.5);
        opacity: 0;
        display: none;
        pointer-events: none;
        align-items: center;
        justify-content: center;
        user-select: none;
        transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.16s ease;
      }

      .nexus-donut-wrap.active {
        display: flex;
        pointer-events: auto;
        opacity: 1;
        transform: translate(-50%, -50%) scale(1);
      }

      .nexus-donut-wrap.closing {
        opacity: 0 !important;
        transform: translate(-50%, -50%) scale(0.85) !important;
      }

      /* Halo circulaire d'arrière-plan */
      .donut-halo {
        position: absolute;
        width: 215px;
        height: 215px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(16, 17, 24, 0.95) 40%, rgba(26, 28, 38, 0.92) 80%);
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.65), 0 0 25px rgba(26, 115, 232, 0.35), inset 0 0 15px rgba(255, 255, 255, 0.1);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 2px solid rgba(255, 255, 255, 0.22);
        pointer-events: none;
      }

      /* Centre actif du Donut */
      .donut-center {
        position: absolute;
        width: 66px;
        height: 66px;
        border-radius: 50%;
        background: #12131a;
        border: 2px solid rgba(26, 115, 232, 0.85);
        box-shadow: 0 4px 18px rgba(0,0,0,0.6), 0 0 14px rgba(26, 115, 232, 0.5);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        z-index: 5;
        transition: transform 0.15s ease, background 0.15s ease, border-color 0.15s ease;
        text-align: center;
        padding: 4px;
        overflow: hidden;
      }
      .donut-center:hover {
        transform: scale(1.08);
        border-color: #60a5fa;
      }
      .donut-center img {
        width: 24px;
        height: 24px;
        pointer-events: none;
      }
      .donut-center .center-title {
        color: #ffffff;
        font-size: 11px;
        font-weight: 700;
        margin-top: 2px;
        white-space: nowrap;
        text-overflow: ellipsis;
        max-width: 58px;
        overflow: hidden;
        pointer-events: none;
        line-height: 1.1;
      }
      .donut-center .center-icon {
        font-size: 22px;
        line-height: 1;
        pointer-events: none;
      }
      .donut-center .back-icon {
        color: white;
        font-size: 22px;
        font-weight: bold;
        line-height: 1;
        pointer-events: none;
      }

      /* Boutons d'action radiaux positionnés en cercle */
      .donut-item {
        position: absolute;
        width: 48px;
        height: 48px;
        border-radius: 50%;
        background: #20222a;
        border: 2px solid rgba(255, 255, 255, 0.22);
        box-shadow: 0 4px 14px rgba(0,0,0,0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 22px;
        cursor: pointer;
        transform: translate(var(--tx), var(--ty)) scale(1);
        transition: transform 0.15s cubic-bezier(0.2, 0.9, 0.3, 1.2), background 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
        z-index: 6;
      }
      .donut-item:hover {
        transform: translate(var(--tx), var(--ty)) scale(1.22);
        background: #1a73e8;
        border-color: #ffffff;
        box-shadow: 0 0 22px rgba(26, 115, 232, 0.95);
      }

      /* Indicateur vert pour sous-menu */
      .has-sub::after {
        content: '';
        position: absolute;
        bottom: 2px;
        right: 2px;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #34a853;
        box-shadow: 0 0 6px #34a853;
      }

      /* Boîte flottante de réponse IA locale (LM Studio / Ollama) */
      .nexus-local-card {
        position: fixed;
        width: 460px;
        max-width: calc(100vw - 30px);
        max-height: 520px;
        background: #181920;
        color: #f0f2f5;
        border: 1px solid rgba(99, 102, 241, 0.45);
        border-radius: 14px;
        box-shadow: 0 16px 45px rgba(0, 0, 0, 0.65), 0 0 25px rgba(99, 102, 241, 0.25);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        z-index: 2147483647;
        pointer-events: auto;
        display: none;
        flex-direction: column;
        overflow: hidden;
        animation: cardPopIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        font-size: 14px;
        line-height: 1.5;
        user-select: text;
      }
      @keyframes cardPopIn {
        from { opacity: 0; transform: scale(0.92) translateY(8px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }
      .nexus-local-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 9px 12px;
        background: rgba(99, 102, 241, 0.14);
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        cursor: grab;
        user-select: none;
        -webkit-user-select: none;
      }
      .nexus-local-header:active {
        cursor: grabbing;
      }
      .nexus-drag-grip {
        font-size: 14px;
        opacity: 0.6;
        cursor: grab;
        display: inline-flex;
        align-items: center;
        margin-right: 2px;
      }
      .nexus-local-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 600;
        font-size: 13.5px;
        color: #e0e7ff;
      }
      .nexus-local-badge {
        font-size: 10px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 10px;
        background: #4f46e5;
        color: white;
      }
      .nexus-header-actions {
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .nexus-header-btn {
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: #cbd5e1;
        border-radius: 6px;
        padding: 3px 8px;
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.15s ease;
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .nexus-header-btn:hover {
        background: rgba(255, 255, 255, 0.18);
        color: #ffffff;
      }
      .nexus-header-btn.active {
        background: #4f46e5;
        border-color: #6366f1;
        color: #ffffff;
      }
      .nexus-local-close {
        background: none;
        border: none;
        color: #94a3b8;
        cursor: pointer;
        font-size: 16px;
        padding: 2px 6px;
        border-radius: 4px;
        line-height: 1;
      }
      .nexus-local-close:hover {
        color: #ef4444;
        background: rgba(239, 68, 68, 0.15);
      }
      .nexus-local-body {
        padding: 14px 16px;
        overflow-y: auto;
        max-height: 300px;
        white-space: pre-wrap;
        word-break: break-word;
        font-size: 13.5px;
        color: #e2e8f0;
        position: relative;
      }
      .nexus-stream-cursor {
        display: inline-block;
        width: 7px;
        height: 14px;
        background: #818cf8;
        vertical-align: text-bottom;
        margin-left: 2px;
        animation: streamBlink 0.75s infinite;
      }
      @keyframes streamBlink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0; }
      }
      .nexus-diff-del {
        background: rgba(239, 68, 68, 0.25);
        color: #f87171;
        text-decoration: line-through;
        padding: 1px 3px;
        border-radius: 3px;
        margin: 0 1px;
      }
      .nexus-diff-ins {
        background: rgba(16, 185, 129, 0.25);
        color: #34d399;
        text-decoration: none;
        font-weight: 600;
        padding: 1px 3px;
        border-radius: 3px;
        margin: 0 1px;
      }
      .nexus-quick-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 7px 12px;
        background: rgba(0, 0, 0, 0.22);
        border-top: 1px solid rgba(255, 255, 255, 0.06);
      }
      .nexus-chip {
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: #cbd5e1;
        padding: 3px 9px;
        border-radius: 12px;
        font-size: 11px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.15s ease;
        user-select: none;
      }
      .nexus-chip:hover {
        background: rgba(99, 102, 241, 0.25);
        border-color: #6366f1;
        color: #ffffff;
        transform: translateY(-1px);
      }
      .nexus-local-loading {
        display: flex;
        align-items: center;
        gap: 10px;
        color: #818cf8;
        font-weight: 500;
        padding: 6px 0;
      }
      .nexus-spinner {
        width: 16px;
        height: 16px;
        border: 2px solid rgba(99, 102, 241, 0.25);
        border-top-color: #6366f1;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }
      @keyframes spin {
        to { transform: rotate(360deg); }
      }
      .nexus-local-footer {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 7px;
        padding: 8px 12px;
        background: rgba(0, 0, 0, 0.32);
        border-top: 1px solid rgba(255, 255, 255, 0.06);
      }
      .nexus-btn-footer {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 6px 11px;
        border-radius: 6px;
        border: 1px solid rgba(255, 255, 255, 0.15);
        background: rgba(255, 255, 255, 0.06);
        color: #e2e8f0;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .nexus-btn-footer:hover {
        background: rgba(255, 255, 255, 0.15);
        color: white;
      }
      .nexus-btn-replace {
        background: #059669;
        border-color: #10b981;
        color: #ffffff;
        font-weight: 600;
      }
      .nexus-btn-replace:hover:not(:disabled) {
        background: #047857;
        border-color: #34d399;
        color: #ffffff;
      }
      .nexus-btn-replace:disabled,
      .nexus-btn-replace.disabled {
        opacity: 0.38 !important;
        cursor: not-allowed !important;
        background: rgba(255, 255, 255, 0.05) !important;
        border-color: rgba(255, 255, 255, 0.12) !important;
        color: #94a3b8 !important;
        pointer-events: auto !important;
      }
      .nexus-btn-speak.speaking {
        background: #dc2626 !important;
        border-color: #ef4444 !important;
        color: #ffffff !important;
        animation: pulseSpeaking 1.5s infinite;
      }
      @keyframes pulseSpeaking {
        0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.5); }
        50% { box-shadow: 0 0 0 6px rgba(239, 68, 68, 0); }
      }
      .nexus-btn-primary {
        background: #4f46e5;
        border-color: #6366f1;
      }
      .nexus-btn-primary:hover {
        background: #4338ca;
      }

      .nexus-btn-translate {
        background: rgba(59, 130, 246, 0.16);
        border-color: rgba(59, 130, 246, 0.42);
        color: #93c5fd;
        font-weight: 600;
      }
      .nexus-btn-translate:hover {
        background: #2563eb;
        border-color: #3b82f6;
        color: #ffffff;
        box-shadow: 0 0 14px rgba(59, 130, 246, 0.55);
      }

      /* Popover élégant pour la sélection de la langue de traduction OCR */
      .nexus-lang-popover {
        position: absolute;
        bottom: 54px;
        right: 120px;
        background: #1b1c24;
        border: 1px solid rgba(255, 255, 255, 0.18);
        border-radius: 10px;
        padding: 6px;
        box-shadow: 0 14px 34px rgba(0, 0, 0, 0.8), 0 0 16px rgba(59, 130, 246, 0.3);
        display: flex;
        flex-direction: column;
        gap: 3px;
        z-index: 200;
        min-width: 180px;
        max-height: 230px;
        overflow-y: auto;
        animation: popoverFadeIn 0.15s ease-out;
      }
      @keyframes popoverFadeIn {
        from { opacity: 0; transform: translateY(6px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .nexus-lang-popover-header {
        font-size: 11px;
        font-weight: 700;
        color: #94a3b8;
        padding: 4px 8px 6px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        text-transform: uppercase;
        letter-spacing: 0.5px;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .nexus-lang-item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 7px 10px;
        border-radius: 6px;
        background: transparent;
        border: none;
        color: #e2e8f0;
        font-size: 12.5px;
        font-weight: 500;
        cursor: pointer;
        text-align: left;
        transition: all 0.12s ease;
        width: 100%;
      }
      .nexus-lang-item:hover {
        background: rgba(59, 130, 246, 0.22);
        color: #ffffff;
        transform: translateX(2px);
      }

      /* Volet Historique dans la boîte */
      .nexus-history-panel {
        display: none;
        position: absolute;
        top: 40px;
        left: 0;
        right: 0;
        bottom: 0;
        background: #181920;
        z-index: 100;
        flex-direction: column;
        padding: 12px;
        overflow: hidden;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
      }
      .nexus-history-panel.open {
        display: flex;
        animation: historySlide 0.15s ease-out;
      }
      @keyframes historySlide {
        from { opacity: 0; transform: translateY(-6px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .nexus-history-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-bottom: 8px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        font-size: 12.5px;
        font-weight: 600;
        color: #e2e8f0;
      }
      .nexus-history-clear-btn {
        background: none;
        border: 1px solid rgba(255, 255, 255, 0.15);
        color: #94a3b8;
        padding: 3px 8px;
        border-radius: 5px;
        font-size: 11px;
        cursor: pointer;
      }
      .nexus-history-clear-btn:hover {
        color: #ef4444;
        border-color: #ef4444;
      }
      .nexus-history-list {
        flex: 1;
        overflow-y: auto;
        margin-top: 8px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .nexus-history-item {
        padding: 8px 10px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .nexus-history-item:hover {
        background: rgba(99, 102, 241, 0.18);
        border-color: #6366f1;
      }
      .nexus-history-meta {
        display: flex;
        justify-content: space-between;
        font-size: 10.5px;
        color: #94a3b8;
        margin-bottom: 3px;
      }
      .nexus-history-badge {
        background: #3b82f6;
        color: white;
        padding: 1px 6px;
        border-radius: 4px;
        font-weight: 600;
      }
      .nexus-history-snippet {
        font-size: 12px;
        color: #e2e8f0;
        overflow: hidden;
        text-overflow: ellipsis;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        line-height: 1.35;
      }
    `;

    shadow.appendChild(style);

    donutContainer = document.createElement('div');
    donutContainer.className = 'nexus-donut-wrap';
    shadow.appendChild(donutContainer);
  }

  function setCenterContent(centerEl, icon, title, isBack = false) {
    if (!centerEl) return;
    if (isBack) {
      centerEl.innerHTML = `
        <span class="back-icon">↩</span>
        <span class="center-title" style="color:#60a5fa;">Retour</span>
      `;
      centerEl.title = "Retour au menu principal";
      return;
    }

    if (icon && title) {
      const visualIcon = (typeof getFlagOrIconHTML === 'function') ? getFlagOrIconHTML(icon) : icon;
      centerEl.innerHTML = `
        <span class="center-icon" style="display:inline-flex;align-items:center;justify-content:center;">${visualIcon}</span>
        <span class="center-title">${title}</span>
      `;
    } else {
      let iconSrc = "";
      try {
        iconSrc = chrome.runtime.getURL('icon.png');
      } catch (e) {}

      centerEl.innerHTML = `
        <img src="${iconSrc}" alt="Orbit">
        <span class="center-title">Orbit</span>
      `;
    }
  }

  function renderDonutItems() {
    if (!donutContainer) return;
    donutContainer.innerHTML = '';

    const halo = document.createElement('div');
    halo.className = 'donut-halo';
    donutContainer.appendChild(halo);

    const center = document.createElement('div');
    center.className = 'donut-center';

    if (isImageMode) {
      setCenterContent(center, '🖼️', 'Image');
    } else if (currentView === "main") {
      setCenterContent(center, null, null);
    } else {
      setCenterContent(center, null, null, true);
      center.onclick = (e) => {
        e.stopPropagation();
        e.preventDefault();
        currentView = "main";
        renderDonutItems();
      };
    }
    donutContainer.appendChild(center);

    let itemsToDisplay = [];
    if (isImageMode) {
      itemsToDisplay = loadedImageMenus;
    } else if (currentView === "main") {
      itemsToDisplay = loadedMenus;
    } else {
      const parentMenu = loadedMenus.find(m => m.id === currentView);
      itemsToDisplay = (parentMenu && parentMenu.children) ? parentMenu.children : [];
    }

    const total = itemsToDisplay.length;
    const radius = 85;

    itemsToDisplay.forEach((item, index) => {
      const angle = (index * (2 * Math.PI / total)) - (Math.PI / 2);
      const x = Math.round(radius * Math.cos(angle));
      const y = Math.round(radius * Math.sin(angle));

      const btn = document.createElement('div');
      btn.className = `donut-item ${item.children ? 'has-sub' : ''}`;
      btn.style.setProperty('--tx', `${x}px`);
      btn.style.setProperty('--ty', `${y}px`);
      const visualIcon = (typeof getFlagOrIconHTML === 'function') ? getFlagOrIconHTML(item.icon || '✨') : (item.icon || '✨');
      btn.innerHTML = `${visualIcon}`;

      btn.addEventListener('mouseenter', () => {
        setCenterContent(center, item.icon || '✨', item.title);
      });

      btn.addEventListener('mouseleave', () => {
        if (isImageMode) {
          setCenterContent(center, '🖼️', 'Image');
        } else if (currentView === "main") {
          setCenterContent(center, null, null);
        } else {
          setCenterContent(center, null, null, true);
        }
      });

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (isImageMode) {
          executeImageAction(item.prompt, item.title, targetImageDataUrl, item.id);
          return;
        }
        if (item.children && item.children.length > 0) {
          currentView = item.id;
          renderDonutItems();
        } else if (item.prompt) {
          executeAction(item.prompt, item.title);
        }
      });

      donutContainer.appendChild(btn);
    });
  }

  function executeAction(promptTemplate, title = "Donut") {
    if (!currentSelectedText) {
      currentSelectedText = getSelectedText();
    }
    if (!currentSelectedText) return;
    const textToSend = currentSelectedText;

    if (donutContainer) {
      donutContainer.classList.add('closing');
    }

    lastUsedPromptTemplate = promptTemplate;
    lastUsedImageUrl = null;

    try {
      chrome.runtime.sendMessage({
        type: "executePrompt",
        prompt: promptTemplate,
        text: textToSend,
        title: title || "Donut"
      });
    } catch (e) {
      console.warn("Orbit AI: Erreur communication background", e);
    }

    setTimeout(() => {
      closeAll(true);
      if (donutContainer) donutContainer.classList.remove('closing');
    }, 160);
  }

  function executeImageAction(promptTemplate, title = "Vision", imgUrl = null, actionId = null) {
    const finalUrl = imgUrl || targetImageDataUrl;
    if (!finalUrl) return;

    if (donutContainer) {
      donutContainer.classList.add('closing');
    }

    lastUsedPromptTemplate = promptTemplate;
    lastUsedImageUrl = finalUrl;

    const isOcr = (actionId === 'img_ocr') || 
                  /ocr|extraire.*texte|extract.*text/i.test(title || '') || 
                  /extrais.*texte|extract.*text/i.test(promptTemplate || '');
    isCurrentResultOcr = isOcr;

    try {
      chrome.runtime.sendMessage({
        type: "executeImagePrompt",
        prompt: promptTemplate,
        imageUrl: finalUrl,
        title: title || "Vision IA",
        actionId: actionId || null
      });
    } catch (e) {
      console.warn("Orbit AI: Erreur communication image", e);
    }

    setTimeout(() => {
      closeAll(true);
      if (donutContainer) donutContainer.classList.remove('closing');
    }, 160);
  }

  async function openImageDonutAt(clientX, clientY, imgEl) {
    // Sécurité absolue : si du texte est sélectionné et qu'on n'a pas cliqué directement sur une vraie balise <img>, ouvrir le Donut Texte
    const currentText = getSelectedText();
    const isDirectImg = (imgEl && imgEl.tagName === 'IMG') || (imgEl && imgEl.closest && imgEl.closest('picture'));
    if (currentText && currentText.length > 1 && !isDirectImg) {
      currentSelectedText = currentText;
      openDonutAt(clientX, clientY);
      return;
    }

    targetImageElement = imgEl;
    targetImageDataUrl = await getImageDataUrl(imgEl);
    if (!targetImageDataUrl) return;

    isImageMode = true;
    currentSelectedText = "";

    createDonutDOM();
    closeAll(false);

    isMenuOpen = true;
    isImageMode = true;
    openTimestamp = Date.now();
    currentView = "main";
    renderDonutItems();

    const posX = clientX || lastMouseX || (window.innerWidth / 2);
    const posY = clientY || lastMouseY || (window.innerHeight / 2);
    const finalX = Math.max(30, Math.min(window.innerWidth - 30, posX));
    const finalY = Math.max(30, Math.min(window.innerHeight - 30, posY));

    donutContainer.style.left = `${finalX}px`;
    donutContainer.style.top = `${finalY}px`;
    donutContainer.style.display = 'flex';

    requestAnimationFrame(() => {
      donutContainer.classList.add('active');
    });
  }

  function openDonutAt(clientX, clientY) {
    isImageMode = false;
    createDonutDOM();
    
    // Ferme proprement toute instance précédente
    closeAll(false);

    isMenuOpen = true;
    isImageMode = false;
    openTimestamp = Date.now();
    currentView = "main";
    renderDonutItems();

    // Positionnement fixe : le milieu du Donut est exactement centré sur le curseur
    const posX = clientX || lastMouseX || (window.innerWidth / 2);
    const posY = clientY || lastMouseY || (window.innerHeight / 2);
    const finalX = Math.max(30, Math.min(window.innerWidth - 30, posX));
    const finalY = Math.max(30, Math.min(window.innerHeight - 30, posY));

    donutContainer.style.left = `${finalX}px`;
    donutContainer.style.top = `${finalY}px`;
    donutContainer.style.display = 'flex';

    requestAnimationFrame(() => {
      donutContainer.classList.add('active');
    });
  }

  function closeAll(resetMode = true) {
    isMenuOpen = false;
    currentView = "main";
    if (resetMode) {
      isImageMode = false;
      targetImageElement = null;
      targetImageDataUrl = null;
    }
    if (donutContainer) {
      donutContainer.classList.remove('active');
      donutContainer.classList.remove('closing');
      donutContainer.style.display = 'none';
      donutContainer.style.opacity = '';
      donutContainer.style.transform = '';
      donutContainer.innerHTML = ''; // Nettoyage complet du contenu
    }
  }

  // Écoute de l'événement mouseup avec vérification de la touche configurée
  document.addEventListener('mouseup', (e) => {
    if (e.button === 2) {
      if (rightClickTimer) {
        clearTimeout(rightClickTimer);
        rightClickTimer = null;
      }
      return;
    }

    if (!isDonutEnabled) return;

    // Si on clique à l'intérieur du donut actif, ignorer
    const path = e.composedPath ? e.composedPath() : [];
    if (hostEl && isMenuOpen && path.includes(donutContainer)) {
      return;
    }

    const isKeyPressed = 
      (donutTriggerKey === 'Alt' && (e.altKey || isAltPressed)) ||
      (donutTriggerKey === 'Control' && (e.ctrlKey || e.metaKey || isCtrlPressed)) ||
      (donutTriggerKey === 'Shift' && (e.shiftKey || isShiftPressed)) ||
      (donutTriggerKey === 'always');

    if (!isKeyPressed) {
      if (isMenuOpen && Date.now() - openTimestamp > 120) {
        closeAll();
      }
      return;
    }

    // Récupération asynchrone de la sélection de texte
    setTimeout(() => {
      const text = getSelectedText();

      if (text.length > 1) {
        currentSelectedText = text;
        // Positionnement en coordonnées viewport clientX/clientY (indépendant du scroll)
        openDonutAt(e.clientX, e.clientY);
      } else {
        closeAll();
      }
    }, 20);
  });

  // Gestion du mousedown (fermeture extérieure ou détection du long clic droit)
  document.addEventListener('mousedown', (e) => {
    // 1. Déclenchement par long clic droit
    if (e.button === 2 && isDonutEnabled && !isMenuOpen) {
      didTriggerLongRightClick = false;
      rightClickStartX = e.clientX;
      rightClickStartY = e.clientY;

      const text = getSelectedText();
      const isDirectImg = (e.target.tagName === 'IMG') || (e.target.closest && e.target.closest('picture') !== null);

      // CAS 1 : Priorité absolue au TEXTE sélectionné si l'utilisateur n'a pas cliqué directement sur une balise <img>
      if (text && text.length > 1 && !isDirectImg) {
        if (rightClickTimer) clearTimeout(rightClickTimer);
        rightClickTimer = setTimeout(() => {
          didTriggerLongRightClick = true;
          rightClickTimer = null;
          currentSelectedText = text;
          // Le Donut Texte jaillit centré sur la pointe du curseur
          openDonutAt(e.clientX, e.clientY);
        }, 360);
        return;
      }

      // CAS 2 : Clic droit maintenu sur une IMAGE (directement <img> ou conteneur graphique dédié)
      const targetImg = findTargetImage(e.target);
      if (targetImg) {
        if (rightClickTimer) clearTimeout(rightClickTimer);
        rightClickTimer = setTimeout(async () => {
          didTriggerLongRightClick = true;
          rightClickTimer = null;
          await openImageDonutAt(e.clientX, e.clientY, targetImg);
        }, 360);
        return;
      }

      // CAS 3 : Repli texte sélectionné (si clic droit sur une zone neutre avec texte sélectionné)
      if (text && text.length > 1) {
        if (rightClickTimer) clearTimeout(rightClickTimer);
        rightClickTimer = setTimeout(() => {
          didTriggerLongRightClick = true;
          rightClickTimer = null;
          currentSelectedText = text;
          openDonutAt(e.clientX, e.clientY);
        }, 360);
        return;
      }
      return;
    }

    // 2. Fermeture lors d'un clic extérieur
    if (!isMenuOpen) return;
    if (Date.now() - openTimestamp < 120) return;

    const path = e.composedPath ? e.composedPath() : [];
    if (hostEl && path.includes(donutContainer)) {
      return;
    }
    closeAll();
  });

  // Empêche l'affichage du menu contextuel natif si un long clic droit a déclenché le Donut
  document.addEventListener('contextmenu', (e) => {
    if (didTriggerLongRightClick) {
      e.preventDefault();
      e.stopPropagation();
      didTriggerLongRightClick = false;
      return false;
    }
  }, true);

  // Fermeture sur la touche Échap
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (isMenuOpen) closeAll();
      if (localCardEl) localCardEl.style.display = 'none';
    }
  });

  // Écouteurs pour garder la zone modifiable ciblée toujours à jour lors des sélections
  document.addEventListener('selectionchange', () => {
    if (hostEl && shadow && shadow.activeElement) return;
    getSelectedText();
  });

  document.addEventListener('mouseup', () => {
    getSelectedText();
  }, { passive: true });

  document.addEventListener('contextmenu', () => {
    getSelectedText();
  }, { passive: true });

  document.addEventListener('focusin', (e) => {
    if (e.target && isElementEditable(e.target)) {
      targetEditableInfo.element = e.target;
      targetEditableInfo.isEditable = true;
      targetEditableInfo.type = (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') ? 'input' : 'contenteditable';
    }
  }, true);

  document.addEventListener('select', (e) => {
    if (e.target && isElementEditable(e.target)) {
      const s = e.target.selectionStart;
      const ePos = e.target.selectionEnd;
      if (typeof s === 'number' && typeof ePos === 'number') {
        targetEditableInfo.element = e.target;
        targetEditableInfo.type = 'input';
        targetEditableInfo.start = Math.min(s, ePos);
        targetEditableInfo.end = Math.max(s, ePos);
        targetEditableInfo.isEditable = true;
      }
    }
  }, true);

  function replaceInEditableZone(newText) {
    if (!newText) return false;

    // 1. Priorité à la cible mémorisée si elle est toujours présente dans la page
    let target = targetEditableInfo.element;
    if (target && !document.body.contains(target)) {
      target = null;
    }

    // 2. Si pas de cible mémorisée, vérifier l'élément actif actuel
    if (!target) {
      const active = document.activeElement;
      if (active && isElementEditable(active)) {
        target = active;
      }
    }

    // 3. Recherche de secours : parcourir les champs de saisie de la page (ex: Google Translate, formulaires)
    // pour trouver la zone modifiable contenant le texte source
    if (!target) {
      const searchTxt = currentSelectedText ? currentSelectedText.trim() : "";
      const candidates = Array.from(document.querySelectorAll('textarea, input[type="text"], input:not([type]), [contenteditable="true"], [role="textbox"]'));
      for (const el of candidates) {
        if (isElementEditable(el)) {
          const val = el.value || el.innerText || '';
          if (!searchTxt || val.includes(searchTxt) || candidates.length === 1) {
            target = el;
            targetEditableInfo.element = el;
            targetEditableInfo.type = (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') ? 'input' : 'contenteditable';
            if (targetEditableInfo.type === 'input' && searchTxt && val.includes(searchTxt)) {
              const idx = val.indexOf(searchTxt);
              targetEditableInfo.start = idx;
              targetEditableInfo.end = idx + searchTxt.length;
            }
            break;
          }
        }
      }
    }

    // Si aucun élément modifiable n'est trouvé (ex: page statique, article de presse, Wikipédia) : sécurité absolue
    if (!target || !isElementEditable(target)) {
      return false;
    }

    // --- Remplacement effectif dans la zone de texte modifiable ---
    try {
      // Cas A : Champ de formulaire standard (<textarea> ou <input>)
      if (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT') {
        target.focus();
        let start = (typeof targetEditableInfo.start === 'number') ? targetEditableInfo.start : 0;
        let end = (typeof targetEditableInfo.end === 'number') ? targetEditableInfo.end : (target.value ? target.value.length : 0);

        // Si la sélection est égale ou invalide, tenter de retrouver le texte source dans la valeur actuelle
        if (currentSelectedText && target.value) {
          const currentSub = target.value.substring(start, end);
          if (currentSub !== currentSelectedText) {
            const idx = target.value.indexOf(currentSelectedText);
            if (idx !== -1) {
              start = idx;
              end = idx + currentSelectedText.length;
            }
          }
        }

        // Si tout le texte du champ correspond ou si aucune position précise n'est connue
        if (start === end && target.value) {
          start = 0;
          end = target.value.length;
        }

        target.setSelectionRange(start, end);

        // Tentative 1 : execCommand pour simuler une saisie utilisateur native
        let replaced = false;
        try {
          replaced = document.execCommand('insertText', false, newText);
        } catch (e) {}

        // Tentative 2 : setRangeText ou modification directe de la valeur
        if (!replaced) {
          if (typeof target.setRangeText === 'function') {
            target.setRangeText(newText, start, end, 'end');
          } else {
            target.value = target.value.substring(0, start) + newText + target.value.substring(end);
          }
        }

        targetEditableInfo.start = start;
        targetEditableInfo.end = start + newText.length;

        // Émission d'événements pour mettre à jour Google Traduction, React, Vue, etc.
        try {
          target.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: newText }));
        } catch (e) {
          target.dispatchEvent(new Event('input', { bubbles: true }));
        }
        target.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }

      // Cas B : Zone contenteditable (Gmail, Notion, éditeurs riches)
      if (target.isContentEditable || (target.closest && target.closest('[contenteditable="true"]'))) {
        target.focus();
        if (targetEditableInfo.range) {
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(targetEditableInfo.range);
        }

        let inserted = false;
        try {
          inserted = document.execCommand('insertText', false, newText);
        } catch (e) {}

        if (inserted) return true;

        if (targetEditableInfo.range) {
          try {
            const range = targetEditableInfo.range;
            range.deleteContents();
            const textNode = document.createTextNode(newText);
            range.insertNode(textNode);
            const sel = window.getSelection();
            const newRange = document.createRange();
            newRange.selectNodeContents(textNode);
            sel.removeAllRanges();
            sel.addRange(newRange);
            targetEditableInfo.range = newRange.cloneRange();
            return true;
          } catch (e) {}
        }
      }
    } catch (err) {
      console.warn("Orbit AI: Erreur lors du remplacement dans la zone modifiable", err);
    }

    return false;
  }

  // --- Boîte flottante d'IA locale déplaçable (Drag & Drop) ---
  let localCardEl = null;

  function setupCardDragging(card, header) {
    if (!card || !header) return;

    header.onmousedown = (e) => {
      if (e.button !== 0) return; // Clic gauche uniquement
      if (e.target.closest('.nexus-local-close') || e.target.closest('button')) return;

      e.preventDefault();
      e.stopPropagation();

      const rect = card.getBoundingClientRect();
      const startMouseX = e.clientX;
      const startMouseY = e.clientY;
      const startCardLeft = rect.left;
      const startCardTop = rect.top;

      header.style.cursor = 'grabbing';
      const prevUserSelect = document.body.style.userSelect;
      document.body.style.userSelect = 'none';

      const onMouseMove = (ev) => {
        const dx = ev.clientX - startMouseX;
        const dy = ev.clientY - startMouseY;

        let newLeft = startCardLeft + dx;
        let newTop = startCardTop + dy;

        const cardWidth = card.offsetWidth || 420;
        const cardHeight = card.offsetHeight || 220;
        const minLeft = 10;
        const maxLeft = Math.max(10, window.innerWidth - cardWidth - 10);
        const minTop = 10;
        const maxTop = Math.max(10, window.innerHeight - cardHeight - 10);

        newLeft = Math.max(minLeft, Math.min(maxLeft, newLeft));
        newTop = Math.max(minTop, Math.min(maxTop, newTop));

        card.style.left = `${newLeft}px`;
        card.style.top = `${newTop}px`;
      };

      const onMouseUp = () => {
        header.style.cursor = 'grab';
        document.body.style.userSelect = prevUserSelect;
        window.removeEventListener('mousemove', onMouseMove, true);
        window.removeEventListener('mouseup', onMouseUp, true);
      };

      window.addEventListener('mousemove', onMouseMove, true);
      window.addEventListener('mouseup', onMouseUp, true);
    };
  }

  function escapeLocalHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // --- Synthèse vocale Haute Définition multilingue (Flux Audio Studio HD) ---
  function stopSpeaking() {
    ttsSessionId++; // Invalide immédiatement toute requête ou lecture en cours
    if (currentAudio) {
      try {
        currentAudio.pause();
        currentAudio.currentTime = 0;
        currentAudio.src = "";
      } catch (e) {}
      currentAudio = null;
    }
    isSpeaking = false;
    updateSpeakBtnUI(false);
  }

  function updateSpeakBtnUI(speaking) {
    if (!localCardEl) return;
    const speakBtn = localCardEl.querySelector('#nexusSpeakBtn');
    if (speakBtn) {
      if (speaking) {
        speakBtn.innerHTML = `⏹️ Arrêter`;
        speakBtn.classList.add('speaking');
      } else {
        speakBtn.innerHTML = `🔊 Écouter`;
        speakBtn.classList.remove('speaking');
      }
    }
  }

  function detectLanguage(text) {
    if (/[\u0600-\u06FF]/.test(text)) return 'ar';
    if (/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(text)) return 'ja';
    if (/[\u0400-\u04FF]/.test(text)) return 'ru';
    if (/[\u4e00-\u9fa5]/.test(text)) return 'zh';
    if (/[\uAC00-\uD7AF]/.test(text)) return 'ko';
    if (/[\u0900-\u097F]/.test(text)) return 'hi';
    const frenchWords = /\b(le|la|les|un|une|des|est|sont|dans|pour|avec|ce|cette|sur|qui|que|pas|plus|mais|nous|vous)\b/i;
    const spanishWords = /\b(el|la|los|las|un|una|unos|unas|es|son|en|para|con|este|esta|que|por|pero)\b/i;
    const germanWords = /\b(der|die|das|ein|eine|eines|und|oder|aber|mit|für|von|ist|sind|nicht)\b/i;
    const italianWords = /\b(il|lo|la|i|gli|le|un|uno|una|è|sono|in|per|con|questo|questa|che|non)\b/i;

    if (frenchWords.test(text)) return 'fr';
    if (spanishWords.test(text)) return 'es';
    if (germanWords.test(text)) return 'de';
    if (italianWords.test(text)) return 'it';
    return 'en';
  }

  function toggleSpeech(text) {
    if (!text) return;

    if (isSpeaking) {
      stopSpeaking();
      return;
    }

    const cleanText = text.replace(/[*_#`~]+/g, '').trim();
    if (!cleanText) return;

    const lang = detectLanguage(cleanText);
    const thisSession = ++ttsSessionId;

    isSpeaking = true;
    updateSpeakBtnUI(true);

    try {
      chrome.runtime.sendMessage({
        type: "getTtsAudio",
        text: cleanText,
        lang: lang
      }, (res) => {
        // Si l'utilisateur a fermé la boîte, cliqué sur Arrêter ou changé d'action : ignorer !
        if (!isSpeaking || thisSession !== ttsSessionId) return;

        if (res && res.success && res.audioDataUrl) {
          if (currentAudio) {
            try { currentAudio.pause(); } catch(e) {}
          }
          currentAudio = new Audio(res.audioDataUrl);
          if (speechRateSetting && speechRateSetting !== 1.0) {
            currentAudio.playbackRate = speechRateSetting;
          }
          currentAudio.onended = () => {
            if (thisSession === ttsSessionId) stopSpeaking();
          };
          currentAudio.onerror = (e) => {
            console.warn("Orbit AI: Erreur lecture flux audio TTS", e);
            if (thisSession === ttsSessionId) stopSpeaking();
          };
          currentAudio.play().catch(e => {
            console.warn("Orbit AI: Échec play() audio TTS", e);
            if (thisSession === ttsSessionId) stopSpeaking();
          });
        } else {
          console.warn("Orbit AI: Erreur récupération audio TTS", res ? res.error : "Inconnue");
          if (thisSession === ttsSessionId) stopSpeaking();
        }
      });
    } catch (e) {
      console.warn("Orbit AI: Erreur sendMessage TTS", e);
      stopSpeaking();
    }
  }

  // --- Algorithme de Diff visuel Mot par Mot ---
  function computeWordDiff(oldText, newText) {
    if (!oldText) return escapeLocalHtml(newText || "");
    if (!newText) return "";

    const tokenize = (s) => s.match(/[\w\u00C0-\u017F\u0600-\u06FF]+|[^\w\s\u00C0-\u017F\u0600-\u06FF]+|\s+/g) || [];
    const a = tokenize(oldText);
    const b = tokenize(newText);

    const n = a.length;
    const m = b.length;

    if (n * m > 160000) {
      return `<div style="margin-bottom:10px;"><strong style="color:#ef4444;">Texte original :</strong><br>${escapeLocalHtml(oldText)}</div><div><strong style="color:#10b981;">Texte généré :</strong><br>${escapeLocalHtml(newText)}</div>`;
    }

    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        if (a[i] === b[j]) {
          dp[i + 1][j + 1] = dp[i][j] + 1;
        } else {
          dp[i + 1][j + 1] = Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
      }
    }

    let i = n, j = m;
    const res = [];
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && a[i - 1] === b[j - 1]) {
        res.push(escapeLocalHtml(a[i - 1]));
        i--;
        j--;
      } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
        res.push(`<ins class="nexus-diff-ins">${escapeLocalHtml(b[j - 1])}</ins>`);
        j--;
      } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
        res.push(`<del class="nexus-diff-del">${escapeLocalHtml(a[i - 1])}</del>`);
        i--;
      }
    }

    return res.reverse().join('');
  }

  function showLocalAiCard(promptText, serverUrl, sourceText = "", title = "Traitement IA", imageUrl = null, isOcr = false) {
    createDonutDOM();
    const fsTarget = document.fullscreenElement || document.documentElement;
    if (hostEl && hostEl.parentElement !== fsTarget) {
      fsTarget.appendChild(hostEl);
    }
    stopSpeaking();
    isDiffMode = false;
    currentSourceText = sourceText || currentSelectedText || "";
    currentPromptTitle = title || "Traitement IA";
    if (imageUrl) {
      lastUsedImageUrl = imageUrl;
    }
    if (isOcr !== undefined && isOcr !== null) {
      isCurrentResultOcr = !!isOcr;
    } else if (/ocr|extraire.*texte|extract.*text/i.test(title || '') || /extrais.*texte|extract.*text/i.test(promptText || '')) {
      isCurrentResultOcr = true;
    }

    if (!localCardEl) {
      localCardEl = document.createElement('div');
      localCardEl.className = 'nexus-local-card';
      shadow.appendChild(localCardEl);
    }

    const posX = Math.min(Math.max(lastMouseX || 50, 20), window.innerWidth - 480);
    const posY = Math.min(Math.max((lastMouseY || 100) - 60, 20), window.innerHeight - 440);

    localCardEl.style.left = `${posX}px`;
    localCardEl.style.top = `${posY}px`;
    localCardEl.style.display = 'flex';

    const activeImg = imageUrl || lastUsedImageUrl;

    localCardEl.innerHTML = `
      <div class="nexus-local-header" title="Cliquer et glisser pour déplacer cette boîte">
        <div class="nexus-local-title">
          <span class="nexus-drag-grip" title="Glisser pour déplacer">⠿</span>
          <span id="nexusModelTitle">🤖 LM Studio / Ollama</span>
          <span class="nexus-local-badge" id="nexusStatusBadge" style="background:#6366f1;">Connexion...</span>
        </div>
        <div class="nexus-header-actions">
          <button type="button" class="nexus-header-btn" id="nexusDiffBtn" title="Comparer avant / après (Diff)" style="display:none;">🔀 Diff</button>
          <button type="button" class="nexus-header-btn" id="nexusHistoryBtn" title="Historique des générations">🕒</button>
          <button type="button" class="nexus-local-close" id="nexusCloseTopBtn" title="Fermer">✕</button>
        </div>
      </div>
      <div class="nexus-local-body" id="nexusCardBody">
        ${activeImg ? `
          <div style="display:flex;align-items:center;gap:10px;padding:8px 12px;margin-bottom:10px;background:rgba(255,255,255,0.06);border-radius:10px;border:1px solid rgba(255,255,255,0.1);">
            <img src="${escapeLocalHtml(activeImg)}" alt="Aperçu" style="width:44px;height:44px;object-fit:cover;border-radius:6px;border:1px solid rgba(255,255,255,0.2);">
            <div>
              <div style="font-weight:600;font-size:12px;color:#cbd5e1;">🖼️ Mode Vision Image</div>
              <div style="font-size:11px;color:#94a3b8;">${escapeLocalHtml(title)}</div>
            </div>
          </div>
        ` : ''}
        <div class="nexus-local-loading">
          <div class="nexus-spinner"></div>
          <span>Connexion au serveur local (${escapeLocalHtml(serverUrl)})...</span>
        </div>
      </div>
      <div class="nexus-history-panel" id="nexusHistoryPanel"></div>
    `;

    const header = localCardEl.querySelector('.nexus-local-header');
    setupCardDragging(localCardEl, header);

    // Bouton fermeture
    localCardEl.querySelector('#nexusCloseTopBtn').onclick = () => {
      stopSpeaking();
      localCardEl.style.display = 'none';
    };

    // Bouton Historique
    const histBtn = localCardEl.querySelector('#nexusHistoryBtn');
    if (histBtn) {
      histBtn.onclick = () => toggleHistoryPanel();
    }

    // Bouton Diff
    const diffBtn = localCardEl.querySelector('#nexusDiffBtn');
    if (diffBtn) {
      diffBtn.onclick = () => toggleDiffView();
    }
  }

  function isArabicText(text) {
    return /[\u0600-\u06FF]/.test(text || '');
  }

  function handleLocalAiChunk(data) {
    if (!localCardEl) return;
    const bodyEl = localCardEl.querySelector('#nexusCardBody');
    const badgeEl = localCardEl.querySelector('#nexusStatusBadge');
    const modelTitleEl = localCardEl.querySelector('#nexusModelTitle');

    if (badgeEl) {
      badgeEl.textContent = "⚡ Streaming";
      badgeEl.style.background = "#eab308";
      badgeEl.style.color = "#000000";
    }

    if (data.model) {
      lastUsedLocalModel = data.model;
      if (modelTitleEl) modelTitleEl.textContent = `🤖 ${data.model}`;
    }

    let streamBox = bodyEl ? bodyEl.querySelector('.nexus-stream-box') : null;
    if (!streamBox && bodyEl) {
      bodyEl.innerHTML = `
        <div class="nexus-stream-box">
          <span id="nexusStreamText"></span><span class="nexus-stream-cursor"></span>
        </div>
      `;
      streamBox = bodyEl.querySelector('.nexus-stream-box');
    }

    const streamTextEl = bodyEl ? bodyEl.querySelector('#nexusStreamText') : null;
    if (streamTextEl) {
      let currentFull = data.accumulated || (streamTextEl.textContent + (data.chunk || ""));
      // Nettoie les astérisques d'amorce éventuels pendant le streaming
      if (currentFull.startsWith('**')) {
        currentFull = currentFull.replace(/^\*\*/, '');
      }
      streamTextEl.textContent = currentFull;
      if (isArabicText(currentFull) && streamBox) {
        streamBox.style.direction = 'rtl';
        streamBox.style.textAlign = 'right';
      }
      bodyEl.scrollTop = bodyEl.scrollHeight;
    }
  }

  function cleanResponseText(text) {
    if (!text) return '';
    let t = text.trim();

    // 1. Supprime les blocs de code markdown superflus (```html ... ```)
    t = t.replace(/^```[a-z]*\s*[\s\S]*?\n```\s*/i, '').trim();

    // 2. Supprime les titres ou préambules courants en gras/markdown (ex: **Résumé concis :**, **Traduction :**, etc.)
    t = t.replace(/^(\*{1,3}|#{1,4}\s*)?(?:Résumé(?: concis| rapide)?|Traduction|Translation|Réécriture|Reformulation|Texte reformulé|Version corrigée|Correction|Synthèse|Réponse|Résultat|Voici (?:le résumé|la traduction|la version reformulée|le texte corrigé)[^:\n*]*|الترجمة|الملخص|ترجمة)\s*(?::\s*)?(?:\*{1,3})?\s*(?::\s*)?\n*/i, '').trim();
    t = t.replace(/^(?:نقدم أن|نُقَدِّم أن|نُقدّم أن|نص الترجمة\s*:)\s*/i, '').trim();

    // 3. Supprime les intros génériques (ex: 'Voici la traduction :', 'Voici le texte réécrit :')
    t = t.replace(/^(?:Voici|Here is|Here are)\s+[^:\n]+:\s*\n*/i, '').trim();

    // 4. Si l'IA a fourni plusieurs choix (Option 1 / Choix 1 / ou 1. ... 2. ...), extraire uniquement le 1er choix (la réponse la plus probable)
    const optionMatch = t.match(/^(?:(?:\*{1,3})?(?:Option|Choix|Proposition)\s*1\s*(?:\*{1,3})?\s*:\s*)([\s\S]*?)(?=\n\s*(?:\*{1,3})?(?:Option|Choix|Proposition)\s*2|$)/i);
    if (optionMatch && optionMatch[1]) {
      t = optionMatch[1].trim();
    } else {
      const numberedMatch = t.match(/^(?:1\.\s+|1\)\s+|-\s+)([\s\S]*?)(?=\n\s*(?:2\.\s+|2\)\s+|-\s+)|$)/i);
      if (numberedMatch && numberedMatch[1]) {
        t = numberedMatch[1].trim();
      }
    }

    // 5. Supprime les notes ou commentaires de fin (ex: **Note :**, N'hésitez pas..., J'espère...)
    t = t.replace(/\n\s*(?:(?:\*{1,3})?(?:Note|Remarque|Commentaire|Explication)\s*(?:\*{1,3})?\s*:|J'espère que|N'hésitez pas|En espérant|Si vous avez besoin)[\s\S]*$/i, '').trim();

    // 6. Supprime les guillemets ou astérisques englobants (ex: « ... », "...", **...**, *...*)
    let changed = true;
    while (changed) {
      changed = false;
      t = t.trim();
      if ((t.startsWith('«') && t.endsWith('»')) || (t.startsWith('"') && t.endsWith('"')) || (t.startsWith('“') && t.endsWith('”'))) {
        t = t.substring(1, t.length - 1).trim();
        changed = true;
      }
      if (t.startsWith('**') && t.endsWith('**') && t.length >= 4) {
        t = t.slice(2, -2).trim();
        changed = true;
      }
      if (t.startsWith('*') && t.endsWith('*') && t.length >= 2) {
        t = t.slice(1, -1).trim();
        changed = true;
      }
    }

    // 7. Supprime tout balisage gras/italique markdown résiduel (**texte**) et astérisques superflus
    t = t.replace(/\*\*([\s\S]*?)\*\*/g, '$1');
    t = t.replace(/\*\*/g, '');
    t = t.replace(/^\*+\s*/, '').replace(/\s*\*+$/, '').trim();

    return t;
  }

  function toggleDiffView() {
    if (!localCardEl) return;
    const bodyEl = localCardEl.querySelector('#nexusCardBody');
    const diffBtn = localCardEl.querySelector('#nexusDiffBtn');
    if (!bodyEl || !diffBtn) return;

    isDiffMode = !isDiffMode;
    diffBtn.classList.toggle('active', isDiffMode);

    if (isDiffMode) {
      bodyEl.innerHTML = computeWordDiff(currentSourceText, currentResultText);
    } else {
      bodyEl.textContent = currentResultText;
    }
  }

  function toggleHistoryPanel() {
    if (!localCardEl) return;
    const panel = localCardEl.querySelector('#nexusHistoryPanel');
    const histBtn = localCardEl.querySelector('#nexusHistoryBtn');
    if (!panel || !histBtn) return;

    const isOpen = panel.classList.contains('open');
    if (isOpen) {
      panel.classList.remove('open');
      histBtn.classList.remove('active');
    } else {
      panel.classList.add('open');
      histBtn.classList.add('active');
      renderHistoryPanel();
    }
  }

  function renderHistoryPanel() {
    if (!localCardEl) return;
    const panel = localCardEl.querySelector('#nexusHistoryPanel');
    if (!panel) return;

    panel.innerHTML = `
      <div class="nexus-history-header">
        <span>🕒 Historique récent</span>
        <button type="button" class="nexus-history-clear-btn" id="nexusClearHistBtn">Vider</button>
      </div>
      <div class="nexus-history-list" id="nexusHistoryList">
        <div style="padding:15px;text-align:center;color:#94a3b8;font-size:12px;">Chargement...</div>
      </div>
    `;

    panel.querySelector('#nexusClearHistBtn').onclick = (e) => {
      e.stopPropagation();
      chrome.runtime.sendMessage({ type: "clearHistory" }, () => {
        renderHistoryPanel();
      });
    };

    chrome.runtime.sendMessage({ type: "getHistory" }, (res) => {
      const listEl = panel.querySelector('#nexusHistoryList');
      if (!listEl) return;

      const history = (res && res.history) ? res.history : [];
      if (history.length === 0) {
        listEl.innerHTML = `<div style="padding:20px;text-align:center;color:#94a3b8;font-size:12px;">Aucun historique pour le moment.</div>`;
        return;
      }

      listEl.innerHTML = history.map((item, idx) => `
        <div class="nexus-history-item" data-index="${idx}">
          <div class="nexus-history-meta">
            <span class="nexus-history-badge">${escapeLocalHtml(item.title || "IA")}</span>
            <span>${escapeLocalHtml(item.time || item.date || "")}</span>
          </div>
          <div class="nexus-history-snippet">${escapeLocalHtml(item.resultText)}</div>
        </div>
      `).join('');

      listEl.querySelectorAll('.nexus-history-item').forEach(el => {
        el.onclick = () => {
          const idx = parseInt(el.dataset.index, 10);
          const selected = history[idx];
          if (selected) {
            updateLocalAiResult({
              success: true,
              text: selected.resultText,
              sourceText: selected.sourceText || "",
              promptTitle: selected.title || "Historique",
              model: selected.model || "Local AI"
            });
            toggleHistoryPanel();
          }
        };
      });
    });
  }

  function executeQuickAction(actionType) {
    if (!currentResultText && !currentSourceText) return;

    let newPromptTemplate = "";
    let baseText = currentResultText;
    let title = "Traitement";

    if (actionType === "shorter") {
      newPromptTemplate = "Raccourcis et condense ce texte pour le rendre plus direct, concis et percutant sans en altérer le sens :\n\n{{text}}";
      title = "Plus court";
    } else if (actionType === "longer") {
      newPromptTemplate = "Développe et approfondis ce texte en y apportant des explications détaillées, des arguments solides et des exemples clairs :\n\n{{text}}";
      title = "Plus long";
    } else if (actionType === "pro") {
      newPromptTemplate = "Reformule ce texte dans un style hautement professionnel, soutenu, élégant et soigné :\n\n{{text}}";
      title = "Plus pro";
    } else if (actionType === "regen") {
      newPromptTemplate = lastUsedPromptTemplate || "Améliore et reformule ce texte :\n\n{{text}}";
      title = "Régénéré";
      if (lastUsedImageUrl) {
        showLocalAiCard(newPromptTemplate, "Local AI", "", title, lastUsedImageUrl);
        try {
          chrome.runtime.sendMessage({
            type: "executeImagePrompt",
            prompt: newPromptTemplate,
            imageUrl: lastUsedImageUrl,
            title: title
          });
        } catch (e) {
          console.warn("Orbit AI: Erreur quick action image", e);
        }
        return;
      }
      baseText = currentSourceText || currentResultText;
    }

    // Réinitialise la boîte et lance la nouvelle génération en streaming
    showLocalAiCard(newPromptTemplate, "Local AI", baseText, title);

    try {
      chrome.runtime.sendMessage({
        type: "executePrompt",
        prompt: newPromptTemplate,
        text: baseText,
        title: title
      });
    } catch (e) {
      console.warn("Orbit AI: Erreur quick action", e);
    }
  }

  function updateLocalAiResult(data) {
    if (!localCardEl) return;
    const bodyEl = localCardEl.querySelector('#nexusCardBody');
    const badgeEl = localCardEl.querySelector('#nexusStatusBadge');
    const modelTitleEl = localCardEl.querySelector('#nexusModelTitle');
    const diffBtn = localCardEl.querySelector('#nexusDiffBtn');

    if (!data.success) {
      if (badgeEl) {
        badgeEl.textContent = "Erreur";
        badgeEl.style.background = "#ef4444";
        badgeEl.style.color = "#ffffff";
      }
      if (bodyEl) {
        bodyEl.innerHTML = `
          <div style="color: #ef4444; padding: 4px 0;">
            <strong>⚠️ Connexion au serveur local</strong>
            <p style="margin-top: 6px; font-size: 13px;">${escapeLocalHtml(data.error)}</p>
          </div>
        `;
      }
      return;
    }

    // Mise à jour de l'état
    currentResultText = cleanResponseText(data.text);
    if (data.sourceText) currentSourceText = data.sourceText;
    if (data.promptTitle) currentPromptTitle = data.promptTitle;

    if (badgeEl) {
      badgeEl.textContent = "Prêt";
      badgeEl.style.background = "#10b981";
      badgeEl.style.color = "#ffffff";
    }

    if (data.model) {
      lastUsedLocalModel = data.model;
      if (modelTitleEl) modelTitleEl.textContent = `🤖 ${data.model}`;
    }

    // Affiche le bouton Diff si on dispose d'un texte source
    if (diffBtn) {
      diffBtn.style.display = (currentSourceText && currentSourceText !== currentResultText) ? 'inline-flex' : 'none';
      diffBtn.classList.remove('active');
      isDiffMode = false;
    }

    if (bodyEl) {
      bodyEl.textContent = currentResultText;
      if (isArabicText(currentResultText)) {
        bodyEl.style.direction = 'rtl';
        bodyEl.style.textAlign = 'right';
      } else {
        bodyEl.style.direction = 'ltr';
        bodyEl.style.textAlign = 'left';
      }
    }

    if (data.isOcr !== undefined) {
      isCurrentResultOcr = !!data.isOcr;
    } else if (/ocr|extraire.*texte|extract.*text/i.test(data.promptTitle || '') || /extrais.*texte/i.test(lastUsedPromptTemplate || '')) {
      isCurrentResultOcr = true;
    }

    // Barre d'actions rapides (Refinement)
    let quickActions = localCardEl.querySelector('.nexus-quick-actions');
    if (!quickActions) {
      quickActions = document.createElement('div');
      quickActions.className = 'nexus-quick-actions';
      // Insérer avant le footer s'il existe
      const footer = localCardEl.querySelector('.nexus-local-footer');
      if (footer) {
        localCardEl.insertBefore(quickActions, footer);
      } else {
        localCardEl.appendChild(quickActions);
      }
    }

    quickActions.innerHTML = `
      <button type="button" class="nexus-chip" data-action="shorter" title="Raccourcir et aller à l'essentiel">🤏 Plus court</button>
      <button type="button" class="nexus-chip" data-action="longer" title="Développer avec plus de détails">📖 Plus long</button>
      <button type="button" class="nexus-chip" data-action="pro" title="Style professionnel et soigné">👔 Plus pro</button>
      <button type="button" class="nexus-chip" data-action="regen" title="Régénérer une nouvelle réponse">🔁 Régénérer</button>
    `;

    quickActions.querySelectorAll('.nexus-chip').forEach(chip => {
      chip.onclick = () => {
        const act = chip.dataset.action;
        executeQuickAction(act);
      };
    });

    // Footer avec Remplacer, Traduire (si OCR), Copier, Écouter, Fermer
    let footer = localCardEl.querySelector('.nexus-local-footer');
    if (!footer) {
      footer = document.createElement('div');
      footer.className = 'nexus-local-footer';
      localCardEl.appendChild(footer);
    }

    footer.innerHTML = `
      <button type="button" class="nexus-btn-footer nexus-btn-replace" id="nexusReplaceResultBtn" title="Remplacer le texte sélectionné dans la zone de saisie">🔄 Remplacer</button>
      ${isCurrentResultOcr ? `
        <button type="button" class="nexus-btn-footer nexus-btn-translate" id="nexusTranslateOcrBtn" title="Traduire ce texte extrait dans une langue disponible">🌐 Traduire</button>
      ` : ''}
      <button type="button" class="nexus-btn-footer" id="nexusCopyResultBtn" title="Copier le texte dans le presse-papier">📋 Copier</button>
      <button type="button" class="nexus-btn-footer nexus-btn-speak" id="nexusSpeakBtn" title="Écouter le texte à voix haute">🔊 Écouter</button>
      <button type="button" class="nexus-btn-footer nexus-btn-primary" id="nexusCloseCardBtn">Fermer</button>
    `;

    // Action : Traduire le texte extrait par OCR
    const translateBtn = footer.querySelector('#nexusTranslateOcrBtn');
    if (translateBtn) {
      translateBtn.onclick = (e) => {
        e.stopPropagation();
        showTranslationLanguagePicker(translateBtn);
      };
    }

    // Action : Remplacer dans la zone modifiable
    const replaceBtn = footer.querySelector('#nexusReplaceResultBtn');
    if (replaceBtn) {
      replaceBtn.onclick = () => {
        const textToInsert = currentResultText;
        const success = replaceInEditableZone(textToInsert);
        if (success) {
          replaceBtn.textContent = "✅ Remplacé !";
          replaceBtn.style.background = "#059669";
          replaceBtn.style.borderColor = "#10b981";
          setTimeout(() => {
            replaceBtn.textContent = "🔄 Remplacer";
            replaceBtn.style.background = "";
            replaceBtn.style.borderColor = "";
          }, 2000);
        } else {
          navigator.clipboard.writeText(textToInsert);
          replaceBtn.textContent = "📋 Copié (page non modifiable)";
          replaceBtn.style.background = "#d97706";
          replaceBtn.style.borderColor = "#f59e0b";
          setTimeout(() => {
            replaceBtn.textContent = "🔄 Remplacer";
            replaceBtn.style.background = "";
            replaceBtn.style.borderColor = "";
          }, 2500);
        }
      };
    }

    // Action : Copier
    footer.querySelector('#nexusCopyResultBtn').onclick = (e) => {
      navigator.clipboard.writeText(currentResultText);
      const btn = e.currentTarget;
      btn.textContent = "✅ Copié !";
      setTimeout(() => { btn.textContent = "📋 Copier"; }, 1500);
    };

    // Action : Écouter (Synthèse vocale)
    footer.querySelector('#nexusSpeakBtn').onclick = () => {
      toggleSpeech(currentResultText);
    };

    // Action : Fermer
    footer.querySelector('#nexusCloseCardBtn').onclick = () => {
      stopSpeaking();
      localCardEl.style.display = 'none';
    };

    // Fermeture automatique du menu de langues lors d'un clic en dehors
    localCardEl.onclick = (e) => {
      const pop = localCardEl.querySelector('#nexusLangPopover');
      if (pop && !pop.contains(e.target) && !e.target.closest('#nexusTranslateOcrBtn')) {
        pop.remove();
      }
    };
  }

  function getAvailableTranslationLanguages() {
    if (loadedMenus && Array.isArray(loadedMenus)) {
      // Cas 1 : Menu parent avec enfants
      const transMenu = loadedMenus.find(m => (m.id === 'translate' || (m.title && m.title.toLowerCase().includes('traduc'))) && Array.isArray(m.children) && m.children.length > 0);
      if (transMenu) {
        return transMenu.children;
      }
      // Cas 2 : Menus plats définis par l'utilisateur
      const flat = loadedMenus.filter(m => m.title && m.title.toLowerCase().includes('tradui') && m.prompt);
      if (flat.length > 0) {
        return flat;
      }
    }
    if (typeof DEFAULT_MENUS !== 'undefined') {
      const defTrans = DEFAULT_MENUS.find(m => m.id === 'translate');
      if (defTrans && Array.isArray(defTrans.children)) {
        return defTrans.children;
      }
    }
    return [
      { id: "translate_fr", title: "Traduire FR", icon: "🇫🇷", prompt: "Traduis ce texte en Français (donne uniquement la traduction brute directe, sans bloc de code et sans commentaire) :\n\"{{text}}\"" },
      { id: "translate_en", title: "Traduire EN", icon: "🇬🇧", prompt: "Traduis ce texte en Anglais (donne uniquement la traduction brute directe, sans bloc de code et sans commentaire) :\n\"{{text}}\"" },
      { id: "translate_ar", title: "Traduire AR", icon: "🇩🇿", prompt: "Traduis ce texte fidèlement en Arabe (donne uniquement la traduction brute directe en arabe, sans aucune introduction, sans guillemets, sans bloc de code et sans commentaire) :\n\"{{text}}\"" }
    ];
  }

  function showTranslationLanguagePicker(anchorEl) {
    if (!localCardEl) return;
    const existing = localCardEl.querySelector('#nexusLangPopover');
    if (existing) {
      existing.remove();
      return;
    }

    const languages = getAvailableTranslationLanguages();
    if (!languages || languages.length === 0) return;

    const popover = document.createElement('div');
    popover.id = 'nexusLangPopover';
    popover.className = 'nexus-lang-popover';

    let listHtml = `
      <div class="nexus-lang-popover-header">
        <span>🌐 Traduire en...</span>
        <button type="button" id="nexusCloseLangPopover" style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:13px;padding:0 2px;">✕</button>
      </div>
    `;

    languages.forEach((lang, idx) => {
      const visualIcon = (typeof getFlagOrIconHTML === 'function') ? getFlagOrIconHTML(lang.icon || '🌐') : (lang.icon || '🌐');
      const titleDisplay = lang.title || `Langue ${idx + 1}`;
      listHtml += `
        <button type="button" class="nexus-lang-item" data-lang-idx="${idx}">
          <span style="font-size:16px;line-height:1;display:inline-flex;align-items:center;">${visualIcon}</span>
          <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeLocalHtml(titleDisplay)}</span>
        </button>
      `;
    });

    popover.innerHTML = listHtml;
    localCardEl.appendChild(popover);

    // Positionnement intelligent au-dessus du bouton cliqué
    if (anchorEl) {
      const btnRect = anchorEl.getBoundingClientRect();
      const cardRect = localCardEl.getBoundingClientRect();
      const rightOffset = cardRect.right - btnRect.right;
      popover.style.right = `${Math.max(10, rightOffset - 10)}px`;
      popover.style.bottom = `56px`;
    }

    // Bouton de fermeture
    const closeBtn = popover.querySelector('#nexusCloseLangPopover');
    if (closeBtn) {
      closeBtn.onclick = (e) => {
        e.stopPropagation();
        popover.remove();
      };
    }

    // Clic sur une langue
    popover.querySelectorAll('.nexus-lang-item').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.langIdx, 10);
        const selectedLang = languages[idx];
        popover.remove();
        if (selectedLang) {
          executeOcrTranslation(selectedLang);
        }
      };
    });
  }

  function executeOcrTranslation(selectedLang) {
    if (!currentResultText || !currentResultText.trim()) return;

    const textToTranslate = currentResultText.trim();
    let promptTemplate = selectedLang.prompt;
    if (!promptTemplate) {
      promptTemplate = (selectedLang.title && selectedLang.title.toLowerCase().includes('ar'))
        ? "Traduis ce texte fidèlement en Arabe (donne uniquement la traduction brute directe en arabe, sans aucune introduction, sans guillemets, sans bloc de code et sans commentaire) :\n\"{{text}}\""
        : `Traduis ce texte en ${selectedLang.title} (donne uniquement la traduction brute directe, sans bloc de code et sans commentaire) :\n\"{{text}}\"`;
    }

    const isArabic = (selectedLang.title && (selectedLang.title.toLowerCase().includes('ar') || (selectedLang.id && selectedLang.id.includes('ar')))) ||
                     (selectedLang.prompt && /arabe|arabic|العربية/i.test(selectedLang.prompt));

    if (isArabic) {
      promptTemplate = "Translate this text into Arabic (ترجم هذا النص بدقة واحترافية إلى اللغة العربية) :\n\n{{text}}";
    }

    const title = isArabic ? "Traduction : Arabe (العربية)" : `Traduction : ${selectedLang.title || 'Langue'}`;

    // Le texte extrait devient le texte source pour le Diff et la régénération
    currentSourceText = textToTranslate;
    lastUsedPromptTemplate = promptTemplate;
    isCurrentResultOcr = true;

    // Démarre l'affichage de la boîte locale pour la traduction en streaming
    showLocalAiCard(promptTemplate, "Local AI", textToTranslate, title, null, true);

    try {
      chrome.runtime.sendMessage({
        type: "executePrompt",
        prompt: promptTemplate,
        text: textToTranslate,
        title: title,
        forceLocal: true,
        model: lastUsedLocalModel || null
      });
    } catch (e) {
      console.warn("Orbit AI: Erreur traduction OCR", e);
    }
  }

  // --- Capture d'écran figée & OCR (Raccourci Shift + X) ---
  let autoCopyNextOcrResult = false;
  let screenCaptureOverlayEl = null;

  function showCaptureToast(message) {
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(239, 68, 68, 0.95);
      color: #ffffff;
      padding: 10px 18px;
      border-radius: 10px;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 13px;
      font-weight: 600;
      z-index: 2147483647;
      box-shadow: 0 8px 24px rgba(0,0,0,0.45);
    `;
    (document.fullscreenElement || document.documentElement).appendChild(toast);
    setTimeout(() => { if (toast.parentNode) toast.remove(); }, 3500);
  }

  function startScreenOcrCapture() {
    if (screenCaptureOverlayEl) return; // Déjà actif
    try {
      chrome.runtime.sendMessage({ type: "captureScreenForOcr" }, (res) => {
        if (chrome.runtime.lastError) {
          console.warn("Orbit AI: Erreur runtime captureScreenForOcr", chrome.runtime.lastError.message);
          showCaptureToast("Orbit AI : " + chrome.runtime.lastError.message);
          return;
        }
        if (res && res.success && res.dataUrl) {
          showScreenCaptureOverlay(res.dataUrl);
        } else {
          const errMsg = res ? res.error : "Capture impossible";
          console.warn("Orbit AI: Échec capture d'écran", errMsg);
          showCaptureToast("Orbit AI : " + errMsg);
        }
      });
    } catch (e) {
      console.warn("Orbit AI: Erreur sendMessage captureScreenForOcr", e);
      showCaptureToast("Orbit AI : Rechargez la page (F5) pour activer la capture.");
    }
  }

  function showScreenCaptureOverlay(dataUrl) {
    if (screenCaptureOverlayEl) screenCaptureOverlayEl.remove();

    const overlay = document.createElement('div');
    overlay.id = 'nexusScreenCaptureOverlay';
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      overflow: hidden;
      z-index: 2147483647;
      cursor: crosshair;
      user-select: none;
      background: #000;
    `;

    // Scène zoomable contenant la capture figée
    const stage = document.createElement('div');
    stage.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      transform-origin: 0 0;
      background-image: url("${dataUrl}");
      background-size: 100% 100%;
      background-repeat: no-repeat;
      will-change: transform;
      pointer-events: none;
    `;
    overlay.appendChild(stage);

    // Masque sombre par-dessus l'image figée
    const mask = document.createElement('div');
    mask.style.cssText = `
      position: absolute;
      inset: 0;
      background: rgba(10, 12, 22, 0.40);
      pointer-events: none;
    `;
    overlay.appendChild(mask);

    // Info-bulle d'aide en haut avec indicateur de zoom en direct
    const hint = document.createElement('div');
    hint.textContent = "📷 Molette : Zoom (1.0x) • Glissez pour sélectionner • Clic molette : Déplacer • Échap : Annuler";
    hint.style.cssText = `
      position: fixed;
      top: 16px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(15, 23, 42, 0.92);
      color: #f8fafc;
      padding: 8px 16px;
      border-radius: 999px;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 13px;
      font-weight: 600;
      border: 1px solid rgba(99, 102, 241, 0.5);
      box-shadow: 0 8px 24px rgba(0,0,0,0.4);
      pointer-events: none;
      white-space: nowrap;
      z-index: 2;
    `;
    overlay.appendChild(hint);

    // Rectangle de sélection
    const selBox = document.createElement('div');
    selBox.style.cssText = `
      position: absolute;
      border: 2px solid #38bdf8;
      background: rgba(56, 189, 248, 0.12);
      box-shadow: 0 0 0 9999px rgba(10, 12, 22, 0.35);
      display: none;
      pointer-events: none;
      z-index: 1;
    `;
    overlay.appendChild(selBox);

    let zoom = 1;
    let panX = 0;
    let panY = 0;
    let isDragging = false;
    let isPanning = false;
    let startX = 0, startY = 0;
    let panStartX = 0, panStartY = 0;

    function updateStageTransform() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      panX = Math.min(0, Math.max(vw - vw * zoom, panX));
      panY = Math.min(0, Math.max(vh - vh * zoom, panY));
      stage.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
      hint.textContent = `📷 Molette : Zoom (${zoom.toFixed(1)}x) • Glissez pour sélectionner • Clic molette : Déplacer • Échap : Annuler`;
    }

    function cleanup() {
      document.removeEventListener('keydown', onKeyDown, true);
      if (overlay.parentNode) overlay.remove();
      screenCaptureOverlayEl = null;
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cleanup();
      }
    }
    document.addEventListener('keydown', onKeyDown, true);

    overlay.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      cleanup();
    });

    // Zoom fluide centré sur le curseur avec la molette de la souris
    overlay.addEventListener('wheel', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (isDragging) return;

      const factor = e.deltaY < 0 ? 1.2 : (1 / 1.2);
      const nextZoom = Math.min(8.0, Math.max(1.0, zoom * factor));
      if (nextZoom === zoom) return;

      const mouseX = e.clientX;
      const mouseY = e.clientY;
      const imgX = (mouseX - panX) / zoom;
      const imgY = (mouseY - panY) / zoom;

      zoom = nextZoom;
      if (zoom <= 1.01) {
        zoom = 1;
        panX = 0;
        panY = 0;
      } else {
        panX = mouseX - imgX * zoom;
        panY = mouseY - imgY * zoom;
      }
      updateStageTransform();
    }, { passive: false });

    overlay.addEventListener('mousedown', (e) => {
      if (e.button === 1 && zoom > 1) {
        // Clic molette : déplacer l'image zoomée
        e.preventDefault();
        isPanning = true;
        panStartX = e.clientX - panX;
        panStartY = e.clientY - panY;
        overlay.style.cursor = 'grabbing';
        return;
      }
      if (e.button !== 0) return;
      e.preventDefault();
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      mask.style.display = 'none';
      selBox.style.left = startX + 'px';
      selBox.style.top = startY + 'px';
      selBox.style.width = '0px';
      selBox.style.height = '0px';
      selBox.style.display = 'block';
    });

    overlay.addEventListener('mousemove', (e) => {
      if (isPanning) {
        panX = e.clientX - panStartX;
        panY = e.clientY - panStartY;
        updateStageTransform();
        return;
      }
      if (!isDragging) return;
      const x = Math.min(startX, e.clientX);
      const y = Math.min(startY, e.clientY);
      const w = Math.abs(e.clientX - startX);
      const h = Math.abs(e.clientY - startY);
      selBox.style.left = x + 'px';
      selBox.style.top = y + 'px';
      selBox.style.width = w + 'px';
      selBox.style.height = h + 'px';
    });

    overlay.addEventListener('mouseup', (e) => {
      if (isPanning) {
        isPanning = false;
        overlay.style.cursor = 'crosshair';
        return;
      }
      if (!isDragging) return;
      isDragging = false;
      const x = Math.min(startX, e.clientX);
      const y = Math.min(startY, e.clientY);
      const w = Math.abs(e.clientX - startX);
      const h = Math.abs(e.clientY - startY);

      const finalZoom = zoom;
      const finalPanX = panX;
      const finalPanY = panY;

      cleanup();

      if (w < 8 || h < 8) return; // Sélection trop petite

      // Découpage précis en tenant compte du zoom et du déplacement
      const img = new Image();
      img.onload = () => {
        const stageX = (x - finalPanX) / finalZoom;
        const stageY = (y - finalPanY) / finalZoom;
        const stageW = w / finalZoom;
        const stageH = h / finalZoom;

        const scaleX = img.naturalWidth / window.innerWidth;
        const scaleY = img.naturalHeight / window.innerHeight;

        const srcX = Math.max(0, Math.round(stageX * scaleX));
        const srcY = Math.max(0, Math.round(stageY * scaleY));
        const srcW = Math.max(1, Math.min(img.naturalWidth - srcX, Math.round(stageW * scaleX)));
        const srcH = Math.max(1, Math.min(img.naturalHeight - srcY, Math.round(stageH * scaleY)));

        // Agrandit légèrement les petites captures pour améliorer la netteté de l'OCR
        const upscale = srcW < 400 ? 2 : 1;
        const canvas = document.createElement('canvas');
        canvas.width = srcW * upscale;
        canvas.height = srcH * upscale;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(
          img,
          srcX,
          srcY,
          srcW,
          srcH,
          0,
          0,
          canvas.width,
          canvas.height
        );
        const croppedDataUrl = canvas.toDataURL('image/png');
        const ocrPrompt = "Extrais UNIQUEMENT le lien (URL) ou le texte exact visible dans cette image. Réponds exclusivement avec le lien ou le texte brut extrait, sans aucune description, sans explication, sans commentaire et sans rien dire d'autre.";

        lastUsedPromptTemplate = ocrPrompt;
        lastUsedImageUrl = croppedDataUrl;

        // Laisse background.js décider selon l'IA choisie (Local = boîte flottante, Gemini/En ligne = nouvel onglet)
        try {
          chrome.runtime.sendMessage({
            type: "executeImagePrompt",
            prompt: ocrPrompt,
            imageUrl: croppedDataUrl,
            title: "Capture OCR",
            actionId: "screen_ocr"
          });
        } catch (err) {
          console.warn("Orbit AI: Erreur envoi Capture OCR", err);
        }
      };
      img.src = dataUrl;
    });

    const mountTarget = document.fullscreenElement || document.documentElement;
    mountTarget.appendChild(overlay);
    screenCaptureOverlayEl = overlay;
  }

  // Raccourci clavier configurable pour la Capture OCR (Shift + X par défaut)
  window.addEventListener('keydown', (e) => {
    if (!isScreenOcrEnabled || e.repeat) return;
    const s = screenOcrShortcutSetting || { key: 'x', code: 'KeyX', keyCode: 88, shiftKey: true, ctrlKey: false, altKey: false, metaKey: false };
    const modsMatch =
      !!e.shiftKey === !!s.shiftKey &&
      !!e.ctrlKey === !!s.ctrlKey &&
      !!e.altKey === !!s.altKey &&
      !!e.metaKey === !!s.metaKey;
    if (!modsMatch) return;

    const keyMatch =
      (s.code && e.code === s.code) ||
      (s.key && e.key && e.key.toLowerCase() === s.key.toLowerCase()) ||
      (s.keyCode && e.keyCode === s.keyCode);

    if (keyMatch) {
      // Si aucun modificateur Ctrl/Alt/Win n'est utilisé (ex: Shift + X), ignorer dans les champs texte
      if (!s.ctrlKey && !s.altKey && !s.metaKey) {
        if (isElementEditable(document.activeElement) || isElementEditable(e.target)) return;
      }
      e.preventDefault();
      e.stopPropagation();
      startScreenOcrCapture();
    }
  }, true);

  // Écoute des messages du background script
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "startScreenOcrWithCapture" && msg.dataUrl) {
      showScreenCaptureOverlay(msg.dataUrl);
    } else if (msg.type === "localAiStart") {
      showLocalAiCard(msg.prompt, msg.serverUrl, msg.sourceText, msg.title, msg.imageUrl, msg.isOcr);
    } else if (msg.type === "localAiChunk") {
      handleLocalAiChunk(msg);
    } else if (msg.type === "localAiResult") {
      updateLocalAiResult(msg);
      if (msg.actionId === "screen_ocr" && msg.success && msg.text) {
        const cleanTxt = cleanResponseText(msg.text);
        if (cleanTxt && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(cleanTxt).then(() => {
            if (localCardEl) {
              const copyBtn = localCardEl.querySelector('#nexusCopyCardBtn');
              if (copyBtn) {
                copyBtn.textContent = "✅ Copié !";
                setTimeout(() => { copyBtn.textContent = "📋 Copier"; }, 2000);
              }
            }
          }).catch(() => {});
        }
      }
    }
  });
})();
