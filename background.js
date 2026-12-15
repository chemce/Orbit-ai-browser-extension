importScripts('constants.js');

function buildMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.storage.local.get(['customMenus'], (res) => {
      const menus = (res.customMenus && res.customMenus.length > 0) ? res.customMenus : DEFAULT_MENUS;
      
      chrome.contextMenus.create({ 
        id: "orbit_parent", 
        title: "Orbit AI", 
        contexts: ["selection"] 
      });

      menus.forEach(menu => {
        if (menu.children && Array.isArray(menu.children) && menu.children.length > 0) {
          // Élément parent avec sous-menu
          chrome.contextMenus.create({
            id: menu.id,
            parentId: "orbit_parent",
            title: `${menu.icon ? menu.icon + ' ' : ''}${menu.title}`,
            contexts: ["selection"]
          });

          menu.children.forEach(sub => {
            chrome.contextMenus.create({
              id: sub.id,
              parentId: menu.id,
              title: `${sub.icon ? sub.icon + ' ' : ''}${sub.title}`,
              contexts: ["selection"]
            });
          });
        } else {
          chrome.contextMenus.create({
            id: menu.id,
            parentId: "orbit_parent",
            title: `${menu.icon ? menu.icon + ' ' : ''}${menu.title}`,
            contexts: ["selection"]
          });
        }
      });

      chrome.contextMenus.create({ 
        id: "sep", 
        parentId: "orbit_parent", 
        type: "separator", 
        contexts: ["selection"] 
      });
      
      chrome.contextMenus.create({ 
        id: "opts", 
        parentId: "orbit_parent", 
        title: "⚙️ Options", 
        contexts: ["selection"] 
      });

      // Menus contextuels dédiés pour les images (clic droit sur une image)
      chrome.contextMenus.create({ 
        id: "orbit_img_parent", 
        title: "Orbit AI - Vision Image", 
        contexts: ["image"] 
      });

      chrome.storage.local.get(['customImageMenus'], (imgRes) => {
        const imgMenus = (imgRes.customImageMenus && imgRes.customImageMenus.length > 0) 
          ? imgRes.customImageMenus 
          : (typeof DEFAULT_IMAGE_MENUS !== 'undefined' ? DEFAULT_IMAGE_MENUS : []);

        imgMenus.forEach(item => {
          chrome.contextMenus.create({ 
            id: `orbit_img_${item.id}`, 
            parentId: "orbit_img_parent", 
            title: `${item.icon ? item.icon + ' ' : ''}${item.title}`, 
            contexts: ["image"] 
          });
        });
      });
    });
  });
}

function openOrUpdateTab(url, fullPrompt, imageUrl = null) {
  try {
    const urlObj = new URL(url);
    const domainPattern = `*://${urlObj.hostname}/*`;

    const pendingData = { pendingPrompt: fullPrompt };
    if (imageUrl) {
      pendingData.pendingImageUrl = imageUrl;
    }

    chrome.tabs.query({ url: domainPattern }, (tabs) => {
      if (tabs && tabs.length > 0) {
        const existingTab = tabs[0];

        // 1. Activer l'onglet existant et focaliser la fenêtre
        chrome.tabs.update(existingTab.id, { active: true }, () => {
          if (existingTab.windowId) {
            chrome.windows.update(existingTab.windowId, { focused: true });
          }

          // 2. Envoyer le prompt et l'image directement par message au script de l'onglet sans recharger !
          chrome.tabs.sendMessage(existingTab.id, { type: "injectPrompt", prompt: fullPrompt, imageUrl: imageUrl }, (response) => {
            // Si l'onglet était en veille ou que le script n'a pas répondu, secours via storage & navigation
            if (chrome.runtime.lastError || !response || !response.success) {
              chrome.storage.local.set(pendingData, () => {
                if (existingTab.url === url) {
                  chrome.tabs.reload(existingTab.id);
                } else {
                  chrome.tabs.update(existingTab.id, { url: url });
                }
              });
            }
          });
        });
      } else {
        // Aucun onglet existant : stockage et ouverture d'un nouvel onglet
        chrome.storage.local.set(pendingData, () => {
          chrome.tabs.create({ url: url });
        });
      }
    });
  } catch (err) {
    console.warn("Orbit AI - Avertissement openOrUpdateTab:", err);
    const pendingData = { pendingPrompt: fullPrompt };
    if (imageUrl) pendingData.pendingImageUrl = imageUrl;
    chrome.storage.local.set(pendingData, () => {
      chrome.tabs.create({ url: url });
    });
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

async function ensureBase64ImageUrl(url) {
  if (!url) return "";
  if (url.startsWith('data:image/')) return url;

  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const arrayBuffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    let binary = '';
    const chunkSize = 8192;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode.apply(null, chunk);
    }
    const mime = blob.type || 'image/jpeg';
    return `data:${mime};base64,${btoa(binary)}`;
  } catch (e) {
    console.warn("Orbit AI: Erreur conversion image en base64, conservation de l'URL:", e);
    return url;
  }
}

async function executeLocalPrompt(fullPrompt, tabId, meta = {}) {
  const settings = await chrome.storage.local.get(['localAiUrl', 'localAiModel', 'localAiVisionModel', 'localAiTextModel']);
  let baseUrl = settings.localAiUrl || "http://127.0.0.1:1234/v1";
  baseUrl = baseUrl.replace(/\/+$/, '');
  if (!baseUrl.endsWith('/v1')) {
    baseUrl += '/v1';
  }
  // Remplacement automatique de localhost par 127.0.0.1 pour éviter les échecs IPv6 sous Windows
  if (baseUrl.includes('://localhost')) {
    baseUrl = baseUrl.replace('://localhost', '://127.0.0.1');
  }

  // Notifier l'onglet pour afficher la boîte de réponse flottante
  if (tabId) {
    try {
      chrome.tabs.sendMessage(tabId, {
        type: "localAiStart",
        prompt: fullPrompt,
        serverUrl: baseUrl,
        sourceText: meta.sourceText || "",
        title: meta.title || "Traitement IA",
        imageUrl: meta.imageUrl || null,
        isOcr: !!meta.isOcr,
        actionId: meta.actionId || null
      });
    } catch (e) {}
  }

  try {
    // 1. Récupérer la liste des modèles réels et chargés sur le serveur local
    let availableModels = [];
    try {
      const modelsRes = await fetch(`${baseUrl}/models`);
      if (modelsRes.ok) {
        const modelsData = await modelsRes.json();
        if (modelsData && Array.isArray(modelsData.data)) {
          availableModels = modelsData.data.map(m => m.id);
        }
      }
    } catch (e) {}

    let modelToUse = null;

    // Priorité 0 : Modèle déjà utilisé avec succès dans la boîte (ex: OCR qui vient de tourner)
    if (meta.preferredModel && availableModels.includes(meta.preferredModel)) {
      modelToUse = meta.preferredModel;
    }

    // Priorité 1 : Modèle configuré dans les préférences
    if (!modelToUse) {
      if (meta.imageUrl) {
        if (settings.localAiVisionModel && settings.localAiVisionModel !== "auto") {
          modelToUse = settings.localAiVisionModel;
        }
      } else {
        if (settings.localAiTextModel && settings.localAiTextModel !== "auto") {
          modelToUse = settings.localAiTextModel;
        } else if (settings.localAiModel && settings.localAiModel !== "auto") {
          modelToUse = settings.localAiModel;
        }
      }
    }

    // Priorité 2 : Validation avec availableModels (Fuzzy matching robuste)
    if (modelToUse && availableModels.length > 0) {
      if (!availableModels.includes(modelToUse)) {
        const fuzzy = availableModels.find(id => id.toLowerCase().includes(modelToUse.toLowerCase()));
        if (fuzzy) {
          modelToUse = fuzzy;
        } else {
          // Si le modèle n'existe pas dans LM Studio, repli automatique sur le premier modèle chargé
          modelToUse = null;
        }
      }
    }

    // Priorité 3 : Détection intelligente si aucun modèle valide
    if (!modelToUse && availableModels.length > 0) {
      if (meta.imageUrl) {
        const visionM = availableModels.find(m => /vision|vl|moondream|llava|clip|multimodal/i.test(m));
        modelToUse = visionM || availableModels[0];
      } else {
        // Privilégie un modèle texte pur, ou utilise le modèle actuellement chargé (ex: lfm3-omni-2b)
        const textM = availableModels.find(m => !/vision|vl|moondream|llava|clip|multimodal/i.test(m));
        modelToUse = textM || availableModels[0];
      }
    }

    // Détection si la requête est une traduction vers l'arabe
    const isArabicTranslation = 
      /arabe|arabic|إلى العربية|ترجم.*عرب/i.test(meta.title || '') || 
      /en arabe|into arabic|إلى العربية|ترجم.*عربية/i.test(fullPrompt || '');

    // Préparation du contenu : texte simple, traduction arabe spécialisée ou multimodal (Vision)
    let userContent = fullPrompt;
    if (meta.imageUrl) {
      const base64Img = await ensureBase64ImageUrl(meta.imageUrl);
      userContent = [
        { type: "text", text: fullPrompt },
        { type: "image_url", image_url: { url: base64Img } }
      ];
    } else if (isArabicTranslation) {
      const pureText = meta.sourceText || fullPrompt.replace(/^.*?:\s*/s, '');
      userContent = `Translate this text into Arabic (ترجم هذا النص بدقة واحترافية إلى اللغة العربية) :\n\n${pureText}`;
    }

    let systemPrompt = "";
    if (meta.imageUrl) {
      systemPrompt = "Tu es un assistant vision et traitement d'image IA ultra-précis et rigoureux. RÈGLE CRITIQUE ABSOLUE : Tu dois répondre DIRECTEMENT et UNIQUEMENT par la réponse pure attendue. N'utilise JAMAIS d'astérisques (**) ni de balisage markdown. Ne génère JAMAIS d'introduction ou préambule, JAMAIS de code HTML superflu, et AUCUN bavardage. Fournis directement et exclusivement le texte extrait, la description ou le prompt généré.";
    } else if (isArabicTranslation) {
      systemPrompt = "You are an expert professional translator into Arabic (مترجم محترف إلى اللغة العربية). Your sole task is to translate the user text faithfully into Arabic (العربية). Output ONLY the final Arabic translation text. Never repeat the original source text. Never output in French, English, or any other language. Do not use asterisks (**) or markdown formatting.";
    } else {
      systemPrompt = "Tu es un assistant de traitement de texte et de traduction ultra-précis et rigoureux. RÈGLE CRITIQUE ABSOLUE : Tu dois répondre DIRECTEMENT et UNIQUEMENT par le texte final attendu en texte brut. N'utilise JAMAIS d'astérisques (**) pour encadrer ou mettre en gras le texte. Ne génère JAMAIS de titre (comme Résumé :, Traduction :), JAMAIS d'introduction ou préambule, JAMAIS de code HTML/CSS/JS, AUCUN commentaire ou note de fin, et AUCUNE alternative multiple. Fournis directement et exclusivement la réponse finale pure la plus probable.";
    }

    // Fonction d'envoi de la requête de complétion
    async function sendChatRequest(targetModel) {
      return await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: targetModel || "default",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userContent }
          ],
          temperature: 0.2,
          stream: true
        })
      });
    }

    let response = await sendChatRequest(modelToUse);

    // Repli de secours : si le serveur renvoie une erreur 400 (ex: modèle non chargé en mémoire), on réessaie avec le premier modèle disponible
    if (!response.ok && response.status === 400 && availableModels.length > 0 && modelToUse !== availableModels[0]) {
      console.warn(`Orbit AI: Repli sur le modèle disponible ${availableModels[0]}...`);
      modelToUse = availableModels[0];
      response = await sendChatRequest(modelToUse);
    }

    if (!response.ok) {
      let errText = "";
      try { errText = await response.text(); } catch (e) {}
      throw new Error(`Erreur HTTP ${response.status} ${response.statusText}${errText ? ' - ' + errText : ''}`);
    }

    let fullResponseText = "";

    // Lecture en streaming (Server-Sent Events)
    if (response.body && typeof response.body.getReader === 'function') {
      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop(); // Conserve la ligne incomplète éventuelle

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith(":")) continue;
          if (trimmed === "data: [DONE]") continue;
          if (trimmed.startsWith("data:")) {
            try {
              const json = JSON.parse(trimmed.slice(5).trim());
              const delta = json.choices?.[0]?.delta?.content || "";
              if (delta) {
                fullResponseText += delta;
                if (tabId) {
                  chrome.tabs.sendMessage(tabId, {
                    type: "localAiChunk",
                    chunk: delta,
                    accumulated: fullResponseText,
                    model: modelToUse || "Local AI"
                  });
                }
              }
            } catch (e) {}
          }
        }
      }
    } else {
      // Repli si le serveur ne gère pas le streaming
      const data = await response.json();
      fullResponseText = data.choices?.[0]?.message?.content || "Aucune réponse reçue.";
    }

    // Nettoyage intelligent post-traitement pour extraire uniquement la réponse la plus probable
    const resultText = cleanResponseText(fullResponseText || "");

    // Sauvegarde automatique dans l'historique local (25 dernières requêtes)
    chrome.storage.local.get(['generationHistory'], (hRes) => {
      const history = hRes.generationHistory || [];
      const now = new Date();
      history.unshift({
        id: Date.now().toString(),
        time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: now.toLocaleDateString(),
        title: meta.title || "Prompt",
        sourceText: meta.sourceText || "",
        resultText: resultText,
        model: modelToUse || "Local AI"
      });
      if (history.length > 25) history.pop();
      chrome.storage.local.set({ generationHistory: history });
    });

    if (tabId) {
      chrome.tabs.sendMessage(tabId, {
        type: "localAiResult",
        success: true,
        text: resultText,
        sourceText: meta.sourceText || "",
        promptTitle: meta.title || "Prompt",
        model: modelToUse || "Local AI",
        isOcr: !!meta.isOcr,
        actionId: meta.actionId || null
      });
    }
  } catch (err) {
    console.warn("Orbit AI - Serveur local non joignable:", err.message);
    if (tabId) {
      const isFetchErr = err.message.includes('Failed to fetch') || err.name === 'TypeError';
      const detailMsg = isFetchErr
        ? `Impossible de joindre le serveur local (${baseUrl}). Assurez-vous que LM Studio est ouvert et que le serveur local est bien démarré (bouton "Start Server" sur le port 1234 avec CORS activé).`
        : `Erreur : ${err.message}`;

      chrome.tabs.sendMessage(tabId, {
        type: "localAiResult",
        success: false,
        error: detailMsg
      });
    }
  }
}

function executePrompt(rawPrompt, text, senderTabId = null, title = "Traitement IA", forceLocal = false, preferredModel = null) {
  if (!rawPrompt || !text) return;
  const selectedText = text.trim();
  const fullPrompt = rawPrompt.includes("{{text}}") 
    ? rawPrompt.replaceAll("{{text}}", selectedText)
    : `${rawPrompt}\n\n${selectedText}`;

  const meta = {
    sourceText: selectedText,
    title: title,
    preferredModel: preferredModel
  };

  chrome.storage.local.get(['preferredAI', 'tabReuse'], (res) => {
    const url = res.preferredAI || DEFAULT_AI;
    const tabReuse = res.tabReuse !== undefined ? res.tabReuse : true;

    // Si forcé en local (ex: traduction depuis la boîte flottante) ou si l'IA configurée est Locale
    if (forceLocal || url === "local" || url.includes("127.0.0.1") || url.includes("localhost") || url.includes("169.254.")) {
      if (senderTabId) {
        executeLocalPrompt(fullPrompt, senderTabId, meta);
      } else {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          const tId = (tabs && tabs.length > 0) ? tabs[0].id : null;
          executeLocalPrompt(fullPrompt, tId, meta);
        });
      }
    } else {
      if (tabReuse) {
        openOrUpdateTab(url, fullPrompt);
      } else {
        chrome.storage.local.set({ pendingPrompt: fullPrompt }, () => {
          chrome.tabs.create({ url: url });
        });
      }
    }
  });
}

async function executeImagePrompt(prompt, imageUrl, senderTabId = null, title = "Vision IA", actionId = null) {
  if (!prompt || !imageUrl) return;

  // Conversion en Base64 sécurisée pour garantir la disponibilité de l'image
  const base64Img = await ensureBase64ImageUrl(imageUrl);

  const isOcr = (actionId === 'img_ocr' || actionId === 'screen_ocr') || 
                /ocr|extraire.*texte|extract.*text/i.test(title || '') || 
                /extrais.*texte|extract.*text/i.test(prompt || '');

  const meta = {
    sourceText: `[Image: ${title}]`,
    title: title,
    imageUrl: base64Img || imageUrl,
    actionId: actionId || null,
    isOcr: isOcr
  };

  chrome.storage.local.get(['preferredAI', 'tabReuse'], (res) => {
    const url = res.preferredAI || DEFAULT_AI;
    const tabReuse = res.tabReuse !== undefined ? res.tabReuse : true;

    // 1. Si l'IA préférée est Locale (LM Studio / Ollama) -> traitement 100% en local dans la boîte flottante
    if (url === "local" || url.includes("127.0.0.1") || url.includes("localhost") || url.includes("169.254.")) {
      if (senderTabId) {
        executeLocalPrompt(prompt, senderTabId, meta);
      } else {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          const tId = (tabs && tabs.length > 0) ? tabs[0].id : null;
          executeLocalPrompt(prompt, tId, meta);
        });
      }
    } else {
      // 2. Si l'IA préférée est en ligne (Google Gemini, ChatGPT, Claude) -> ouverture et injection de l'image dans l'onglet
      if (tabReuse) {
        openOrUpdateTab(url, prompt, base64Img || imageUrl);
      } else {
        chrome.storage.local.set({ pendingPrompt: prompt, pendingImageUrl: base64Img || imageUrl }, () => {
          chrome.tabs.create({ url: url });
        });
      }
    }
  });
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "updateMenus") {
    buildMenus();
  } else if (msg.type === "executePrompt") {
    const tabId = sender.tab ? sender.tab.id : null;
    executePrompt(msg.prompt, msg.text, tabId, msg.title || "Traitement IA", !!msg.forceLocal, msg.model || null);
  } else if (msg.type === "executeImagePrompt") {
    const tabId = sender.tab ? sender.tab.id : null;
    executeImagePrompt(msg.prompt, msg.imageUrl, tabId, msg.title || "Vision IA", msg.actionId || null);
  } else if (msg.type === "getHistory") {
    chrome.storage.local.get(['generationHistory'], (res) => {
      sendResponse({ history: res.generationHistory || [] });
    });
    return true; // Réponse asynchrone
  } else if (msg.type === "clearHistory") {
    chrome.storage.local.set({ generationHistory: [] }, () => {
      sendResponse({ success: true });
    });
    return true;
  } else if (msg.type === "getTtsAudio") {
    handleGetTtsAudio(msg.text, msg.lang, sendResponse);
    return true; // Réponse asynchrone
  } else if (msg.type === "captureScreenForOcr") {
    const windowId = sender.tab ? sender.tab.windowId : null;
    chrome.tabs.captureVisibleTab(windowId, { format: "png" }, (dataUrl) => {
      if (chrome.runtime.lastError || !dataUrl) {
        sendResponse({ success: false, error: chrome.runtime.lastError ? chrome.runtime.lastError.message : "Capture impossible" });
      } else {
        sendResponse({ success: true, dataUrl });
      }
    });
    return true; // Réponse asynchrone
  }
});

// Découpe le texte en segments optimaux pour la synthèse vocale audio multilingue
function splitTextForTts(text, maxLen = 160) {
  if (!text) return [];
  text = text.replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (text.length <= maxLen) return [text];

  const sentences = text.match(/[^.!?،؛\n]+[.!?،؛\n]+|[^.!?،؛\n]+$/g) || [text];
  const chunks = [];
  let current = '';

  for (const sentence of sentences) {
    if ((current + ' ' + sentence).trim().length <= maxLen) {
      current = (current ? current + ' ' + sentence : sentence).trim();
    } else {
      if (current) chunks.push(current);
      if (sentence.length <= maxLen) {
        current = sentence.trim();
      } else {
        const words = sentence.split(/\s+/);
        current = '';
        for (const w of words) {
          if ((current + ' ' + w).trim().length <= maxLen) {
            current = (current ? current + ' ' + w : w).trim();
          } else {
            if (current) chunks.push(current);
            current = w;
          }
        }
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function arrayBufferToBase64(buffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i += 8192) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + 8192, len)));
  }
  return btoa(binary);
}

async function handleGetTtsAudio(text, lang, sendResponse) {
  try {
    const targetLang = (lang || 'fr').split('-')[0].toLowerCase();
    const chunks = splitTextForTts(text, 150);
    if (chunks.length === 0) {
      sendResponse({ success: false, error: "Texte vide" });
      return;
    }

    const buffers = [];
    for (const chunk of chunks) {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(chunk)}&tl=${encodeURIComponent(targetLang)}&client=tw-ob`;
      const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
      if (!res.ok) throw new Error(`Erreur TTS HTTP ${res.status}`);
      const buf = await res.arrayBuffer();
      buffers.push(new Uint8Array(buf));
    }

    const totalLength = buffers.reduce((acc, b) => acc + b.length, 0);
    const merged = new Uint8Array(totalLength);
    let offset = 0;
    for (const b of buffers) {
      merged.set(b, offset);
      offset += b.length;
    }

    const base64 = arrayBufferToBase64(merged.buffer);
    sendResponse({ success: true, audioDataUrl: "data:audio/mpeg;base64," + base64 });
  } catch (err) {
    console.error("Orbit AI: Échec handleGetTtsAudio", err);
    sendResponse({ success: false, error: err.message });
  }
}

chrome.runtime.onInstalled.addListener(buildMenus);
chrome.runtime.onStartup.addListener(buildMenus);

// Raccourci clavier natif Chrome (ex: Alt+Shift+S) pour capture OCR même si la page bloque les touches
if (chrome.commands && chrome.commands.onCommand) {
  chrome.commands.onCommand.addListener((command) => {
    if (command === "capture-screen-ocr") {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const activeTab = tabs && tabs[0];
        if (!activeTab) return;
        chrome.tabs.captureVisibleTab(activeTab.windowId, { format: "png" }, (dataUrl) => {
          if (chrome.runtime.lastError || !dataUrl) {
            console.warn("Orbit AI: Erreur captureVisibleTab (command):", chrome.runtime.lastError?.message);
            return;
          }
          chrome.tabs.sendMessage(activeTab.id, {
            type: "startScreenOcrWithCapture",
            dataUrl
          });
        });
      });
    }
  });
}

// Ouvre les options dans un grand onglet plein écran lors du clic sur l'icône de l'extension
chrome.action.onClicked.addListener(() => {
  chrome.runtime.openOptionsPage();
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "opts") { 
    chrome.runtime.openOptionsPage(); 
    return; 
  }

  // Clic sur une action d'image
  if (info.menuItemId.startsWith("orbit_img_")) {
    const rawId = info.menuItemId.replace("orbit_img_", "");
    const tabId = tab ? tab.id : null;
    const imgUrl = info.srcUrl;
    chrome.storage.local.get(['customImageMenus'], (imgRes) => {
      const imgMenus = (imgRes.customImageMenus && imgRes.customImageMenus.length > 0) 
        ? imgRes.customImageMenus 
        : (typeof DEFAULT_IMAGE_MENUS !== 'undefined' ? DEFAULT_IMAGE_MENUS : []);
      const item = imgMenus.find(m => m.id === rawId);
      if (item && item.prompt && imgUrl) {
        executeImagePrompt(item.prompt, imgUrl, tabId, item.title || "Vision IA", rawId);
      }
    });
    return;
  }

  chrome.storage.local.get(['customMenus'], (res) => {
    const menus = (res.customMenus && res.customMenus.length > 0) ? res.customMenus : DEFAULT_MENUS;
    const item = findMenuItemById(menus, info.menuItemId);
    
    if (item && item.prompt && info.selectionText) {
      executePrompt(item.prompt, info.selectionText, tab ? tab.id : null, item.title || "Menu contextuel");
    }
  });
});
