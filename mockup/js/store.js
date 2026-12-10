/*
 * localStorageの読み書きヘルパー。
 * DBの代わりにブラウザのlocalStorageへ状態を保存する(docs/database.md のテーブルに相当)。
 */
const Store = (() => {
  const KEYS = {
    users: "cookshare_users",
    recipes: "cookshare_recipes",
    comments: "cookshare_comments",
    favorites: "cookshare_favorites",
    likes: "cookshare_likes",
    views: "cookshare_views",
    currentUser: "cookshare_current_user",
    seedVersion: "cookshare_seed_version"
  };

  function readJson(key, fallback) {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function initIfNeeded() {
    const storedVersion = localStorage.getItem(KEYS.seedVersion);
    if (!localStorage.getItem(KEYS.recipes) || storedVersion !== SEED_DATA.version) {
      writeJson(KEYS.users, SEED_DATA.users);
      writeJson(KEYS.recipes, SEED_DATA.recipes);
      writeJson(KEYS.comments, SEED_DATA.comments);
      writeJson(KEYS.favorites, SEED_DATA.favorites);
      writeJson(KEYS.likes, SEED_DATA.likes);
      writeJson(KEYS.views, SEED_DATA.views);
      localStorage.setItem(KEYS.seedVersion, SEED_DATA.version);
    }
  }

  function resetAll() {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
    initIfNeeded();
  }

  // --- users ---
  function getUsers() {
    return readJson(KEYS.users, []);
  }
  function getUser(userId) {
    return getUsers().find((u) => u.id === userId);
  }
  function getCurrentUserId() {
    return localStorage.getItem(KEYS.currentUser);
  }
  function setCurrentUserId(userId) {
    localStorage.setItem(KEYS.currentUser, userId);
  }
  function logout() {
    localStorage.removeItem(KEYS.currentUser);
  }

  // --- recipes ---
  function getRecipes() {
    return readJson(KEYS.recipes, []);
  }
  function getRecipe(id) {
    return getRecipes().find((r) => r.id === id);
  }
  function getRecipesByUser(userId) {
    return getRecipes().filter((r) => r.userId === userId);
  }
  function saveRecipe(recipe) {
    const recipes = getRecipes();
    const idx = recipes.findIndex((r) => r.id === recipe.id);
    if (idx >= 0) {
      recipes[idx] = recipe;
    } else {
      recipes.push(recipe);
    }
    writeJson(KEYS.recipes, recipes);
  }
  function deleteRecipe(id) {
    writeJson(KEYS.recipes, getRecipes().filter((r) => r.id !== id));
  }
  function nextRecipeId() {
    const recipes = getRecipes();
    let max = 0;
    recipes.forEach((r) => {
      const n = parseInt(String(r.id).replace("r", ""), 10);
      if (!isNaN(n) && n > max) max = n;
    });
    return "r" + (max + 1);
  }

  // --- comments ---
  function getComments() {
    return readJson(KEYS.comments, []);
  }
  function getCommentsByRecipe(recipeId) {
    return getComments()
      .filter((c) => c.recipeId === recipeId)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }
  function addComment(comment) {
    const comments = getComments();
    comment.id = "c" + (comments.length + 1) + "-" + Date.now();
    comments.push(comment);
    writeJson(KEYS.comments, comments);
    return comment;
  }

  // --- favorites ---
  function getFavorites() {
    return readJson(KEYS.favorites, []);
  }
  function isFavorite(userId, recipeId) {
    return getFavorites().some((f) => f.userId === userId && f.recipeId === recipeId);
  }
  function toggleFavorite(userId, recipeId) {
    let favorites = getFavorites();
    if (isFavorite(userId, recipeId)) {
      favorites = favorites.filter((f) => !(f.userId === userId && f.recipeId === recipeId));
    } else {
      favorites.push({ userId, recipeId });
    }
    writeJson(KEYS.favorites, favorites);
  }

  // --- likes ---
  function getLikes() {
    return readJson(KEYS.likes, []);
  }
  function getLikeCount(recipeId) {
    return getLikes().filter((l) => l.recipeId === recipeId).length;
  }
  function isLiked(userId, recipeId) {
    return getLikes().some((l) => l.userId === userId && l.recipeId === recipeId);
  }
  function toggleLike(userId, recipeId) {
    let likes = getLikes();
    if (isLiked(userId, recipeId)) {
      likes = likes.filter((l) => !(l.userId === userId && l.recipeId === recipeId));
    } else {
      likes.push({ userId, recipeId });
    }
    writeJson(KEYS.likes, likes);
  }

  // --- views(閲覧済み状態) ---
  function getViews() {
    return readJson(KEYS.views, []);
  }
  function isViewed(userId, recipeId) {
    return getViews().some((v) => v.userId === userId && v.recipeId === recipeId);
  }
  function markViewed(userId, recipeId) {
    const views = getViews();
    const existing = views.find((v) => v.userId === userId && v.recipeId === recipeId);
    if (existing) {
      existing.viewedAt = new Date().toISOString();
    } else {
      views.push({ userId, recipeId, viewedAt: new Date().toISOString() });
    }
    writeJson(KEYS.views, views);
  }

  return {
    initIfNeeded,
    resetAll,
    getUsers,
    getUser,
    getCurrentUserId,
    setCurrentUserId,
    logout,
    getRecipes,
    getRecipe,
    getRecipesByUser,
    saveRecipe,
    deleteRecipe,
    nextRecipeId,
    getComments,
    getCommentsByRecipe,
    addComment,
    getFavorites,
    isFavorite,
    toggleFavorite,
    getLikes,
    getLikeCount,
    isLiked,
    toggleLike,
    getViews,
    isViewed,
    markViewed
  };
})();
