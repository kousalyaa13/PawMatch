const express = require("express");
const { createClient } = require("@supabase/supabase-js");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// Set up JSON parsing and serve the frontend files.
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Serve the home page and redirect old page URLs to the html folder.
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "html", "index.html"));
});

const oldPagePaths = {
  "/index.html": "/",
  "/about.html": "/html/about.html",
  "/favorites.html": "/html/favorites.html",
  "/login.html": "/html/login.html",
  "/nokill.html": "/html/nokill.html",
  "/pet-details.html": "/html/pet-details.html",
  "/shelters.html": "/html/shelters.html",
  "/tracker.html": "/html/tracker.html",
};

Object.entries(oldPagePaths).forEach(([oldPath, newPath]) => {
  app.get(oldPath, (req, res) => {
    const queryIndex = req.originalUrl.indexOf("?");
    const query = queryIndex === -1 ? "" : req.originalUrl.slice(queryIndex);
    res.redirect(301, newPath + query);
  });
});

// Read API credentials and service URLs from the environment.
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const nokillKey = process.env.NOKILL_API_KEY;
const nokillUrl = process.env.NOKILL_API_BASE_URL;

// Create the Supabase client used by the API routes.
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

// ====================
// SERVER HEALTH
// ====================

app.get("/api/health", (req, res) => {
  res.json({
    status: "PawMatch server is running",
    supabaseConfigured: Boolean(supabaseUrl && supabaseKey),
    nokillConfigured: Boolean(nokillKey && nokillUrl),
  });
});

// ====================
// PET SEARCH
// ====================

app.get("/api/pets", async (req, res) => {
  try {
    const params = new URLSearchParams();

    const allowedParams = ["zip", "radius", "species", "size", "limit", "page"];

    allowedParams.forEach((param) => {
      if (typeof req.query[param] === "string") {
        params.set(param, req.query[param]);
      }
    });

    if (!params.has("limit")) {
      params.set("limit", "20");
    }

    const response = await fetch(`${nokillUrl}/pets?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${nokillKey}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return res.status(502).json({
        error: "Unable to retrieve pets",
        providerStatus: response.status,
      });
    }

    const data = await response.json();

    res.json(data);
  } catch (error) {
    console.error("Pet search failed:", error.message);
    res.status(500).json({
      error: "Unable to connect to pet adoption API",
    });
  }
});

// Load one pet's full details and search for nearby shelters.
app.get("/api/pets/:id", async (req, res) => {
  if (!/^\d+$/.test(req.params.id))
    return res.status(400).json({ error: "Invalid pet ID" });
  try {
    const response = await fetch(nokillUrl + "/pets/" + req.params.id, {
      headers: {
        Authorization: "Bearer " + nokillKey,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok)
      return res
        .status(response.status === 404 ? 404 : 502)
        .json({ error: "Pet listing unavailable" });
    res.json(await response.json());
  } catch (error) {
    res.status(502).json({ error: "Unable to load pet" });
  }
});
app.get("/api/shelters", async (req, res) => {
  try {
    const params = new URLSearchParams({ limit: "20" });
    for (const key of ["zip", "radius"])
      if (typeof req.query[key] === "string") params.set(key, req.query[key]);
    const response = await fetch(nokillUrl + "/shelters?" + params, {
      headers: {
        Authorization: "Bearer " + nokillKey,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok)
      return res.status(502).json({ error: "Shelter search unavailable" });
    res.json(await response.json());
  } catch (error) {
    res.status(502).json({ error: "Unable to load shelters" });
  }
});

// ====================
// AUTHENTICATION
// ====================

app.post("/api/auth/signup", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      error: "Email and password are required",
    });
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });

  if (error) {
    return res.status(400).json({
      error: error.message,
    });
  }

  res.json(data);
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;

  const authClient = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data, error } = await authClient.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return res.status(401).json({
      error: error.message,
    });
  }

  res.json(data);
});

// Verify the user's token and create a user-specific database client.
async function requireAuth(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "Please log in first",
    });
  }

  const token = authorization.slice(7);

  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return res.status(401).json({
      error: "Invalid or expired session",
    });
  }

  req.user = data.user;

  req.db = createClient(supabaseUrl, supabaseKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  next();
}

// ====================
// FAVORITES
// ====================

app.get("/api/favorites", requireAuth, async (req, res) => {
  const { data, error } = await req.db
    .from("favorites")
    .select("*")
    .eq("user_id", req.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return res.status(500).json({
      error: error.message,
    });
  }

  res.json(data);
});

app.post("/api/favorites", requireAuth, async (req, res) => {
  const pet = req.body;

  if (!pet.pet_id) {
    return res.status(400).json({
      error: "Pet ID is required",
    });
  }

  const { data, error } = await req.db
    .from("favorites")
    .insert({
      user_id: req.user.id,
      pet_id: String(pet.pet_id),
      pet_name: pet.pet_name || "Unnamed Pet",
      breed: pet.breed,
      species: pet.species,
      size: pet.size,
      image_url: pet.image_url,
      location: pet.location,
      listing_url: pet.listing_url,
      notes: pet.notes,
    })
    .select()
    .single();

  if (error) {
    return res.status(400).json({
      error: error.message,
    });
  }

  res.status(201).json(data);
});

app.delete("/api/favorites/:id", requireAuth, async (req, res) => {
  const { error } = await req.db
    .from("favorites")
    .delete()
    .eq("id", req.params.id)
    .eq("user_id", req.user.id);

  if (error) {
    return res.status(400).json({
      error: error.message,
    });
  }

  res.json({ message: "Favorite removed" });
});

// ====================
// ADOPTION TRACKER
// ====================

app.get("/api/applications", requireAuth, async (req, res) => {
  const { data, error } = await req.db
    .from("applications")
    .select("*")
    .eq("user_id", req.user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    return res.status(500).json({
      error: error.message,
    });
  }

  res.json(data);
});

app.post("/api/applications", requireAuth, async (req, res) => {
  const pet = req.body;

  if (!pet.pet_id) {
    return res.status(400).json({
      error: "Pet ID is required",
    });
  }

  const { data, error } = await req.db
    .from("applications")
    .insert({
      user_id: req.user.id,
      pet_id: String(pet.pet_id),
      pet_name: pet.pet_name || "Unnamed Pet",
      image_url: pet.image_url,
      listing_url: pet.listing_url,
      status: "Interested",
      notes: pet.notes,
    })
    .select()
    .single();

  if (error) {
    return res.status(400).json({
      error: error.message,
    });
  }

  res.status(201).json(data);
});

app.patch("/api/applications/:id", requireAuth, async (req, res) => {
  const allowedFields = [
    "status",
    "notes",
    "application_date",
    "interview_date",
    "adopted_date",
  ];

  const updates = {};

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  updates.updated_at = new Date().toISOString();

  const { data, error } = await req.db
    .from("applications")
    .update(updates)
    .eq("id", req.params.id)
    .eq("user_id", req.user.id)
    .select()
    .single();

  if (error) {
    return res.status(400).json({
      error: error.message,
    });
  }

  res.json(data);
});

app.delete("/api/applications/:id", requireAuth, async (req, res) => {
  const { error } = await req.db
    .from("applications")
    .delete()
    .eq("id", req.params.id)
    .eq("user_id", req.user.id);

  if (error) {
    return res.status(400).json({
      error: error.message,
    });
  }

  res.json({ message: "Application removed" });
});

// ====================
// START SERVER
// ====================

if (require.main === module) {
  app.listen(port, () => {
    console.log(`PawMatch running at http://localhost:${port}`);
  });
}

module.exports = app;
