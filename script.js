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

const STARTER_ITEMS = [
  { id: 1, name: "Укороченное пальто", layer: "outer", warmth: 4, color: "black", pattern: "plain", style: "study", fit: "cropped" },
  { id: 2, name: "Серый худи", layer: "mid", warmth: 3, color: "grey", pattern: "plain", style: "casual", fit: "oversized" },
  { id: 3, name: "Белый лонгслив", layer: "base", warmth: 2, color: "white", pattern: "plain", style: "casual", fit: "fitted" },
  { id: 4, name: "Прямые джинсы", layer: "bottom", warmth: 3, color: "blue", pattern: "plain", style: "casual", fit: "straight" },
  { id: 5, name: "Чёрные брюки", layer: "bottom", warmth: 3, color: "black", pattern: "plain", style: "study", fit: "straight" },
  { id: 6, name: "Кроссовки", layer: "shoes", warmth: 3, color: "white", pattern: "plain", style: "casual", fit: "straight" },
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
const outfitOutput = document.getElementById("outfitOutput");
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

    // Подбираем категорию температуры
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

    // Подбираем осадки / ветер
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
      `${place.name}: сейчас ${temp} °C (ощущается как ${feels} °C), ${precipText}. Параметры подставлены автоматически.`;

    updateDailyTip();
  } catch (err) {
    weatherStatus.textContent =
      "Не получилось загрузить погоду (возможно, браузер блокирует запрос с локального файла или нет сети). Можно выбрать погоду вручную.";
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
    reasons.push("вещи выдержаны в едином стиле под повод");
  }

  const accents = outfitItems.filter((i) => i.color === "accent").length;
  if (accents === 0) {
    score += 4;
    reasons.push("спокойная базовая цветовая гамма");
  } else if (accents === 1) {
    score += 5;
    reasons.push("один яркий цветовой акцент без перегруза");
  } else {
    score -= 6;
  }

  const loudPatterns = outfitItems.filter((i) => i.pattern !== "plain").length;
  if (loudPatterns <= 1) {
    score += 3;
    reasons.push("принты не спорят между собой");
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
    reasons.push("уравновешены объёмы верха и низа");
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

  const candidates = [];

  const bottomPool = bottoms.length ? bottoms : [null];
  const basePool = bases.length ? bases : [null];
  const midPool = needMid && mids.length ? mids : [null, ...mids];
  const outerPool = needOuter && outers.length ? outers : [null, ...outers];
  const shoesPool = shoesList.length ? shoesList : [null];

  for (const bottom of bottomPool) {
    for (const base of basePool) {
      for (const mid of midPool) {
        for (const outer of outerPool) {
          for (const shoes of shoesPool) {
            const chosen = [base, mid, bottom, outer, shoes].filter(Boolean);
            if (chosen.length < 2) continue;
            if (needOuter && outers.length && !outer) continue;

            const evalResult = scoreOutfit(chosen, weather, condition, occasion);
            candidates.push({ items: chosen, ...evalResult });
          }
        }
      }
    }
  }

  for (const dress of dresses) {
    for (const outer of outerPool) {
      for (const shoes of shoesPool) {
        const chosen = [dress, outer, shoes].filter(Boolean);
        if (chosen.length < 2) continue;
        if (needOuter && outers.length && !outer) continue;

        const evalResult = scoreOutfit(chosen, weather, condition, occasion);
        candidates.push({ items: chosen, ...evalResult });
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
    outfitOutput.innerHTML =
      "Недостаточно вещей в гардеробе для сборки комплекта. Добавь ещё пару позиций (например, низ, верх и обувь).";
    jewelryOutput.textContent = "Добавь вещи, чтобы подобрать украшения.";
    return;
  }

  const candidate = generatedCandidates[currentCandidateIndex];
  const listHtml = candidate.items
    .map((item) => `<li><strong>${LABELS.layer[item.layer]}:</strong> ${escapeHtml(item.name)}</li>`)
    .join("");

  const explanation = candidate.reasons.length
    ? `Почему подходит: ${candidate.reasons.join(", ")}.`
    : "Собрано из доступных вещей под выбранные условия.";

  outfitOutput.innerHTML = `
    <div><strong>Вариант ${currentCandidateIndex + 1} из ${generatedCandidates.length}</strong></div>
    <ul style="margin: 8px 0; padding-left: 18px;">${listHtml}</ul>
    <div class="item-meta">${explanation}</div>
  `;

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
  outfitOutput.insertAdjacentHTML(
    "beforeend",
    `<p class="item-meta" style="margin-top:8px;"><strong>Отмечено как «Надену сегодня» — в следующий раз программа постарается не повторять этот комплект.</strong></p>`
  );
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