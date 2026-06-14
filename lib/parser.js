(function initReleasesParser(global) {
  const MONTHS = {
    jan: 0,
    feb: 1,
    mar: 2,
    apr: 3,
    may: 4,
    jun: 5,
    jul: 6,
    aug: 7,
    sep: 8,
    oct: 9,
    nov: 10,
    dec: 11,
  };

  function normalizeWhitespace(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function parseDateString(rawDate) {
    const value = normalizeWhitespace(rawDate);
    if (!value) {
      return null;
    }

    const exactMatch = value.match(
      /^([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})(?:\s*\*)?$/
    );
    if (exactMatch) {
      const monthKey = exactMatch[1].slice(0, 3).toLowerCase();
      const month = MONTHS[monthKey];
      if (month === undefined) {
        return null;
      }

      const day = Number.parseInt(exactMatch[2], 10);
      const year = Number.parseInt(exactMatch[3], 10);
      const date = new Date(year, month, day);

      if (
        date.getFullYear() !== year ||
        date.getMonth() !== month ||
        date.getDate() !== day
      ) {
        return null;
      }

      return {
        year,
        month: month + 1,
        day,
        approximate: /\*/.test(value),
        precision: "day",
      };
    }

    const yearMatch = value.match(/^(\d{4})(?:\s*\*)?$/);
    if (yearMatch) {
      const year = Number.parseInt(yearMatch[1], 10);
      return {
        year,
        month: 1,
        day: 1,
        approximate: true,
        precision: "year",
      };
    }

    return null;
  }

  function extractReleaseItemsFromRoot(root) {
    const items = [];
    const seen = new Set();

    root
      .querySelectorAll(".RWP-Product-ReleaseInfoView-DateListItem")
      .forEach((element) => {
        const type = normalizeWhitespace(
          element.querySelector(".RWP-Product-ReleaseInfoView-Item")?.textContent
        );
        const dateText = normalizeWhitespace(
          element.querySelector(".RWP-Product-ReleaseInfoView-ItemReleaseDate")
            ?.textContent
        );

        if (!type || !dateText) {
          return;
        }

        const parsedDate = parseDateString(dateText);
        if (!parsedDate) {
          return;
        }

        const key = `${type}|${parsedDate.year}-${parsedDate.month}-${parsedDate.day}|${parsedDate.precision}`;
        if (seen.has(key)) {
          return;
        }
        seen.add(key);

        items.push({
          type,
          dateText,
          parsedDate,
        });
      });

    return items;
  }

  function getProductTitleFromRoot(root) {
    const heading = root.querySelector("h1");
    if (heading?.textContent) {
      return normalizeWhitespace(heading.textContent);
    }
    return "";
  }

  function detectProductType(root) {
    const typeText = normalizeWhitespace(
      root.querySelector(".RWP-Product-ProductInfoView-Type")?.textContent ||
        root.querySelector('[class*="ProductInfoView-Type"]')?.textContent ||
        ""
    );
    return typeText;
  }

  function isTvSeriesProduct(title, root) {
    const productType = detectProductType(root);
    if (/tv/i.test(productType)) {
      return true;
    }

    if (/season\s+\d+/i.test(title)) {
      return true;
    }

    return Boolean(root.querySelector(".icon-tvseries"));
  }

  function slugFromHref(href) {
    try {
      const url = new URL(href, "https://www.releases.com");
      const match = url.pathname.match(/\/p\/([^/]+)/);
      return match ? match[1] : null;
    } catch (_error) {
      return null;
    }
  }

  function buildProductUrl(slug) {
    return `https://www.releases.com/p/${slug}`;
  }

  function extractProductDataFromRoot(root, url, fallbackTitle) {
    const title = getProductTitleFromRoot(root) || normalizeWhitespace(fallbackTitle);
    const releases = extractReleaseItemsFromRoot(root);

    return {
      title,
      url: url || window.location.href,
      releases,
      isTvSeries: isTvSeriesProduct(title, root),
      productType: detectProductType(root),
    };
  }

  function extractProductData() {
    return extractProductDataFromRoot(
      document,
      window.location.href,
      document.title.replace(/\s*Release Dates\s*$/i, "")
    );
  }

  function parseProductHtml(html, url, fallbackTitle) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    return extractProductDataFromRoot(doc, url, fallbackTitle);
  }

  function extractCardProductData(card) {
    const nameEl = card.querySelector(".RWPCC-CalendarItems-CardControl-Name");
    const linkEl =
      card.querySelector('a[href*="/p/"]') ||
      card.querySelector("a[data-navurl*='ProductSlug']");
    const title = normalizeWhitespace(nameEl?.textContent);
    const href = linkEl?.getAttribute("href") || "";
    const slug =
      slugFromHref(href) ||
      linkEl?.getAttribute("data-navurl")?.match(/ProductSlug=([^&]+)/)?.[1];
    const isTvSeries = Boolean(
      card.querySelector(".icon-tvseries") || /season\s+\d+/i.test(title)
    );

    return {
      title,
      slug,
      url: slug ? buildProductUrl(slug) : href,
      isTvSeries,
      partialUrl: slug
        ? `/partial/Releases.Www.PL.Product.Index?ProductSlug=${slug}&RegionId=us`
        : null,
    };
  }

  async function fetchProductDataFromPartial(partialUrl, title, fullUrl) {
    const response = await fetch(partialUrl, { credentials: "include" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const html = await response.text();
    return parseProductHtml(html, fullUrl, title);
  }

  global.ReleasesParser = {
    extractProductData,
    extractProductDataFromRoot,
    parseProductHtml,
    parseDateString,
    extractCardProductData,
    fetchProductDataFromPartial,
    slugFromHref,
    buildProductUrl,
    isTvSeriesProduct,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
