const PawMatch = (() => {
  const key = "pawmatch_session";

  // Escape text before adding it to generated HTML.
  const escapeHTML = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[c])
    );
  function safeUrl(value) {
    try {
      const url = new URL(value);
      return ["http:", "https:"].includes(url.protocol) ? url.href : "";
    } catch {
      return "";
    }
  }
  function session() {
    try {
      return JSON.parse(sessionStorage.getItem(key));
    } catch {
      return null;
    }
  }
  function saveSession(value) {
    sessionStorage.setItem(key, JSON.stringify(value));
  }
  // Clear the saved login and send the user to the login page.
  function logout() {
    sessionStorage.removeItem(key);
    location.href = "/html/login.html";
  }
  async function api(endpoint, options = {}) {
    const headers = { Accept: "application/json", ...options.headers };
    if (options.body) headers["Content-Type"] = "application/json";
    if (session()?.access_token)
      headers.Authorization = "Bearer " + session().access_token;
    const response = await fetch(endpoint, { ...options, headers });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed");
    return data;
  }
  // Show a message using SweetAlert when available.
  function notify(title, message = "", icon = "success") {
    if (window.Swal)
      return Swal.fire({
        title,
        text: message,
        icon,
        confirmButtonColor: "#355c80",
      });
    alert(title + "\n" + message);
  }
  function requireLogin() {
    if (session()?.access_token) return true;
    location.href = "/html/login.html";
    return false;
  }

  // Normalize pet photos and fields for use across the app.
  function photoUrls(pet) {
    return [
      ...new Set(
        (Array.isArray(pet.photos) ? pet.photos : [])
          .map((p) =>
            safeUrl(
              typeof p === "string"
                ? p
                : p?.url || p?.full || p?.large || p?.original || p?.src
            )
          )
          .filter(Boolean)
      ),
    ];
  }
  function normalizePet(pet) {
    return {
      pet_id: String(pet.id),
      pet_name: pet.name || "Unnamed pet",
      breed: pet.breed || "Unknown breed",
      species: pet.species,
      size: pet.size,
      image_url: photoUrls(pet)[0] || null,
      location: [pet.city, pet.state].filter(Boolean).join(", "),
      listing_url: safeUrl(pet.url) || null,
    };
  }
  function cachePet(pet) {
    try {
      sessionStorage.setItem("pawmatch_pet_" + pet.id, JSON.stringify(pet));
    } catch {}
  }
  function getPet(id) {
    try {
      return JSON.parse(sessionStorage.getItem("pawmatch_pet_" + id));
    } catch {
      return null;
    }
  }
  async function saveFavorite(pet) {
    if (!requireLogin()) return;
    try {
      const item = normalizePet(pet);
      const favorites = await api("/api/favorites");
      if (favorites.some((f) => String(f.pet_id) === item.pet_id))
        return notify("Already saved", "", "info");
      await api("/api/favorites", {
        method: "POST",
        body: JSON.stringify(item),
      });
      notify("Pet saved", "Added to your favorites.");
    } catch (error) {
      notify("Could not save pet", error.message, "error");
    }
  }
  async function trackPet(pet) {
    if (!requireLogin()) return;
    try {
      await api("/api/applications", {
        method: "POST",
        body: JSON.stringify(normalizePet(pet)),
      });
      notify("Pet added to tracker");
    } catch (error) {
      notify("Could not track pet", error.message, "error");
    }
  }
  // Create the shared pet card used in search results.
  function petCard(pet) {
    const p = normalizePet(pet);
    cachePet(pet);
    return `<article class="pet-card"><div class="pet-image">${
      p.image_url
        ? '<img loading="lazy" src="' +
          escapeHTML(p.image_url) +
          '" alt="' +
          escapeHTML(p.pet_name) +
          '">'
        : '<div class="image-placeholder">No photo available</div>'
    }</div><div class="pet-content"><h3>${escapeHTML(
      p.pet_name
    )}</h3><p>${escapeHTML(p.breed)}</p><p class="muted">${escapeHTML(
      p.location || "Location unavailable"
    )}</p><p>${escapeHTML(
      [pet.species, pet.sex, pet.size].filter(Boolean).join(" · ")
    )}</p><div class="card-actions"><a class="btn btn-primary" href="/html/pet-details.html?id=${encodeURIComponent(
      pet.id
    )}">View details</a><button class="btn btn-outline" data-favorite="${escapeHTML(
      pet.id
    )}">Save</button></div></div></article>`;
  }
  function loading(el) {
    el.innerHTML = '<p class="loading">Loading pets...</p>';
  }
  function empty(el, title, message) {
    el.innerHTML =
      '<div class="empty-state"><h3>' +
      escapeHTML(title) +
      "</h3><p>" +
      escapeHTML(message) +
      "</p></div>";
  }

  // Fill the shared site header and footer on each page.
  document.addEventListener("DOMContentLoaded", () => {
    const header = document.getElementById("site-header"),
      footer = document.getElementById("site-footer");
    const links = [
      ["/", "Find Pets"],
      ["/html/favorites.html", "Favorites"],
      ["/html/tracker.html", "Adoption Tracker"],
      ["/html/shelters.html", "Shelters"],
      ["/html/about.html", "About Us"],
      ["/html/nokill.html", "About nØkill"],
    ];
    if (header) {
      header.className = "site-header";
      header.innerHTML =
        '<div class="container navbar"><a class="logo" href="/">PawMatch</a><nav class="nav-links" aria-label="Main navigation">' +
        links
          .map(
            ([url, label]) =>
              '<a href="' +
              url +
              '" class="' +
              (location.pathname === url ? "active" : "") +
              '">' +
              label +
              "</a>"
          )
          .join("") +
        (session()?.access_token
          ? '<button id="logout" class="btn btn-outline">Log out</button>'
          : '<a href="/html/login.html">Log in</a>') +
        "</nav></div>";
      document.getElementById("logout")?.addEventListener("click", logout);
    }
    if (footer) {
      footer.className = "site-footer";
      footer.innerHTML =
        '<div class="container">PawMatch | INST377 Project<br>Created by Kousalya Potti and Isabelle Thomas<br>Pet data from <a href="https://www.nokillnetwork.org/">nØkill Network</a>.</div>';
    }
  });

  // Handle save buttons added to pet cards.
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-favorite]");
    if (button) {
      const pet = getPet(button.dataset.favorite);
      if (pet) saveFavorite(pet);
    }
  });

  // Replace broken pet images with a placeholder.
  document.addEventListener(
    "error",
    (event) => {
      if (
        event.target.tagName === "IMG" &&
        event.target.closest(".pet-image")
      ) {
        const div = document.createElement("div");
        div.className = "image-placeholder";
        div.textContent = "No photo available";
        event.target.replaceWith(div);
      }
    },
    true
  );
  return {
    api,
    session,
    saveSession,
    logout,
    notify,
    requireLogin,
    escapeHTML,
    safeUrl,
    photoUrls,
    normalizePet,
    cachePet,
    getPet,
    saveFavorite,
    trackPet,
    petCard,
    loading,
    empty,
  };
})();
