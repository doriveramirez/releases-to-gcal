(function initReleasesCalendar(global) {
  const DEFAULT_SETTINGS = {
    defaultDurationMinutes: 90,
  };

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function formatLocalDate(date) {
    return [
      date.getFullYear(),
      pad(date.getMonth() + 1),
      pad(date.getDate()),
    ].join("");
  }

  function formatLocalDateTime(date) {
    return (
      formatLocalDate(date) +
      "T" +
      [pad(date.getHours()), pad(date.getMinutes()), pad(date.getSeconds())].join(
        ""
      )
    );
  }

  function addMinutes(date, minutes) {
    return new Date(date.getTime() + minutes * 60 * 1000);
  }

  function buildEventTitle(productTitle, suffix) {
    return `${productTitle}${suffix ? ` (${suffix})` : ""}`;
  }

  function formatTimeSource(schedule, t) {
    if (!schedule?.source) {
      return "";
    }

    if (schedule.source === "tvmaze" || schedule.source === "tvmaze-schedule") {
      return t("timeSourceTvmaze");
    }

    if (schedule.source === "estimated-platform" && schedule.platform) {
      return t("timeSourcePlatform", { platform: schedule.platform });
    }

    return t("timeSourceEstimated");
  }

  function buildEventDetails(product, item, schedule, t) {
    const lines = [`Fuente: ${product.url}`];

    if (item.type) {
      lines.push(`Formato: ${item.type}`);
    }

    if (item.dateText) {
      lines.push(`Fecha en releases.com: ${item.dateText}`);
    }

    if (item.episodeLabel) {
      lines.push(item.episodeLabel);
    }

    if (schedule?.start) {
      lines.push(
        `Inicio: ${schedule.start.toLocaleString(undefined, {
          dateStyle: "medium",
          timeStyle: "short",
        })}`
      );
    }

    const sourceLine = formatTimeSource(schedule, t);
    if (sourceLine) {
      lines.push(sourceLine);
    }

    if (item.parsedDate?.approximate) {
      lines.push(
        item.parsedDate.precision === "year"
          ? "Nota: fecha aproximada (solo año en releases.com)."
          : "Nota: fecha estimada en releases.com."
      );
    }

    return lines.join("\n");
  }

  function buildGoogleCalendarUrl(product, item, schedule, t) {
    const start = schedule.start;
    const end = addMinutes(start, schedule.durationMinutes || DEFAULT_SETTINGS.defaultDurationMinutes);
    const suffix = item.episodeLabel || item.type || "";
    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: buildEventTitle(product.title, suffix),
      dates: `${formatLocalDateTime(start)}/${formatLocalDateTime(end)}`,
      details: buildEventDetails(product, item, schedule, t),
      location: item.url || product.url,
    });

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  function escapeIcsText(value) {
    return String(value)
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");
  }

  function formatIcsUtc(date) {
    return date
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");
  }

  function buildIcsEvent(product, item, schedule, t, index = 0) {
    const start = schedule.start;
    const end = addMinutes(start, schedule.durationMinutes || DEFAULT_SETTINGS.defaultDurationMinutes);
    const uid = `releases-${Date.now()}-${index}@releases-to-gcal`;
    const now = formatIcsUtc(new Date());
    const suffix = item.episodeLabel || item.type || "";
    const summary = escapeIcsText(buildEventTitle(product.title, suffix));
    const description = escapeIcsText(buildEventDetails(product, item, schedule, t));

    return [
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${now}`,
      `DTSTART:${formatLocalDateTime(start)}`,
      `DTEND:${formatLocalDateTime(end)}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${description}`,
      `LOCATION:${escapeIcsText(item.url || product.url)}`,
      "END:VEVENT",
    ].join("\r\n");
  }

  function buildIcsFile(product, events, t) {
    const body = events
      .map(({ item, schedule }, index) =>
        buildIcsEvent(product, item, schedule, t, index)
      )
      .join("\r\n");

    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Releases.com to Google Calendar//ES",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      body,
      "END:VCALENDAR",
    ].join("\r\n");
  }

  function downloadIcsFile(product, events, t) {
    const content = buildIcsFile(product, events, t);
    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const safeName = product.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40);

    anchor.href = url;
    anchor.download = `${safeName || "releases"}.ics`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function openCalendarTabs(urls) {
    urls.forEach((url) => {
      window.open(url, "_blank", "noopener,noreferrer");
    });
  }

  function openCalendarEvents(product, events, t) {
    if (!events.length) {
      return { ok: false, error: t("noSelection") };
    }

    const urls = events.map(({ item, schedule }) =>
      buildGoogleCalendarUrl(product, item, schedule, t)
    );

    openCalendarTabs(urls);

    return {
      ok: true,
      mode: urls.length === 1 ? "single" : "multiple",
      count: urls.length,
    };
  }

  global.ReleasesCalendar = {
    DEFAULT_SETTINGS,
    buildGoogleCalendarUrl,
    buildIcsFile,
    openCalendarTabs,
    openCalendarEvents,
    buildEventDetails,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
