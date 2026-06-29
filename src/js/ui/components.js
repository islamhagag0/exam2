// ============================================================
//  UI COMPONENTS – Render functions
// ============================================================

export function createCategoryCard(category) {
  const iconMap = {
    Beef: 'fa-drumstick-bite',
    Chicken: 'fa-drumstick',
    Dessert: 'fa-cake',
    Lamb: 'fa-drumstick-bite',
    Miscellaneous: 'fa-utensils',
    Pasta: 'fa-wheat-awn',
    Pork: 'fa-bacon',
    Seafood: 'fa-fish',
    Side: 'fa-bowl-food',
    Starter: 'fa-mug-saucer',
    Vegan: 'fa-leaf',
    Vegetarian: 'fa-seedling',
    Breakfast: 'fa-egg',
    Goat: 'fa-drumstick-bite',
  };
  const icon = iconMap[category.strCategory] || 'fa-utensils';
  const colors = [
    'from-emerald-400 to-green-500',
    'from-blue-400 to-cyan-500',
    'from-purple-400 to-pink-500',
    'from-amber-400 to-orange-500',
    'from-rose-400 to-red-500',
    'from-teal-400 to-emerald-500',
    'from-indigo-400 to-purple-500',
  ];
  const color = colors[Math.floor(Math.random() * colors.length)];

  return `
    <div class="category-card bg-white rounded-xl p-3 border border-gray-200 hover:border-emerald-400 hover:shadow-md cursor-pointer transition-all group" data-category="${category.strCategory}">
      <div class="flex items-center gap-2.5">
        <div class="text-white w-9 h-9 bg-gradient-to-br ${color} rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm">
          <i class="fa-solid ${icon}"></i>
        </div>
        <div>
          <h3 class="text-sm font-bold text-gray-900">${category.strCategory}</h3>
          <p class="text-xs text-gray-500">${category.strCategoryDescription ? category.strCategoryDescription.substring(0, 30) + '...' : ''}</p>
        </div>
      </div>
    </div>
  `;
}

export function createRecipeCard(meal) {
  const category = meal.strCategory || 'Unknown';
  const area = meal.strArea || 'Unknown';

  return `
    <div class="recipe-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group" data-meal-id="${meal.idMeal}">
      <div class="relative h-48 overflow-hidden">
        <img class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" src="${meal.strMealThumb}" alt="${meal.strMeal}" loading="lazy" />
        <div class="absolute bottom-3 left-3 flex gap-2">
          <span class="px-2 py-1 bg-white/90 backdrop-blur-sm text-xs font-semibold rounded-full text-gray-700">${category}</span>
          <span class="px-2 py-1 bg-emerald-500 text-xs font-semibold rounded-full text-white">${area}</span>
        </div>
      </div>
      <div class="p-4">
        <h3 class="text-base font-bold text-gray-900 mb-1 group-hover:text-emerald-600 transition-colors line-clamp-1">${meal.strMeal}</h3>
        <p class="text-xs text-gray-600 mb-3 line-clamp-2">${meal.strInstructions ? meal.strInstructions.substring(0, 60) + '...' : 'Delicious recipe to try!'}</p>
        <div class="flex items-center justify-between text-xs">
          <span class="font-semibold text-gray-900"><i class="fa-solid fa-utensils text-emerald-600 mr-1"></i>${category}</span>
          <span class="font-semibold text-gray-500"><i class="fa-solid fa-globe text-blue-500 mr-1"></i>${area}</span>
        </div>
      </div>
    </div>
  `;
}

export function createProductCard(product) {
  const productName = product.product_name || 'Unknown Product';
  const brand = product.brands || 'Unknown Brand';
  const image = product.image_front_url || product.image_url || 'https://via.placeholder.com/400x300?text=No+Image';
  const nutriScore = product.nutriscore_grade ? product.nutriscore_grade.toUpperCase() : 'N/A';
  const scoreColors = {
    A: 'bg-green-500',
    B: 'bg-lime-500',
    C: 'bg-yellow-500',
    D: 'bg-orange-500',
    E: 'bg-red-500',
  };
  const scoreColor = scoreColors[nutriScore] || 'bg-gray-500';

  const nutriments = product.nutriments || {};
  const protein = nutriments.proteins || nutriments.proteins_100g || 0;
  const carbs = nutriments.carbohydrates || nutriments.carbohydrates_100g || 0;
  const fat = nutriments.fat || nutriments.fat_100g || 0;
  const sugar = nutriments.sugars || nutriments.sugars_100g || 0;
  const calories = nutriments['energy-kcal'] || nutriments['energy-kcal_100g'] || 0;

  return `
    <div class="product-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group" data-barcode="${product.code || ''}">
      <div class="relative h-40 bg-gray-100 flex items-center justify-center overflow-hidden">
        <img class="w-full h-full object-contain group-hover:scale-110 transition-transform duration-300" src="${image}" alt="${productName}" loading="lazy" onerror="this.src='https://via.placeholder.com/400x300?text=No+Image'" />
        <div class="absolute top-2 left-2 ${scoreColor} text-white text-xs font-bold px-2 py-1 rounded uppercase">Nutri-Score ${nutriScore}</div>
        <div class="absolute top-2 right-2 bg-gray-800/80 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center" title="NOVA ${product.nova_group || '?'}">${product.nova_group || '?'}</div>
      </div>
      <div class="p-4">
        <p class="text-xs text-emerald-600 font-semibold mb-1 truncate">${brand}</p>
        <h3 class="font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-emerald-600 transition-colors">${productName}</h3>
        <div class="flex items-center gap-3 text-xs text-gray-500 mb-3">
          <span><i class="fa-solid fa-weight-scale mr-1"></i>${product.quantity || 'N/A'}</span>
          <span><i class="fa-solid fa-fire mr-1"></i>${Math.round(calories)} kcal/100g</span>
        </div>
        <div class="grid grid-cols-4 gap-1 text-center">
          <div class="bg-emerald-50 rounded p-1.5">
            <p class="text-xs font-bold text-emerald-700">${protein.toFixed(1)}g</p>
            <p class="text-[10px] text-gray-500">Protein</p>
          </div>
          <div class="bg-blue-50 rounded p-1.5">
            <p class="text-xs font-bold text-blue-700">${carbs.toFixed(1)}g</p>
            <p class="text-[10px] text-gray-500">Carbs</p>
          </div>
          <div class="bg-purple-50 rounded p-1.5">
            <p class="text-xs font-bold text-purple-700">${fat.toFixed(1)}g</p>
            <p class="text-[10px] text-gray-500">Fat</p>
          </div>
          <div class="bg-orange-50 rounded p-1.5">
            <p class="text-xs font-bold text-orange-700">${sugar.toFixed(1)}g</p>
            <p class="text-[10px] text-gray-500">Sugar</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function createLoggedItemHTML(entry) {
  return `
    <div class="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors" data-entry-id="${entry.id}">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
          <i class="fa-solid fa-utensils text-emerald-600"></i>
        </div>
        <div>
          <p class="font-semibold text-gray-900 text-sm">${entry.name}</p>
          <p class="text-xs text-gray-500">${entry.servings || 1} serving(s)</p>
        </div>
      </div>
      <div class="flex items-center gap-4 text-sm">
        <span class="text-gray-600">${entry.calories || 0} kcal</span>
        <span class="text-emerald-600">${entry.protein || 0}g P</span>
        <span class="text-blue-600">${entry.carbs || 0}g C</span>
        <span class="text-purple-600">${entry.fat || 0}g F</span>
        <button class="remove-log-item text-red-400 hover:text-red-600 transition-colors" data-entry-id="${entry.id}">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
    </div>
  `;
}

export function createEmptyState(icon, title, subtitle) {
  return `
    <div class="flex flex-col items-center justify-center py-12 text-center">
      <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <i class="fa-solid ${icon} text-gray-400 text-2xl"></i>
      </div>
      <p class="text-gray-500 text-lg">${title}</p>
      <p class="text-gray-400 text-sm mt-2">${subtitle}</p>
    </div>
  `;
}

export function createLoadingSpinner() {
  return `
    <div class="flex items-center justify-center py-12">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
    </div>
  `;
}