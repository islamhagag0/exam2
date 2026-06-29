// ============================================================
//  STATE MANAGEMENT + LOCALSTORAGE
// ============================================================

const STORAGE_KEY = 'nutriplan_foodlog';

export const state = {
  currentPage: 'meals',
  categories: [],
  recipes: [],
  currentMeal: null,
  searchQuery: '',
  categoryFilter: '',
  areaFilter: '',
  products: [],
  productGradeFilter: '',
  foodLog: [],
  dailyTargets: {
    calories: 2000,
    protein: 50,
    carbs: 250,
    fat: 65,
  },
};

// -------- Food Log persistence --------
export function loadFoodLog() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      state.foodLog = JSON.parse(stored);
    } catch {
      state.foodLog = [];
    }
  } else {
    state.foodLog = [];
  }
}

export function saveFoodLog() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.foodLog));
}

export function addToFoodLog(meal, servings = 1) {
  const entry = {
    id: meal.idMeal || meal.id || Date.now().toString(),
    name: meal.strMeal || meal.product_name || 'Unnamed',
    date: new Date().toISOString().split('T')[0],
    calories: Math.round((meal.calories || 0) * servings),
    protein: Math.round((meal.protein || 0) * servings),
    carbs: Math.round((meal.carbs || 0) * servings),
    fat: Math.round((meal.fat || 0) * servings),
    servings,
    mealData: meal,
  };
  state.foodLog.push(entry);
  saveFoodLog();
}

export function getTodayEntries() {
  const today = new Date().toISOString().split('T')[0];
  return state.foodLog.filter(entry => entry.date === today);
}

export function getEntriesForDate(date) {
  return state.foodLog.filter(entry => entry.date === date);
}

export function getLast7DaysEntries() {
  const dates = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates.map(date => ({
    date,
    entries: getEntriesForDate(date),
  }));
}

export function computeTotals(entries) {
  const totals = { calories: 0, protein: 0, carbs: 0, fat: 0, count: 0 };
  entries.forEach(e => {
    totals.calories += e.calories || 0;
    totals.protein += e.protein || 0;
    totals.carbs += e.carbs || 0;
    totals.fat += e.fat || 0;
    totals.count++;
  });
  return totals;
}