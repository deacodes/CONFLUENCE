(function () {
  const ENDPOINT = "https://opensheet.elk.sh/1pnUhhoZ2qAISQ5egGvOT-rqs8dB9hY6HVgwBEAuIjVY/1";

  const cleanKey = (value) => String(value ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const firstValue = (row, aliases) => {
    const values = new Map(Object.entries(row || {}).map(([key, value]) => [cleanKey(key), value]));
    for (const alias of aliases) {
      const value = values.get(cleanKey(alias));
      if (value !== undefined && String(value).trim() !== "") return String(value).trim();
    }
    return "";
  };

  function parseDate(value) {
    if (!value) return null;
    const text = String(value).trim();
    let match = text.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/);
    if (match) return new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
    match = text.match(/^(\d{4})[/.\-](\d{1,2})[/.\-](\d{1,2})$/);
    if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    const date = new Date(text);
    return Number.isNaN(date.getTime()) ? null : new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function formatDate(value) {
    const date = parseDate(value);
    return date ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" }).format(date) : (value || "Not provided");
  }

  function imageUrl(value) {
    if (!value) return "";
    try {
      const url = new URL(value);
      if (/drive\.google\.com$/i.test(url.hostname)) {
        const id = url.pathname.match(/\/file\/d\/([^/]+)/)?.[1] || url.searchParams.get("id");
        if (id) return `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w500`;
      }
      return url.href;
    } catch (_) {
      return value;
    }
  }

  function normalize(row, index) {
    const name = firstValue(row, ["Name of competition", "Competition Name", "Name", "Competition"]);
    const key = firstValue(row, ["S, No.", "S No", "Serial No", "ID"]) || name || `competition-${index + 1}`;
    const startDate = firstValue(row, ["Start Date", "Start date"]);
    const endDate = firstValue(row, ["End Date", "End date"]);
    const deadline = firstValue(row, ["Registration deadline", "Registration Deadline", "Application deadline"]);
    const type = firstValue(row, ["Competition type", "Competition Type", "Type"]);
    const format = firstValue(row, ["Debate format", "Debate Format", "Format"]);
    const place = `${firstValue(row, ["Location"])} ${firstValue(row, ["Venue"])}`;
    const mode = /online/i.test(place) ? "Online" : place.trim() ? "In person" : "";
    return {
      id: key,
      name,
      organiser: firstValue(row, ["Organiser", "Organizer"]),
      logo: imageUrl(firstValue(row, ["Logo", "Competition Logo", "Competition logo URL", "Competition logo link", "Logo URL", "Logo link", "Logo / poster", "Event logo", "Competition image", "Poster", "Poster URL", "Image", "Image URL"])),
      startDate,
      endDate,
      deadline,
      location: firstValue(row, ["Location"]),
      venue: firstValue(row, ["Venue"]),
      type,
      format,
      eligibility: firstValue(row, ["Eligibility"]),
      age: firstValue(row, ["Grade/Age requirements", "Grade Age requirements", "Age requirements", "Grade requirements"]),
      participation: firstValue(row, ["Participation type", "Participation Type"]),
      teamSize: firstValue(row, ["Team size", "Team Size"]),
      categories: firstValue(row, ["Categories", "Category"]),
      applicationLink: firstValue(row, ["Application link", "Application Link", "Registration link"]),
      fee: firstValue(row, ["Fee", "Registration fee", "Registration Fee"]),
      paymentDeadline: firstValue(row, ["Payment deadline", "Payment Deadline"]),
      selection: firstValue(row, ["Selection process", "Selection Process"]),
      officialWebsite: firstValue(row, ["Official website", "Official Website", "Website"]),
      description: firstValue(row, ["Description", "Competition description", "About"]),
      mode,
      raw: row
    };
  }

  async function load() {
    const response = await fetch(ENDPOINT, { cache: "no-store" });
    if (!response.ok) throw new Error(`Competition data request failed (${response.status})`);
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error("The competition endpoint did not return a row list.");
    return rows.map(normalize).filter((item) => item.name);
  }

  function daysUntil(value) {
    const deadline = parseDate(value);
    if (!deadline) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((deadline - today) / 86400000);
  }

  function countdown(target, now = new Date()) {
    const remaining = Math.max(0, target.getTime() - now.getTime());
    const days = Math.floor(remaining / 86400000);
    if (days > 0) return `${days} ${days === 1 ? "day" : "days"}`;
    const hours = Math.ceil(remaining / 3600000);
    if (hours > 0) return `${hours} ${hours === 1 ? "hour" : "hours"}`;
    return "less than an hour";
  }

  function dateAt(value, endOfDay = false) {
    const date = parseDate(value);
    if (!date) return null;
    if (endOfDay) date.setHours(23, 59, 59, 999);
    return date;
  }

  function status(item, now = new Date()) {
    const deadline = dateAt(item.deadline, true);
    const start = dateAt(item.startDate);
    const end = dateAt(item.endDate, true);
    if (end && end < now) return { label: "Competition ended", compactLabel: "ENDED", tone: "ended", icon: "ph-flag-checkered", count: "" };
    if (start && start <= now) return { label: "Competition underway", compactLabel: "UNDERWAY", tone: "underway", icon: "ph-microphone-stage", count: end ? `Ends in ${countdown(end, now)}` : "" };
    if (!deadline) return { label: "Deadline not listed", compactLabel: "DEADLINE N/A", tone: "unknown", icon: "ph-calendar-dots", count: start ? `Competition in ${countdown(start, now)}` : "" };
    if (deadline <= now) return { label: "Registration closed", compactLabel: "CLOSED", tone: "closed", icon: "ph-calendar-x", count: start ? `Competition in ${countdown(start, now)}` : "Competition date not listed" };
    const remaining = deadline.getTime() - now.getTime();
    const days = Math.ceil(remaining / 86400000);
    const label = days > 7 ? "Applications open" : remaining < 86400000 ? "Less than a day left to apply" : days === 1 ? "1 day left to apply" : `${days} days left to apply`;
    return { label, compactLabel: days > 7 ? "OPEN" : days <= 2 ? "APPLY NOW" : "APPLY SOON", tone: days > 7 ? "open" : days <= 2 ? "urgent" : "soon", icon: "ph-hourglass-low", count: `Closes in ${countdown(deadline, now)}` };
  }

  function deadlineLabel(item) {
    return status(item).label;
  }

  function refreshCountdowns(root = document) {
    root.querySelectorAll("[data-competition-status]").forEach((element) => {
      const item = { deadline: element.dataset.deadline, startDate: element.dataset.startDate, endDate: element.dataset.endDate };
      const current = status(item);
      element.className = `priority status-pill ${current.tone}`;
      let icon = element.querySelector(".status-icon");
      let label = element.querySelector(".status-label");
      let counter = element.querySelector(".status-count");
      if (!icon) {
        element.innerHTML = `<i class="ph status-icon" aria-hidden="true"></i><span class="status-label"></span><span class="status-separator" aria-hidden="true">∗</span><span class="status-count"></span>`;
        icon = element.querySelector(".status-icon");
        label = element.querySelector(".status-label");
        counter = element.querySelector(".status-count");
      }
      icon.className = `ph status-icon ${current.icon}`;
      label.textContent = current.compactLabel;
      const compactCount = current.count.replace(/^(Closes in|Competition in|Ends in)\s+/i, "");
      counter.textContent = compactCount;
      counter.hidden = !compactCount;
      const separator = element.querySelector(".status-separator");
      separator.hidden = !compactCount;
    });
    const currentItem = root.querySelector("[data-competition-status]");
    if (currentItem) {
      const item = { deadline: currentItem.dataset.deadline, startDate: currentItem.dataset.startDate, endDate: currentItem.dataset.endDate };
      const fullLabel = status(item).label;
      root.querySelectorAll("[data-status-label-copy]").forEach((element) => { element.textContent = fullLabel; });
    }
  }

  function link(item) {
    return `competition.html?id=${encodeURIComponent(item.id)}`;
  }

  window.ConfluenceCompetitions = { load, parseDate, formatDate, daysUntil, deadlineLabel, status, refreshCountdowns, link };
})();
