const t = (key, params) => ReleasesI18n.t(key, params);

const subtitle = document.getElementById("subtitle");
const popupTitle = document.getElementById("popup-title");
const stateMessage = document.getElementById("state-message");
const releasesSection = document.getElementById("releases-section");
const episodesSection = document.getElementById("episodes-section");
const releaseList = document.getElementById("release-list");
const addButton = document.getElementById("add-button");
const addAllEpisodesButton = document.getElementById("add-all-episodes");
const selectAllButton = document.getElementById("select-all");
const selectNoneButton = document.getElementById("select-none");

let currentTabId = null;
let productData = null;
let cachedReleaseUrls = new Map();
let cachedEpisodeUrls = [];

function localizeStaticUi() {
  popupTitle.textContent = t("popupTitle");
  selectAllButton.textContent = t("selectAll");
  selectNoneButton.textContent = t("selectNone");
  addAllEpisodesButton.textContent = t("addAllEpisodes");
  addButton.textContent = t("addSelected");
  subtitle.textContent = t("loading");
}

function releaseKey(release) {
  return `${release.type}|${release.dateText}`;
}

function showMessage(text) {
  stateMessage.textContent = text;
  stateMessage.classList.remove("hidden");
  releasesSection.classList.add("hidden");
  episodesSection.classList.add("hidden");
  addButton.disabled = true;
}

function hideMessage() {
  stateMessage.classList.add("hidden");
}

function openUrls(urls) {
  urls.forEach((url) => {
    window.open(url, "_blank", "noopener,noreferrer");
  });
}

function updateAddButtonState() {
  const selectedCount = releaseList.querySelectorAll("input:checked").length;
  addButton.disabled = selectedCount === 0;
  addButton.textContent =
    selectedCount <= 1
      ? t("addSelectedSingle")
      : t("addSelectedMany", { count: selectedCount });
}

function renderReleases() {
  releaseList.innerHTML = "";

  productData.releases.forEach((release, index) => {
    const item = document.createElement("li");
    item.className = "release-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = `release-${index}`;
    checkbox.value = releaseKey(release);
    checkbox.checked = index === 0;
    checkbox.addEventListener("change", updateAddButtonState);

    const label = document.createElement("label");
    label.className = "release-meta";
    label.htmlFor = checkbox.id;

    const type = document.createElement("span");
    type.className = "release-type";
    type.textContent = release.type;

    const date = document.createElement("span");
    date.className = "release-date";
    date.textContent = release.dateText;

    label.append(type, date);

    if (release.parsedDate.approximate) {
      const badge = document.createElement("span");
      badge.className = "release-badge";
      badge.textContent =
        release.parsedDate.precision === "year" ? t("yearOnly") : t("estimated");
      label.appendChild(badge);
    }

    item.append(checkbox, label);
    releaseList.appendChild(item);
  });

  hideMessage();
  releasesSection.classList.remove("hidden");
  episodesSection.classList.toggle("hidden", !productData.isTvSeries);
  updateAddButtonState();
}

async function getActiveProductTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url?.includes("releases.com")) {
    return null;
  }

  return tab;
}

async function prefetchReleaseUrls(tabId) {
  const entries = await chrome.tabs.sendMessage(tabId, {
    type: "prefetch-release-events",
  });

  cachedReleaseUrls = new Map(
    entries.map((entry) => [entry.key, entry.url])
  );
}

async function prefetchEpisodeUrls(tabId) {
  cachedEpisodeUrls = await chrome.tabs.sendMessage(tabId, {
    type: "prefetch-episode-events",
  });
}

async function loadProductData() {
  const tab = await getActiveProductTab();
  if (!tab) {
    showMessage(t("popupNoProduct"));
    subtitle.textContent = t("popupNoProduct");
    return;
  }

  currentTabId = tab.id;
  subtitle.textContent =
    tab.title?.replace(/\s*Release Dates\s*$/i, "") || tab.url;

  try {
    productData = await chrome.tabs.sendMessage(tab.id, {
      type: "get-product-data",
    });
  } catch (_error) {
    showMessage(t("popupReload"));
    return;
  }

  if (!productData?.releases?.length) {
    showMessage(t("noDates"));
    return;
  }

  try {
    await prefetchReleaseUrls(tab.id);
    if (productData.isTvSeries) {
      await prefetchEpisodeUrls(tab.id);
      addAllEpisodesButton.textContent = t("openAllInCalendar", {
        count: cachedEpisodeUrls.length,
      });
    }
  } catch (_error) {
    showMessage(t("popupReload"));
    return;
  }

  renderReleases();
}

function getSelectedReleaseKeys() {
  return [...releaseList.querySelectorAll("input:checked")].map(
    (input) => input.value
  );
}

function addSelectedReleases() {
  const selected = getSelectedReleaseKeys();
  const urls = selected
    .map((key) => cachedReleaseUrls.get(key))
    .filter(Boolean);

  if (!urls.length) {
    showMessage(t("noSelection"));
    return;
  }

  openUrls(urls);
  window.close();
}

function addAllEpisodes() {
  if (!cachedEpisodeUrls.length) {
    showMessage(t("noEpisodes"));
    return;
  }

  openUrls(cachedEpisodeUrls.map((entry) => entry.url));
  window.close();
}

selectAllButton.addEventListener("click", () => {
  releaseList.querySelectorAll("input").forEach((input) => {
    input.checked = true;
  });
  updateAddButtonState();
});

selectNoneButton.addEventListener("click", () => {
  releaseList.querySelectorAll("input").forEach((input) => {
    input.checked = false;
  });
  updateAddButtonState();
});

addButton.addEventListener("click", addSelectedReleases);
addAllEpisodesButton.addEventListener("click", addAllEpisodes);

localizeStaticUi();
loadProductData();
