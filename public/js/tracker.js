document.addEventListener("DOMContentLoaded", () => {
  // The adoption tracker requires a signed-in user.
  if (!PawMatch.requireLogin()) return;
  const el = document.querySelector("#applications"),
    e = PawMatch.escapeHTML,
    statuses = ["Interested", "Applied", "Interview Scheduled", "Adopted"];
  async function load() {
    try {
      const rows = await PawMatch.api("/api/applications");
      if (!rows.length)
        return PawMatch.empty(
          el,
          "No applications yet",
          "Open a pet detail page and select Track adoption."
        );
      el.innerHTML = rows
        .map(
          (p) =>
            '<form class="panel tracker-form" data-id="' +
            e(p.id) +
            '"><h2>' +
            e(p.pet_name) +
            "</h2>" +
            (PawMatch.safeUrl(p.listing_url)
              ? '<a href="' +
                e(PawMatch.safeUrl(p.listing_url)) +
                '">Original listing</a>'
              : "") +
            '<label>Status<select name="status">' +
            statuses
              .map(
                (s) =>
                  "<option" +
                  (s === p.status ? " selected" : "") +
                  ">" +
                  s +
                  "</option>"
              )
              .join("") +
            '</select></label><label>Notes<textarea name="notes">' +
            e(p.notes) +
            "</textarea></label>" +
            ["application_date", "interview_date", "adopted_date"]
              .map(
                (k) =>
                  "<label>" +
                  k.replace("_", " ") +
                  '<input type="date" name="' +
                  k +
                  '" value="' +
                  e(p[k] || "") +
                  '"></label>'
              )
              .join("") +
            '<div class="card-actions"><button class="btn btn-primary">Save changes</button><button type="button" class="btn btn-outline" data-delete>Remove</button></div></form>'
        )
        .join("");
    } catch (err) {
      PawMatch.empty(el, "Unable to load tracker", err.message);
    }
  }
  // Save updates to a tracked pet's progress and notes.
  el.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.target,
      data = Object.fromEntries(new FormData(f));
    for (const k of ["application_date", "interview_date", "adopted_date"])
      data[k] = data[k] || null;
    try {
      await PawMatch.api(
        "/api/applications/" + encodeURIComponent(f.dataset.id),
        { method: "PATCH", body: JSON.stringify(data) }
      );
      PawMatch.notify("Changes saved");
    } catch (err) {
      PawMatch.notify("Error", err.message, "error");
    }
  });
  // Remove a tracked pet after the user confirms.
  el.addEventListener("click", async (ev) => {
    if (
      !ev.target.closest("[data-delete]") ||
      !confirm("Remove this application?")
    )
      return;
    try {
      await PawMatch.api(
        "/api/applications/" +
          encodeURIComponent(ev.target.closest("form").dataset.id),
        { method: "DELETE" }
      );
      load();
    } catch (err) {
      PawMatch.notify("Error", err.message, "error");
    }
  });
  load();
});
