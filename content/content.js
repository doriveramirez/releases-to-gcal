(function initReleasesContentScript() {
  const PANEL_ID = "releases-to-gcal-panel";
  const BUTTON_CLASS = "releases-to-gcal-btn";
  const GROUP_CLASS = "releases-to-gcal-btn-group";
  const INJECTED_ATTR = "data-releases-gcal-injected";
  const INJECT_DEBOUNCE_MS = 500;

  const t = (key, params) => ReleasesI18n.t(key, params);

  let injectTimer = null;
  let overlayWasOpen = false;

  function releaseKey(release) {
    return `${release.type}|${release.dateText}`;
  }

  function fetchSeasonEpisodes(title) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: "fetch-season-episodes", title }, (response) => {
        if (chrome.runtime.lastError || !response?.ok) {
          resolve([]);
          return;
        }
        resolve(response.episodes || []);
      });
    });
  }

  async function buildEventsFromReleases(product, releases) {
    const events = [];

    for (const release of releases) {
      const schedule = await ReleasesTimeLookup.resolveReleaseSchedule(
        product,
        release
      );
      events.push({ item: release, schedule });
    }

    return events;
  }

  async function buildEventsFromEpisodes(product, episodes) {
    const scheduled = await ReleasesTimeLookup.resolveEpisodeSchedules(episodes);

    return scheduled.map(({ episode, schedule }) => ({
      item: {
        type: episode.network || "TV",
        dateText: episode.airdate,
        parsedDate: {
          year: Number.parseInt(episode.airdate.slice(0, 4), 10),
          month: Number.parseInt(episode.airdate.slice(5, 7), 10),
          day: Number.parseInt(episode.airdate.slice(8, 10), 10),
          approximate: false,
          precision: "day",
        },
        episodeLabel: t("episodeLabel", {
          season: episode.season,
          episode: episode.episode,
          name: episode.title,
        }),
        url: episode.url,
      },
      schedule,
    }));
  }

  async function resolveProductData(context) {
    if (context.product) {
      return context.product;
    }

    if (context.partialUrl) {
      return ReleasesParser.fetchProductDataFromPartial(
        context.partialUrl,
        context.title,
        context.url
      );
    }

    return ReleasesParser.extractProductData();
  }

  async function openCalendarForReleases(product, releaseKeys) {
    const selected = product.releases.filter((release) =>
      releaseKeys.includes(releaseKey(release))
    );
    const events = await buildEventsFromReleases(product, selected);
    return ReleasesCalendar.openCalendarEvents(product, events, t);
  }

  async function openCalendarForAllEpisodes(product) {
    const episodes = await fetchSeasonEpisodes(product.title);
    if (!episodes.length) {
      return { ok: false, error: t("noEpisodes") };
    }

    const events = await buildEventsFromEpisodes(product, episodes);
    return ReleasesCalendar.openCalendarEvents(product, events, t);
  }

  function closePanel() {
    document.getElementById(PANEL_ID)?.remove();
  }

  function showPanel(product, mode = "releases") {
    closePanel();

    const panel = document.createElement("div");
    panel.id = PANEL_ID;
    panel.className = "releases-to-gcal-panel";
    panel.innerHTML = `
      <div class="releases-to-gcal-panel-backdrop"></div>
      <div class="releases-to-gcal-panel-card" role="dialog" aria-modal="true">
        <header class="releases-to-gcal-panel-header">
          <div>
            <h2>${t("addToCalendar")}</h2>
            <p class="releases-to-gcal-panel-title"></p>
          </div>
          <button type="button" class="releases-to-gcal-close" aria-label="${t("close")}">×</button>
        </header>
        <p class="releases-to-gcal-status hidden"></p>
        <ul class="releases-to-gcal-list"></ul>
        <p class="releases-to-gcal-note hidden"></p>
        <footer class="releases-to-gcal-footer">
          <button type="button" class="releases-to-gcal-submit">${t("addSelected")}</button>
        </footer>
      </div>
    `;

    panel.querySelector(".releases-to-gcal-panel-title").textContent =
      product.title;

    const list = panel.querySelector(".releases-to-gcal-list");
    const status = panel.querySelector(".releases-to-gcal-status");
    const note = panel.querySelector(".releases-to-gcal-note");
    const submit = panel.querySelector(".releases-to-gcal-submit");

    function renderReleaseList() {
      list.innerHTML = "";
      product.releases.forEach((release, index) => {
        const item = document.createElement("li");
        item.className = "releases-to-gcal-list-item";
        item.innerHTML = `
          <label>
            <input type="checkbox" value="${releaseKey(release)}" ${
              index === 0 ? "checked" : ""
            } />
            <span>
              <strong>${release.type}</strong>
              <small>${release.dateText}${
                release.parsedDate.approximate ? ` · ${t("estimated")}` : ""
              }</small>
            </span>
          </label>
        `;
        list.appendChild(item);
      });
    }

    async function preparePanel() {
      if (mode === "episodes") {
        let cachedEpisodeEvents = [];

        status.textContent = t("loadingEpisodes");
        status.classList.remove("hidden");
        list.classList.add("hidden");
        submit.disabled = true;

        const episodes = await fetchSeasonEpisodes(product.title);
        if (!episodes.length) {
          status.classList.add("hidden");
          note.textContent = t("noEpisodes");
          note.classList.remove("hidden");
          submit.classList.add("hidden");
          return;
        }

        cachedEpisodeEvents = await buildEventsFromEpisodes(product, episodes);
        status.classList.add("hidden");
        submit.textContent = t("openAllInCalendar", {
          count: cachedEpisodeEvents.length,
        });
        submit.disabled = false;

        submit.onclick = () => {
          ReleasesCalendar.openCalendarEvents(product, cachedEpisodeEvents, t);
          closePanel();
        };
        return;
      }

      if (!product.releases?.length) {
        note.textContent = t("noDates");
        note.classList.remove("hidden");
        submit.disabled = true;
        return;
      }

      renderReleaseList();

      const cachedReleaseEvents = new Map();
      status.textContent = t("loading");
      status.classList.remove("hidden");
      submit.disabled = true;

      for (const release of product.releases) {
        const schedule = await ReleasesTimeLookup.resolveReleaseSchedule(
          product,
          release
        );
        cachedReleaseEvents.set(releaseKey(release), { item: release, schedule });
      }

      status.classList.add("hidden");
      submit.disabled = false;

      submit.onclick = () => {
        const selected = [...panel.querySelectorAll("input:checked")].map(
          (input) => input.value
        );
        const events = selected
          .map((key) => cachedReleaseEvents.get(key))
          .filter(Boolean);

        const result = ReleasesCalendar.openCalendarEvents(product, events, t);
        if (!result.ok) {
          note.textContent = result.error || t("noSelection");
          note.classList.remove("hidden");
          return;
        }

        closePanel();
      };
    }

    panel.querySelector(".releases-to-gcal-panel-backdrop").addEventListener(
      "click",
      closePanel
    );
    panel.querySelector(".releases-to-gcal-close").addEventListener(
      "click",
      closePanel
    );

    document.body.appendChild(panel);
    preparePanel();
  }

  async function handleAddClick(context, mode = "releases") {
    try {
      const product = await resolveProductData(context);
      if (mode === "episodes" && !product.isTvSeries) {
        window.alert(t("noEpisodes"));
        return;
      }
      showPanel(product, mode);
    } catch (_error) {
      window.alert(t("popupReload"));
    }
  }

  function createButton(label, compact, onClick, icon = "📅", variant = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `${BUTTON_CLASS}${compact ? ` ${BUTTON_CLASS}--compact` : ""}${variant ? ` ${BUTTON_CLASS}--${variant}` : ""}`;
    button.title = label;
    button.setAttribute("aria-label", label);
    button.innerHTML = compact
      ? `<span class="releases-to-gcal-btn-icon" aria-hidden="true">${icon}</span>`
      : `<span class="releases-to-gcal-btn-label">${label}</span>`;
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      onClick();
    });
    return button;
  }

  function createButtonGroup(context, compact) {
    const group = document.createElement("div");
    group.className = `${GROUP_CLASS}${compact ? ` ${GROUP_CLASS}--compact` : ""}`;

    group.appendChild(
      createButton(t("addToCalendar"), compact, () =>
        handleAddClick(context, "releases"),
        "📅"
      )
    );

    if (context.isTvSeries) {
      group.appendChild(
        createButton(t("addAllEpisodes"), compact, () =>
          handleAddClick(context, "episodes"),
          "📺",
          "episodes"
        )
      );
    }

    return group;
  }

  function injectProductReleaseButtons() {
    document
      .querySelectorAll(".RWP-Product-ReleaseInfoView-DateList")
      .forEach((dateList) => {
        const host = dateList.parentElement;
        if (!host || host.querySelector(`.${GROUP_CLASS}`)) {
          return;
        }

        const root =
          dateList.closest(".RWPCC-Overlay-OverlayControl-content") ||
          dateList.closest(".RWP-Product-ReleaseInfoView") ||
          document;
        const link = root.querySelector('a[href*="/p/"]');
        const productUrl = link
          ? new URL(link.getAttribute("href"), location.origin).href
          : location.href;
        const product = ReleasesParser.extractProductDataFromRoot(
          root,
          productUrl,
          root.querySelector("h1")?.textContent ||
            document.querySelector("h1")?.textContent ||
            document.title.replace(/\s*Release Dates\s*$/i, "")
        );

        if (!product.title) {
          return;
        }

        dateList.insertAdjacentElement(
          "beforebegin",
          createButtonGroup(
            {
              product,
              isTvSeries: product.isTvSeries,
            },
            false
          )
        );
      });
  }

  function isCardReady(card) {
    if (
      card.classList.contains("RWPCC-CalendarItems-CardControl-Hero") ||
      card.classList.contains("RWPCC-CalendarItems-CardControl-Inner")
    ) {
      return false;
    }

    const inner = card.querySelector(":scope > .RWPCC-CalendarItems-CardControl-Inner");
    if (!inner) {
      return false;
    }

    const actions = inner.querySelector(".RWPCC-CalendarItems-CardControl-Actions");
    const name = inner
      .querySelector(".RWPCC-CalendarItems-CardControl-Name")
      ?.textContent?.trim();
    const link = inner.querySelector('a[href*="/p/"]');

    if (!actions || !name || !link) {
      return false;
    }

    if (actions.querySelector(`.${GROUP_CLASS}`)) {
      return true;
    }

    const img = inner.querySelector("img.RWPCC-CalendarItems-CardControl-Img");
    if (img && !img.getAttribute("src")) {
      return false;
    }

    return true;
  }

  function injectCardButtons() {
    document.querySelectorAll(".RWPCC-CalendarItems-CardControl").forEach((card) => {
      if (card.getAttribute(INJECTED_ATTR) === "true") {
        return;
      }

      if (!isCardReady(card)) {
        return;
      }

      const inner = card.querySelector(":scope > .RWPCC-CalendarItems-CardControl-Inner");
      const actions = inner.querySelector(".RWPCC-CalendarItems-CardControl-Actions");

      if (actions.querySelector(`.${GROUP_CLASS}`)) {
        card.setAttribute(INJECTED_ATTR, "true");
        return;
      }

      const cardData = ReleasesParser.extractCardProductData(card);
      if (!cardData.title || !cardData.partialUrl) {
        return;
      }

      actions.appendChild(
        createButtonGroup(
          {
            title: cardData.title,
            url: cardData.url,
            partialUrl: cardData.partialUrl,
            isTvSeries: cardData.isTvSeries,
          },
          true
        )
      );
      card.setAttribute(INJECTED_ATTR, "true");
    });
  }

  function injectAllButtons() {
    injectProductReleaseButtons();
    injectCardButtons();
  }

  function scheduleInjectAllButtons() {
    if (injectTimer) {
      return;
    }

    injectTimer = window.setTimeout(() => {
      injectTimer = null;
      injectAllButtons();
    }, INJECT_DEBOUNCE_MS);
  }

  function hasActiveOverlay() {
    return Boolean(
      document.querySelector(
        ".RWPCC-Overlay-OverlayControl-maximized.mad_active, .RWPCC-Overlay-OverlayControl-kind-Product.mad_active"
      )
    );
  }

  function restoreScrollIfNeeded() {
    if (hasActiveOverlay()) {
      return;
    }

    document.body.classList.remove("RWPCC-Overlay-OverlayControl-BodyNoScroll");

    if (document.body.style.overflow === "hidden") {
      document.body.style.removeProperty("overflow");
    }

    if (document.documentElement.style.overflow === "hidden") {
      document.documentElement.style.removeProperty("overflow");
    }
  }

  function trackOverlayState() {
    const isOpen = hasActiveOverlay();

    if (isOpen) {
      if (!overlayWasOpen) {
        overlayWasOpen = true;
        scheduleInjectAllButtons();
        window.setTimeout(scheduleInjectAllButtons, 300);
        window.setTimeout(scheduleInjectAllButtons, 1000);
      }
      return;
    }

    if (overlayWasOpen) {
      overlayWasOpen = false;
      restoreScrollIfNeeded();
    }
  }

  function initScrollFix() {
    const bodyObserver = new MutationObserver(() => {
      trackOverlayState();
    });

    bodyObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });

    document.addEventListener(
      "click",
      (event) => {
        const target = event.target;
        if (!(target instanceof Element)) {
          return;
        }

        if (
          target.closest(
            ".mkit-bgdeactivator, .mkit-escapable, [class*='OverlayControl-close']"
          )
        ) {
          window.setTimeout(trackOverlayState, 0);
          window.setTimeout(trackOverlayState, 300);
        }
      },
      true
    );

    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") {
          window.setTimeout(trackOverlayState, 0);
          window.setTimeout(trackOverlayState, 300);
        }
      },
      true
    );
  }

  function initInjectionObserver() {
    const feedRoot =
      document.querySelector(".RWP-Calendar-FeedLayout") || document.body;

    const observer = new MutationObserver((mutations) => {
      const relevant = mutations.some((mutation) => {
        for (const node of mutation.addedNodes) {
          if (!(node instanceof Element)) {
            continue;
          }

          if (
            node.id === PANEL_ID ||
            node.classList?.contains(GROUP_CLASS) ||
            node.querySelector?.(`.${GROUP_CLASS}, #${PANEL_ID}`)
          ) {
            continue;
          }

          if (
            node.matches?.(
              ".RWPCC-CalendarItems-CardControl, .RWP-Product-ReleaseInfoView-DateList, .RWPCC-Overlay-OverlayControl-kind-Product, .RWPCC-Overlay-OverlayControl-content"
            ) ||
            node.querySelector?.(
              ".RWPCC-CalendarItems-CardControl, .RWP-Product-ReleaseInfoView-DateList, .RWPCC-Overlay-OverlayControl-kind-Product"
            )
          ) {
            return true;
          }
        }

        return false;
      });

      if (relevant) {
        scheduleInjectAllButtons();
      }
    });

    observer.observe(feedRoot, {
      childList: true,
      subtree: true,
    });

    observer.observe(document.body, {
      childList: true,
      subtree: false,
    });
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "get-product-data") {
      sendResponse(ReleasesParser.extractProductData());
      return;
    }

    if (message?.type === "prefetch-release-events") {
      const product = ReleasesParser.extractProductData();
      buildEventsFromReleases(product, product.releases).then((events) => {
        sendResponse(
          events.map(({ item, schedule }) => ({
            key: releaseKey(item),
            url: ReleasesCalendar.buildGoogleCalendarUrl(
              product,
              item,
              schedule,
              t
            ),
          }))
        );
      });
      return true;
    }

    if (message?.type === "prefetch-episode-events") {
      const product = ReleasesParser.extractProductData();
      fetchSeasonEpisodes(product.title)
        .then((episodes) => buildEventsFromEpisodes(product, episodes))
        .then((events) => {
          sendResponse(
            events.map(({ item, schedule }) => ({
              url: ReleasesCalendar.buildGoogleCalendarUrl(
                product,
                item,
                schedule,
                t
              ),
            }))
          );
        });
      return true;
    }

    if (message?.type === "add-to-calendar") {
      resolveProductData({ product: ReleasesParser.extractProductData() })
        .then((product) => openCalendarForReleases(product, message.releases))
        .then(sendResponse);
      return true;
    }

    if (message?.type === "add-all-episodes") {
      resolveProductData({ product: ReleasesParser.extractProductData() })
        .then((product) => openCalendarForAllEpisodes(product))
        .then(sendResponse);
      return true;
    }

    return false;
  });

  initScrollFix();
  initInjectionObserver();
  scheduleInjectAllButtons();
})();
