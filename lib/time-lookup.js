(function initReleasesTimeLookup(global) {
  const PLATFORM_DEFAULTS = {
    cinema: { hour: 20, minute: 0, duration: 120 },
    hbo: { hour: 21, minute: 0, duration: 60 },
    netflix: { hour: 3, minute: 0, duration: 60 },
    "apple tv": { hour: 0, minute: 0, duration: 60 },
    "apple tv+": { hour: 0, minute: 0, duration: 60 },
    amazon: { hour: 0, minute: 0, duration: 60 },
    "prime video": { hour: 0, minute: 0, duration: 60 },
    disney: { hour: 3, minute: 0, duration: 60 },
    "disney+": { hour: 3, minute: 0, duration: 60 },
    hulu: { hour: 0, minute: 0, duration: 60 },
    "adult swim": { hour: 0, minute: 0, duration: 30 },
    max: { hour: 3, minute: 0, duration: 60 },
    vod: { hour: 0, minute: 0, duration: 90 },
    pc: { hour: 10, minute: 0, duration: 60 },
    "playstation 5": { hour: 0, minute: 0, duration: 60 },
    "xbox series x": { hour: 0, minute: 0, duration: 60 },
    switch: { hour: 0, minute: 0, duration: 60 },
    default: { hour: 20, minute: 0, duration: 90 },
  };

  function normalizePlatform(type) {
    return String(type || "")
      .toLowerCase()
      .replace(/\s*\(.*?\)\s*/g, " ")
      .trim();
  }

  function getPlatformDefaults(type) {
    const normalized = normalizePlatform(type);
    if (normalized.includes("cinema")) {
      return PLATFORM_DEFAULTS.cinema;
    }

    for (const [key, value] of Object.entries(PLATFORM_DEFAULTS)) {
      if (key !== "default" && key !== "cinema" && normalized.includes(key)) {
        return value;
      }
    }

    return PLATFORM_DEFAULTS.default;
  }

  function parseLocalDateTime(parsedDate, hour, minute) {
    return new Date(parsedDate.year, parsedDate.month - 1, parsedDate.day, hour, minute, 0);
  }

  function parseAirstamp(airstamp, fallbackDate) {
    if (!airstamp) {
      return null;
    }

    const date = new Date(airstamp);
    if (Number.isNaN(date.getTime())) {
      return null;
    }

    return date;
  }

  function buildScheduleFromShow(showSchedule, parsedDate, releaseType) {
    if (!showSchedule?.scheduleTime) {
      return null;
    }

    const [hour, minute] = showSchedule.scheduleTime.split(":").map(Number);
    if (!Number.isFinite(hour)) {
      return null;
    }

    return {
      start: parseLocalDateTime(parsedDate, hour, minute || 0),
      durationMinutes: showSchedule.runtime || 30,
      source: "tvmaze-schedule",
      platform: releaseType,
    };
  }

  async function fetchShowSchedule(title) {
    if (typeof chrome === "undefined" || !chrome.runtime?.sendMessage) {
      return null;
    }

    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: "fetch-show-schedule", title }, (response) => {
        if (chrome.runtime.lastError || !response?.ok) {
          resolve(null);
          return;
        }
        resolve(response.schedule);
      });
    });
  }

  async function resolveReleaseSchedule(product, release) {
    const parsedDate = release.parsedDate;
    if (!parsedDate || parsedDate.precision === "year") {
      const defaults = getPlatformDefaults(release.type);
      const start = parseLocalDateTime(parsedDate, defaults.hour, defaults.minute);
      return {
        start,
        durationMinutes: defaults.duration,
        source: "estimated-year",
        platform: release.type,
      };
    }

    if (product.isTvSeries) {
      const showSchedule = await fetchShowSchedule(product.title);
      const fromSchedule = buildScheduleFromShow(
        showSchedule,
        parsedDate,
        release.type
      );
      if (fromSchedule) {
        return fromSchedule;
      }
    }

    const defaults = getPlatformDefaults(release.type);
    const start = parseLocalDateTime(parsedDate, defaults.hour, defaults.minute);

    return {
      start,
      durationMinutes: defaults.duration,
      source: "estimated-platform",
      platform: release.type,
    };
  }

  function scheduleFromEpisode(episode) {
    const airstampDate = parseAirstamp(episode.airstamp, episode.airdate);
    if (airstampDate) {
      return {
        start: airstampDate,
        durationMinutes: episode.runtime || 30,
        source: "tvmaze",
        platform: episode.network || "",
      };
    }

    const [year, month, day] = episode.airdate.split("-").map(Number);
    const [hour, minute] = (episode.airtime || "20:00").split(":").map(Number);

    return {
      start: new Date(year, month - 1, day, hour || 20, minute || 0, 0),
      durationMinutes: episode.runtime || 30,
      source: episode.airtime ? "tvmaze" : "estimated-platform",
      platform: episode.network || "",
    };
  }

  async function resolveEpisodeSchedules(episodes) {
    return episodes.map((episode) => ({
      episode,
      schedule: scheduleFromEpisode(episode),
    }));
  }

  global.ReleasesTimeLookup = {
    getPlatformDefaults,
    resolveReleaseSchedule,
    resolveEpisodeSchedules,
    scheduleFromEpisode,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
