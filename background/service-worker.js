const TVMAZE_BASE = "https://api.tvmaze.com";

function parseSeasonInfo(title) {
  const match = String(title || "").match(/^(.*?)(?:\s+Season\s+(\d+))$/i);
  if (!match) {
    return { showName: title, season: null, isSeason: false };
  }

  return {
    showName: match[1].trim(),
    season: Number.parseInt(match[2], 10),
    isSeason: true,
  };
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

async function searchShow(showName) {
  const query = encodeURIComponent(showName);
  const results = await fetchJson(`${TVMAZE_BASE}/search/shows?q=${query}`);
  if (!results.length) {
    return null;
  }

  return results.sort((a, b) => b.score - a.score)[0].show;
}

async function fetchEpisodesForSeason(title) {
  const { showName, season } = parseSeasonInfo(title);
  if (!season) {
    return [];
  }

  const show = await searchShow(showName);
  if (!show) {
    return [];
  }

  const episodes = await fetchJson(`${TVMAZE_BASE}/shows/${show.id}/episodes`);
  return episodes
    .filter((episode) => episode.season === season && episode.airdate)
    .map((episode) => ({
      title: episode.name,
      season: episode.season,
      episode: episode.number,
      airdate: episode.airdate,
      airtime: episode.airtime,
      airstamp: episode.airstamp,
      runtime: episode.runtime || show.runtime || 30,
      url: episode.url,
      showName: show.name,
      network: show.network?.name || show.webChannel?.name || "",
      source: "tvmaze",
    }));
}

async function fetchShowSchedule(title) {
  const { showName } = parseSeasonInfo(title);
  const show = await searchShow(showName);
  if (!show) {
    return null;
  }

  return {
    scheduleTime: show.schedule?.time || null,
    scheduleDays: show.schedule?.days || [],
    runtime: show.runtime || 30,
    network: show.network?.name || show.webChannel?.name || "",
    source: "tvmaze",
  };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "fetch-season-episodes") {
    fetchEpisodesForSeason(message.title)
      .then((episodes) => sendResponse({ ok: true, episodes }))
      .catch((error) =>
        sendResponse({ ok: false, error: error.message, episodes: [] })
      );
    return true;
  }

  if (message?.type === "fetch-show-schedule") {
    fetchShowSchedule(message.title)
      .then((schedule) => sendResponse({ ok: true, schedule }))
      .catch((error) =>
        sendResponse({ ok: false, error: error.message, schedule: null })
      );
    return true;
  }

  return false;
});
