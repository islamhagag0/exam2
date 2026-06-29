// ============================================================
//  API MODULE – TheMealDB & Open Food Facts
// ============================================================

const MEALDB_BASE = 'https://www.themealdb.com/api/json/v1/1';
const OPENFOODFACTS_BASE = 'https://world.openfoodfacts.org/api/v2';

export async function getCategories() {
  const res = await fetch(`${MEALDB_BASE}/categories.php`);
  if (!res.ok) throw new Error('Failed to fetch categories');
  const data = await res.json();
  return data.categories || [];
}

export async function searchMeals(query) {
  const res = await fetch(`${MEALDB_BASE}/search.php?s=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error('Failed to search meals');
  const data = await res.json();
  return data.meals || [];
}

export async function getMealById(id) {
  const res = await fetch(`${MEALDB_BASE}/lookup.php?i=${id}`);
  if (!res.ok) throw new Error('Failed to fetch meal details');
  const data = await res.json();
  return data.meals ? data.meals[0] : null;
}

export async function filterByCategory(category) {
  const res = await fetch(`${MEALDB_BASE}/filter.php?c=${encodeURIComponent(category)}`);
  if (!res.ok) throw new Error('Failed to filter by category');
  const data = await res.json();
  return data.meals || [];
}

export async function filterByArea(area) {
  const res = await fetch(`${MEALDB_BASE}/filter.php?a=${encodeURIComponent(area)}`);
  if (!res.ok) throw new Error('Failed to filter by area');
  const data = await res.json();
  return data.meals || [];
}

export async function searchProducts(query) {
  const res = await fetch(`${OPENFOODFACTS_BASE}/search?search_terms=${encodeURIComponent(query)}&page_size=20&json=true`);
  if (!res.ok) throw new Error('Failed to search products');
  const data = await res.json();
  return data.products || [];
}

export async function getProductByBarcode(barcode) {
  const res = await fetch(`${OPENFOODFACTS_BASE}/product/${encodeURIComponent(barcode)}.json`);
  if (!res.ok) throw new Error('Failed to fetch product');
  const data = await res.json();
  if (data.status === 1) return data.product;
  return null;
}