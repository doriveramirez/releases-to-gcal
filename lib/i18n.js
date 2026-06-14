(function initReleasesI18n(global) {
  const SUPPORTED = ["es", "en", "fr", "pt", "zh", "ru"];

  const MESSAGES = {
    es: {
      addToCalendar: "Añadir a Google Calendar",
      addAllEpisodes: "Añadir todos los episodios",
      addSelected: "Añadir seleccionados",
      addSelectedSingle: "Añadir seleccionado",
      addSelectedMany: "Añadir {count} eventos",
      close: "Cerrar",
      loading: "Buscando horarios…",
      loadingEpisodes: "Buscando episodios…",
      noDates: "No encontré fechas parseables.",
      noEpisodes: "No encontré episodios para esta serie.",
      noSelection: "No hay releases seleccionados.",
      estimated: "Estimada",
      yearOnly: "Solo año",
      timeSourceTvmaze: "Hora: TVmaze",
      timeSourceEstimated: "Hora: estimación según plataforma",
      timeSourcePlatform: "Hora: horario típico de {platform}",
      icsDownloaded:
        "Se abrieron {count} pestañas de Google Calendar.",
      openAllInCalendar: "Abrir {count} eventos en Google Calendar",
      episodeLabel: "T{season}E{episode} · {name}",
      popupTitle: "Google Calendar",
      popupNoProduct: "Abre una ficha en releases.com.",
      popupReload:
        "No pude leer la página. Recárgala y vuelve a abrir la extensión.",
      selectAll: "Marcar todo",
      selectNone: "Ninguno",
      extensionName: "Releases.com → Google Calendar",
    },
    en: {
      addToCalendar: "Add to Google Calendar",
      addAllEpisodes: "Add all episodes",
      addSelected: "Add selected",
      addSelectedSingle: "Add selected",
      addSelectedMany: "Add {count} events",
      close: "Close",
      loading: "Looking up air times…",
      loadingEpisodes: "Looking up episodes…",
      noDates: "No parseable dates found.",
      noEpisodes: "No episodes found for this series.",
      noSelection: "No releases selected.",
      estimated: "Estimated",
      yearOnly: "Year only",
      timeSourceTvmaze: "Time: TVmaze",
      timeSourceEstimated: "Time: platform estimate",
      timeSourcePlatform: "Time: typical {platform} slot",
      icsDownloaded:
        "Opened {count} Google Calendar tabs.",
      openAllInCalendar: "Open {count} events in Google Calendar",
      episodeLabel: "S{season}E{episode} · {name}",
      popupTitle: "Google Calendar",
      popupNoProduct: "Open a releases.com product page.",
      popupReload: "Could not read the page. Reload and try again.",
      selectAll: "Select all",
      selectNone: "Select none",
      extensionName: "Releases.com → Google Calendar",
    },
    fr: {
      addToCalendar: "Ajouter à Google Calendar",
      addAllEpisodes: "Ajouter tous les épisodes",
      addSelected: "Ajouter la sélection",
      addSelectedSingle: "Ajouter la sélection",
      addSelectedMany: "Ajouter {count} événements",
      close: "Fermer",
      loading: "Recherche des horaires…",
      loadingEpisodes: "Recherche des épisodes…",
      noDates: "Aucune date exploitable trouvée.",
      noEpisodes: "Aucun épisode trouvé pour cette série.",
      noSelection: "Aucune sortie sélectionnée.",
      estimated: "Estimée",
      yearOnly: "Année seule",
      timeSourceTvmaze: "Heure : TVmaze",
      timeSourceEstimated: "Heure : estimation plateforme",
      timeSourcePlatform: "Heure : créneau habituel {platform}",
      icsDownloaded:
        "Ouverture de {count} onglets Google Calendar.",
      openAllInCalendar: "Ouvrir {count} événements dans Google Calendar",
      episodeLabel: "S{season}E{episode} · {name}",
      popupTitle: "Google Calendar",
      popupNoProduct: "Ouvrez une fiche sur releases.com.",
      popupReload: "Impossible de lire la page. Rechargez et réessayez.",
      selectAll: "Tout cocher",
      selectNone: "Aucun",
      extensionName: "Releases.com → Google Calendar",
    },
    pt: {
      addToCalendar: "Adicionar ao Google Calendar",
      addAllEpisodes: "Adicionar todos os episódios",
      addSelected: "Adicionar selecionados",
      addSelectedSingle: "Adicionar selecionado",
      addSelectedMany: "Adicionar {count} eventos",
      close: "Fechar",
      loading: "Buscando horários…",
      loadingEpisodes: "Buscando episódios…",
      noDates: "Nenhuma data encontrada.",
      noEpisodes: "Nenhum episódio encontrado para esta série.",
      noSelection: "Nenhum lançamento selecionado.",
      estimated: "Estimada",
      yearOnly: "Só ano",
      timeSourceTvmaze: "Hora: TVmaze",
      timeSourceEstimated: "Hora: estimativa da plataforma",
      timeSourcePlatform: "Hora: horário típico de {platform}",
      icsDownloaded:
        "Abertas {count} abas do Google Calendar.",
      openAllInCalendar: "Abrir {count} eventos no Google Calendar",
      episodeLabel: "T{season}E{episode} · {name}",
      popupTitle: "Google Calendar",
      popupNoProduct: "Abra uma ficha em releases.com.",
      popupReload: "Não foi possível ler a página. Recarregue e tente de novo.",
      selectAll: "Marcar tudo",
      selectNone: "Nenhum",
      extensionName: "Releases.com → Google Calendar",
    },
    zh: {
      addToCalendar: "添加到 Google 日历",
      addAllEpisodes: "添加所有剧集",
      addSelected: "添加所选",
      addSelectedSingle: "添加所选",
      addSelectedMany: "添加 {count} 个事件",
      close: "关闭",
      loading: "正在查找播出时间…",
      loadingEpisodes: "正在查找剧集…",
      noDates: "未找到可解析的日期。",
      noEpisodes: "未找到此系列的剧集。",
      noSelection: "未选择任何发布项。",
      estimated: "估计",
      yearOnly: "仅年份",
      timeSourceTvmaze: "时间：TVmaze",
      timeSourceEstimated: "时间：平台估计",
      timeSourcePlatform: "时间：{platform} 常见时段",
      icsDownloaded: "已打开 {count} 个 Google 日历标签页。",
      openAllInCalendar: "在 Google 日历中打开 {count} 个事件",
      episodeLabel: "第{season}季第{episode}集 · {name}",
      popupTitle: "Google 日历",
      popupNoProduct: "请打开 releases.com 产品页面。",
      popupReload: "无法读取页面。请刷新后重试。",
      selectAll: "全选",
      selectNone: "全不选",
      extensionName: "Releases.com → Google 日历",
    },
    ru: {
      addToCalendar: "Добавить в Google Calendar",
      addAllEpisodes: "Добавить все серии",
      addSelected: "Добавить выбранное",
      addSelectedSingle: "Добавить выбранное",
      addSelectedMany: "Добавить {count} событий",
      close: "Закрыть",
      loading: "Поиск времени выхода…",
      loadingEpisodes: "Поиск серий…",
      noDates: "Не найдено дат для обработки.",
      noEpisodes: "Серии для этого сезона не найдены.",
      noSelection: "Ничего не выбрано.",
      estimated: "Примерно",
      yearOnly: "Только год",
      timeSourceTvmaze: "Время: TVmaze",
      timeSourceEstimated: "Время: оценка по платформе",
      timeSourcePlatform: "Время: типичный слот {platform}",
      icsDownloaded:
        "Открыто вкладок Google Calendar: {count}.",
      openAllInCalendar: "Открыть {count} событий в Google Calendar",
      episodeLabel: "S{season}E{episode} · {name}",
      popupTitle: "Google Calendar",
      popupNoProduct: "Откройте страницу продукта на releases.com.",
      popupReload: "Не удалось прочитать страницу. Обновите и попробуйте снова.",
      selectAll: "Выбрать все",
      selectNone: "Снять выбор",
      extensionName: "Releases.com → Google Calendar",
    },
  };

  function detectLocale() {
    const sources = [];

    if (typeof chrome !== "undefined" && chrome.i18n?.getUILanguage) {
      sources.push(chrome.i18n.getUILanguage());
    }
    if (typeof navigator !== "undefined") {
      sources.push(navigator.language, ...(navigator.languages || []));
    }

    for (const source of sources) {
      if (!source) {
        continue;
      }
      const code = source.toLowerCase().split("-")[0];
      if (SUPPORTED.includes(code)) {
        return code;
      }
    }

    return "en";
  }

  let activeLocale = detectLocale();

  function t(key, params = {}) {
    const table = MESSAGES[activeLocale] || MESSAGES.en;
    const fallback = MESSAGES.en[key] || key;
    let text = table[key] || fallback;

    for (const [name, value] of Object.entries(params)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }

    return text;
  }

  function setLocale(locale) {
    const code = String(locale || "").toLowerCase().split("-")[0];
    if (SUPPORTED.includes(code)) {
      activeLocale = code;
    }
  }

  global.ReleasesI18n = {
    SUPPORTED,
    detectLocale,
    setLocale,
    t,
    getLocale: () => activeLocale,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
