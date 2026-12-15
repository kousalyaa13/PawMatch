document.addEventListener("DOMContentLoaded", () => {
  // Favorites are available only to signed-in users.
  if (!PawMatch.requireLogin()) return;
  const el = document.querySelector("#favorites"),
    e = PawMatch.escapeHTML;
  async function load() {
    try {
      const rows = await PawMatch.api("/api/favorites");
      if (!rows.length)
        return PawMatch.empty(
          el,
          "No favorites yet",
          "Browse pets to save a favorite."
        );
      el.innerHTML = rows
        .map(
          (p) =>
            '<article class="pet-card"><div class="pet-image">' +
            (PawMatch.safeUrl(p.image_url)
              ? '<img src="' +
                e(PawMatch.safeUrl(p.image_url)) +
                '" alt="' +
                e(p.pet_name) +
                '">'
              : '<div class="image-placeholder">No photo available</div>') +
            '</div><div class="pet-content"><h3>' +
            e(p.pet_name) +
            "</h3><p>" +
            e(p.breed) +
            "</p><p>" +
            e(p.location) +
            '</p><div class="card-actions"><a class="btn btn-primary" href="/html/pet-details.html?id=' +
            encodeURIComponent(p.pet_id) +
            '">Details</a>' +
            (PawMatch.safeUrl(p.listing_url)
              ? '<a href="' +
                e(PawMatch.safeUrl(p.listing_url)) +
                '">Original listing</a>'
              : "") +
            '<button class="btn btn-outline" data-remove="' +
            e(p.id) +
            '">Remove</button></div></div></article>'
        )
        .join("");
    } catch (err) {
      PawMatch.empty(el, "Unable to load favorites", err.message);
    }
  }
  // Remove a saved pet when its button is clicked.
  el.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-remove]");
    if (!b) return;
    try {
      await PawMatch.api(
        "/api/favorites/" + encodeURIComponent(b.dataset.remove),
        { method: "DELETE" }
      );
      load();
    } catch (err) {
      PawMatch.notify("Error", err.message, "error");
    }
  });
  load();
});
