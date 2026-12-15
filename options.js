let currentMenus = [];
let editPath = null; // { parentIdx: number, subIdx: number | null, isAddingChild?: boolean }
let draggedItemIndex = null;
let draggedSubItem = null; // { parentIdx: number, subIdx: number }

let currentVisionMenus = [];
let visionEditIdx = null;
let draggedVisionIndex = null;

const ICON_CATEGORIES = [
  {
    name: "🤖 Intelligence Artificielle & Magie",
    icons: [
      { char: "✨", tags: "etoile magie etincelle ia new briller" },
      { char: "🪄", tags: "baguette magie reecrire prompt sorcier" },
      { char: "🤖", tags: "robot bot ia intelligence artificielle machine" },
      { char: "🧠", tags: "cerveau esprit reflexion pensee memoire neuro" },
      { char: "⚡", tags: "eclair energie rapide vite boost puissance" },
      { char: "💡", tags: "ampoule idee lumiere explication trouver eureka" },
      { char: "🚀", tags: "fusee developper booster rapide projet vitesse" },
      { char: "🔮", tags: "boule cristal futur voyance prediction magie" },
      { char: "🎯", tags: "cible focus precis objectif resultat viser" },
      { char: "💎", tags: "diamant gemme precieux valeur qualite premium" },
      { char: "🔥", tags: "feu flamme tendance chaud viral top" },
      { char: "⚙️", tags: "roue engrenage configuration reglage options parametres" },
      { char: "🌟", tags: "etoile briller brillant star favori" },
      { char: "👁️", tags: "oeil vision regarder observer inspecter voir" },
      { char: "🧬", tags: "adn science recherche biologie labo" },
      { char: "🦾", tags: "bras robot cyber force assistance" }
    ]
  },
  {
    name: "✍️ Texte, Rédaction & Synthèse",
    icons: [
      { char: "✍️", tags: "stylo ecrire redaction ecriture plume corriger reformuler" },
      { char: "📑", tags: "page document feuille resumer onglet synthese condense" },
      { char: "📝", tags: "note memo memoire brouillon texte ecrire recap" },
      { char: "📄", tags: "page feuille document texte fichier article" },
      { char: "📜", tags: "parchemin rouleau texte histoire archive lettre contrat" },
      { char: "📚", tags: "livres bibliotheque apprendre lecture etudier savoir" },
      { char: "📖", tags: "livre ouvert lire lecture histoire manuel" },
      { char: "📋", tags: "presse papier liste synthese copier rapport points cles" },
      { char: "🖋️", tags: "plume stylo stylographe calligraphie redaction soignee" },
      { char: "🖊️", tags: "stylo bille signature ecrire signer" },
      { char: "✏️", tags: "crayon editer modifier ecrire note correction" },
      { char: "🖍️", tags: "crayon surligneur couleur annoter marquer" },
      { char: "🖌️", tags: "pinceau style retouche artistique ton" },
      { char: "🔍", tags: "loupe chercher rechercher trouver explorer analyser" },
      { char: "🔎", tags: "loupe droite examen approfondi detail verifier" },
      { char: "✂️", tags: "ciseaux couper raccourcir tronquer editer epurer raccourci" },
      { char: "🗜️", tags: "presse compacter compresser reduire synthese dense condense" },
      { char: "🧹", tags: "balai nettoyer depoussiere epuration simplifier clarifier" },
      { char: "🔤", tags: "alphabet lettres abc texte vocabulaire grammaire" },
      { char: "🔡", tags: "minuscules lettres alphabet casse minuscule" },
      { char: "🔠", tags: "majuscules lettres alphabet casse majuscule" },
      { char: "🔢", tags: "chiffres nombres 1234 numerotation liste puces" },
      { char: "🔀", tags: "melanger reorganisation permutation restructurer" },
      { char: "🔁", tags: "repeter reformulation reecriture boucle reformuler" },
      { char: "💬", tags: "bulle message chat discussion parler dialogue echange" },
      { char: "🗨️", tags: "dialogue parole discours conversation replique" },
      { char: "💭", tags: "pensee reflexion brainstorming idee imagination" },
      { char: "🗣️", tags: "discours voix orateur ton expression parler monologue" },
      { char: "📢", tags: "megaphone annonce proclamation ton percutant marketing" },
      { char: "📣", tags: "porte voix crier diffuser communiquer" },
      { char: "🎯", tags: "cible aller a l essentiel focus concis direct precis" },
      { char: "📌", tags: "epingle fixer marquer punaiser point essentiel" },
      { char: "🔖", tags: "marque page signet repere reference favori" },
      { char: "🏷️", tags: "etiquette tag mot cle label categorie resume" },
      { char: "📰", tags: "journal article actualite news presse publication" },
      { char: "🧾", tags: "recu fiche recapitulatif compte rendu detail" },
      { char: "🗂️", tags: "classeur fiches organisation index plan sommaire" },
      { char: "🗃️", tags: "boite archive stockage documents" },
      { char: "⚖️", tags: "balance justice neutre impartial nuance equilibrer arguments" },
      { char: "🧐", tags: "monocle relecture critique verification analyse pointilleux" },
      { char: "🎓", tags: "chapeau diplome universitaire academique formel scientifique" },
      { char: "💼", tags: "mallette professionnel entreprise business corporate travail" },
      { char: "👔", tags: "cravate soutenu formel sobre officiel elegant" },
      { char: "💡", tags: "ampoule idee lumiere illumination clarte" }
    ]
  },
  {
    name: "📊 Analyse, Code & Outils",
    icons: [
      { char: "📊", tags: "graphique barre stats diagramme analyse data donnees" },
      { char: "📈", tags: "graphique hausse tendance croissance benefice progret" },
      { char: "📉", tags: "graphique baisse diminution perte chute" },
      { char: "🛠️", tags: "outils marteau cle reparation dev construire maintenance" },
      { char: "💻", tags: "ordinateur pc portable code programme informatique dev" },
      { char: "🔑", tags: "cle clef securite acces login mot de passe secret" },
      { char: "🔒", tags: "cadenas verrouille securise secret prive" },
      { char: "🧮", tags: "calculatrice maths calcul chiffres compter finances" },
      { char: "🧭", tags: "boussole orienter guide navigation direction sens" },
      { char: "🔬", tags: "microscope science examiner analyse detail zoom" },
      { char: "📡", tags: "antenne signal reseau donnees wifi broadcast" },
      { char: "📐", tags: "equerre regle geometrie mesure precision structure" },
      { char: "💾", tags: "disquette sauver sauvegarder memoire stocker" },
      { char: "🔌", tags: "prise connecteur plugin connecter integration" },
      { char: "🛡️", tags: "bouclier defense protection securite antivirus" },
      { char: "📂", tags: "dossier fichier ouvrir explorer classer" }
    ]
  },
  {
    name: "🚩 Drapeaux & Traduction",
    icons: [
      { char: "🌐", tags: "globe terre web monde traduire universel traduction langue" },
      { char: "🇫🇷", tags: "france francais drapeau french fr europe" },
      { char: "🇬🇧", tags: "anglais angleterre royaume-uni uk english gb bretagne" },
      { char: "🇩🇿", tags: "algerie algerien arabe dz arabic algeria drapeau maghreb" },
      { char: "🇲🇦", tags: "maroc marocain arabe ma morocco drapeau maghreb" },
      { char: "🇹🇳", tags: "tunisie tunisien arabe tn tunisia drapeau maghreb" },
      { char: "🇸🇦", tags: "arabie saoudite arabe sa saudi arabia drapeau" },
      { char: "🇪🇸", tags: "espagne espagnol spanish es spain drapeau" },
      { char: "🇩🇪", tags: "allemagne allemand german de germany drapeau" },
      { char: "🇮🇹", tags: "italie italien italian it italy drapeau" },
      { char: "🇺🇸", tags: "usa etats-unis amerique us american united states drapeau" },
      { char: "🇵🇹", tags: "portugal portugais pt drapeau" },
      { char: "🇨🇳", tags: "chine chinois cn china drapeau" },
      { char: "🇯🇵", tags: "japon japonais jp japan drapeau" },
      { char: "🇷🇺", tags: "russie russe ru russian drapeau" },
      { char: "🇹🇷", tags: "turquie turc tr turkey drapeau" },
      { char: "🗣️", tags: "parler voix conversation langue expression" }
    ]
  },
  {
    name: "⭐ Symboles & Validation",
    icons: [
      { char: "⭐", tags: "etoile star favori top note" },
      { char: "✅", tags: "valide ok check oui confirmer reussi bon" },
      { char: "❌", tags: "croix refuser non annuler erreur stop faux" },
      { char: "❓", tags: "interrogation question aide doute interrogatif" },
      { char: "❗", tags: "exclamation attention important alerte remarque point" },
      { char: "❤️", tags: "coeur amour prefere aimer favori like" },
      { char: "🎨", tags: "palette art dessin couleur creatif design style" },
      { char: "🎭", tags: "theatre masque comico role personnage scenario" },
      { char: "🎬", tags: "cinema clap video film action sequence" },
      { char: "🎵", tags: "note musique son audio chanson melodie" },
      { char: "☕", tags: "cafe pause drink energie chill repos" },
      { char: "🏆", tags: "trophee coupe champion victoire recompense gagnant" },
      { char: "👍", tags: "pouce like bien d'accord approuver ok" },
      { char: "🔔", tags: "cloche notification alerte rappel sonnette" },
      { char: "⚠️", tags: "danger avertissement attention warning prudence" }
    ]
  }
];

function updateIconPreview(icon) {
  const previewEl = document.getElementById('iconPreview');
  const iconInput = document.getElementById('newIcon');
  const val = (icon !== undefined && icon !== null && icon !== '') ? icon : '✨';
  if (iconInput) {
    iconInput.value = val;
  }
  if (previewEl) {
    previewEl.innerHTML = getFlagOrIconHTML(val);
  }
}

function initIconPicker() {
  const pickerBtn = document.getElementById('iconPickerBtn');
  const popup = document.getElementById('iconPickerPopup');
  const closeBtn = document.getElementById('closePickerBtn');
  const searchInput = document.getElementById('pickerSearch');
  const content = document.getElementById('pickerContent');
  const iconInput = document.getElementById('newIcon');

  if (!pickerBtn || !popup || !content) return;

  function renderPicker(filter = "") {
    const q = filter.trim().toLowerCase();
    content.innerHTML = "";
    let matchCount = 0;

    ICON_CATEGORIES.forEach(cat => {
      const filteredIcons = cat.icons.filter(item => {
        if (!q) return true;
        return item.tags.toLowerCase().includes(q) || item.char.includes(q);
      });

      if (filteredIcons.length === 0) return;
      matchCount += filteredIcons.length;

      const catDiv = document.createElement('div');
      catDiv.className = 'picker-category';

      const catTitle = document.createElement('div');
      catTitle.className = 'picker-cat-title';
      catTitle.textContent = cat.name;
      catDiv.appendChild(catTitle);

      const grid = document.createElement('div');
      grid.className = 'picker-grid';

      filteredIcons.forEach(item => {
        const tile = document.createElement('div');
        tile.className = 'picker-tile';
        if (iconInput && iconInput.value === item.char) {
          tile.classList.add('selected');
        }
        tile.innerHTML = getFlagOrIconHTML(item.char);
        tile.title = `${item.char} (${item.tags.split(' ').slice(0, 3).join(', ')})`;

        tile.addEventListener('click', (e) => {
          e.stopPropagation();
          updateIconPreview(item.char);
          popup.classList.remove('open');
          pickerBtn.classList.remove('active');
        });

        grid.appendChild(tile);
      });

      catDiv.appendChild(grid);
      content.appendChild(catDiv);
    });

    if (matchCount === 0) {
      content.innerHTML = `<div style="text-align:center; padding: 22px 10px; color: var(--muted); font-size: 13px;">Aucune icône trouvée pour "${escapeHtml(filter)}"</div>`;
    }
  }

  // Clic sur le bouton mini-icône pour ouvrir/fermer le popover
  pickerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = popup.classList.contains('open');
    if (isOpen) {
      popup.classList.remove('open');
      pickerBtn.classList.remove('active');
    } else {
      renderPicker(searchInput ? searchInput.value : "");
      popup.classList.add('open');
      pickerBtn.classList.add('active');
      if (searchInput) {
        setTimeout(() => searchInput.focus(), 60);
      }
    }
  });

  // Bouton de fermeture
  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      popup.classList.remove('open');
      pickerBtn.classList.remove('active');
    });
  }

  // Filtrage temps réel lors de la frappe dans la recherche
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      renderPicker(searchInput.value);
    });
  }

  // Clic en dehors du popover pour le fermer
  document.addEventListener('click', (e) => {
    if (!popup.contains(e.target) && !pickerBtn.contains(e.target)) {
      popup.classList.remove('open');
      pickerBtn.classList.remove('active');
    }
  });

  // Mise à jour de la prévisualisation quand on tape directement dans le champ
  if (iconInput) {
    iconInput.addEventListener('input', () => {
      const val = iconInput.value.trim() || '✨';
      const previewEl = document.getElementById('iconPreview');
      if (previewEl) {
        previewEl.innerHTML = getFlagOrIconHTML(val);
      }
    });
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function showStatus(message, isSuccess = true) {
  const statusEl = document.getElementById('statusMsg');
  if (!statusEl) return;
  statusEl.textContent = message;
  statusEl.style.display = 'block';
  statusEl.style.backgroundColor = isSuccess ? '#e6f4ea' : '#fce8e6';
  statusEl.style.color = isSuccess ? '#137333' : '#c5221f';
  statusEl.style.border = `1px solid ${isSuccess ? '#ceead6' : '#fad2cf'}`;

  setTimeout(() => {
    statusEl.style.display = 'none';
  }, 2500);
}

// Valide et valide tout texte saisi dans le formulaire même si l'utilisateur n'a pas cliqué sur "Ajouter"
function commitPendingForm() {
  const titleEl = document.getElementById('newTitle');
  const promptEl = document.getElementById('newPrompt');
  const iconEl = document.getElementById('newIcon');

  if (!titleEl) return false;
  const title = titleEl.value.trim();
  const prompt = promptEl ? promptEl.value.trim() : '';
  const icon = iconEl ? iconEl.value.trim() : '';

  if (!title) return false;

  if (editPath) {
    if (editPath.isAddingChild) {
      const parent = currentMenus[editPath.parentIdx];
      if (parent) {
        if (!parent.children) parent.children = [];
        parent.children.push({
          id: "sub_" + Date.now(),
          icon: icon || "🌐",
          title,
          prompt: prompt || `Traduire ce texte : {{text}}`
        });
      }
    } else if (editPath.subIdx === null && currentMenus[editPath.parentIdx]) {
      currentMenus[editPath.parentIdx].icon = icon;
      currentMenus[editPath.parentIdx].title = title;
      if (prompt) currentMenus[editPath.parentIdx].prompt = prompt;
    } else if (editPath.subIdx !== null && currentMenus[editPath.parentIdx]?.children[editPath.subIdx]) {
      currentMenus[editPath.parentIdx].children[editPath.subIdx].icon = icon;
      currentMenus[editPath.parentIdx].children[editPath.subIdx].title = title;
      currentMenus[editPath.parentIdx].children[editPath.subIdx].prompt = prompt;
    }
  } else {
    currentMenus.push({
      id: "custom_" + Date.now(),
      icon: icon || "✨",
      title,
      prompt: prompt || `Traite ce texte : {{text}}`
    });
  }

  resetForm();
  render();
  return true;
}

// Fonction de sauvegarde automatique globale
function saveSettings(silent = false) {
  const aiUrlEl = document.getElementById('aiUrl');
  const localAiUrlEl = document.getElementById('localAiUrl');
  const tabReuseEl = document.getElementById('tabReuse');
  const enableDonutEl = document.getElementById('enableDonut');
  const donutKeyEl = document.getElementById('donutKey');

  if (!aiUrlEl || !tabReuseEl || !enableDonutEl || !donutKeyEl) return;

  const preferredAI = aiUrlEl.value;
  const localAiUrl = localAiUrlEl ? localAiUrlEl.value.trim() : "http://127.0.0.1:1234/v1";
  const tabReuse = tabReuseEl.checked;
  const enableDonut = enableDonutEl.checked;
  const donutKey = donutKeyEl.value;

  const speechVoiceEl = document.getElementById('speechVoice');
  const speechRateEl = document.getElementById('speechRate');
  const speechVoice = speechVoiceEl ? speechVoiceEl.value : "";
  const speechRate = speechRateEl ? parseFloat(speechRateEl.value) : 1.0;

  const visionModelEl = document.getElementById('visionModelSelect');
  const localAiVisionModel = visionModelEl ? visionModelEl.value : "";

  const textModelEl = document.getElementById('localTextModelSelect');
  const localAiTextModel = textModelEl ? textModelEl.value : "";

  const enableScreenOcrEl = document.getElementById('enableScreenOcr');
  const enableScreenOcr = enableScreenOcrEl ? enableScreenOcrEl.checked : true;

  chrome.storage.local.set({ 
    preferredAI, 
    localAiUrl,
    tabReuse,
    enableDonut,
    donutKey,
    enableScreenOcr,
    screenOcrShortcut: currentScreenOcrShortcut,
    speechRate,
    speechVoice,
    localAiVisionModel,
    localAiTextModel,
    localAiModel: localAiTextModel,
    customMenus: currentMenus,
    customImageMenus: currentVisionMenus
  }, () => { 
    if (!silent) {
      showStatus("💾 Modifications enregistrées automatiquement !");
    }
    try {
      chrome.runtime.sendMessage({ type: "updateMenus" });
    } catch (e) {}
  });
}

function resetForm() {
  editPath = null;
  const titleEl = document.getElementById('newTitle');
  const promptEl = document.getElementById('newPrompt');
  const formTitleEl = document.getElementById('formTitle');
  const addBtnEl = document.getElementById('addBtn');
  const cancelBtnEl = document.getElementById('cancelBtn');

  updateIconPreview('✨');
  if (titleEl) titleEl.value = '';
  if (promptEl) promptEl.value = '';
  if (formTitleEl) formTitleEl.innerText = "Ajouter un nouveau menu";
  if (addBtnEl) addBtnEl.innerText = "Ajouter";
  if (cancelBtnEl) cancelBtnEl.style.display = "none";
}

const AI_CONFIGS = {
  "https://gemini.google.com/app": {
    name: "Google Gemini",
    svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><defs><linearGradient id="geminiGrad1" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#1ba0e2"/><stop offset="50%" stop-color="#9b72cb"/><stop offset="100%" stop-color="#d96570"/></linearGradient></defs><path d="M12 0C12 6.627 6.627 12 0 12C6.627 12 12 17.373 12 24C12 17.373 17.373 12 24 12C17.373 12 12 6.627 12 0Z" fill="url(#geminiGrad1)"/></svg>`
  },
  "https://chatgpt.com": {
    name: "OpenAI ChatGPT",
    svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="6" fill="#10a37f"/><path d="M18.8 10.3a3.8 3.8 0 0 0-.3-2.5 3.9 3.9 0 0 0-4.5-1.9A3.9 3.9 0 0 0 10.9 4a4 4 0 0 0-3.8 2.8 3.9 3.9 0 0 0-2.3 1.7 4 4 0 0 0 .5 4.7 3.8 3.8 0 0 0 .3 2.5 3.9 3.9 0 0 0 4.5 1.9 3.9 3.9 0 0 0 3.1 1.9 4 4 0 0 0 3.8-2.8 3.9 3.9 0 0 0 2.3-1.7 4 4 0 0 0-.5-4.7zm-6.8 7.3a2.4 2.4 0 0 1-2-.9l1.6-1a1 1 0 0 0 .5.1 1.1 1.1 0 0 0 1.1-1.1v-2.2l1.7.9a2.4 2.4 0 0 1-2.9 4.2zm-4.6-2.6a2.4 2.4 0 0 1-.7-2.1l1.6 1a1 1 0 0 0 .4.3 1.1 1.1 0 0 0 1.5-.7l1-1.9 1.7.9a2.4 2.4 0 0 1-5.5 2.5zm-1.1-5a2.4 2.4 0 0 1 1.2-1.7v1.9a1 1 0 0 0-.1.5 1.1 1.1 0 0 0 .5 1.4l1.9 1.1-1 1.6a2.4 2.4 0 0 1-2.5-4.8zm9.1.5l-1.9-1.1 1-1.6a2.4 2.4 0 0 1 2.5 4.8 2.4 2.4 0 0 1-1.2 1.7v-1.9a1 1 0 0 0 .1-.5 1.1 1.1 0 0 0-.5-1.4zm1.1 4.5a2.4 2.4 0 0 1-.7 2.1l-1.6-1a1 1 0 0 0-.4-.3 1.1 1.1 0 0 0-1.5.7l-1 1.9-1.7-.9a2.4 2.4 0 0 1 5.5-2.5zm-4.6-4.1V8.7l1.7-1a2.4 2.4 0 0 1 3 4.2 2.4 2.4 0 0 1-2 .9l-1.6 1a1 1 0 0 0-.5-.1 1.1 1.1 0 0 0-1.1-1.1l.5-1.7z" fill="#fff"/></svg>`
  },
  "https://claude.ai/new": {
    name: "Anthropic Claude",
    svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="6" fill="#D97757"/><path d="M13.2 4.5h-2.4l.6 4.8-3.7-3.1-1.7 1.7 3.1 3.7-4.8-.6v2.4l4.8.6-3.1 3.7 1.7 1.7 3.7-3.1-.6 4.8h2.4l-.6-4.8 3.7 3.1 1.7-1.7-3.1-3.7 4.8.6v-2.4l-4.8-.6 3.1-3.7-1.7-1.7-3.7 3.1.6-4.8z" fill="#fff"/></svg>`
  },
  "local": {
    name: "LM Studio / Ollama (Local)",
    svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="6" fill="#6366f1"/><path d="M12 4L4 8.5V15.5L12 20L20 15.5V8.5L12 4Z" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 12L4 8.5M12 12V20M12 12L20 8.5" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.2" fill="#38bdf8"/></svg>`
  }
};

function selectAI(url, triggerSave = false) {
  const targetUrl = AI_CONFIGS[url] ? url : DEFAULT_AI;
  const cfg = AI_CONFIGS[targetUrl] || AI_CONFIGS[DEFAULT_AI];
  
  const hiddenInput = document.getElementById('aiUrl');
  if (hiddenInput) hiddenInput.value = targetUrl;

  const displayEl = document.getElementById('aiSelectedDisplay');
  if (displayEl && cfg) {
    displayEl.innerHTML = `
      <span class="ai-logo-icon">${cfg.svg}</span>
      <span class="ai-name-label" style="font-weight: 600;">${cfg.name}</span>
    `;
  }

  document.querySelectorAll('.ai-option-item').forEach(opt => {
    opt.classList.toggle('selected', opt.dataset.value === targetUrl);
  });

  const configBox = document.getElementById('localAiConfigBox');
  if (configBox) {
    configBox.style.display = (targetUrl === 'local') ? 'block' : 'none';
  }

  if (triggerSave) {
    saveSettings();
  }
}

function initAICustomSelect() {
  const trigger = document.getElementById('aiSelectTrigger');
  const menu = document.getElementById('aiSelectMenu');
  if (!trigger || !menu) return;

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = menu.classList.contains('open');
    if (isOpen) {
      menu.classList.remove('open');
      trigger.classList.remove('active');
    } else {
      menu.classList.add('open');
      trigger.classList.add('active');
    }
  });

  document.querySelectorAll('.ai-option-item').forEach(opt => {
    opt.addEventListener('click', (e) => {
      e.stopPropagation();
      const val = opt.dataset.value;
      selectAI(val, true);
      menu.classList.remove('open');
      trigger.classList.remove('active');
    });
  });

  document.addEventListener('click', (e) => {
    if (!trigger.contains(e.target) && !menu.contains(e.target)) {
      menu.classList.remove('open');
      trigger.classList.remove('active');
    }
  });

  // Gestion du bouton de test de connexion Local AI
  const testBtn = document.getElementById('testLocalAiBtn');
  const testRes = document.getElementById('testLocalAiResult');
  const urlInput = document.getElementById('localAiUrl');

  if (urlInput) {
    urlInput.addEventListener('change', () => saveSettings());
  }

  if (testBtn && testRes) {
    testBtn.onclick = async () => {
      let base = (urlInput ? urlInput.value.trim() : "") || "http://127.0.0.1:1234/v1";
      base = base.replace(/\/+$/, '');
      if (!base.endsWith('/v1')) base += '/v1';
      if (base.includes('://localhost')) base = base.replace('://localhost', '://127.0.0.1');

      testRes.style.display = 'block';
      testRes.style.color = 'var(--text)';
      testRes.innerHTML = '⏳ Connexion au serveur local en cours...';

      try {
        const response = await fetch(`${base}/models`);
        if (!response.ok) throw new Error(`Réponse HTTP ${response.status} ${response.statusText}`);
        const data = await response.json();
        const modelNames = data.data && data.data.length > 0 
          ? data.data.map(m => m.id).slice(0, 3).join(', ') 
          : 'Serveur actif (aucun modèle)';
        testRes.style.color = '#10b981';
        testRes.innerHTML = `✅ Connecté avec succès ! Modèle(s) détecté(s) : <strong>${escapeHtml(modelNames)}</strong>`;
        await fetchAndPopulateLocalModels();
        saveSettings();
      } catch (err) {
        testRes.style.color = '#ef4444';
        testRes.innerHTML = `❌ Échec : ${escapeHtml(err.message)}. Vérifiez que LM Studio ou Ollama est démarré sur cette adresse.`;
      }
    };
  }
}

async function fetchAndPopulateLocalModels(selectedTextModel = "", selectedVisionModel = "") {
  const urlInput = document.getElementById('localAiUrl');
  let base = (urlInput ? urlInput.value.trim() : "") || "http://127.0.0.1:1234/v1";
  base = base.replace(/\/+$/, '');
  if (!base.endsWith('/v1')) base += '/v1';
  if (base.includes('://localhost')) base = base.replace('://localhost', '://127.0.0.1');

  const visionSelect = document.getElementById('visionModelSelect');
  const textSelect = document.getElementById('localTextModelSelect');
  const statusEl = document.getElementById('visionModelStatus');

  try {
    const res = await fetch(`${base}/models`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const models = data.data || [];

    if (visionSelect) {
      const curVisionVal = selectedVisionModel !== undefined && selectedVisionModel !== "" ? selectedVisionModel : visionSelect.value;
      visionSelect.innerHTML = `<option value="">Auto (Détection intelligente du modèle multimodal / VL)</option>`;
      models.forEach(m => {
        const isVision = /vision|vl|moondream|llava|clip|multimodal/i.test(m.id);
        const opt = document.createElement('option');
        opt.value = m.id;
        opt.textContent = `${m.id} ${isVision ? '👁️ [Modèle Vision / Multimodal]' : '📝 [Modèle Texte]'}`;
        if (curVisionVal === m.id) opt.selected = true;
        visionSelect.appendChild(opt);
      });
    }

    if (textSelect) {
      const curTextVal = selectedTextModel !== undefined && selectedTextModel !== "" ? selectedTextModel : textSelect.value;
      textSelect.innerHTML = `<option value="">Auto (Premier modèle disponible)</option>`;
      models.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m.id;
        opt.textContent = m.id;
        if (curTextVal === m.id) opt.selected = true;
        textSelect.appendChild(opt);
      });
    }

    if (statusEl) {
      statusEl.innerHTML = `✅ <strong>${models.length}</strong> modèle(s) détecté(s) sur LM Studio. Choisissez librement celui qui traitera vos requêtes.`;
      statusEl.style.color = '#10b981';
    }
  } catch (e) {
    if (statusEl) {
      statusEl.innerHTML = `⚠️ Impossible de lister les modèles depuis <code>${escapeHtml(base)}</code>. Vérifiez que LM Studio est bien démarré.`;
      statusEl.style.color = 'var(--muted)';
    }
  }
}

const load = () => {
  chrome.storage.local.get(['preferredAI', 'localAiUrl', 'customMenus', 'customImageMenus', 'localAiVisionModel', 'localAiTextModel', 'localAiModel', 'tabReuse', 'enableDonut', 'donutKey', 'enableScreenOcr', 'screenOcrShortcut', 'speechRate', 'speechVoice'], (res) => {
    if (res.localAiUrl && document.getElementById('localAiUrl')) {
      document.getElementById('localAiUrl').value = res.localAiUrl;
    }

    selectAI(res.preferredAI || DEFAULT_AI, false);
    initAICustomSelect();

    document.getElementById('tabReuse').checked = (res.tabReuse !== undefined) ? res.tabReuse : true;
    document.getElementById('enableDonut').checked = (res.enableDonut !== undefined) ? res.enableDonut : true;
    document.getElementById('donutKey').value = res.donutKey || (typeof DEFAULT_DONUT_KEY !== 'undefined' ? DEFAULT_DONUT_KEY : "Shift");

    initScreenOcrOptions(res.enableScreenOcr, res.screenOcrShortcut);

    if (res.speechRate !== undefined && document.getElementById('speechRate')) {
      document.getElementById('speechRate').value = res.speechRate;
      updateSpeechRateLabel(res.speechRate);
    }
    initSpeechOptions(res.speechVoice || "");

    if (res.customMenus && res.customMenus.length > 0) {
      currentMenus = JSON.parse(JSON.stringify(res.customMenus));
      // Vérification et ajout automatique de l'arabe si manquant
      const trans = currentMenus.find(m => m.id === "translate");
      if (trans && trans.children && !trans.children.some(c => c.id === "translate_ar")) {
        trans.children.push({
          id: "translate_ar",
          title: "Traduire AR",
          icon: "🇩🇿",
          prompt: "Traduis ce texte en Arabe (donne uniquement la traduction brute directe, sans bloc de code et sans commentaire) :\n\"{{text}}\""
        });
      }
    } else {
      currentMenus = JSON.parse(JSON.stringify(DEFAULT_MENUS));
    }

    // Chargement des menus Vision Image
    if (res.customImageMenus && res.customImageMenus.length > 0) {
      currentVisionMenus = JSON.parse(JSON.stringify(res.customImageMenus));
    } else {
      currentVisionMenus = (typeof DEFAULT_IMAGE_MENUS !== 'undefined') ? JSON.parse(JSON.stringify(DEFAULT_IMAGE_MENUS)) : [];
    }

    // Récupération des modèles locaux disponibles depuis LM Studio
    fetchAndPopulateLocalModels(res.localAiTextModel || res.localAiModel || "", res.localAiVisionModel || "");

    const visionSelect = document.getElementById('visionModelSelect');
    if (visionSelect) {
      visionSelect.addEventListener('change', () => saveSettings());
    }

    const textSelect = document.getElementById('localTextModelSelect');
    if (textSelect) {
      textSelect.addEventListener('change', () => saveSettings());
    }

    const refreshVisionBtn = document.getElementById('refreshVisionModelsBtn');
    if (refreshVisionBtn) {
      refreshVisionBtn.onclick = () => fetchAndPopulateLocalModels();
    }
      
    render();
    renderVision();
    setupAutoSaveListeners();
    initIconPicker();
    initVisionIconPicker();
    loadHistoryInOptions();
  });
};

function loadHistoryInOptions() {
  const container = document.getElementById('optionsHistoryList');
  const clearBtn = document.getElementById('clearOptHistoryBtn');
  if (!container) return;

  chrome.storage.local.get(['generationHistory'], (res) => {
    const history = res.generationHistory || [];
    if (history.length === 0) {
      container.innerHTML = `<div style="text-align:center; padding: 16px; color: var(--muted); font-size: 13px;">Aucun historique de réponse pour le moment.</div>`;
      return;
    }

    container.innerHTML = history.map(item => `
      <div style="padding: 10px 12px; background: var(--card); border: 1px solid var(--border); border-radius: 8px; margin-bottom: 8px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 4px;">
          <span style="font-size: 11px; background: #3b82f6; color: white; padding: 2px 7px; border-radius: 4px; font-weight: 600;">${item.title || "IA"}</span>
          <span style="font-size: 11.5px; color: var(--muted);">${item.date || ""} ${item.time || ""} (${item.model || "Local AI"})</span>
        </div>
        <div style="font-size: 13px; color: var(--text); line-height: 1.4; white-space: pre-wrap; max-height: 80px; overflow-y: auto;">${escapeHtml(item.resultText)}</div>
      </div>
    `).join('');
  });

  if (clearBtn) {
    clearBtn.onclick = () => {
      if (confirm("Voulez-vous vraiment effacer tout l'historique des générations ?")) {
        chrome.storage.local.set({ generationHistory: [] }, () => {
          loadHistoryInOptions();
        });
      }
    };
  }
}

function updateSpeechRateLabel(val) {
  const label = document.getElementById('speechRateLabel');
  if (!label) return;
  const num = parseFloat(val);
  let desc = "Normale";
  if (num < 0.8) desc = "Lente";
  else if (num > 1.4) desc = "Très rapide";
  else if (num > 1.1) desc = "Rapide";
  label.textContent = `${num.toFixed(1)}x (${desc})`;
}

let optionsTestAudio = null;

function initSpeechOptions() {
  const rateSlider = document.getElementById('speechRate');
  const testBtn = document.getElementById('testSpeechBtn');

  if (rateSlider) {
    rateSlider.addEventListener('input', (e) => {
      updateSpeechRateLabel(e.target.value);
    });
    rateSlider.addEventListener('change', () => {
      saveSettings();
    });
  }

  if (testBtn) {
    testBtn.onclick = () => {
      if (optionsTestAudio) {
        try {
          optionsTestAudio.pause();
          optionsTestAudio.currentTime = 0;
        } catch (e) {}
        optionsTestAudio = null;
        testBtn.textContent = "▶️ Tester";
        return;
      }

      testBtn.textContent = "⏳ Chargement...";
      testBtn.disabled = true;

      const rate = rateSlider ? parseFloat(rateSlider.value) : 1.0;
      chrome.runtime.sendMessage({
        type: "getTtsAudio",
        text: "Bonjour ! Ceci est un test de la voix haute définition pour Orbit AI.",
        lang: "fr"
      }, (res) => {
        testBtn.disabled = false;
        if (res && res.success && res.audioDataUrl) {
          testBtn.textContent = "⏹️ Arrêter";
          optionsTestAudio = new Audio(res.audioDataUrl);
          if (rate && rate !== 1.0) optionsTestAudio.playbackRate = rate;
          optionsTestAudio.onended = () => {
            optionsTestAudio = null;
            testBtn.textContent = "▶️ Tester";
          };
          optionsTestAudio.onerror = () => {
            optionsTestAudio = null;
            testBtn.textContent = "▶️ Tester";
          };
          optionsTestAudio.play().catch(e => {
            console.warn(e);
            testBtn.textContent = "▶️ Tester";
          });
        } else {
          testBtn.textContent = "▶️ Tester";
        }
      });
    };
  }
}

let DEFAULT_SCREEN_OCR_SHORTCUT = {
  key: 'x',
  code: 'KeyX',
  keyCode: 88,
  shiftKey: true,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  label: 'Shift + X'
};
let currentScreenOcrShortcut = { ...DEFAULT_SCREEN_OCR_SHORTCUT };
let isRecordingScreenOcrKey = false;

function formatShortcutLabel(s) {
  const parts = [];
  if (s.ctrlKey) parts.push('Ctrl');
  if (s.altKey) parts.push('Alt');
  if (s.shiftKey) parts.push('Shift');
  if (s.metaKey) parts.push('Win');
  let mainKey = s.key || '';
  if (mainKey === ' ') mainKey = 'Espace';
  else if (mainKey.length === 1) mainKey = mainKey.toUpperCase();
  parts.push(mainKey);
  return parts.join(' + ');
}

function initScreenOcrOptions(savedEnabled, savedShortcut) {
  const enableEl = document.getElementById('enableScreenOcr');
  const boxEl = document.getElementById('screenOcrSettingsBox');
  const btnEl = document.getElementById('screenOcrShortcutBtn');
  const labelEl = document.getElementById('screenOcrShortcutLabel');
  const resetBtnEl = document.getElementById('resetScreenOcrShortcutBtn');

  if (savedShortcut && savedShortcut.key) {
    currentScreenOcrShortcut = { ...savedShortcut };
  } else {
    currentScreenOcrShortcut = { ...DEFAULT_SCREEN_OCR_SHORTCUT };
  }
  if (!currentScreenOcrShortcut.label) {
    currentScreenOcrShortcut.label = formatShortcutLabel(currentScreenOcrShortcut);
  }

  const isEnabled = savedEnabled !== undefined ? !!savedEnabled : true;
  if (enableEl) {
    enableEl.checked = isEnabled;
    if (boxEl) {
      boxEl.style.opacity = isEnabled ? '1' : '0.45';
      boxEl.style.pointerEvents = isEnabled ? 'auto' : 'none';
    }
  }
  if (labelEl) {
    labelEl.textContent = `⌨️ ${currentScreenOcrShortcut.label}`;
  }

  if (btnEl) {
    btnEl.onclick = () => {
      if (isRecordingScreenOcrKey) return;
      isRecordingScreenOcrKey = true;
      btnEl.style.borderColor = '#38bdf8';
      btnEl.style.boxShadow = '0 0 0 2px rgba(56, 189, 248, 0.3)';
      if (labelEl) labelEl.textContent = "⏳ Appuyez sur une combinaison (ex: Shift + X)...";

      const stopRecording = () => {
        isRecordingScreenOcrKey = false;
        btnEl.style.borderColor = 'var(--border)';
        btnEl.style.boxShadow = 'none';
        window.removeEventListener('keydown', onRecordKey, true);
        if (labelEl) labelEl.textContent = `⌨️ ${currentScreenOcrShortcut.label}`;
      };

      const onRecordKey = (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (e.key === 'Escape') {
          stopRecording();
          return;
        }
        // Ignorer les touches modificatrices seules en attendant la touche principale
        if (['Shift', 'Control', 'Alt', 'Meta', 'AltGraph'].includes(e.key)) {
          return;
        }

        const nextShortcut = {
          key: e.key,
          code: e.code || '',
          keyCode: e.keyCode || 0,
          shiftKey: !!e.shiftKey,
          ctrlKey: !!e.ctrlKey,
          altKey: !!e.altKey,
          metaKey: !!e.metaKey
        };
        nextShortcut.label = formatShortcutLabel(nextShortcut);
        currentScreenOcrShortcut = nextShortcut;
        stopRecording();
        saveSettings();
      };

      window.addEventListener('keydown', onRecordKey, true);
    };
  }

  if (resetBtnEl) {
    resetBtnEl.onclick = () => {
      currentScreenOcrShortcut = { ...DEFAULT_SCREEN_OCR_SHORTCUT };
      if (labelEl) labelEl.textContent = `⌨️ ${currentScreenOcrShortcut.label}`;
      saveSettings();
    };
  }
}

function setupAutoSaveListeners() {
  // Sauvegarde automatique immédiate dès qu'une option globale change
  document.getElementById('tabReuse').addEventListener('change', () => saveSettings());
  document.getElementById('enableDonut').addEventListener('change', () => saveSettings());
  document.getElementById('donutKey').addEventListener('change', () => saveSettings());
  const enableScreenOcrEl = document.getElementById('enableScreenOcr');
  if (enableScreenOcrEl) {
    enableScreenOcrEl.addEventListener('change', (e) => {
      const boxEl = document.getElementById('screenOcrSettingsBox');
      if (boxEl) {
        boxEl.style.opacity = e.target.checked ? '1' : '0.45';
        boxEl.style.pointerEvents = e.target.checked ? 'auto' : 'none';
      }
      saveSettings();
    });
  }
}

const render = () => {
  const list = document.getElementById('menuList');
  list.innerHTML = '';

  currentMenus.forEach((m, parentIdx) => {
    const div = document.createElement('div');
    div.className = 'item';
    div.draggable = true;

    const hasChildren = m.children && Array.isArray(m.children);
    const iconVisual = getFlagOrIconHTML(m.icon || '✨');

    div.innerHTML = `
      <span class="drag-handle" title="Glisser pour réorganiser">⠿</span>
      <div style="flex-grow:1; margin-right: 10px; display:flex; align-items:center; gap: 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
        <span>${iconVisual}</span>
        <strong>${escapeHtml(m.title)}</strong>
        ${hasChildren ? '<span style="font-size:11.5px; opacity:0.65; margin-left: 6px;">(Menu déroulant)</span>' : ''}
      </div>
      <button type="button" class="btn-action btn-add-sub" title="Ajouter un sous-menu à ${escapeHtml(m.title)}" data-parent="${parentIdx}" style="color: #10b981; font-weight: bold; font-size: 16px; padding: 2px 8px; border-radius: 6px; border: 1px solid rgba(16, 185, 129, 0.4); background: rgba(16, 185, 129, 0.08); margin-right: 4px;">➕</button>
      <button type="button" class="btn-action btn-edit" title="Modifier" data-parent="${parentIdx}">✏️</button>
      <button type="button" class="btn-action btn-del" title="Supprimer" data-parent="${parentIdx}">🗑️</button>
    `;

    div.addEventListener('dragstart', (e) => {
      draggedItemIndex = parentIdx;
      draggedSubItem = null;
      div.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      // Requis par Chrome/Firefox pour autoriser le déplacement
      e.dataTransfer.setData('text/plain', String(parentIdx));
    });

    div.addEventListener('dragend', () => {
      div.classList.remove('dragging');
      document.querySelectorAll('.item').forEach(el => {
        el.classList.remove('drag-over-top', 'drag-over-bottom');
      });
      draggedItemIndex = null;
    });

    div.addEventListener('dragenter', (e) => {
      if (draggedItemIndex === null || draggedItemIndex === parentIdx) return;
      e.preventDefault();
    });

    div.addEventListener('dragover', (e) => {
      if (draggedItemIndex === null || draggedItemIndex === parentIdx) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';

      const rect = div.getBoundingClientRect();
      const isBottom = (e.clientY - rect.top) > (rect.height / 2);

      div.classList.toggle('drag-over-bottom', isBottom);
      div.classList.toggle('drag-over-top', !isBottom);
    });

    div.addEventListener('dragleave', (e) => {
      if (!div.contains(e.relatedTarget)) {
        div.classList.remove('drag-over-top', 'drag-over-bottom');
      }
    });

    div.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      div.classList.remove('drag-over-top', 'drag-over-bottom');

      if (draggedItemIndex === null || draggedItemIndex === parentIdx) return;

      const rect = div.getBoundingClientRect();
      const placeAfter = (e.clientY - rect.top) > (rect.height / 2);

      const fromIdx = draggedItemIndex;
      const toIdx = parentIdx;
      draggedItemIndex = null;

      const movedItem = currentMenus.splice(fromIdx, 1)[0];
      let insertAt = toIdx;
      if (fromIdx < toIdx) {
        insertAt = placeAfter ? toIdx : toIdx - 1;
      } else {
        insertAt = placeAfter ? toIdx + 1 : toIdx;
      }
      if (insertAt < 0) insertAt = 0;
      if (insertAt > currentMenus.length) insertAt = currentMenus.length;

      currentMenus.splice(insertAt, 0, movedItem);
      render();
      saveSettings(); // Sauvegarde automatique après réorganisation
    });

    list.appendChild(div);

    // Rendu des sous-menus (ex: Traduire FR, Traduire EN, Traduire AR)
    if (hasChildren) {
      m.children.forEach((sub, subIdx) => {
        const subDiv = document.createElement('div');
        subDiv.className = 'item sub-item';
        subDiv.draggable = true;
        const flagHTML = getFlagOrIconHTML(sub.icon);

        subDiv.innerHTML = `
          <span class="drag-handle" title="Glisser pour réorganiser ce sous-menu">⠿</span>
          <div style="flex-grow:1; margin-right: 10px; display: flex; align-items: center; gap: 8px;">
            <span style="opacity:0.5; font-size:13px;">↳</span>
            <span style="display:inline-flex; align-items:center;">${flagHTML}</span>
            <strong>${escapeHtml(sub.title)}</strong>
          </div>
          <button type="button" class="btn-action btn-edit-sub" title="Modifier" data-parent="${parentIdx}" data-sub="${subIdx}">✏️</button>
          <button type="button" class="btn-action btn-del-sub" title="Supprimer" data-parent="${parentIdx}" data-sub="${subIdx}">🗑️</button>
        `;

        subDiv.addEventListener('dragstart', (e) => {
          draggedSubItem = { parentIdx, subIdx };
          draggedItemIndex = null;
          subDiv.classList.add('dragging');
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', `${parentIdx}:${subIdx}`);
        });

        subDiv.addEventListener('dragend', () => {
          subDiv.classList.remove('dragging');
          document.querySelectorAll('.sub-item').forEach(el => {
            el.classList.remove('drag-over-top', 'drag-over-bottom');
          });
          draggedSubItem = null;
        });

        subDiv.addEventListener('dragenter', (e) => {
          if (draggedItemIndex !== null && draggedItemIndex !== parentIdx) {
            e.preventDefault();
            return;
          }
          if (!draggedSubItem || draggedSubItem.parentIdx !== parentIdx || draggedSubItem.subIdx === subIdx) return;
          e.preventDefault();
        });

        subDiv.addEventListener('dragover', (e) => {
          // Si on survole avec un menu parent
          if (draggedItemIndex !== null && draggedItemIndex !== parentIdx) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            subDiv.classList.add('drag-over-bottom');
            return;
          }

          if (!draggedSubItem || draggedSubItem.parentIdx !== parentIdx || draggedSubItem.subIdx === subIdx) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';

          const rect = subDiv.getBoundingClientRect();
          const isBottom = (e.clientY - rect.top) > (rect.height / 2);

          subDiv.classList.toggle('drag-over-bottom', isBottom);
          subDiv.classList.toggle('drag-over-top', !isBottom);
        });

        subDiv.addEventListener('dragleave', (e) => {
          if (!subDiv.contains(e.relatedTarget)) {
            subDiv.classList.remove('drag-over-top', 'drag-over-bottom');
          }
        });

        subDiv.addEventListener('drop', (e) => {
          e.preventDefault();
          e.stopPropagation();
          subDiv.classList.remove('drag-over-top', 'drag-over-bottom');

          // Cas 1 : dépôt d'un menu parent sur un sous-élément (on l'insère après ce groupe)
          if (draggedItemIndex !== null && draggedItemIndex !== parentIdx) {
            const fromIdx = draggedItemIndex;
            const toIdx = parentIdx;
            draggedItemIndex = null;

            const movedItem = currentMenus.splice(fromIdx, 1)[0];
            let insertAt = (fromIdx < toIdx) ? toIdx : toIdx + 1;
            if (insertAt < 0) insertAt = 0;
            if (insertAt > currentMenus.length) insertAt = currentMenus.length;

            currentMenus.splice(insertAt, 0, movedItem);
            render();
            saveSettings();
            return;
          }

          // Cas 2 : réorganisation des sous-menus entre eux
          if (!draggedSubItem || draggedSubItem.parentIdx !== parentIdx || draggedSubItem.subIdx === subIdx) return;

          const rect = subDiv.getBoundingClientRect();
          const placeAfter = (e.clientY - rect.top) > (rect.height / 2);

          const fromIdx = draggedSubItem.subIdx;
          const toIdx = subIdx;
          draggedSubItem = null;

          const children = currentMenus[parentIdx].children;
          const movedSub = children.splice(fromIdx, 1)[0];
          let insertAt = toIdx;
          if (fromIdx < toIdx) {
            insertAt = placeAfter ? toIdx : toIdx - 1;
          } else {
            insertAt = placeAfter ? toIdx + 1 : toIdx;
          }
          if (insertAt < 0) insertAt = 0;
          if (insertAt > children.length) insertAt = children.length;

          children.splice(insertAt, 0, movedSub);
          render();
          saveSettings();
        });

        list.appendChild(subDiv);
      });
    }
  });

  // Clic sur ➕ pour ajouter un sous-menu à n'importe quel menu parent
  document.querySelectorAll('.btn-add-sub').forEach(btn => {
    btn.onclick = (e) => {
      const pIdx = parseInt(e.currentTarget.dataset.parent, 10);
      if (isNaN(pIdx) || !currentMenus[pIdx]) return;

      const parentItem = currentMenus[pIdx];
      editPath = { parentIdx: pIdx, subIdx: null, isAddingChild: true };

      if (parentItem.id === "translate" || parentItem.title.toLowerCase().includes("tradu")) {
        updateIconPreview('🇩🇿');
        document.getElementById('newTitle').value = 'Traduire AR';
        document.getElementById('newPrompt').value = 'Traduis ce texte en Arabe (donne uniquement la traduction brute directe, sans bloc de code et sans commentaire) :\n"{{text}}"';
      } else {
        updateIconPreview(parentItem.icon || '✨');
        document.getElementById('newTitle').value = '';
        document.getElementById('newPrompt').value = parentItem.prompt || `${parentItem.title} ce texte : {{text}}`;
      }

      document.getElementById('formTitle').innerText = `Ajouter un sous-menu à "${parentItem.title}"`;
      document.getElementById('addBtn').innerText = "Ajouter ce sous-menu";
      document.getElementById('cancelBtn').style.display = "inline-flex";
      document.getElementById('newTitle').focus();
    };
  });

  // Gestion des clics d'édition parent
  document.querySelectorAll('.btn-edit').forEach(btn => {
    btn.onclick = (e) => {
      const pIdx = parseInt(e.currentTarget.dataset.parent, 10);
      if (isNaN(pIdx) || !currentMenus[pIdx]) return;

      editPath = { parentIdx: pIdx, subIdx: null, isAddingChild: false };
      const item = currentMenus[pIdx];

      updateIconPreview(item.icon || '✨');
      document.getElementById('newTitle').value = item.title || '';
      document.getElementById('newPrompt').value = item.prompt || '';
      document.getElementById('formTitle').innerText = `Modifier le menu "${item.title}"`;
      document.getElementById('addBtn').innerText = "Mettre à jour";
      document.getElementById('cancelBtn').style.display = "inline-flex";
      document.getElementById('newTitle').focus();
    };
  });

  // Gestion des clics d'édition sous-menu
  document.querySelectorAll('.btn-edit-sub').forEach(btn => {
    btn.onclick = (e) => {
      const pIdx = parseInt(e.currentTarget.dataset.parent, 10);
      const sIdx = parseInt(e.currentTarget.dataset.sub, 10);
      if (!currentMenus[pIdx] || !currentMenus[pIdx].children[sIdx]) return;

      editPath = { parentIdx: pIdx, subIdx: sIdx, isAddingChild: false };
      const subItem = currentMenus[pIdx].children[sIdx];

      updateIconPreview(subItem.icon || '🌐');
      document.getElementById('newTitle').value = subItem.title || '';
      document.getElementById('newPrompt').value = subItem.prompt || '';
      document.getElementById('formTitle').innerText = `Modifier la langue "${subItem.title}"`;
      document.getElementById('addBtn').innerText = "Mettre à jour";
      document.getElementById('cancelBtn').style.display = "inline-flex";
      document.getElementById('newTitle').focus();
    };
  });

  // Suppression parent
  document.querySelectorAll('.btn-del').forEach(btn => {
    btn.onclick = (e) => {
      const pIdx = parseInt(e.currentTarget.dataset.parent, 10);
      if (isNaN(pIdx) || !currentMenus[pIdx]) return;

      if (editPath && editPath.parentIdx === pIdx) resetForm();
      currentMenus.splice(pIdx, 1);
      render();
      saveSettings(); // Sauvegarde automatique après suppression
    };
  });

  // Suppression sous-menu
  document.querySelectorAll('.btn-del-sub').forEach(btn => {
    btn.onclick = (e) => {
      const pIdx = parseInt(e.currentTarget.dataset.parent, 10);
      const sIdx = parseInt(e.currentTarget.dataset.sub, 10);
      if (!currentMenus[pIdx] || !currentMenus[pIdx].children[sIdx]) return;

      if (editPath && editPath.parentIdx === pIdx && editPath.subIdx === sIdx) resetForm();
      currentMenus[pIdx].children.splice(sIdx, 1);
      if (currentMenus[pIdx].children.length === 0) {
        delete currentMenus[pIdx].children;
      }
      render();
      saveSettings(); // Sauvegarde automatique après suppression
    };
  });
};

// --- Gestion des Menus Vision (Image) ---

function updateVisionIconPreview(icon) {
  const previewEl = document.getElementById('visionIconPreview');
  const iconInput = document.getElementById('newVisionIcon');
  const val = (icon !== undefined && icon !== null && icon !== '') ? icon : '🖼️';
  if (iconInput) iconInput.value = val;
  if (previewEl) previewEl.innerHTML = getFlagOrIconHTML(val);
}

function resetVisionForm() {
  visionEditIdx = null;
  const titleEl = document.getElementById('newVisionTitle');
  const promptEl = document.getElementById('newVisionPrompt');
  const formTitleEl = document.getElementById('visionFormTitle');
  const addBtnEl = document.getElementById('addVisionBtn');
  const cancelBtnEl = document.getElementById('cancelVisionBtn');

  updateVisionIconPreview('🖼️');
  if (titleEl) titleEl.value = '';
  if (promptEl) promptEl.value = '';
  if (formTitleEl) formTitleEl.innerText = "Ajouter une action Vision";
  if (addBtnEl) addBtnEl.innerText = "Ajouter";
  if (cancelBtnEl) cancelBtnEl.style.display = "none";
}

function commitPendingVisionForm() {
  const titleEl = document.getElementById('newVisionTitle');
  const promptEl = document.getElementById('newVisionPrompt');
  const iconEl = document.getElementById('newVisionIcon');

  if (!titleEl) return false;
  const title = titleEl.value.trim();
  const prompt = promptEl ? promptEl.value.trim() : '';
  const icon = iconEl ? (iconEl.value || '🖼️') : '🖼️';

  if (!title) return false;

  if (visionEditIdx !== null && currentVisionMenus[visionEditIdx]) {
    currentVisionMenus[visionEditIdx].icon = icon;
    currentVisionMenus[visionEditIdx].title = title;
    currentVisionMenus[visionEditIdx].prompt = prompt;
  } else {
    currentVisionMenus.push({
      id: "img_" + Date.now(),
      icon: icon || "🖼️",
      title,
      prompt: prompt || `Décris avec précision cette image :`
    });
  }

  resetVisionForm();
  renderVision();
  return true;
}

const renderVision = () => {
  const list = document.getElementById('visionMenuList');
  if (!list) return;
  list.innerHTML = '';

  currentVisionMenus.forEach((m, idx) => {
    const div = document.createElement('div');
    div.className = 'item';
    div.draggable = true;

    const iconVisual = getFlagOrIconHTML(m.icon || '🖼️');

    div.innerHTML = `
      <span class="drag-handle" title="Glisser pour réorganiser">⠿</span>
      <div style="flex-grow:1; margin-right: 10px; display:flex; align-items:center; gap: 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
        <span>${iconVisual}</span>
        <strong>${escapeHtml(m.title)}</strong>
        <span style="font-size:11.5px; opacity:0.6; margin-left:6px; overflow:hidden; text-overflow:ellipsis; max-width: 320px;">${escapeHtml(m.prompt ? m.prompt.substring(0, 50) + '...' : '')}</span>
      </div>
      <button type="button" class="btn-action btn-vision-edit" title="Modifier" data-idx="${idx}">✏️</button>
      <button type="button" class="btn-action btn-vision-del" title="Supprimer" data-idx="${idx}">🗑️</button>
    `;

    div.addEventListener('dragstart', (e) => {
      draggedVisionIndex = idx;
      div.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(idx));
    });

    div.addEventListener('dragend', () => {
      div.classList.remove('dragging');
      document.querySelectorAll('#visionMenuList .item').forEach(el => {
        el.classList.remove('drag-over-top', 'drag-over-bottom');
      });
      draggedVisionIndex = null;
    });

    div.addEventListener('dragenter', (e) => {
      if (draggedVisionIndex === null || draggedVisionIndex === idx) return;
      e.preventDefault();
    });

    div.addEventListener('dragover', (e) => {
      if (draggedVisionIndex === null || draggedVisionIndex === idx) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';

      const rect = div.getBoundingClientRect();
      const isBottom = (e.clientY - rect.top) > (rect.height / 2);
      div.classList.toggle('drag-over-bottom', isBottom);
      div.classList.toggle('drag-over-top', !isBottom);
    });

    div.addEventListener('dragleave', (e) => {
      if (!div.contains(e.relatedTarget)) {
        div.classList.remove('drag-over-top', 'drag-over-bottom');
      }
    });

    div.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      div.classList.remove('drag-over-top', 'drag-over-bottom');

      if (draggedVisionIndex === null || draggedVisionIndex === idx) return;

      const rect = div.getBoundingClientRect();
      const placeAfter = (e.clientY - rect.top) > (rect.height / 2);

      const fromIdx = draggedVisionIndex;
      const toIdx = idx;
      draggedVisionIndex = null;

      const movedItem = currentVisionMenus.splice(fromIdx, 1)[0];
      let insertAt = toIdx;
      if (fromIdx < toIdx) {
        insertAt = placeAfter ? toIdx : toIdx - 1;
      } else {
        insertAt = placeAfter ? toIdx + 1 : toIdx;
      }
      if (insertAt < 0) insertAt = 0;
      if (insertAt > currentVisionMenus.length) insertAt = currentVisionMenus.length;

      currentVisionMenus.splice(insertAt, 0, movedItem);
      renderVision();
      saveSettings();
    });

    list.appendChild(div);
  });

  // Clic Modifier
  document.querySelectorAll('.btn-vision-edit').forEach(btn => {
    btn.onclick = (e) => {
      const idx = parseInt(e.currentTarget.dataset.idx, 10);
      if (isNaN(idx) || !currentVisionMenus[idx]) return;

      visionEditIdx = idx;
      const item = currentVisionMenus[idx];

      updateVisionIconPreview(item.icon || '🖼️');
      document.getElementById('newVisionTitle').value = item.title || '';
      document.getElementById('newVisionPrompt').value = item.prompt || '';
      document.getElementById('visionFormTitle').innerText = `Modifier l'action Vision "${item.title}"`;
      document.getElementById('addVisionBtn').innerText = "Mettre à jour";
      document.getElementById('cancelVisionBtn').style.display = "inline-flex";
      document.getElementById('newVisionTitle').focus();
    };
  });

  // Clic Supprimer
  document.querySelectorAll('.btn-vision-del').forEach(btn => {
    btn.onclick = (e) => {
      const idx = parseInt(e.currentTarget.dataset.idx, 10);
      if (isNaN(idx) || !currentVisionMenus[idx]) return;

      if (visionEditIdx === idx) resetVisionForm();
      currentVisionMenus.splice(idx, 1);
      renderVision();
      saveSettings();
    };
  });
};

function initVisionIconPicker() {
  const pickerBtn = document.getElementById('visionIconPickerBtn');
  const popup = document.getElementById('visionIconPickerPopup');
  const closeBtn = document.getElementById('closeVisionPickerBtn');
  const searchInput = document.getElementById('visionPickerSearch');
  const content = document.getElementById('visionPickerContent');
  const iconInput = document.getElementById('newVisionIcon');

  if (!pickerBtn || !popup || !content) return;

  function renderPicker(filter = "") {
    content.innerHTML = '';
    const normFilter = filter.toLowerCase().trim();
    let matchCount = 0;

    ICON_CATEGORIES.forEach(cat => {
      const matchingIcons = cat.icons.filter(item => {
        if (!normFilter) return true;
        return item.char.includes(normFilter) || item.tags.toLowerCase().includes(normFilter);
      });

      if (matchingIcons.length === 0) return;
      matchCount += matchingIcons.length;

      const catDiv = document.createElement('div');
      catDiv.className = 'picker-category';

      const catTitle = document.createElement('div');
      catTitle.className = 'picker-cat-title';
      catTitle.textContent = cat.name;
      catDiv.appendChild(catTitle);

      const grid = document.createElement('div');
      grid.className = 'picker-grid';

      matchingIcons.forEach(item => {
        const tile = document.createElement('div');
        tile.className = 'picker-tile';
        if (iconInput && iconInput.value === item.char) {
          tile.classList.add('selected');
        }
        tile.innerHTML = getFlagOrIconHTML(item.char);
        tile.title = `${item.char} (${item.tags.split(' ').slice(0, 3).join(', ')})`;

        tile.addEventListener('click', (e) => {
          e.stopPropagation();
          updateVisionIconPreview(item.char);
          popup.classList.remove('open');
          pickerBtn.classList.remove('active');
        });

        grid.appendChild(tile);
      });

      catDiv.appendChild(grid);
      content.appendChild(catDiv);
    });

    if (matchCount === 0) {
      content.innerHTML = `<div style="text-align:center; padding: 22px 10px; color: var(--muted); font-size: 13px;">Aucune icône trouvée pour "${escapeHtml(filter)}"</div>`;
    }
  }

  pickerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = popup.classList.contains('open');
    if (isOpen) {
      popup.classList.remove('open');
      pickerBtn.classList.remove('active');
    } else {
      renderPicker(searchInput ? searchInput.value : "");
      popup.classList.add('open');
      pickerBtn.classList.add('active');
      if (searchInput) {
        setTimeout(() => searchInput.focus(), 60);
      }
    }
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      popup.classList.remove('open');
      pickerBtn.classList.remove('active');
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      renderPicker(searchInput.value);
    });
  }

  document.addEventListener('click', (e) => {
    if (!popup.contains(e.target) && !pickerBtn.contains(e.target)) {
      popup.classList.remove('open');
      pickerBtn.classList.remove('active');
    }
  });
}

const addVisionBtn = document.getElementById('addVisionBtn');
if (addVisionBtn) {
  addVisionBtn.onclick = () => {
    const committed = commitPendingVisionForm();
    if (committed) {
      saveSettings();
    } else {
      alert("Veuillez renseigner au moins un titre pour l'action Vision.");
    }
  };
}

const cancelVisionBtn = document.getElementById('cancelVisionBtn');
if (cancelVisionBtn) {
  cancelVisionBtn.onclick = () => {
    resetVisionForm();
  };
}

const resetVisionBtn = document.getElementById('resetVisionBtn');
if (resetVisionBtn) {
  resetVisionBtn.onclick = () => {
    if (confirm("Voulez-vous restaurer les actions Vision par défaut (OCR, Décrire, Générer un prompt, Analyse approfondie) ?")) {
      currentVisionMenus = (typeof DEFAULT_IMAGE_MENUS !== 'undefined') ? JSON.parse(JSON.stringify(DEFAULT_IMAGE_MENUS)) : [];
      resetVisionForm();
      renderVision();
      saveSettings();
    }
  };
}

document.getElementById('addBtn').onclick = () => {
  const committed = commitPendingForm();
  if (committed) {
    saveSettings(); // Sauvegarde automatique immédiate
  } else {
    alert("Veuillez renseigner au moins un titre pour le menu.");
  }
};

document.getElementById('cancelBtn').onclick = () => {
  resetForm();
};

document.getElementById('resetBtn').onclick = () => {
  if (confirm("Voulez-vous restaurer les menus par défaut (avec Français 🇫🇷, Anglais 🇬🇧 et Arabe 🇩🇿) ?")) {
    currentMenus = JSON.parse(JSON.stringify(DEFAULT_MENUS));
    resetForm();
    render();
    saveSettings(); // Sauvegarde automatique après réinitialisation
  }
};

// Bouton manuel d'enregistrement conservé pour rassurer l'utilisateur
document.getElementById('saveAll').onclick = () => {
  commitPendingForm();
  commitPendingVisionForm();
  saveSettings(false);
};

// Événement W3C officiel pour sauvegarder avant la fermeture de l'onglet
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    commitPendingForm();
    commitPendingVisionForm();
    saveSettings(true);
  }
});

window.addEventListener('beforeunload', () => {
  commitPendingForm();
  commitPendingVisionForm();
  saveSettings(true);
});

window.addEventListener('pagehide', () => {
  commitPendingForm();
  commitPendingVisionForm();
  saveSettings(true);
});

load();
