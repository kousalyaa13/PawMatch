document.addEventListener("DOMContentLoaded", () => {
  // Get the shelter search form and results area.
  const form = document.querySelector("#shelter-search"),
    el = document.querySelector("#shelter-results"),
    e = PawMatch.escapeHTML;
  async function load() {
    PawMatch.loading(el);
    try {
      const data = await PawMatch.api(
        "/api/shelters?" + new URLSearchParams(new FormData(form))
      );
      const rows = Array.isArray(data) ? data : data.shelters;
      if (!Array.isArray(rows)) throw Error("Unexpected shelter data format");
      if (!rows.length)
        return PawMatch.empty(el, "No shelters found", "Try a wider distance.");
      el.innerHTML = rows
        .map(
          (s) =>
            '<article class="panel"><h3>' +
            e(s.name || "Shelter") +
            "</h3><p>" +
            e([s.city, s.state].filter(Boolean).join(", ")) +
            "</p>" +
            (PawMatch.safeUrl(s.url)
              ? '<a href="' +
                e(PawMatch.safeUrl(s.url)) +
                '">View shelter listing</a>'
              : "") +
            "</article>"
        )
        .join("");
    } catch (err) {
      PawMatch.empty(el, "Unable to load shelters", err.message);
    }
  }
  // Search again when the user changes the search options.
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    load();
  });
  load();
});
