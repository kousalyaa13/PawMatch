document.addEventListener("DOMContentLoaded", async () => {
  // Get the page container and pet ID from the URL.
  const el = document.querySelector("#detail");
  const id = new URLSearchParams(location.search).get("id");
  let pet = PawMatch.getPet(id);
  try {
    if (!id) throw Error("Pet ID is missing");
    PawMatch.loading(el);

    // The detail endpoint may contain more photos than search results.
    try {
      const data = await PawMatch.api("/api/pets/" + encodeURIComponent(id));
      const detail = data.pet || data;
      if (detail?.id) {
        const photos = [
          ...new Set([
            ...PawMatch.photoUrls(detail),
            ...PawMatch.photoUrls(pet || {}),
          ]),
        ];
        pet = { ...pet, ...detail, photos };
        PawMatch.cachePet(pet);
      }
    } catch (error) {
      if (!pet) throw error;
    }
    if (!pet?.id) throw Error("Pet not found");
    // Prepare pet data and build the photo gallery.
    const p = PawMatch.normalizePet(pet);
    const e = PawMatch.escapeHTML;
    const photos = PawMatch.photoUrls(pet);
    const image = (url, i) =>
      '<img src="' +
      e(url) +
      '" alt="' +
      e(p.pet_name) +
      " photo " +
      (i + 1) +
      '">';
    let gallery =
      '<div class="pet-image image-placeholder">No photo available</div>';
    if (photos.length === 1)
      gallery = '<div class="detail-photo">' + image(photos[0], 0) + "</div>";
    if (photos.length > 1)
      gallery =
        '<div class="swiper"><div class="swiper-wrapper">' +
        photos
          .map(
            (url, i) => '<div class="swiper-slide">' + image(url, i) + "</div>"
          )
          .join("") +
        '</div><div class="swiper-pagination"></div><div class="swiper-button-prev"></div><div class="swiper-button-next"></div></div>';
    el.innerHTML =
      '<div class="detail-grid"><div>' +
      gallery +
      '<p class="muted">' +
      photos.length +
      (photos.length === 1 ? " photo available" : " photos available") +
      '</p></div><section class="panel"><h2>' +
      e(p.pet_name) +
      "</h2><p>" +
      e([p.breed, pet.sex, p.size, pet.age].filter(Boolean).join(" · ")) +
      "</p><p>" +
      e(p.location) +
      '</p><p class="description">' +
      e(pet.description || "No description available.") +
      '</p><div class="card-actions">' +
      (p.listing_url
        ? '<a class="btn btn-primary" href="' +
          e(p.listing_url) +
          '" target="_blank" rel="noopener">Original listing</a>'
        : "") +
      '<button id="save" class="btn btn-outline">Save</button><button id="track" class="btn btn-outline">Track adoption</button></div></section></div>';
    
      // Enable the photo carousel when multiple photos are available.
      if (photos.length > 1 && window.Swiper) new Swiper(".swiper", {
        loop: true,
        speed: 600,
        autoplay: {
          delay: 3000,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        },
        navigation: {
          nextEl: ".swiper-button-next",
          prevEl: ".swiper-button-prev",
        },
        pagination: {
          el: ".swiper-pagination",
          clickable: true,
        },
      });

    // Connect the buttons to the shared favorite and tracking actions.
    document.querySelector("#save").onclick = () => PawMatch.saveFavorite(pet);
    document.querySelector("#track").onclick = () => PawMatch.trackPet(pet);
  } catch (error) {
    // Show a friendly message if the pet details could not be loaded.
    PawMatch.empty(el, "Pet unavailable", error.message);
  }
});
