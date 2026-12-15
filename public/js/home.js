document.addEventListener("DOMContentLoaded", () => {
  // Read the pet search controls and result containers.
  const form = document.getElementById("pet-search");
  const results = document.getElementById("pet-results");
  const count = document.getElementById("results-count");
  const button = form.querySelector("button");
  // Search for pets and display matching results.
  async function searchPets() {
    PawMatch.loading(results);
    count.textContent = "";
    button.disabled = true;
    try {
      const params = new URLSearchParams({
        zip: form.querySelector("#zip").value,
        radius: form.querySelector("#radius").value,
        limit: "20",
      });
      const species = form.querySelector("#species").value;
      const size = form.querySelector("#size").value;
      if (species) params.set("species", species);
      const data = await PawMatch.api("/api/pets?" + params);
      if (!Array.isArray(data.pets))
        throw new Error("Unexpected pet data format");
      let pets = data.pets.filter((p) => p.section === "adoption");
      if (size)
        pets = pets.filter((p) => String(p.size).toLowerCase() === size);
      count.textContent = "Showing " + pets.length + " adoptable pets";
      if (pets.length) results.innerHTML = pets.map(PawMatch.petCard).join("");
      else
        PawMatch.empty(results, "No matching pets", "Try a different search.");
    } catch (error) {
      PawMatch.empty(results, "Unable to load pets", error.message);
    } finally {
      button.disabled = false;
    }
  }
  // Run a new search when the form is submitted.
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    searchPets();
  });
  searchPets();
});
