(function() {
  let isInjecting = false;

  // Sélecteurs de champs de saisie pour ChatGPT, Claude et Gemini
  const INPUT_SELECTORS = [
    '#prompt-textarea',
    'rich-textarea div[contenteditable="true"]',
    'rich-textarea .ql-editor',
    'div[contenteditable="true"].ProseMirror',
    'div.ProseMirror',
    'fieldset div[contenteditable="true"]',
    'div[id="prompt-textarea"]',
    'textarea[data-id="root"]',
    'div[contenteditable="true"][aria-label]',
    'div[contenteditable="true"]',
    'textarea'
  ];

  // Sélecteurs de boutons d'envoi pour ChatGPT, Claude et Gemini
  const SEND_SELECTORS = [
    'button[data-testid="send-button"]',
    'button[data-testid*="send"]',
    'button[aria-label*="Envoyer" i]',
    'button[aria-label*="Send" i]',
    'button[aria-label*="message" i]',
    'button[mattooltip*="Envoyer" i]',
    'button[mattooltip*="Send" i]',
    'button.send-button'
  ];

  function findElement(selectors) {
    for (const selector of selectors) {
      try {
        const el = document.querySelector(selector);
        if (el && el.offsetParent !== null) {
          return el;
        }
      } catch (e) {}
    }
    return null;
  }

  function setInputValue(inputField, text) {
    inputField.focus();

    if (inputField.tagName === 'TEXTAREA' || inputField.tagName === 'INPUT') {
      // Pour textarea (ex: ChatGPT) : setter natif React
      const proto = Object.getPrototypeOf(inputField);
      const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
      if (descriptor && descriptor.set) {
        descriptor.set.call(inputField, text);
      } else {
        inputField.value = text;
      }
    } else {
      // Pour les conteneurs contenteditable (Gemini, Claude, ProseMirror)
      // On sélectionne tout le contenu actuel pour le remplacer proprement
      try {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(inputField);
        selection.removeAllRanges();
        selection.addRange(range);
      } catch (e) {}

      let inserted = false;
      try {
        inserted = document.execCommand('insertText', false, text);
      } catch (err) {
        inserted = false;
      }

      if (!inserted || !inputField.innerText.includes(text)) {
        try {
          const beforeInputEvent = new InputEvent('beforeinput', {
            inputType: 'insertText',
            data: text,
            bubbles: true,
            cancelable: true
          });
          inputField.dispatchEvent(beforeInputEvent);
        } catch (e) {}

        if (!inputField.innerText.includes(text)) {
          inputField.textContent = text;
        }
      }
    }

    // Déclenchement des événements input et change pour les frameworks JS
    try {
      inputField.dispatchEvent(new InputEvent('input', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText',
        data: text
      }));
    } catch (e) {
      inputField.dispatchEvent(new Event('input', { bubbles: true }));
    }
    inputField.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function dataUrlToFile(dataUrl, filename = 'image.png') {
    if (!dataUrl || typeof dataUrl !== 'string') return null;
    try {
      const parts = dataUrl.split(',');
      if (parts.length < 2) return null;
      const mimeMatch = parts[0].match(/:(.*?);/);
      const mime = mimeMatch ? mimeMatch[1] : 'image/png';
      const bstr = atob(parts[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      const ext = (mime.includes('jpeg') || mime.includes('jpg')) ? 'jpg' : (mime.includes('webp') ? 'webp' : 'png');
      return new File([u8arr], `orbit-vision-${Date.now()}.${ext}`, { type: mime, lastModified: Date.now() });
    } catch (e) {
      console.warn("Orbit AI: Impossible de convertir la Data URL en File", e);
      return null;
    }
  }

  function countComposerAttachments(inputField) {
    const scope = (inputField && inputField.closest('form, fieldset, .input-area, .input-area-container, [class*="input-area"], [class*="composer"], main')) || document.body;
    const imgs = scope.querySelectorAll('img[src^="blob:"], img[src^="data:image/"]').length;
    const previews = scope.querySelectorAll('uploader-file-preview, [data-test-id*="preview"], [class*="file-preview"], [class*="image-preview"], [aria-label*="Remove file" i], [aria-label*="Supprimer le fichier" i], [aria-label*="Remove attachment" i]').length;
    return imgs + previews;
  }

  function dispatchPasteImage(inputField, file) {
    try {
      const dt = new DataTransfer();
      dt.items.add(file);
      const targetEl = inputField || document.activeElement || document.body;
      targetEl.focus();
      const pasteEvent = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dt
      });
      targetEl.dispatchEvent(pasteEvent);
      return true;
    } catch (e) {
      return false;
    }
  }

  function dispatchFileInputImage(file) {
    const fileInputs = Array.from(document.querySelectorAll('input[type="file"]'));
    if (fileInputs.length === 0) return false;
    const targetInput = fileInputs.find(i => !i.accept || i.accept.includes('image') || i.accept.includes('*')) || fileInputs[0];
    try {
      const dt = new DataTransfer();
      dt.items.add(file);
      targetInput.files = dt.files;
      targetInput.dispatchEvent(new Event('input', { bubbles: true }));
      targetInput.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    } catch (e) {
      return false;
    }
  }

  function dispatchDropImage(inputField, file) {
    try {
      const dt = new DataTransfer();
      dt.items.add(file);
      const targetEl = inputField || document.activeElement || document.body;
      targetEl.focus();
      targetEl.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt }));
      targetEl.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
      targetEl.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
      return true;
    } catch (e) {
      return false;
    }
  }

  // Attache l'image UNE SEULE FOIS avec vérification réelle dans le DOM (évite les doublons et les ratés au 1er chargement)
  async function attachImageToAi(inputField, file, isFreshTab = false) {
    if (!file) return false;
    const beforeCount = countComposerAttachments(inputField);

    // Sur un onglet fraîchement ouvert, laisser le temps au framework (Gemini/ChatGPT/Claude) d'attacher ses écouteurs
    if (isFreshTab) {
      await new Promise(r => setTimeout(r, 900));
    }

    // Tentative 1 : Collage natif (ClipboardEvent "paste")
    let currentField = findElement(INPUT_SELECTORS) || inputField;
    dispatchPasteImage(currentField, file);
    await new Promise(r => setTimeout(r, 650));
    if (countComposerAttachments(currentField) > beforeCount) {
      return true;
    }

    // Tentative 2 (si 1er essai pendant le démarrage du site) : second essai de "paste"
    if (isFreshTab) {
      await new Promise(r => setTimeout(r, 600));
      currentField = findElement(INPUT_SELECTORS) || currentField;
      dispatchPasteImage(currentField, file);
      await new Promise(r => setTimeout(r, 650));
      if (countComposerAttachments(currentField) > beforeCount) {
        return true;
      }
    }

    // Tentative 3 : Balise <input type="file"> uniquement si le collage n'a rien attaché
    if (dispatchFileInputImage(file)) {
      await new Promise(r => setTimeout(r, 650));
      if (countComposerAttachments(currentField) > beforeCount) {
        return true;
      }
    }

    // Tentative 4 (dernier recours) : Glisser-déposer ("drop")
    dispatchDropImage(currentField, file);
    await new Promise(r => setTimeout(r, 650));
    return countComposerAttachments(currentField) > beforeCount;
  }

  function clickSendButton(inputField, isImage = false) {
    let attempts = 0;
    // Si c'est une image, on donne jusqu'à 15 secondes (40 x 350ms) pour que Gemini/ChatGPT termine l'upload
    const maxAttempts = isImage ? 40 : 20;
    const intervalMs = isImage ? 350 : 150;

    const timer = setInterval(() => {
      attempts++;
      const sendBtn = findElement(SEND_SELECTORS);

      // Le bouton d'envoi doit être présent et non désactivé (l'upload de l'image le désactive temporairement)
      const isDisabled = sendBtn && (sendBtn.disabled || sendBtn.getAttribute('aria-disabled') === 'true' || sendBtn.classList.contains('disabled'));

      if (sendBtn && !isDisabled) {
        clearInterval(timer);
        sendBtn.click();
      } else if (attempts >= maxAttempts) {
        clearInterval(timer);
        if (sendBtn && !sendBtn.disabled) {
          sendBtn.click();
        } else if (inputField) {
          inputField.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'Enter',
            code: 'Enter',
            keyCode: 13,
            which: 13,
            bubbles: true,
            cancelable: true
          }));
        }
      }
    }, intervalMs);
  }

  function processInjection(textToInject, imageUrl = null, isFreshTab = false) {
    if (isInjecting) return;
    isInjecting = true;

    const perform = async (inputField) => {
      const hasImage = !!imageUrl;

      // 1. Si une image est fournie, on la téléverse/colle UNE SEULE FOIS avec vérification
      if (hasImage) {
        const file = dataUrlToFile(imageUrl);
        if (file) {
          await attachImageToAi(inputField, file, isFreshTab);
          // Petite pause supplémentaire pour finaliser l'affichage de la miniature
          await new Promise(r => setTimeout(r, 600));
        }
      }

      // Re-cible le champ actif au cas où l'éditeur (ex: Gemini) a été recréé après l'ajout de l'image
      const activeField = findElement(INPUT_SELECTORS) || inputField;

      // 2. Injection du prompt textuel
      if (textToInject && activeField) {
        setInputValue(activeField, textToInject);
        await new Promise(r => setTimeout(r, 300));
        // Sécurité supplémentaire : vérifie que le texte est bien présent dans le champ (sinon réessaie)
        const currentContent = (activeField.tagName === 'TEXTAREA' || activeField.tagName === 'INPUT')
          ? activeField.value
          : (activeField.innerText || activeField.textContent || '');
        if (!currentContent.trim()) {
          setInputValue(activeField, textToInject);
          await new Promise(r => setTimeout(r, 250));
        }
      }

      // 3. Déclenchement de l'envoi une fois l'image et le prompt validés
      clickSendButton(activeField, hasImage);
      setTimeout(() => { isInjecting = false; }, 1800);
    };

    // 1. Si le champ existe déjà sur la page
    const immediateField = findElement(INPUT_SELECTORS);
    if (immediateField) {
      perform(immediateField);
      return;
    }

    // 2. Sinon, surveillance par MutationObserver
    let observer = null;
    const safetyTimeout = setTimeout(() => {
      if (observer) observer.disconnect();
      isInjecting = false;
    }, 18000);

    observer = new MutationObserver(() => {
      const field = findElement(INPUT_SELECTORS);
      if (field) {
        observer.disconnect();
        clearTimeout(safetyTimeout);
        perform(field);
      }
    });

    observer.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true
    });
  }

  // Écoute directe des messages depuis background.js (Recyclage sans recharger)
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === "injectPrompt" && (msg.prompt || msg.imageUrl)) {
      processInjection(msg.prompt || "", msg.imageUrl || null, false);
      sendResponse({ success: true });
      return true;
    }
  });

  // Injection au chargement initial via chrome.storage si nouvel onglet
  function checkAndInjectFromStorage() {
    chrome.storage.local.get(["pendingPrompt", "pendingImageUrl"], (data) => {
      if (!data.pendingPrompt && !data.pendingImageUrl) return;
      const text = data.pendingPrompt || "";
      const img = data.pendingImageUrl || null;
      chrome.storage.local.remove(["pendingPrompt", "pendingImageUrl"], () => {
        processInjection(text, img, true);
      });
    });
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    checkAndInjectFromStorage();
  } else {
    window.addEventListener('DOMContentLoaded', checkAndInjectFromStorage);
    window.addEventListener('load', checkAndInjectFromStorage);
  }
})();
