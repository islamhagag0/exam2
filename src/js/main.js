// ============================================================
//  MAIN ENTRY POINT – with URL Routing
// ============================================================

import { getCategories, searchMeals, getMealById, filterByCategory, filterByArea, searchProducts, getProductByBarcode } from './api/mealdb.js';
import {
  state,
  loadFoodLog,
  saveFoodLog,
  addToFoodLog,
  getTodayEntries,
  getLast7DaysEntries,
  computeTotals,
} from './state/appState.js';
import {
  createCategoryCard,
  createRecipeCard,
  createProductCard,
  createLoggedItemHTML,
  createEmptyState,
  createLoadingSpinner,
} from './ui/components.js';

// ============================================================
//  DOM REFS
// ============================================================

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const loadingOverlay = $('#app-loading-overlay');
const categoriesGrid = $('#categories-grid');
const recipesGrid = $('#recipes-grid');
const recipesCount = $('#recipes-count');
const searchInput = $('#search-input');
const mealDetailsSection = $('#meal-details');
const backToMealsBtn = $('#back-to-meals-btn');
const logMealBtn = $('#log-meal-btn');

// Products
const productsSection = $('#products-section');
const productSearchInput = $('#product-search-input');
const searchProductBtn = $('#search-product-btn');
const barcodeInput = $('#barcode-input');
const lookupBarcodeBtn = $('#lookup-barcode-btn');
const productsGrid = $('#products-grid');
const productsCount = $('#products-count');
const nutriScoreFilters = $$('.nutri-score-filter');

// Food Log
const foodlogSection = $('#foodlog-section');
const foodlogDate = $('#foodlog-date');
const loggedItemsList = $('#logged-items-list');
const clearFoodlogBtn = $('#clear-foodlog');
const weeklyChartContainer = $('#weekly-chart');
const quickLogBtns = $$('.quick-log-btn');

// Sidebar
const sidebar = $('#sidebar');
const sidebarOverlay = $('#sidebar-overlay');
const headerMenuBtn = $('#header-menu-btn');
const sidebarCloseBtn = $('#sidebar-close-btn');

// Area filter buttons (we'll add them dynamically)
let areaFilterButtons = [];

// ============================================================
//  ROUTING (URL-based)
// ============================================================

function getPageFromURL() {
  const path = window.location.hash.replace('#', '') || 'home';
  if (path === 'home' || path === 'meals') return 'meals';
  if (path === 'products' || path === 'scanner') return 'products';
  if (path === 'foodlog' || path === 'log') return 'foodlog';
  if (path.startsWith('meal/')) return 'meal-details';
  return 'meals';
}

function updateURL(page, mealId = null) {
  let hash = '';
  if (page === 'meals') hash = '#home';
  else if (page === 'products') hash = '#products';
  else if (page === 'foodlog') hash = '#foodlog';
  else if (page === 'meal-details' && mealId) hash = `#meal/${mealId}`;
  else hash = '#home';
  if (window.location.hash !== hash) {
    history.pushState(null, '', hash);
  }
}

// ============================================================
//  INITIALIZATION
// ============================================================

async function init() {
  loadFoodLog();

  const now = new Date();
  if (foodlogDate) foodlogDate.textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

  loadingOverlay.style.display = 'flex';

  try {
    await loadCategories();
    await loadRecipes('');

    // Add area filter buttons dynamically (unique areas from recipes)
    addAreaFilters();

    updateRecipesCount();
    renderFoodLog();
    renderWeeklyChart();
    setupEventListeners();

    // Handle initial route
    const page = getPageFromURL();
    if (page === 'meal-details') {
      const mealId = window.location.hash.split('/')[1];
      if (mealId) {
        await showMealDetails(mealId, false);
      } else {
        navigateTo('meals');
      }
    } else {
      navigateTo(page);
    }

  } catch (error) {
    console.error('Init error:', error);
    Swal.fire({ icon: 'error', title: 'Oops!', text: 'Failed to load data. Please refresh.' });
  } finally {
    loadingOverlay.style.display = 'none';
  }
}

// ============================================================
//  CATEGORIES
// ============================================================

async function loadCategories() {
  try {
    const categories = await getCategories();
    state.categories = categories;
    const displayCategories = categories.slice(0, 6);
    categoriesGrid.innerHTML = displayCategories.map(cat => createCategoryCard(cat)).join('');

    categoriesGrid.querySelectorAll('.category-card').forEach(el => {
      el.addEventListener('click', () => {
        const category = el.dataset.category;
        state.categoryFilter = category;
        state.areaFilter = '';
        loadRecipesByCategory(category);
      });
    });
  } catch (error) {
    console.error('Failed to load categories:', error);
    categoriesGrid.innerHTML = createEmptyState('fa-exclamation-triangle', 'Failed to load categories', 'Please refresh');
  }
}

// ============================================================
//  AREA FILTERS (dynamic from recipes)
// ============================================================

function addAreaFilters() {
  const container = document.querySelector('#search-filters-section .flex.gap-3.overflow-x-auto');
  if (!container) return;
  // Clear existing area buttons (keep "All Recipes")
  const allBtn = container.querySelector('button:first-child');
  container.innerHTML = '';
  if (allBtn) container.appendChild(allBtn);

  // Get unique areas from current recipes
  const areas = [...new Set(state.recipes.map(meal => meal.strArea).filter(Boolean))];
  areas.forEach(area => {
    const btn = document.createElement('button');
    btn.className = 'px-4 py-2 bg-gray-100 text-gray-700 rounded-full font-medium text-sm whitespace-nowrap hover:bg-gray-200 transition-all area-filter-btn';
    btn.textContent = area;
    btn.dataset.area = area;
    btn.addEventListener('click', () => {
      state.areaFilter = area;
      state.categoryFilter = '';
      loadRecipesByArea(area);
    });
    container.appendChild(btn);
  });
  areaFilterButtons = container.querySelectorAll('.area-filter-btn');
}

// ============================================================
//  RECIPES
// ============================================================

async function loadRecipes(query) {
  try {
    let meals;
    if (query) {
      meals = await searchMeals(query);
    } else {
      meals = await searchMeals('chicken'); // default
    }
    state.recipes = meals;
    renderRecipes(meals);
    updateRecipesCount();
    addAreaFilters(); // refresh area filters based on new recipes
  } catch (error) {
    console.error('Failed to load recipes:', error);
    recipesGrid.innerHTML = createEmptyState('fa-exclamation-triangle', 'Failed to load recipes', 'Please try again');
  }
}

async function loadRecipesByCategory(category) {
  try {
    const meals = await filterByCategory(category);
    state.recipes = meals;
    renderRecipes(meals);
    updateRecipesCount();
    addAreaFilters();
    // highlight active category
    document.querySelectorAll('.category-card').forEach(el => {
      el.classList.toggle('ring-2', el.dataset.category === category);
      el.classList.toggle('ring-emerald-500', el.dataset.category === category);
    });
    // reset area buttons highlight
    areaFilterButtons.forEach(btn => btn.classList.remove('bg-emerald-600', 'text-white'));
  } catch (error) {
    console.error('Failed to load by category:', error);
    recipesGrid.innerHTML = createEmptyState('fa-exclamation-triangle', 'Failed to load recipes', 'Please try again');
  }
}

async function loadRecipesByArea(area) {
  try {
    const meals = await filterByArea(area);
    state.recipes = meals;
    renderRecipes(meals);
    updateRecipesCount();
    addAreaFilters();
    // highlight active area
    areaFilterButtons.forEach(btn => {
      btn.classList.toggle('bg-emerald-600', btn.dataset.area === area);
      btn.classList.toggle('text-white', btn.dataset.area === area);
    });
    // reset category highlights
    document.querySelectorAll('.category-card').forEach(el => el.classList.remove('ring-2', 'ring-emerald-500'));
  } catch (error) {
    console.error('Failed to load by area:', error);
    recipesGrid.innerHTML = createEmptyState('fa-exclamation-triangle', 'Failed to load recipes', 'Please try again');
  }
}

function renderRecipes(meals) {
  if (!meals || meals.length === 0) {
    recipesGrid.innerHTML = createEmptyState('fa-utensils', 'No recipes found', 'Try adjusting your search or filters');
    return;
  }
  recipesGrid.innerHTML = meals.map(meal => createRecipeCard(meal)).join('');

  recipesGrid.querySelectorAll('.recipe-card').forEach(el => {
    el.addEventListener('click', () => {
      const mealId = el.dataset.mealId;
      showMealDetails(mealId);
    });
  });
}

function updateRecipesCount() {
  const count = state.recipes ? state.recipes.length : 0;
  if (recipesCount) recipesCount.textContent = `Showing ${count} recipes`;
}

// ============================================================
//  MEAL DETAILS
// ============================================================

async function showMealDetails(mealId, updateHash = true) {
  try {
    const meal = await getMealById(mealId);
    if (!meal) {
      Swal.fire({ icon: 'error', title: 'Not Found', text: 'Meal not found' });
      return;
    }
    state.currentMeal = meal;
    renderMealDetails(meal);

    if (updateHash) updateURL('meal-details', mealId);

    // Show details, hide others
    mealDetailsSection.style.display = 'block';
    document.querySelector('#search-filters-section').style.display = 'none';
    document.querySelector('#meal-categories-section').style.display = 'none';
    document.querySelector('#all-recipes-section').style.display = 'none';
    productsSection.style.display = 'none';
    foodlogSection.style.display = 'none';

    mealDetailsSection.scrollIntoView({ behavior: 'smooth' });

  } catch (error) {
    console.error('Failed to load meal details:', error);
    Swal.fire({ icon: 'error', title: 'Error', text: 'Failed to load meal details' });
  }
}

function renderMealDetails(meal) {
  // Hero
  const heroImg = document.querySelector('#meal-details .hero-image');
  const heroTitle = document.querySelector('#meal-details .hero-title');
  const heroCategory = document.querySelector('#meal-details .hero-category');
  const heroArea = document.querySelector('#meal-details .hero-area');
  const heroServings = document.querySelector('#hero-servings');
  const heroCalories = document.querySelector('#hero-calories');

  if (heroImg) heroImg.src = meal.strMealThumb;
  if (heroTitle) heroTitle.textContent = meal.strMeal;
  if (heroCategory) heroCategory.textContent = meal.strCategory || 'Unknown';
  if (heroArea) heroArea.textContent = meal.strArea || 'Unknown';
  if (heroServings) heroServings.textContent = `${meal.strServings || 4} servings`;
  if (heroCalories) heroCalories.textContent = '485 cal/serving'; // placeholder

  // Ingredients
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const ingredient = meal[`strIngredient${i}`];
    const measure = meal[`strMeasure${i}`];
    if (ingredient && ingredient.trim()) {
      ingredients.push({ ingredient: ingredient.trim(), measure: measure ? measure.trim() : '' });
    }
  }

  const ingredientsContainer = document.querySelector('#ingredients-container');
  if (ingredientsContainer) {
    if (ingredients.length === 0) {
      ingredientsContainer.innerHTML = '<p class="text-gray-500">No ingredients listed</p>';
    } else {
      ingredientsContainer.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${ingredients.map(item => `
            <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-emerald-50 transition-colors">
              <input type="checkbox" class="ingredient-checkbox w-5 h-5 text-emerald-600 rounded border-gray-300" />
              <span class="text-gray-700">
                <span class="font-medium text-gray-900">${item.measure}</span> ${item.ingredient}
              </span>
            </div>
          `).join('')}
        </div>
      `;
    }
  }

  // Instructions
  const instructionsContainer = document.querySelector('#instructions-container');
  if (instructionsContainer) {
    const steps = meal.strInstructions ? meal.strInstructions.split('\r\n').filter(s => s.trim()) : [];
    if (steps.length === 0) {
      instructionsContainer.innerHTML = '<p class="text-gray-500">No instructions available</p>';
    } else {
      instructionsContainer.innerHTML = `
        <div class="space-y-4">
          ${steps.map((step, index) => `
            <div class="flex gap-4 p-4 rounded-xl hover:bg-gray-50 transition-colors">
              <div class="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">${index + 1}</div>
              <p class="text-gray-700 leading-relaxed pt-2">${step}</p>
            </div>
          `).join('')}
        </div>
      `;
    }
  }

  // Video
  const videoContainer = document.querySelector('#meal-details .aspect-video iframe');
  if (videoContainer && meal.strYoutube) {
    const videoId = meal.strYoutube.split('v=')[1]?.split('&')[0];
    if (videoId) {
      videoContainer.src = `https://www.youtube.com/embed/${videoId}`;
    }
  }

  // Nutrition (placeholder)
  const nutritionContainer = document.querySelector('#nutrition-facts-container');
  if (nutritionContainer) {
    nutritionContainer.innerHTML = `
      <p class="text-sm text-gray-500 mb-4">Per serving</p>
      <div class="text-center py-4 mb-4 bg-linear-to-br from-emerald-50 to-teal-50 rounded-xl">
        <p class="text-sm text-gray-600">Calories per serving</p>
        <p class="text-4xl font-bold text-emerald-600">485</p>
        <p class="text-xs text-gray-500 mt-1">Total: 1940 cal</p>
      </div>
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2"><div class="w-3 h-3 rounded-full bg-emerald-500"></div><span class="text-gray-700">Protein</span></div>
          <span class="font-bold text-gray-900">42g</span>
        </div>
        <div class="w-full bg-gray-100 rounded-full h-2"><div class="bg-emerald-500 h-2 rounded-full" style="width: 84%"></div></div>
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2"><div class="w-3 h-3 rounded-full bg-blue-500"></div><span class="text-gray-700">Carbs</span></div>
          <span class="font-bold text-gray-900">18g</span>
        </div>
        <div class="w-full bg-gray-100 rounded-full h-2"><div class="bg-blue-500 h-2 rounded-full" style="width: 17%"></div></div>
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2"><div class="w-3 h-3 rounded-full bg-purple-500"></div><span class="text-gray-700">Fat</span></div>
          <span class="font-bold text-gray-900">28g</span>
        </div>
        <div class="w-full bg-gray-100 rounded-full h-2"><div class="bg-purple-500 h-2 rounded-full" style="width: 36%"></div></div>
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2"><div class="w-3 h-3 rounded-full bg-orange-500"></div><span class="text-gray-700">Fiber</span></div>
          <span class="font-bold text-gray-900">6g</span>
        </div>
        <div class="w-full bg-gray-100 rounded-full h-2"><div class="bg-orange-500 h-2 rounded-full" style="width: 21%"></div></div>
      </div>
      <div class="mt-6 pt-6 border-t border-gray-100">
        <h3 class="text-sm font-semibold text-gray-900 mb-3">Vitamins & Minerals (% Daily Value)</h3>
        <div class="grid grid-cols-2 gap-3 text-sm">
          <div class="flex justify-between"><span class="text-gray-600">Vitamin A</span><span class="font-medium">45%</span></div>
          <div class="flex justify-between"><span class="text-gray-600">Vitamin C</span><span class="font-medium">120%</span></div>
          <div class="flex justify-between"><span class="text-gray-600">Calcium</span><span class="font-medium">8%</span></div>
          <div class="flex justify-between"><span class="text-gray-600">Iron</span><span class="font-medium">15%</span></div>
        </div>
      </div>
    `;
  }

  if (logMealBtn) logMealBtn.dataset.mealId = meal.idMeal;
}

// ============================================================
//  PRODUCT SCANNER
// ============================================================

async function searchProductsHandler(query) {
  if (!query || query.trim() === '') {
    Swal.fire({ icon: 'warning', title: 'Empty Search', text: 'Please enter a product name' });
    return;
  }
  try {
    productsGrid.innerHTML = createLoadingSpinner();
    const products = await searchProducts(query);
    state.products = products;
    renderProducts(products);
  } catch (error) {
    console.error('Failed to search products:', error);
    productsGrid.innerHTML = createEmptyState('fa-exclamation-triangle', 'Failed to search products', 'Please try again');
  }
}

async function lookupBarcodeHandler(barcode) {
  if (!barcode || barcode.trim() === '') {
    Swal.fire({ icon: 'warning', title: 'Empty Barcode', text: 'Please enter a barcode number' });
    return;
  }
  try {
    productsGrid.innerHTML = createLoadingSpinner();
    const product = await getProductByBarcode(barcode);
    if (product) {
      state.products = [product];
      renderProducts([product]);
    } else {
      productsGrid.innerHTML = createEmptyState('fa-barcode', 'Product not found', 'Check the barcode and try again');
    }
  } catch (error) {
    console.error('Failed to lookup barcode:', error);
    productsGrid.innerHTML = createEmptyState('fa-exclamation-triangle', 'Failed to lookup product', 'Please try again');
  }
}

function renderProducts(products) {
  if (!products || products.length === 0) {
    productsGrid.innerHTML = createEmptyState('fa-box-open', 'No products found', 'Try a different search term');
    productsCount.textContent = 'No products found';
    return;
  }

  let filtered = products;
  if (state.productGradeFilter) {
    filtered = products.filter(p => {
      const grade = p.nutriscore_grade ? p.nutriscore_grade.toLowerCase() : '';
      return grade === state.productGradeFilter.toLowerCase();
    });
  }

  if (filtered.length === 0) {
    productsGrid.innerHTML = createEmptyState('fa-filter', 'No products match the filter', 'Try a different Nutri-Score');
    productsCount.textContent = 'No products match filter';
    return;
  }

  productsGrid.innerHTML = filtered.map(p => createProductCard(p)).join('');
  productsCount.textContent = `Showing ${filtered.length} products`;
}

// ============================================================
//  FOOD LOG
// ============================================================

function renderFoodLog() {
  const todayEntries = getTodayEntries();
  const totals = computeTotals(todayEntries);
  const targets = state.dailyTargets;

  // Update progress bars
  const progressBars = document.querySelectorAll('#foodlog-today-section .rounded-full');
  if (progressBars.length >= 4) {
    const percents = [
      Math.min((totals.calories / targets.calories) * 100, 100),
      Math.min((totals.protein / targets.protein) * 100, 100),
      Math.min((totals.carbs / targets.carbs) * 100, 100),
      Math.min((totals.fat / targets.fat) * 100, 100)
    ];
    percents.forEach((p, i) => {
      progressBars[i].style.width = p + '%';
      progressBars[i].textContent = '';
    });
  }

  const labels = document.querySelectorAll('#foodlog-today-section .text-gray-500');
  if (labels.length >= 4) {
    labels[0].textContent = `${totals.calories} / ${targets.calories} kcal`;
    labels[1].textContent = `${totals.protein} / ${targets.protein} g`;
    labels[2].textContent = `${totals.carbs} / ${targets.carbs} g`;
    labels[3].textContent = `${totals.fat} / ${targets.fat} g`;
  }

  if (todayEntries.length === 0) {
    loggedItemsList.innerHTML = `
      <div class="text-center py-8 text-gray-500">
        <i class="fa-solid fa-utensils text-4xl mb-3 text-gray-300"></i>
        <p class="font-medium">No meals logged today</p>
        <p class="text-sm">Add meals from the Meals page or scan products</p>
      </div>
    `;
    clearFoodlogBtn.style.display = 'none';
  } else {
    loggedItemsList.innerHTML = todayEntries.map(entry => createLoggedItemHTML(entry)).join('');
    clearFoodlogBtn.style.display = 'inline-flex';
    loggedItemsList.querySelectorAll('.remove-log-item').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        removeFromFoodLog(btn.dataset.entryId);
      });
    });
  }

  renderWeeklyChart();
}

function removeFromFoodLog(entryId) {
  state.foodLog = state.foodLog.filter(entry => entry.id !== entryId);
  saveFoodLog();
  renderFoodLog();
}

function clearFoodLog() {
  Swal.fire({
    title: 'Clear all logs?',
    text: 'This will remove all logged items for today',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#3085d6',
    confirmButtonText: 'Yes, clear all',
  }).then((result) => {
    if (result.isConfirmed) {
      const today = new Date().toISOString().split('T')[0];
      state.foodLog = state.foodLog.filter(entry => entry.date !== today);
      saveFoodLog();
      renderFoodLog();
      Swal.fire('Cleared!', 'Your food log has been cleared.', 'success');
    }
  });
}

// ============================================================
//  WEEKLY CHART
// ============================================================

function renderWeeklyChart() {
  const weeklyData = getLast7DaysEntries();
  const dates = weeklyData.map(d => {
    const dateObj = new Date(d.date + 'T00:00:00');
    return dateObj.toLocaleDateString('en-US', { weekday: 'short' });
  });

  const caloriesData = weeklyData.map(d => computeTotals(d.entries).calories);
  const proteinData = weeklyData.map(d => computeTotals(d.entries).protein);
  const carbsData = weeklyData.map(d => computeTotals(d.entries).carbs);
  const fatData = weeklyData.map(d => computeTotals(d.entries).fat);

  const hasData = caloriesData.some(v => v > 0);

  if (!hasData) {
    weeklyChartContainer.innerHTML = `
      <div class="text-center text-gray-400 py-8">
        <i class="fa-solid fa-chart-line text-4xl mb-2"></i>
        <p>Weekly nutrition chart will appear here</p>
        <p class="text-sm">Start logging your meals to see the chart</p>
      </div>
    `;
    return;
  }

  const trace1 = { x: dates, y: caloriesData, name: 'Calories', type: 'bar', marker: { color: '#10b981' } };
  const trace2 = { x: dates, y: proteinData, name: 'Protein (g)', type: 'bar', marker: { color: '#3b82f6' } };
  const trace3 = { x: dates, y: carbsData, name: 'Carbs (g)', type: 'bar', marker: { color: '#f59e0b' } };
  const trace4 = { x: dates, y: fatData, name: 'Fat (g)', type: 'bar', marker: { color: '#8b5cf6' } };

  const layout = {
    barmode: 'group',
    margin: { l: 40, r: 20, t: 20, b: 40 },
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    font: { family: 'Inter, sans-serif' },
    legend: { orientation: 'h', y: 1.1 },
  };

  Plotly.newPlot(weeklyChartContainer, [trace1, trace2, trace3, trace4], layout, { responsive: true });
}

// ============================================================
//  NAVIGATION
// ============================================================

function navigateTo(page) {
  state.currentPage = page;
  updateURL(page);

  // Hide all sections
  document.querySelector('#search-filters-section').style.display = 'none';
  document.querySelector('#meal-categories-section').style.display = 'none';
  document.querySelector('#all-recipes-section').style.display = 'none';
  mealDetailsSection.style.display = 'none';
  productsSection.style.display = 'none';
  foodlogSection.style.display = 'none';

  if (page === 'meals') {
    document.querySelector('#search-filters-section').style.display = 'block';
    document.querySelector('#meal-categories-section').style.display = 'block';
    document.querySelector('#all-recipes-section').style.display = 'block';
  } else if (page === 'products') {
    productsSection.style.display = 'block';
  } else if (page === 'foodlog') {
    foodlogSection.style.display = 'block';
    renderFoodLog();
  }

  // Update sidebar
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.remove('bg-emerald-50', 'text-emerald-700');
    link.querySelector('span')?.classList.remove('font-semibold');
    link.querySelector('span')?.classList.add('font-medium');
  });
  const navMap = { meals: 0, products: 1, foodlog: 2 };
  const idx = navMap[page];
  const navLinks = document.querySelectorAll('.nav-link');
  if (navLinks[idx]) {
    navLinks[idx].classList.add('bg-emerald-50', 'text-emerald-700');
    navLinks[idx].querySelector('span')?.classList.remove('font-medium');
    navLinks[idx].querySelector('span')?.classList.add('font-semibold');
  }

  closeSidebar();
}

// ============================================================
//  SIDEBAR
// ============================================================

function openSidebar() {
  sidebar.classList.add('open');
  sidebarOverlay.classList.add('active');
}

function closeSidebar() {
  sidebar.classList.remove('open');
  sidebarOverlay.classList.remove('active');
}

// ============================================================
//  EVENT LISTENERS
// ============================================================

function setupEventListeners() {
  // Search
  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.trim();
    if (query.length >= 2) {
      loadRecipes(query);
    } else if (query.length === 0) {
      loadRecipes('');
    }
  });

  // Back to meals
  backToMealsBtn.addEventListener('click', () => navigateTo('meals'));

  // Log meal
  logMealBtn.addEventListener('click', async () => {
    const mealId = logMealBtn.dataset.mealId;
    if (!mealId) return;
    try {
      const meal = await getMealById(mealId);
      if (!meal) {
        Swal.fire({ icon: 'error', title: 'Error', text: 'Meal not found' });
        return;
      }
      const { value: servings } = await Swal.fire({
        title: 'Log Meal',
        text: `How many servings of "${meal.strMeal}"?`,
        input: 'number',
        inputValue: 1,
        inputAttributes: { min: 0.5, step: 0.5 },
        showCancelButton: true,
        confirmButtonText: 'Log It!',
      });
      if (servings !== null && servings > 0) {
        const calories = 485, protein = 42, carbs = 18, fat = 28;
        const mealWithNutrition = {
          ...meal,
          calories: calories * servings,
          protein: protein * servings,
          carbs: carbs * servings,
          fat: fat * servings,
        };
        addToFoodLog(mealWithNutrition, servings);
        renderFoodLog();
        Swal.fire({
          icon: 'success',
          title: 'Logged!',
          text: `${meal.strMeal} (${servings} serving${servings > 1 ? 's' : ''}) added to your food log`,
          timer: 2000,
          showConfirmButton: false,
        });
      }
    } catch (error) {
      console.error('Failed to log meal:', error);
      Swal.fire({ icon: 'error', title: 'Error', text: 'Failed to log meal' });
    }
  });

  // Product Scanner
  searchProductBtn.addEventListener('click', () => searchProductsHandler(productSearchInput.value));
  productSearchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') searchProductsHandler(productSearchInput.value);
  });
  lookupBarcodeBtn.addEventListener('click', () => lookupBarcodeHandler(barcodeInput.value));
  barcodeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') lookupBarcodeHandler(barcodeInput.value);
  });

  // Nutri-Score filters
  nutriScoreFilters.forEach(btn => {
    btn.addEventListener('click', () => {
      const grade = btn.dataset.grade;
      state.productGradeFilter = grade;
      nutriScoreFilters.forEach(b => {
        b.classList.remove('ring-2', 'ring-emerald-500', 'bg-emerald-600', 'text-white');
        b.classList.add('bg-gray-100', 'text-gray-700');
      });
      if (grade === '') {
        btn.classList.add('bg-emerald-600', 'text-white');
        btn.classList.remove('bg-gray-100', 'text-gray-700');
      } else {
        btn.classList.add('ring-2', 'ring-emerald-500');
        btn.classList.remove('bg-gray-100', 'text-gray-700');
      }
      if (state.products.length > 0) renderProducts(state.products);
    });
  });

  // Product category buttons
  document.querySelectorAll('.product-category-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const category = btn.textContent.trim();
      productSearchInput.value = category;
      searchProductsHandler(category);
    });
  });

  // Quick log buttons
  quickLogBtns.forEach((btn, index) => {
    btn.addEventListener('click', () => {
      if (index === 0) navigateTo('meals');
      else if (index === 1) navigateTo('products');
      else {
        Swal.fire({
          title: 'Custom Food Entry',
          html: `
            <input id="custom-name" class="swal2-input" placeholder="Food name">
            <input id="custom-cal" class="swal2-input" placeholder="Calories" type="number">
            <input id="custom-protein" class="swal2-input" placeholder="Protein (g)" type="number">
            <input id="custom-carbs" class="swal2-input" placeholder="Carbs (g)" type="number">
            <input id="custom-fat" class="swal2-input" placeholder="Fat (g)" type="number">
          `,
          focusConfirm: false,
          preConfirm: () => {
            const name = document.getElementById('custom-name').value;
            const calories = parseFloat(document.getElementById('custom-cal').value);
            const protein = parseFloat(document.getElementById('custom-protein').value) || 0;
            const carbs = parseFloat(document.getElementById('custom-carbs').value) || 0;
            const fat = parseFloat(document.getElementById('custom-fat').value) || 0;
            if (!name || isNaN(calories)) {
              Swal.showValidationMessage('Please enter a name and calories');
              return false;
            }
            return { name, calories, protein, carbs, fat };
          },
        }).then((result) => {
          if (result.isConfirmed && result.value) {
            const data = result.value;
            const entry = {
              id: Date.now().toString(),
              name: data.name,
              date: new Date().toISOString().split('T')[0],
              calories: data.calories,
              protein: data.protein,
              carbs: data.carbs,
              fat: data.fat,
              servings: 1,
              mealData: null,
            };
            state.foodLog.push(entry);
            saveFoodLog();
            renderFoodLog();
            Swal.fire({ icon: 'success', title: 'Added!', text: `${data.name} added to your food log`, timer: 1500, showConfirmButton: false });
          }
        });
      }
    });
  });

  // Clear food log
  clearFoodlogBtn.addEventListener('click', clearFoodLog);

  // Sidebar
  headerMenuBtn.addEventListener('click', openSidebar);
  sidebarCloseBtn.addEventListener('click', closeSidebar);
  sidebarOverlay.addEventListener('click', closeSidebar);

  // Sidebar navigation
  document.querySelectorAll('.nav-link').forEach((link, index) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const pages = ['meals', 'products', 'foodlog'];
      navigateTo(pages[index] || 'meals');
    });
  });

  // View toggle
  const gridViewBtn = document.getElementById('grid-view-btn');
  const listViewBtn = document.getElementById('list-view-btn');
  if (gridViewBtn && listViewBtn) {
    gridViewBtn.addEventListener('click', () => {
      recipesGrid.classList.remove('grid-cols-1');
      recipesGrid.classList.add('grid-cols-4');
      gridViewBtn.classList.add('bg-white', 'rounded-md', 'shadow-sm');
      listViewBtn.classList.remove('bg-white', 'rounded-md', 'shadow-sm');
    });
    listViewBtn.addEventListener('click', () => {
      recipesGrid.classList.remove('grid-cols-4');
      recipesGrid.classList.add('grid-cols-1');
      listViewBtn.classList.add('bg-white', 'rounded-md', 'shadow-sm');
      gridViewBtn.classList.remove('bg-white', 'rounded-md', 'shadow-sm');
    });
  }

  // Handle browser back/forward
  window.addEventListener('hashchange', async () => {
    const page = getPageFromURL();
    if (page === 'meal-details') {
      const mealId = window.location.hash.split('/')[1];
      if (mealId) await showMealDetails(mealId, false);
      else navigateTo('meals');
    } else {
      navigateTo(page);
    }
  });

  // Escape closes sidebar
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSidebar();
  });
}

// ============================================================
//  START
// ============================================================

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}