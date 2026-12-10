const DEFAULT_AI = "https://gemini.google.com/app";
const DEFAULT_DONUT_KEY = "Shift"; // Touche Shift maintenue pendant la sélection par défaut (Recommandé)

const DEFAULT_MENUS = [
  { 
    id: "rewrite", 
    title: "Réécrire", 
    icon: "🪄",
    prompt: "Reformule ce texte avec un ton plus professionnel et soutenu, sans en changer le sens : {{text}}" 
  },
  { 
    id: "summarize", 
    title: "Résumer", 
    icon: "📑",
    prompt: "Résume ce texte de manière concise en allant droit à l'essentiel : {{text}}" 
  },
  { 
    id: "develop", 
    title: "Développer", 
    icon: "🚀",
    prompt: "Développe et approfondis le texte suivant en y ajoutant des détails pertinents et des explications claires, tout en gardant le même ton : {{text}}" 
  },
  { 
    id: "translate", 
    title: "Traduction", 
    icon: "🌐",
    children: [
      { 
        id: "translate_fr", 
        title: "Traduire FR", 
        icon: "🇫🇷",
        prompt: "Traduis ce texte en Français (donne uniquement la traduction brute directe, sans bloc de code et sans commentaire) :\n\"{{text}}\"" 
      },
      { 
        id: "translate_en", 
        title: "Traduire EN", 
        icon: "🇬🇧",
        prompt: "Traduis ce texte en Anglais (donne uniquement la traduction brute directe, sans bloc de code et sans commentaire) :\n\"{{text}}\"" 
      },
      { 
        id: "translate_ar", 
        title: "Traduire AR", 
        icon: "🇩🇿",
        prompt: "Traduis ce texte en Arabe (donne uniquement la traduction brute directe, sans bloc de code et sans commentaire) :\n\"{{text}}\"" 
      }
    ]
  },
  { 
    id: "grammar", 
    title: "Grammaire", 
    icon: "✍️",
    prompt: "Corrige les fautes d'orthographe, de grammaire et de ponctuation de ce texte sans en modifier le style : {{text}}" 
  },
  { 
    id: "explain", 
    title: "Expliquer", 
    icon: "💡",
    prompt: "Décortique ce passage pour en expliquer simplement le sens profond et les nuances : {{text}}" 
  }
];

const DEFAULT_IMAGE_MENUS = [
  {
    id: "img_ocr",
    title: "Extraire le texte (OCR)",
    icon: "📄",
    prompt: "Extrais fidèlement et intégralement tout le texte visible dans cette image, mot par mot, sans ajouter de commentaire ni d'introduction :"
  },
  {
    id: "img_describe",
    title: "Décrire l'image",
    icon: "👁️",
    prompt: "Décris avec précision et clarté le contenu de cette image : sujets principaux, actions, arrière-plan, couleurs, ambiance et détails notables :"
  },
  {
    id: "img_prompt",
    title: "Générer un prompt",
    icon: "🎨",
    prompt: "Rédige un prompt ultra-détaillé et complet en anglais, optimisé pour les générateurs d'images par IA (Midjourney v6, Flux.1, DALL-E 3), permettant de recréer cette image à l'identique. Inclus le style artistique, le sujet exact, la composition, les éclairages, les couleurs, les angles de vue et les textures :"
  },
  {
    id: "img_analyze",
    title: "Analyse approfondie",
    icon: "🔍",
    prompt: "Fournis une analyse approfondie et méthodique de cette image : décris sa composition, son contexte, ses éléments textuels et visuels, ainsi que sa signification :"
  }
];

function findMenuItemById(menus, id) {
  for (const item of menus) {
    if (item.id === id) return item;
    if (item.children && Array.isArray(item.children)) {
      const child = item.children.find(c => c.id === id);
      if (child) return child;
    }
  }
  return null;
}

function getFlagOrIconHTML(iconStr) {
  if (!iconStr) return '✨';
  // Drapeau Français 🇫🇷
  if (iconStr === '🇫🇷' || iconStr === 'FR' || iconStr.includes('🇫🇷')) {
    return `<svg style="width:22px;height:15px;vertical-align:middle;border-radius:2px;box-shadow:0 0 1px rgba(0,0,0,0.4);" viewBox="0 0 3 2"><rect width="1" height="2" fill="#002395"/><rect width="1" height="2" x="1" fill="#fff"/><rect width="1" height="2" x="2" fill="#ed2939"/></svg>`;
  }
  // Drapeau Royaume-Uni 🇬🇧
  if (iconStr === '🇬🇧' || iconStr === 'GB' || iconStr.includes('🇬🇧')) {
    return `<svg style="width:22px;height:15px;vertical-align:middle;border-radius:2px;box-shadow:0 0 1px rgba(0,0,0,0.4);" viewBox="0 0 60 30"><clipPath id="uk_clip"><path d="M0,0 v30 h60 v-30 z"/></clipPath><g clip-path="url(#uk_clip)"><path d="M0,0 v30 h60 v-30 z" fill="#012169"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" stroke-width="4"/><path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/><path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6"/></g></svg>`;
  }
  // Drapeau Algérie 🇩🇿
  if (iconStr === '🇩🇿' || iconStr === 'DZ' || iconStr.includes('🇩🇿')) {
    return `<svg style="width:22px;height:15px;vertical-align:middle;border-radius:2px;box-shadow:0 0 1px rgba(0,0,0,0.4);" viewBox="0 0 900 600"><rect width="450" height="600" fill="#006233"/><rect x="450" width="450" height="600" fill="#fff"/><circle cx="450" cy="300" r="150" fill="#d21034"/><circle cx="480" cy="300" r="120" fill="#fff"/><path d="M480,240 l18.5,57.1 h60 l-48.6,35.3 18.6,57.1 -48.5,-35.3 -48.5,35.3 18.6,-57.1 -48.6,-35.3 h60 z" fill="#d21034"/></svg>`;
  }
  // Drapeau Maroc 🇲🇦
  if (iconStr === '🇲🇦' || iconStr === 'MA' || iconStr.includes('🇲🇦')) {
    return `<svg style="width:22px;height:15px;vertical-align:middle;border-radius:2px;box-shadow:0 0 1px rgba(0,0,0,0.4);" viewBox="0 0 900 600"><rect width="900" height="600" fill="#c1272d"/><polygon points="450,165 479,255 574,255 497,311 526,401 450,345 374,401 403,311 326,255 421,255" fill="none" stroke="#006233" stroke-width="15"/></svg>`;
  }
  // Drapeau Tunisie 🇹🇳
  if (iconStr === '🇹🇳' || iconStr === 'TN' || iconStr.includes('🇹🇳')) {
    return `<svg style="width:22px;height:15px;vertical-align:middle;border-radius:2px;box-shadow:0 0 1px rgba(0,0,0,0.4);" viewBox="0 0 1200 800"><rect width="1200" height="800" fill="#e70013"/><circle cx="600" cy="400" r="200" fill="#fff"/><circle cx="630" cy="400" r="150" fill="#e70013"/><circle cx="660" cy="400" r="120" fill="#fff"/><polygon points="610,340 625,385 672,385 634,413 649,458 610,430 571,458 586,413 548,385 595,385" fill="#e70013"/></svg>`;
  }
  // Drapeau Espagne 🇪🇸
  if (iconStr === '🇪🇸' || iconStr === 'ES' || iconStr.includes('🇪🇸')) {
    return `<svg style="width:22px;height:15px;vertical-align:middle;border-radius:2px;box-shadow:0 0 1px rgba(0,0,0,0.4);" viewBox="0 0 750 500"><rect width="750" height="500" fill="#c60b1e"/><rect width="750" height="250" y="125" fill="#ffc400"/></svg>`;
  }
  // Drapeau Allemagne 🇩🇪
  if (iconStr === '🇩🇪' || iconStr === 'DE' || iconStr.includes('🇩🇪')) {
    return `<svg style="width:22px;height:15px;vertical-align:middle;border-radius:2px;box-shadow:0 0 1px rgba(0,0,0,0.4);" viewBox="0 0 5 3"><rect width="5" height="1" fill="#000"/><rect width="5" height="1" y="1" fill="#d00"/><rect width="5" height="1" y="2" fill="#ffce00"/></svg>`;
  }
  // Drapeau Italie 🇮🇹
  if (iconStr === '🇮🇹' || iconStr === 'IT' || iconStr.includes('🇮🇹')) {
    return `<svg style="width:22px;height:15px;vertical-align:middle;border-radius:2px;box-shadow:0 0 1px rgba(0,0,0,0.4);" viewBox="0 0 3 2"><rect width="1" height="2" fill="#009246"/><rect width="1" height="2" x="1" fill="#fff"/><rect width="1" height="2" x="2" fill="#ce2b37"/></svg>`;
  }
  // Drapeau États-Unis 🇺🇸
  if (iconStr === '🇺🇸' || iconStr === 'US' || iconStr.includes('🇺🇸')) {
    return `<svg style="width:22px;height:15px;vertical-align:middle;border-radius:2px;box-shadow:0 0 1px rgba(0,0,0,0.4);" viewBox="0 0 741 390"><rect width="741" height="390" fill="#b22234"/><path d="M0,30h741M0,90h741M0,150h741M0,210h741M0,270h741M0,330h741" stroke="#fff" stroke-width="30"/><rect width="296" height="210" fill="#3c3b6e"/></svg>`;
  }
  return iconStr;
}
