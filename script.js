const STORAGE_KEY = "wardrobe_items_v1";
const HISTORY_KEY = "wardrobe_history_v1";
const CITY_KEY = "wardrobe_city_v1";

const LABELS = {
  layer: {
    base: "Базовый слой",
    mid: "Второй слой",
    bottom: "Низ",
    dress: "Платье",
    outer: "Верхняя одежда",
    shoes: "Обувь",
    accessory: "Аксессуары",
  },
  color: {
    black: "Чёрный",
    white: "Белый / молочный",
    grey: "Серый",
    beige: "Бежевый / коричневый",
    blue: "Синий / деним",
    accent: "Яркий / акцентный",
  },
  pattern: {
    plain: "Однотонная",
    striped: "Полоска / клетка",
    print: "Активный принт",
  },
  style: {
    casual: "Casual",
    study: "Учёба / Smart Casual",
    smart: "Нарядный / дресс-код",
    sport: "Спортивный",
  },
  fit: {
    straight: "Прямой крой",
    fitted: "Облегающий",
    oversized: "Оверсайз",
    cropped: "Укороченный",
    midi: "Миди",
  },
};

const COLOR_MAP = {
  black: { fill: "#2b2628", stroke: "#141112", accent: "#403a3d" },
  white: { fill: "#fbf9f4", stroke: "#dcd1c6", accent: "#f5ece2" },
  grey: { fill: "#8c8e94", stroke: "#66686e", accent: "#a6a8ad" },
  beige: { fill: "#cca98e", stroke: "#9e775a", accent: "#dfbeaa" },
  blue: { fill: "#446487", stroke: "#2b3f54", accent: "#5a7da3" },
  accent: { fill: "#d96b94", stroke: "#b0446b", accent: "#e68cae" },
};

const STARTER_ITEMS = [
  { id: 1, name: "Укороченное чёрное пальто", layer: "outer", warmth: 4, color: "black", pattern: "plain", style: "study", fit: "cropped" },
  { id: 2, name: "Серый оверсайз-худи", layer: "mid", warmth: 3, color: "grey", pattern: "plain", style: "casual", fit: "oversized" },
  { id: 3, name: "Белый лонгслив", layer: "base", warmth: 2, color: "white", pattern: "plain", style: "casual", fit: "fitted" },
  { id: 4, name: "Прямые синие джинсы", layer: "bottom", warmth: 3, color: "blue", pattern: "plain", style: "casual", fit: "straight" },
  { id: 5, name: "Чёрные брюки", layer: "bottom", warmth: 3, color: "black", pattern: "plain", style: "study", fit: "straight" },
  { id: 6, name: "Белые кроссовки", layer: "shoes", warmth: 3, color: "white", pattern: "plain", style: "casual", fit: "straight" },
  { id: 7, name: "Тёплый шарф", layer: "accessory", warmth: 3, color: "beige", pattern: "plain", style: "casual", fit: "straight" },
];

const DAILY_TIPS = {
  cold: [
    "За окном морозно — захвати термос с горячим чаем или какао и согрей руки по дороге.",
    "В холод лучше всего работает многослойность и тёплый напиток перед выходом из дома.",
    "Холодный день — отличный повод зайти за горячим чаем или пряным латте.",
  ],
  cool: [
    "Прохладно и бодряще — тёплый чай в термосе или кофе с собой будут очень кстати.",
    "На улице прохладно: не забудь согреться горячим чаем и взять запас тепла на вечер.",
  ],
  mild: [
    "Приятная свежая погода — подойдёт любимый чай или прохладный лимонад под настроение.",
    "Комфортный день для прогулки — можно взять с собой воду или лёгкий перекус.",
  ],
  warm: [
    "На улице тепло — самое время для холодного напитка, освежающего лимонада или мороженого!",
    "В тёплую погоду отлично зайдёт прохладное мороженое или холодный чай со льдом.",
    "Солнечно и тепло — не забудь воду и побалуй себя чем-нибудь прохладным и вкусным.",
  ],
};

let items = loadItems();
let history = loadHistory();
let generatedCandidates = [];
let currentCandidateIndex = 0;

const cityInput = document.getElementById("cityInput");
const fetchWeatherBtn = document.getElementById("fetchWeatherBtn");
const weatherStatus = document.getElementById("weatherStatus");
const addItemForm = document.getElementById("addItemForm");
const wardrobeList = document.getElementById("wardrobeList");
const itemsCountBadge = document.getElementById("itemsCountBadge");
const generateOutfitBtn = document.getElementById("generateOutfitBtn");
const nextOutfitBtn = document.getElementById("nextOutfitBtn");
const wearOutfitBtn = document.getElementById("wearOutfitBtn");
const outfitPlaceholder = document.getElementById("outfitPlaceholder");
const outfitContent = document.getElementById("outfitContent");
const mannequinContainer = document.getElementById("mannequinContainer");
const outfitItemsList = document.getElementById("outfitItemsList");
const outfitExplanation = document.getElementById("outfitExplanation");
const outfitVariantTitle = document.getElementById("outfitVariantTitle");
const jewelryOutput = document.getElementById("jewelryOutput");
const tipOutput = document.getElementById("tipOutput");

function loadItems() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(STARTER_ITEMS));
    return [...STARTER_ITEMS];
  }
  return JSON.parse(saved);
}

function saveItems() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function loadHistory() {
  const saved = localStorage.getItem(HISTORY_KEY);
  return saved ? JSON.parse(saved) : [];
}

function saveHistory() {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function loadSavedCity() {
  const savedCity = localStorage.getItem(CITY_KEY);
  if (savedCity) {
    cityInput.value = savedCity;
  }
}

async function fetchWeatherByCity() {
  const city = cityInput.value.trim();
  if (!city) {
    weatherStatus.textContent = "Напиши название города, например: Чебоксары или Москва.";
    return;
  }

  localStorage.setItem(CITY_KEY, city);
  weatherStatus.textContent = `Ищу погоду для города «${city}»...`;

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=ru&format=json`;
    const geoRes = await fetch(geoUrl);
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      weatherStatus.textContent = "Не удалось найти такой город. Проверь написание или выбери погоду вручную.";
      return;
    }

    const place = geoData.results[0];
    const weatherUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
      `&current=temperature_2m,apparent_temperature,wind_speed_10m,precipitation,rain,showers,snowfall&timezone=auto`;

    const weatherRes = await fetch(weatherUrl);
    const weatherData = await weatherRes.json();
    const cur = weatherData.current;

    const feels = Math.round(cur.apparent_temperature ?? cur.temperature_2m);
    const temp = Math.round(cur.temperature_2m);
    const windKmh = Math.round(cur.wind_speed_10m ?? 0);
    const hasPrecip = (cur.precipitation ?? 0) > 0 || (cur.rain ?? 0) > 0 || (cur.showers ?? 0) > 0 || (cur.snowfall ?? 0) > 0;

    const weatherSelect = document.getElementById("weatherSelect");
    if (feels < 0) {
      weatherSelect.value = "cold";
    } else if (feels <= 10) {
      weatherSelect.value = "cool";
    } else if (feels <= 18) {
      weatherSelect.value = "mild";
    } else {
      weatherSelect.value = "warm";
    }

    const conditionSelect = document.getElementById("conditionSelect");
    if (hasPrecip) {
      conditionSelect.value = "rain";
    } else if (windKmh >= 22) {
      conditionSelect.value = "wind";
    } else {
      conditionSelect.value = "dry";
    }

    const precipText = hasPrecip ? "осадки" : windKmh >= 22 ? `ветер ${windKmh} км/ч` : "сухо";
    weatherStatus.textContent =
      `${place.name}: сейчас ${temp} °C (ощущается как ${feels} °C), ${precipText}.`;

    updateDailyTip();
  } catch (err) {
    weatherStatus.textContent =
      "Не получилось загрузить погоду (возможно, нет сети или блокируется браузером).";
  }
}

function updateDailyTip() {
  const weather = document.getElementById("weatherSelect").value;
  const condition = document.getElementById("conditionSelect").value;
  const list = DAILY_TIPS[weather] || DAILY_TIPS.mild;
  const baseTip = list[Math.floor(Math.random() * list.length)];

  let extra = "";
  if (condition === "rain") {
    extra = " Не забудь зонт или водонепроницаемый слой.";
  } else if (condition === "wind") {
    extra = " Дует ветер — лучше прикрыть шею и грудь.";
  }

  tipOutput.textContent = baseTip + extra;
}

function getJewelrySuggestions(outfitItems, occasion, weather) {
  const hasLoudPattern = outfitItems.some((i) => i.pattern !== "plain");
  const hasOversized = outfitItems.some((i) => i.fit === "oversized");
  const hasDress = outfitItems.some((i) => i.layer === "dress");

  const suggestions = [];

  if (occasion === "smart") {
    suggestions.push("аккуратные серьги-гвоздики или подвески, тонкий браслет или кольцо");
  } else if (occasion === "study") {
    suggestions.push("лаконичные серьги-кольца или пусеты, тонкая цепочка");
  } else if (occasion === "sport") {
    suggestions.push("лучше обойтись без длинных цепочек и крупных колец, чтобы ничего не мешало");
  } else {
    suggestions.push("небольшие серьги, кольца или браслет под настроение");
  }

  if (hasLoudPattern || hasOversized) {
    suggestions.push("украшения лучше выбрать более сдержанные, чтобы образ оставался аккуратным");
  } else if (hasDress) {
    suggestions.push("к платью отлично подойдёт изящная подвеска или выразительные серьги");
  }

  if (weather === "cold") {
    suggestions.push("в холод крупные украшения на шее могут цепляться за шарф/ворот — лучше сделать акцент на серьгах или кольцах");
  }

  return suggestions.join("; ") + ".";
}

function drawMannequin(outfitItems) {
  const itemMap = {};
  outfitItems.forEach((i) => {
    itemMap[i.layer] = i;
  });

  const baseColor = itemMap.base ? COLOR_MAP[itemMap.base.color] : null;
  const midColor = itemMap.mid ? COLOR_MAP[itemMap.mid.color] : null;
  const bottomColor = itemMap.bottom ? COLOR_MAP[itemMap.bottom.color] : null;
  const dressColor = itemMap.dress ? COLOR_MAP[itemMap.dress.color] : null;
  const outerColor = itemMap.outer ? COLOR_MAP[itemMap.outer.color] : null;
  const shoesColor = itemMap.shoes ? COLOR_MAP[itemMap.shoes.color] : null;
  const accColor = itemMap.accessory ? COLOR_MAP[itemMap.accessory.color] : null;

  const isOuterCropped = itemMap.outer && itemMap.outer.fit === "cropped";
  const isOuterLong = itemMap.outer && (itemMap.outer.fit === "oversized" || itemMap.outer.fit === "midi");
  const isDressMidi = itemMap.dress && itemMap.dress.fit === "midi";

  let outerSvg = "";
  if (outerColor) {
    const bottomY = isOuterCropped ? "165" : isOuterLong ? "220" : "190";
    outerSvg = `
      <path d="M62 65 C68 55, 132 55, 138 65 L145 78 L142 160 L128 175 L125 ${bottomY} L75 ${bottomY} L72 175 L58 160 L55 78 Z" fill="${outerColor.fill}" stroke="${outerColor.stroke}" stroke-width="2" />
      <path d="M72 63 L82 110 L75 ${bottomY}" fill="none" stroke="${outerColor.accent}" stroke-width="2" />
      <path d="M128 63 L118 110 L125 ${bottomY}" fill="none" stroke="${outerColor.accent}" stroke-width="2" />
      <path d="M56 75 L42 120 L38 160 C38 165, 45 165, 47 160 L58 110 Z" fill="${outerColor.fill}" stroke="${outerColor.stroke}" stroke-width="1.5" />
      <path d="M144 75 L158 120 L162 160 C162 165, 155 165, 153 160 L142 110 Z" fill="${outerColor.fill}" stroke="${outerColor.stroke}" stroke-width="1.5" />
      <polygon points="75,60 100,85 82,105 70,80" fill="${outerColor.accent}" stroke="${outerColor.stroke}" stroke-width="1" />
      <polygon points="125,60 100,85 118,105 130,80" fill="${outerColor.accent}" stroke="${outerColor.stroke}" stroke-width="1" />
    `;
  }

  let midSvg = "";
  if (midColor && !dressColor) {
    midSvg = `
      <path d="M65 65 C75 60, 125 60, 135 65 L140 100 L134 185 L66 185 L60 100 Z" fill="${midColor.fill}" stroke="${midColor.stroke}" stroke-width="1.5" />
      <path d="M60 80 L44 125 L40 165 C40 170, 48 170, 50 165 L64 120 Z" fill="${midColor.fill}" stroke="${midColor.stroke}" stroke-width="1.2" />
      <path d="M140 80 L156 125 L160 165 C160 170, 152 170, 150 165 L136 120 Z" fill="${midColor.fill}" stroke="${midColor.stroke}" stroke-width="1.2" />
      <rect x="66" y="180" width="68" height="7" rx="2" fill="${midColor.accent}" />
    `;
  }

  let baseSvg = "";
  if (baseColor && !dressColor) {
    baseSvg = `
      <path d="M68 66 C75 62, 125 62, 132 66 L135 110 L131 175 L69 175 L65 110 Z" fill="${baseColor.fill}" stroke="${baseColor.stroke}" stroke-width="1.2" />
      <path d="M85 64 C90 76, 110 76, 115 64 Z" fill="#f4d3c3" stroke="${baseColor.stroke}" stroke-width="1" />
      <path d="M65 80 L50 110 L58 114 L68 95 Z" fill="${baseColor.fill}" stroke="${baseColor.stroke}" stroke-width="1" />
      <path d="M135 80 L150 110 L142 114 L132 95 Z" fill="${baseColor.fill}" stroke="${baseColor.stroke}" stroke-width="1" />
    `;
  }

  let dressSvg = "";
  if (dressColor) {
    const dBottom = isDressMidi ? "250" : "210";
    dressSvg = `
      <path d="M68 66 C75 62, 125 62, 132 66 L136 110 L126 170 L145 ${dBottom} L55 ${dBottom} L74 170 L64 110 Z" fill="${dressColor.fill}" stroke="${dressColor.stroke}" stroke-width="1.5" />
      <path d="M84 64 C90 78, 110 78, 116 64 Z" fill="#f4d3c3" stroke="${dressColor.stroke}" stroke-width="1" />
    `;
  }

  let bottomSvg = "";
  if (bottomColor && !dressColor) {
    bottomSvg = `
      <path d="M68 175 L132 175 L135 210 L126 315 L102 315 L100 220 L98 315 L74 315 L65 210 Z" fill="${bottomColor.fill}" stroke="${bottomColor.stroke}" stroke-width="1.5" />
      <line x1="68" y1="184" x2="132" y2="184" stroke="${bottomColor.accent}" stroke-width="2" />
      <path d="M72 175 L75 220" stroke="${bottomColor.accent}" stroke-width="1" stroke-dasharray="2,2" />
      <path d="M128 175 L125 220" stroke="${bottomColor.accent}" stroke-width="1" stroke-dasharray="2,2" />
    `;
  }

  let shoesSvg = "";
  if (shoesColor) {
    shoesSvg = `
      <path d="M68 315 L80 312 L92 316 L94 326 C94 329, 68 331, 66 325 Z" fill="${shoesColor.fill}" stroke="${shoesColor.stroke}" stroke-width="1.5" />
      <path d="M132 315 L120 312 L108 316 L106 326 C106 329, 132 331, 134 325 Z" fill="${shoesColor.fill}" stroke="${shoesColor.stroke}" stroke-width="1.5" />
      <line x1="68" y1="326" x2="94" y2="326" stroke="${shoesColor.accent}" stroke-width="1.5" />
      <line x1="106" y1="326" x2="132" y2="326" stroke="${shoesColor.accent}" stroke-width="1.5" />
    `;
  }

  let accSvg = "";
  if (accColor) {
    accSvg = `
      <path d="M80 50 C80 35, 120 35, 120 50 L115 65 C115 75, 85 75, 85 65 Z" fill="${accColor.fill}" stroke="${accColor.stroke}" stroke-width="1.5" />
      <path d="M86 65 L82 105 L96 108 L100 65 Z" fill="${accColor.fill}" stroke="${accColor.stroke}" stroke-width="1.2" />
      <path d="M98 65 L102 115 L112 113 L110 65 Z" fill="${accColor.fill}" stroke="${accColor.stroke}" stroke-width="1.2" />
    `;
  }

  return `
    <svg viewBox="0 0 200 350" class="mannequin-svg" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="100" cy="330" rx="42" ry="7" fill="#e8ded8" />
      <path d="M76 200 L76 320 L90 320 L92 220 L96 220 L98 320 L112 320 L112 200 Z" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <path d="M68 318 C68 312, 80 312, 92 316 L92 324 L68 324 Z" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <path d="M132 318 C132 312, 120 312, 108 316 L108 324 L132 324 Z" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <path d="M65 65 C70 55, 130 55, 135 65 L132 175 C125 210, 75 210, 68 175 Z" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <rect x="90" y="45" width="20" height="20" rx="4" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <ellipse cx="100" cy="32" rx="18" ry="23" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <circle cx="80" cy="32" r="3.5" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <circle cx="120" cy="32" r="3.5" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <path d="M65 65 C55 80, 48 110, 45 160 C45 170, 53 170, 54 160 L62 90 Z" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <path d="M135 65 C145 80, 152 110, 155 160 C155 170, 147 170, 146 160 L138 90 Z" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      ${baseSvg}
      ${dressSvg}
      ${bottomSvg}
      ${midSvg}
      ${outerSvg}
      ${shoesSvg}
      ${accSvg}
      <circle cx="79" cy="36" r="1.5" fill="#ffd700" />
      <circle cx="121" cy="36" r="1.5" fill="#ffd700" />
    </svg>
  `;
}

function renderWardrobe() {
  itemsCountBadge.textContent = `${items.length} ${getNoun(items.length, "вещь", "вещи", "вещей")}`;

  if (items.length === 0) {
    wardrobeList.innerHTML = `<p class="item-meta">Гардероб пока пуст — добавь первую вещь выше.</p>`;
    return;
  }

  wardrobeList.innerHTML = items
    .map(
      (item) => `
      <div class="item-card">
        <div>
          <strong>${escapeHtml(item.name)}</strong>
          <p class="item-meta">
            ${LABELS.layer[item.layer]} • Тепло: ${item.warmth}/5 • ${LABELS.color[item.color]} • ${LABELS.fit[item.fit]} • ${LABELS.style[item.style]}
          </p>
        </div>
        <button class="btn-delete" type="button" onclick="deleteItem(${item.id})">Удалить</button>
      </div>
    `
    )
    .join("");
}

function deleteItem(id) {
  items = items.filter((item) => item.id !== id);
  saveItems();
  renderWardrobe();
}

addItemForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const name = document.getElementById("itemName").value.trim();
  if (!name) return;

  const newItem = {
    id: Date.now(),
    name,
    layer: document.getElementById("itemLayer").value,
    warmth: Number(document.getElementById("itemWarmth").value),
    color: document.getElementById("itemColor").value,
    pattern: document.getElementById("itemPattern").value,
    style: document.getElementById("itemStyle").value,
    fit: document.getElementById("itemFit").value,
  };

  items.unshift(newItem);
  saveItems();
  renderWardrobe();
  addItemForm.reset();
});

function pickByLayer(pool, layer) {
  return pool.filter((item) => item.layer === layer);
}

function scoreOutfit(outfitItems, weather, condition, occasion) {
  let score = 0;
  const reasons = [];

  const styleMatches = outfitItems.filter((i) => i.style === occasion || i.style === "casual").length;
  score += styleMatches * 3;
  if (styleMatches >= outfitItems.length - 1) {
    reasons.push("вещи в одном стиле под повод");
  }

  const accents = outfitItems.filter((i) => i.color === "accent").length;
  if (accents === 0) {
    score += 4;
    reasons.push("гармоничная базовая гамма");
  } else if (accents === 1) {
    score += 5;
    reasons.push("один яркий цветовой акцент");
  } else {
    score -= 6;
  }

  const loudPatterns = outfitItems.filter((i) => i.pattern !== "plain").length;
  if (loudPatterns <= 1) {
    score += 3;
    reasons.push("принты не спорят");
  } else {
    score -= 5;
  }

  const hasOversizedTop = outfitItems.some(
    (i) => (i.layer === "mid" || i.layer === "outer") && i.fit === "oversized"
  );
  const hasStraightOrFittedBottom = outfitItems.some(
    (i) => i.layer === "bottom" && (i.fit === "straight" || i.fit === "fitted")
  );
  if (hasOversizedTop && hasStraightOrFittedBottom) {
    score += 3;
    reasons.push("уравновешен силуэт");
  }

  const avgWarmth = outfitItems.reduce((sum, i) => sum + i.warmth, 0) / outfitItems.length;
  const targetWarmth =
    weather === "cold" ? 4.0 :
    weather === "cool" ? 3.2 :
    weather === "mild" ? 2.5 : 1.7;
  const windBonus = condition === "wind" ? 0.4 : 0;
  const diff = Math.abs(avgWarmth - (targetWarmth + windBonus));
  score += Math.max(0, 6 - diff * 4);

  const idsKey = outfitItems.map((i) => i.id).sort().join("-");
  if (history.includes(idsKey)) {
    score -= 10;
  }

  return { score, reasons: reasons.slice(0, 3), idsKey };
}

function buildOutfits() {
  const weather = document.getElementById("weatherSelect").value;
  const condition = document.getElementById("conditionSelect").value;
  const occasion = document.getElementById("occasionSelect").value;

  const needOuter = weather === "cold" || weather === "cool" || condition === "wind" || condition === "rain";
  const needMid = weather === "cold" || weather === "cool";

  const bases = pickByLayer(items, "base");
  const mids = pickByLayer(items, "mid");
  const bottoms = pickByLayer(items, "bottom");
  const dresses = pickByLayer(items, "dress");
  const outers = pickByLayer(items, "outer");
  const shoesList = pickByLayer(items, "shoes");
  const accessories = pickByLayer(items, "accessory");

  const candidates = [];

  const bottomPool = bottoms.length ? bottoms : [null];
  const basePool = bases.length ? bases : [null];
  const midPool = needMid && mids.length ? mids : [null, ...mids];
  const outerPool = needOuter && outers.length ? outers : [null, ...outers];
  const shoesPool = shoesList.length ? shoesList : [null];
  const accPool = accessories.length ? [null, ...accessories] : [null];

  for (const bottom of bottomPool) {
    for (const base of basePool) {
      for (const mid of midPool) {
        for (const outer of outerPool) {
          for (const shoes of shoesPool) {
            for (const acc of accPool) {
              const chosen = [base, mid, bottom, outer, shoes, acc].filter(Boolean);
              if (chosen.length < 2) continue;
              if (needOuter && outers.length && !outer) continue;

              const evalResult = scoreOutfit(chosen, weather, condition, occasion);
              candidates.push({ items: chosen, ...evalResult });
            }
          }
        }
      }
    }
  }

  for (const dress of dresses) {
    for (const outer of outerPool) {
      for (const shoes of shoesPool) {
        for (const acc of accPool) {
          const chosen = [dress, outer, shoes, acc].filter(Boolean);
          if (chosen.length < 2) continue;
          if (needOuter && outers.length && !outer) continue;

          const evalResult = scoreOutfit(chosen, weather, condition, occasion);
          candidates.push({ items: chosen, ...evalResult });
        }
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates;
}

function renderCandidate() {
  const weather = document.getElementById("weatherSelect").value;
  const occasion = document.getElementById("occasionSelect").value;
  updateDailyTip();

  if (!generatedCandidates.length) {
    outfitPlaceholder.style.display = "block";
    outfitContent.style.display = "none";
    outfitPlaceholder.innerHTML =
      "Недостаточно вещей в гардеробе для сборки комплекта. Добавь ещё пару позиций (например, низ, верх и обувь).";
    return;
  }

  outfitPlaceholder.style.display = "none";
  outfitContent.style.display = "block";

  const candidate = generatedCandidates[currentCandidateIndex];

  outfitVariantTitle.textContent = `Вариант ${currentCandidateIndex + 1} из ${generatedCandidates.length}`;

  outfitItemsList.innerHTML = candidate.items
    .map(
      (item) => `
      <li>
        <span class="layer-badge">${LABELS.layer[item.layer]}</span>
        <span class="item-title">${escapeHtml(item.name)}</span>
      </li>
    `
    )
    .join("");

  const explanation = candidate.reasons.length
    ? `Почему подходит: ${candidate.reasons.join(", ")}.`
    : "Собрано из доступных вещей под выбранные условия.";

  outfitExplanation.textContent = explanation;
  mannequinContainer.innerHTML = drawMannequin(candidate.items);
  jewelryOutput.textContent = getJewelrySuggestions(candidate.items, occasion, weather);
}

fetchWeatherBtn.addEventListener("click", fetchWeatherByCity);

document.getElementById("weatherSelect").addEventListener("change", updateDailyTip);
document.getElementById("conditionSelect").addEventListener("change", updateDailyTip);

generateOutfitBtn.addEventListener("click", () => {
  generatedCandidates = buildOutfits();
  currentCandidateIndex = 0;
  renderCandidate();
});

nextOutfitBtn.addEventListener("click", () => {
  if (!generatedCandidates.length) {
    generatedCandidates = buildOutfits();
  }
  if (generatedCandidates.length > 0) {
    currentCandidateIndex = (currentCandidateIndex + 1) % generatedCandidates.length;
    renderCandidate();
  }
});

wearOutfitBtn.addEventListener("click", () => {
  if (!generatedCandidates.length) return;
  const current = generatedCandidates[currentCandidateIndex];
  if (!history.includes(current.idsKey)) {
    history.push(current.idsKey);
    saveHistory();
  }
  const statusEl = document.createElement("p");
  statusEl.className = "item-meta";
  statusEl.style.marginTop = "8px";
  statusEl.innerHTML = "<strong>Отмечено как «Надену сегодня» — комплект сохранён в историю.</strong>";
  outfitContent.appendChild(statusEl);
  setTimeout(() => statusEl.remove(), 4000);
});

function getNoun(number, one, two, five) {
  let n = Math.abs(number) % 100;
  if (n >= 5 && n <= 20) return five;
  n %= 10;
  if (n === 1) return one;
  if (n >= 2 && n <= 4) return two;
  return five;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

loadSavedCity();
updateDailyTip();
renderWardrobe();

if (cityInput.value.trim()) {
  fetchWeatherByCity();
}
p.accessory.color] : null;

  const isOuterCropped = itemMap.outer && itemMap.outer.fit === "cropped";
  const isOuterLong = itemMap.outer && (itemMap.outer.fit === "oversized" || itemMap.outer.fit === "midi");
  const isDressMidi = itemMap.dress && itemMap.dress.fit === "midi";

  let outerSvg = "";
  if (outerColor) {
    const bottomY = isOuterCropped ? "165" : isOuterLong ? "220" : "190";
    outerSvg = `
      <!-- Верхняя одежда / Пальто / Куртка -->
      <path d="M62 65 C68 55, 132 55, 138 65 L145 78 L142 160 L128 175 L125 ${bottomY} L75 ${bottomY} L72 175 L58 160 L55 78 Z" fill="${outerColor.fill}" stroke="${outerColor.stroke}" stroke-width="2" />
      <path d="M72 63 L82 110 L75 ${bottomY}" fill="none" stroke="${outerColor.accent}" stroke-width="2" />
      <path d="M128 63 L118 110 L125 ${bottomY}" fill="none" stroke="${outerColor.accent}" stroke-width="2" />
      <!-- Рукава -->
      <path d="M56 75 L42 120 L38 160 C38 165, 45 165, 47 160 L58 110 Z" fill="${outerColor.fill}" stroke="${outerColor.stroke}" stroke-width="1.5" />
      <path d="M144 75 L158 120 L162 160 C162 165, 155 165, 153 160 L142 110 Z" fill="${outerColor.fill}" stroke="${outerColor.stroke}" stroke-width="1.5" />
      <!-- Воротник / Лацканы -->
      <polygon points="75,60 100,85 82,105 70,80" fill="${outerColor.accent}" stroke="${outerColor.stroke}" stroke-width="1" />
      <polygon points="125,60 100,85 118,105 130,80" fill="${outerColor.accent}" stroke="${outerColor.stroke}" stroke-width="1" />
    `;
  }

  let midSvg = "";
  if (midColor && !dressColor) {
    midSvg = `
      <!-- Второй слой (Худи / Свитшот) -->
      <path d="M65 65 C75 60, 125 60, 135 65 L140 100 L134 185 L66 185 L60 100 Z" fill="${midColor.fill}" stroke="${midColor.stroke}" stroke-width="1.5" />
      <!-- Рукава -->
      <path d="M60 80 L44 125 L40 165 C40 170, 48 170, 50 165 L64 120 Z" fill="${midColor.fill}" stroke="${midColor.stroke}" stroke-width="1.2" />
      <path d="M140 80 L156 125 L160 165 C160 170, 152 170, 150 165 L136 120 Z" fill="${midColor.fill}" stroke="${midColor.stroke}" stroke-width="1.2" />
      <!-- Манжеты и низ -->
      <rect x="66" y="180" width="68" height="7" rx="2" fill="${midColor.accent}" />
    `;
  }

  let baseSvg = "";
  if (baseColor && !dressColor) {
    baseSvg = `
      <!-- Базовый слой / Футболка / Лонгслив -->
      <path d="M68 66 C75 62, 125 62, 132 66 L135 110 L131 175 L69 175 L65 110 Z" fill="${baseColor.fill}" stroke="${baseColor.stroke}" stroke-width="1.2" />
      <!-- Вырез -->
      <path d="M85 64 C90 76, 110 76, 115 64 Z" fill="#f4d3c3" stroke="${baseColor.stroke}" stroke-width="1" />
      <path d="M65 80 L50 110 L58 114 L68 95 Z" fill="${baseColor.fill}" stroke="${baseColor.stroke}" stroke-width="1" />
      <path d="M135 80 L150 110 L142 114 L132 95 Z" fill="${baseColor.fill}" stroke="${baseColor.stroke}" stroke-width="1" />
    `;
  }

  let dressSvg = "";
  if (dressColor) {
    const dBottom = isDressMidi ? "250" : "210";
    dressSvg = `
      <!-- Платье -->
      <path d="M68 66 C75 62, 125 62, 132 66 L136 110 L126 170 L145 ${dBottom} L55 ${dBottom} L74 170 L64 110 Z" fill="${dressColor.fill}" stroke="${dressColor.stroke}" stroke-width="1.5" />
      <path d="M84 64 C90 78, 110 78, 116 64 Z" fill="#f4d3c3" stroke="${dressColor.stroke}" stroke-width="1" />
    `;
  }

  let bottomSvg = "";
  if (bottomColor && !dressColor) {
    bottomSvg = `
      <!-- Низ (Брюки / Джинсы) -->
      <path d="M68 175 L132 175 L135 210 L126 315 L102 315 L100 220 L98 315 L74 315 L65 210 Z" fill="${bottomColor.fill}" stroke="${bottomColor.stroke}" stroke-width="1.5" />
      <!-- Детали / ремень / карманы -->
      <line x1="68" y1="184" x2="132" y2="184" stroke="${bottomColor.accent}" stroke-width="2" />
      <path d="M72 175 L75 220" stroke="${bottomColor.accent}" stroke-width="1" stroke-dasharray="2,2" />
      <path d="M128 175 L125 220" stroke="${bottomColor.accent}" stroke-width="1" stroke-dasharray="2,2" />
    `;
  }

  let shoesSvg = "";
  if (shoesColor) {
    shoesSvg = `
      <!-- Обувь -->
      <path d="M68 315 L80 312 L92 316 L94 326 C94 329, 68 331, 66 325 Z" fill="${shoesColor.fill}" stroke="${shoesColor.stroke}" stroke-width="1.5" />
      <path d="M132 315 L120 312 L108 316 L106 326 C106 329, 132 331, 134 325 Z" fill="${shoesColor.fill}" stroke="${shoesColor.stroke}" stroke-width="1.5" />
      <!-- Шнурки / подошва -->
      <line x1="68" y1="326" x2="94" y2="326" stroke="${shoesColor.accent}" stroke-width="1.5" />
      <line x1="106" y1="326" x2="132" y2="326" stroke="${shoesColor.accent}" stroke-width="1.5" />
    `;
  }

  let accSvg = "";
  if (accColor) {
    accSvg = `
      <!-- Аксессуар (Шарф / Шапка) -->
      <path d="M80 50 C80 35, 120 35, 120 50 L115 65 C115 75, 85 75, 85 65 Z" fill="${accColor.fill}" stroke="${accColor.stroke}" stroke-width="1.5" />
      <!-- Хвосты шарфа -->
      <path d="M86 65 L82 105 L96 108 L100 65 Z" fill="${accColor.fill}" stroke="${accColor.stroke}" stroke-width="1.2" />
      <path d="M98 65 L102 115 L112 113 L110 65 Z" fill="${accColor.fill}" stroke="${accColor.stroke}" stroke-width="1.2" />
    `;
  }

  return `
    <svg viewBox="0 0 200 350" class="mannequin-svg" xmlns="http://www.w3.org/2000/svg">
      <!-- Фон/Тень под ногами -->
      <ellipse cx="100" cy="330" rx="42" ry="7" fill="#e8ded8" />

      <!-- БАЗОВЫЙ МАНЕКЕН -->
      <!-- Ноги -->
      <path d="M76 200 L76 320 L90 320 L92 220 L96 220 L98 320 L112 320 L112 200 Z" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <!-- Ступни -->
      <path d="M68 318 C68 312, 80 312, 92 316 L92 324 L68 324 Z" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <path d="M132 318 C132 312, 120 312, 108 316 L108 324 L132 324 Z" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <!-- Торс -->
      <path d="M65 65 C70 55, 130 55, 135 65 L132 175 C125 210, 75210, 68 175 Z" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <!-- Шея -->
      <rect x="90" y="45" width="20" height="20" rx="4" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <!-- Голова -->
      <ellipse cx="100" cy="32" rx="18" ry="23" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <!-- Уши -->
      <circle cx="80" cy="32" r="3.5" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <circle cx="120" cy="32" r="3.5" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <!-- Руки -->
      <path d="M65 65 C55 80, 48 110, 45 160 C45 170, 53 170, 54 160 L62 90 Z" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />
      <path d="M135 65 C145 80, 152 110, 155 160 C155 170, 147 170, 146 160 L138 90 Z" fill="var(--mannequin-skin)" stroke="var(--mannequin-outline)" stroke-width="1" />

      <!-- ОДЕЖДА (СЛОИ СНИЗУ ВВЕРХ) -->
      ${baseSvg}
      ${dressSvg}
      ${bottomSvg}
      ${midSvg}
      ${outerSvg}
      ${shoesSvg}
      ${accSvg}

      <!-- Украшения (серьги) -->
      <circle cx="79" cy="36" r="1.5" fill="#ffd700" />
      <circle cx="121" cy="36" r="1.5" fill="#ffd700" />
    </svg>
  `;
}

function renderWardrobe() {
  itemsCountBadge.textContent = `${items.length} ${getNoun(items.length, "вещь", "вещи", "вещей")}`;

  if (items.length === 0) {
    wardrobeList.innerHTML = `<p class="item-meta">Гардероб пока пуст — добавь первую вещь выше.</p>`;
    return;
  }

  wardrobeList.innerHTML = items
    .map(
      (item) => `
      <div class="item-card">
        <div>
          <strong>${escapeHtml(item.name)}</strong>
          <p class="item-meta">
            ${LABELS.layer[item.layer]} • Тепло: ${item.warmth}/5 • ${LABELS.color[item.color]} • ${LABELS.fit[item.fit]} • ${LABELS.style[item.style]}
          </p>
        </div>
        <button class="btn-delete" type="button" onclick="deleteItem(${item.id})">Удалить</button>
      </div>
    `
    )
    .join("");
}

function deleteItem(id) {
  items = items.filter((item) => item.id !== id);
  saveItems();
  renderWardrobe();
}

addItemForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const name = document.getElementById("itemName").value.trim();
  if (!name) return;

  const newItem = {
    id: Date.now(),
    name,
    layer: document.getElementById("itemLayer").value,
    warmth: Number(document.getElementById("itemWarmth").value),
    color: document.getElementById("itemColor").value,
    pattern: document.getElementById("itemPattern").value,
    style: document.getElementById("itemStyle").value,
    fit: document.getElementById("itemFit").value,
  };

  items.unshift(newItem);
  saveItems();
  renderWardrobe();
  addItemForm.reset();
});

function pickByLayer(pool, layer) {
  return pool.filter((item) => item.layer === layer);
}

function scoreOutfit(outfitItems, weather, condition, occasion) {
  let score = 0;
  const reasons = [];

  const styleMatches = outfitItems.filter((i) => i.style === occasion || i.style === "casual").length;
  score += styleMatches * 3;
  if (styleMatches >= outfitItems.length - 1) {
    reasons.push("вещи в одном стиле под повод");
  }

  const accents = outfitItems.filter((i) => i.color === "accent").length;
  if (accents === 0) {
    score += 4;
    reasons.push("гармоничная базовая гамма");
  } else if (accents === 1) {
    score += 5;
    reasons.push("один яркий цветовой акцент");
  } else {
    score -= 6;
  }

  const loudPatterns = outfitItems.filter((i) => i.pattern !== "plain").length;
  if (loudPatterns <= 1) {
    score += 3;
    reasons.push("принты не спорят");
  } else {
    score -= 5;
  }

  const hasOversizedTop = outfitItems.some(
    (i) => (i.layer === "mid" || i.layer === "outer") && i.fit === "oversized"
  );
  const hasStraightOrFittedBottom = outfitItems.some((i) => i.layer === "bottom" && (i.fit === "straight" || i.fit === "fitted")
  );
  if (hasOversizedTop && hasStraightOrFittedBottom) {
    score += 3;
    reasons.push("уравновешен силуэт");
  }

  const avgWarmth = outfitItems.reduce((sum, i) => sum + i.warmth, 0) / outfitItems.length;
  const targetWarmth =
    weather === "cold" ? 4.0 :
    weather === "cool" ? 3.2 :
    weather === "mild" ? 2.5 : 1.7;
  const windBonus = condition === "wind" ? 0.4 : 0;
  const diff = Math.abs(avgWarmth - (targetWarmth + windBonus));
  score += Math.max(0, 6 - diff * 4);

  const idsKey = outfitItems.map((i) => i.id).sort().join("-");
  if (history.includes(idsKey)) {
    score -= 10;
  }

  return { score, reasons: reasons.slice(0, 3), idsKey };
}

function buildOutfits() {
  const weather = document.getElementById("weatherSelect").value;
  const condition = document.getElementById("conditionSelect").value;
  const occasion = document.getElementById("occasionSelect").value;

  const needOuter = weather === "cold" || weather === "cool" || condition === "wind" || condition === "rain";
  const needMid = weather === "cold" || weather === "cool";

  const bases = pickByLayer(items, "base");
  const mids = pickByLayer(items, "mid");
  const bottoms = pickByLayer(items, "bottom");
  const dresses = pickByLayer(items, "dress");
  const outers = pickByLayer(items, "outer");
  const shoesList = pickByLayer(items, "shoes");
  const accessories = pickByLayer(items, "accessory");

  const candidates = [];

  const bottomPool = bottoms.length ? bottoms : [null];
  const basePool = bases.length ? bases : [null];
  const midPool = needMid && mids.length ? mids : [null, ...mids];
  const outerPool = needOuter && outers.length ? outers : [null, ...outers];
  const shoesPool = shoesList.length ? shoesList : [null];
  const accPool = accessories.length ? [null, ...accessories] : [null];

  for (const bottom of bottomPool) {
    for (const base of basePool) {
      for (const mid of midPool) {
        for (const outer of outerPool) {
          for (const shoes of shoesPool) {
            for (const acc of accPool) {
              const chosen = [base, mid, bottom, outer, shoes, acc].filter(Boolean);
              if (chosen.length < 2) continue;
              if (needOuter && outers.length && !outer) continue;

              const evalResult = scoreOutfit(chosen, weather, condition, occasion);
              candidates.push({ items: chosen, ...evalResult });
            }
          }
        }
      }
    }
  }

  for (const dress of dresses) {
    for (const outer of outerPool) {
      for (const shoes of shoesPool) {
        for (const acc of accPool) {
          const chosen = [dress, outer, shoes, acc].filter(Boolean);
          if (chosen.length < 2) continue;
          if (needOuter && outers.length && !outer) continue;

          const evalResult = scoreOutfit(chosen, weather, condition, occasion);
          candidates.push({ items: chosen, ...evalResult });
        }
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates;
}

function renderCandidate() {
  const weather = document.getElementById("weatherSelect").value;
  const occasion = document.getElementById("occasionSelect").value;
  updateDailyTip();

  if (!generatedCandidates.length) {
    outfitPlaceholder.style.display = "block";
    outfitContent.style.display = "none";
    outfitPlaceholder.innerHTML =
      "Недостаточно вещей в гардеробе для сборки комплекта. Добавь ещё пару позиций (например, низ, верх и обувь).";
    return;
  }

  outfitPlaceholder.style.display = "none";
  outfitContent.style.display = "block";

  const candidate = generatedCandidates[currentCandidateIndex];

  outfitVariantTitle.textContent = `Вариант ${currentCandidateIndex + 1} из ${generatedCandidates.length}`;

  outfitItemsList.innerHTML = candidate.items
    .map(
      (item) => `
      <li>
        <span class="layer-badge">${LABELS.layer[item.layer]}</span>
        <span class="item-title">${escapeHtml(item.name)}</span>
      </li>
    `
    )
    .join("");

  const explanation = candidate.reasons.length
    ? `Почему подходит: ${candidate.reasons.join(", ")}.`
    : "Собрано из доступных вещей под выбранные условия.";

  outfitExplanation.textContent = explanation;

  // Отрисовываем манекен
  mannequinContainer.innerHTML = drawMannequin(candidate.items);

  jewelryOutput.textContent = getJewelrySuggestions(candidate.items, occasion, weather);
}

fetchWeatherBtn.addEventListener("click", fetchWeatherByCity);

document.getElementById("weatherSelect").addEventListener("change", updateDailyTip);
document.getElementById("conditionSelect").addEventListener("change", updateDailyTip);

generateOutfitBtn.addEventListener("click", () => {
  generatedCandidates = buildOutfits();
  currentCandidateIndex = 0;
  renderCandidate();
});

nextOutfitBtn.addEventListener("click", () => {
  if (!generatedCandidates.length) {
    generatedCandidates = buildOutfits();
  }
  if (generatedCandidates.length > 0) {
    currentCandidateIndex = (currentCandidateIndex + 1) % generatedCandidates.length;
    renderCandidate();
  }
});

wearOutfitBtn.addEventListener("click", () => {
  if (!generatedCandidates.length) return;
  const current = generatedCandidates[currentCandidateIndex];
  if (!history.includes(current.idsKey)) {
    history.push(current.idsKey);
    saveHistory();
  }
  const statusEl = document.createElement("p");
  statusEl.className = "item-meta";
  statusEl.style.marginTop = "8px";
  statusEl.innerHTML = "<strong>Отмечено как «Надену сегодня» — комплект сохранён в историю.</strong>";
  outfitContent.appendChild(statusEl);
  setTimeout(() => statusEl.remove(), 4000);
});

function getNoun(number, one, two, five) {
  let n = Math.abs(number) % 100;
  if (n >= 5 && n <= 20) return five;
  n %= 10;
  if (n === 1) return one;
  if (n >= 2 && n <= 4) return two;
  return five;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

loadSavedCity();
updateDailyTip();
renderWardrobe();

if (cityInput.value.trim()) {
  fetchWeatherByCity();
}
