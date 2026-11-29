/* ===============================
   0. localStorage: избранное, заказы, профиль
   =============================== */

const FAVORITES_KEY = 'nakal-favorites';
const ORDERS_KEY = 'nakal-orders';
const PROFILE_KEY = 'nakal-profile';

// Функция, которую страница личного кабинета подключает для перерисовки избранного.
let onFavoritesChange = null;

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    // localStorage недоступен — данные просто не сохранятся.
  }
}

function getFavorites() {
  return readStorage(FAVORITES_KEY, []);
}

function isFavorite(id) {
  return getFavorites().includes(id);
}

function updateFavoritesCount() {
  const count = getFavorites().length;

  document.querySelectorAll('[data-favorites-count]').forEach((element) => {
    element.textContent = count;
  });
}

function getOrders() {
  return readStorage(ORDERS_KEY, []);
}

function saveOrder(order) {
  const list = getOrders();

  list.unshift(order);
  writeStorage(ORDERS_KEY, list);
}

function createOrderNumber() {
  return `NK-${String(Date.now()).slice(-6)}`;
}

function getProfile() {
  return readStorage(PROFILE_KEY, {});
}

// Подставляет в форму сохранённые данные профиля: { имя поля формы: ключ профиля }.
function fillFromProfile(form, fields) {
  const profile = getProfile();

  Object.entries(fields).forEach(([fieldName, profileKey]) => {
    const field = form.elements[fieldName];

    if (field && profile[profileKey]) {
      field.value = profile[profileKey];
    }
  });
}

const HEART_ICON = '<svg class="favorite-button__icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M12 20.5s-8-4.9-8-10.6A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.9c0 5.7-8 10.6-8 10.6z"/></svg>';

// Переключаем состояние кнопок избранного (на карточках и на странице товара).
function syncFavoriteButton(button, active) {
  const label = button.querySelector('.favorite-button__label');

  button.classList.toggle('is-active', active);
  button.setAttribute('aria-pressed', String(active));

  if (label) {
    label.textContent = active ? 'В избранном' : 'В избранное';
  }
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-favorite]');

  if (!button) {
    return;
  }

  const id = Number(button.dataset.favorite);
  const wasActive = isFavorite(id);
  const list = getFavorites().filter((item) => item !== id);

  if (!wasActive) {
    list.push(id);
  }

  writeStorage(FAVORITES_KEY, list);

  document.querySelectorAll(`[data-favorite="${id}"]`).forEach((item) => syncFavoriteButton(item, !wasActive));

  button.classList.remove('favorite-pulse');
  void button.offsetWidth;
  button.classList.add('favorite-pulse');

  updateFavoritesCount();

  if (onFavoritesChange) {
    onFavoritesChange();
  }
});

updateFavoritesCount();

/* ===============================
   0.1. Корзина (localStorage) и уведомление
   =============================== */

const CART_KEY = 'nakal-cart';

// Корзина — массив { id, quantity }.
function getCart() {
  return readStorage(CART_KEY, []);
}

function updateCartCount() {
  const count = getCart().reduce((sum, item) => sum + item.quantity, 0);

  document.querySelectorAll('[data-cart-count]').forEach((element) => {
    element.textContent = count;
  });
}

function saveCart(list) {
  writeStorage(CART_KEY, list);
  updateCartCount();
}

function addToCart(id, quantity = 1) {
  const list = getCart();
  const item = list.find((entry) => entry.id === id);

  if (item) {
    item.quantity = Math.min(MAX_QUANTITY, item.quantity + quantity);
  } else {
    list.push({ id, quantity: Math.min(MAX_QUANTITY, quantity) });
  }

  saveCart(list);
}

// Товары корзины вместе с данными из массива products.
function getCartItems() {
  return getCart()
    .map((entry) => ({ product: products.find((product) => product.id === entry.id), quantity: entry.quantity }))
    .filter((item) => item.product);
}

updateCartCount();

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Всплывающее уведомление «Добавлено в корзину».
let toastTimer = null;

function showToast(text) {
  let toast = document.getElementById('toast');

  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    toast.id = 'toast';
    toast.setAttribute('role', 'status');
    toast.innerHTML = '<span class="toast__text"></span><a class="toast__link" href="cart.html">В корзину</a>';
    document.body.append(toast);
  }

  toast.querySelector('.toast__text').textContent = text;
  toast.classList.add('is-visible');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 4000);
}

// Миниатюра товара «летит» к значку корзины, затем счётчик подпрыгивает.
function flyToCart(source) {
  const cartLink = document.querySelector('.cart-link');
  const image = source.closest('.product-card, .product-details')?.querySelector('img');

  if (!cartLink) {
    return;
  }

  const bump = () => {
    cartLink.classList.remove('cart-link--bump');
    void cartLink.offsetWidth;
    cartLink.classList.add('cart-link--bump');
  };

  const from = image ? image.getBoundingClientRect() : null;
  const to = cartLink.getBoundingClientRect();
  const visible = to.top >= 0 && to.bottom <= window.innerHeight;

  if (reduceMotion || !from || !visible) {
    bump();
    return;
  }

  const fly = image.cloneNode();

  fly.removeAttribute('srcset');
  fly.className = 'fly-image';
  fly.alt = '';
  fly.style.left = `${from.left + from.width / 2 - 40}px`;
  fly.style.top = `${from.top + from.height / 2 - 30}px`;
  document.body.append(fly);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);

  fly.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.15)`, opacity: 0.4 }
    ],
    { duration: 700, easing: 'ease-in' }
  ).finished.then(() => {
    fly.remove();
    bump();
  });
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-add-to-cart]');

  if (!button) {
    return;
  }

  const product = products.find((item) => item.id === Number(button.dataset.addToCart));

  addToCart(product.id);
  showToast(`Добавлено в корзину: ${product.name}`);
  flyToCart(button);
});

/* ===============================
   1. Функции для работы с товарами
   =============================== */

// 12400 -> «12 400 ₽».
function formatPrice(price) {
  return `${price.toLocaleString('ru-RU')} ₽`;
}

// Размер скидки в рублях.
function calculateDiscount(price, discountPercent) {
  return Math.round((price * discountPercent) / 100);
}

// Итоговая цена с учётом скидки.
function calculateFinalPrice(price, discountPercent) {
  return price - calculateDiscount(price, discountPercent);
}

// Статус товара
function getProductStatus(product) {
  if (!product.inStock) {
    return { key: 'unavailable', label: 'Нет в наличии' };
  }

  if (product.discount > 0) {
    return { key: 'discount', label: `Скидка −${product.discount}%` };
  }

  if (product.isNew) {
    return { key: 'new', label: 'Новинка' };
  }

  if (product.isHit) {
    return { key: 'hit', label: 'Хит' };
  }

  return { key: '', label: '' };
}

// Краткая сводка по товару: «Название: цена. Статус: …»
function createProductSummary(product) {
  const finalPrice = calculateFinalPrice(product.price, product.discount);
  const status = getProductStatus(product).label || (product.inStock ? 'В наличии' : 'Нет в наличии');

  return `${product.name}: ${formatPrice(finalPrice)}. Статус: ${status}.`;
}

// Краткое описание
function getShortDescription(text, maxLength = 100) {
  if (text.length <= maxLength) {
    return text;
  }

  const cut = text.slice(0, maxLength);

  const sentenceEnd = cut.lastIndexOf('. ');

  if (sentenceEnd > maxLength / 2) {
    return cut.slice(0, sentenceEnd + 1);
  }

  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

// Фильтрация товаров
function filterProducts(list, filters) {
  return list.filter((product) => {
    const finalPrice = calculateFinalPrice(product.price, product.discount);

    const typeOk = filters.types.length === 0 || filters.types.includes(product.type);
    const fromOk = filters.priceFrom === null || finalPrice >= filters.priceFrom;
    const toOk = filters.priceTo === null || finalPrice <= filters.priceTo;
    const stockOk = !filters.inStockOnly || product.inStock;
    const saleOk = !filters.onSaleOnly || product.discount > 0;

    return typeOk && fromOk && toOk && stockOk && saleOk;
  });
}

// Поиск: каждое слово запроса должно встретиться в названии, описании или типе лампы.
function searchProducts(list, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);

  if (words.length === 0) {
    return list;
  }

  return list.filter((product) => {
    const text = `${product.name} ${product.description} ${PRODUCT_TYPES[product.type]}`.toLowerCase();

    return words.every((word) => text.includes(word));
  });
}

// Сортировка: возвращает новый массив, исходный порядок товаров не меняется.
function sortProducts(list, mode) {
  const sorted = list.slice();
  const price = (product) => calculateFinalPrice(product.price, product.discount);

  if (mode === 'price-asc') {
    sorted.sort((a, b) => price(a) - price(b));
  } else if (mode === 'price-desc') {
    sorted.sort((a, b) => price(b) - price(a));
  } else if (mode === 'name') {
    sorted.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  } else if (mode === 'new') {
    sorted.sort((a, b) => Number(b.isNew) - Number(a.isNew));
  }

  return sorted;
}

/* ===============================
   2. Вывод отчёта в консоль
   =============================== */

function logProductReport(list) {
  const first = list[0];

  console.group('Накал: отчёт по товарам');
  console.log('Товар:', first.name);
  console.log('Цена:', formatPrice(first.price));
  console.log('Скидка:', calculateDiscount(first.price, first.discount), '₽');
  console.log('Итоговая цена:', formatPrice(calculateFinalPrice(first.price, first.discount)));
  console.log('Статус:', getProductStatus(first).label || 'без статуса');
  console.log('Описание:', getShortDescription(first.description));
  console.log('Сводка:', createProductSummary(first));

  console.table(list.map((product) => ({
    id: product.id,
    name: product.name,
    price: formatPrice(product.price),
    final: formatPrice(calculateFinalPrice(product.price, product.discount)),
    status: getProductStatus(product).label || '—'
  })));
  console.groupEnd();
}

/* ===============================
   3. Карточки товаров
   =============================== */

function getImageSet(id) {
  const n = String(id).padStart(2, '0');

  return {
    src: `images/lamp-${n}-640.jpg`,
    srcset: `images/lamp-${n}-480.jpg 480w, images/lamp-${n}-640.jpg 640w, images/lamp-${n}-960.jpg 960w`
  };
}

function getPriceHtml(product, className) {
  const finalPrice = calculateFinalPrice(product.price, product.discount);

  if (product.discount > 0) {
    return `<span class="${className}-old"><span class="visually-hidden">Старая цена </span><del>${formatPrice(product.price)}</del></span>
      <span class="${className}-new"><span class="visually-hidden">Цена со скидкой </span>${formatPrice(finalPrice)}</span>`;
  }

  return formatPrice(finalPrice);
}

function createProductCard(product, index = 0, animate = false) {
  const status = getProductStatus(product);
  const image = getImageSet(product.id);
  const link = `product.html?id=${product.id}`;

  const card = document.createElement('article');
  card.className = status.key ? `product-card product-card--${status.key}` : 'product-card';
  if (animate) {
    card.classList.add('product-card--enter');
    card.style.setProperty('--i', Math.min(index, 8));
  }

  card.innerHTML = `
    ${status.label ? `<span class="product-card__badge">${status.label}</span>` : ''}
    <button class="favorite-button${isFavorite(product.id) ? ' is-active' : ''}" type="button" data-favorite="${product.id}"
      aria-pressed="${isFavorite(product.id)}" aria-label="В избранное: ${product.name}">${HEART_ICON}</button>
    <a class="product-card__media" href="${link}" tabindex="-1" aria-hidden="true">
      <img class="product-card__image" src="${image.src}" srcset="${image.srcset}"
        sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
        alt="${product.alt}" width="640" height="480" loading="lazy">
    </a>
    <h3 class="product-card__title"><a class="product-card__link" href="${link}">${product.name}</a></h3>
    <p class="product-card__category">${PRODUCT_TYPES[product.type]}</p>
    <p class="product-card__description">${getShortDescription(product.description)}</p>
    <p class="product-card__price">${getPriceHtml(product, 'product-card__price')}</p>
    <div class="product-card__actions">
      <a class="button product-card__details" href="${link}">Подробнее</a>
      ${product.inStock
        ? `<button class="button button--secondary product-card__button" type="button" data-add-to-cart="${product.id}">В корзину</button>`
        : ''}
    </div>`;

  return card;
}

function renderProducts(container, list, animate = false) {
  container.replaceChildren(...list.map((product, index) => createProductCard(product, index, animate)));
}

/* ===============================
   3.1. Отзывы: карусель
   =============================== */

const STAR_ICONS = ['', '★☆☆☆☆', '★★☆☆☆', '★★★☆☆', '★★★★☆', '★★★★★'];

function createReviewCard(review, productId) {
  const card = document.createElement('article');
  const product = productId ? products.find((item) => item.id === productId) : null;

  card.className = 'review-card carousel__slide';
  card.innerHTML = `
    <p class="review-card__rating" role="img" aria-label="Оценка: ${review.rating} из 5">${STAR_ICONS[review.rating]}</p>
    <blockquote class="review-card__text"></blockquote>
    <p class="review-card__author"></p>
    ${product ? `<p class="review-card__product"><a href="product.html?id=${product.id}">${product.name}</a></p>` : ''}`;

  // Текст отзыва выводим через textContent, а не через innerHTML.
  card.querySelector('.review-card__text').textContent = review.text;
  card.querySelector('.review-card__author').textContent = review.author;

  return card;
}

const ARROW_PREV = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
const ARROW_NEXT = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';

// Карусель на CSS scroll-snap: листается свайпом, колесом, стрелками и точками.
function renderReviewsCarousel(container, reviews, label, productId) {
  const carousel = document.createElement('div');

  carousel.className = 'carousel';
  carousel.setAttribute('role', 'region');
  carousel.setAttribute('aria-roledescription', 'карусель');
  carousel.setAttribute('aria-label', label);

  carousel.innerHTML = `
    <div class="carousel__track" tabindex="0"></div>
    <div class="carousel__controls">
      <button class="carousel__button" type="button" data-carousel="prev" aria-label="Предыдущий отзыв">${ARROW_PREV}</button>
      <div class="carousel__dots"></div>
      <button class="carousel__button" type="button" data-carousel="next" aria-label="Следующий отзыв">${ARROW_NEXT}</button>
    </div>`;

  const track = carousel.querySelector('.carousel__track');
  const dots = carousel.querySelector('.carousel__dots');
  const prev = carousel.querySelector('[data-carousel="prev"]');
  const next = carousel.querySelector('[data-carousel="next"]');
  const controls = carousel.querySelector('.carousel__controls');

  reviews.forEach((review, index) => {
    const slide = createReviewCard(review, review.productId || productId);

    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', 'слайд');
    slide.setAttribute('aria-label', `${index + 1} из ${reviews.length}`);
    track.append(slide);
  });

  const slides = Array.from(track.children);
  const behavior = () => (reduceMotion ? 'auto' : 'smooth');
  const step = () => (slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth);

  function positionsCount() {
    const visible = Math.max(1, Math.round(track.clientWidth / step()));

    return Math.max(1, slides.length - visible + 1);
  }

  function scrollToPosition(index) {
    const target = slides[Math.max(0, Math.min(positionsCount() - 1, index))];

    track.scrollTo({ left: target.offsetLeft - slides[0].offsetLeft, behavior: behavior() });
  }

  function currentPosition() {
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;

    return atEnd ? positionsCount() - 1 : Math.min(positionsCount() - 1, Math.round(track.scrollLeft / step()));
  }

  function renderDots() {
    const count = positionsCount();

    if (dots.children.length === count) {
      return;
    }

    dots.replaceChildren(...Array.from({ length: count }, (_, index) => {
      const dot = document.createElement('button');

      dot.className = 'carousel__dot';
      dot.type = 'button';
      dot.setAttribute('aria-label', `Отзыв ${index + 1}`);
      dot.addEventListener('click', () => {
        scrollToPosition(index);
        restartAutoplay();
      });

      return dot;
    }));
  }

  function update() {
    renderDots();

    const overflow = track.scrollWidth > track.clientWidth + 1;
    const index = currentPosition();

    controls.hidden = !overflow;
    prev.disabled = index <= 0;
    next.disabled = index >= positionsCount() - 1;

    Array.from(dots.children).forEach((dot, dotIndex) => {
      dot.classList.toggle('is-active', dotIndex === index);
      dot.toggleAttribute('aria-current', dotIndex === index);
    });
  }

  let timer = null;
  let hovered = false;
  let inView = true;

  function tick() {
    if (hovered || !inView || document.hidden || track.scrollWidth <= track.clientWidth + 1) {
      return;
    }

    const index = currentPosition();

    scrollToPosition(index >= positionsCount() - 1 ? 0 : index + 1);
  }

  function restartAutoplay() {
    clearInterval(timer);

    if (!reduceMotion) {
      timer = setInterval(tick, 5000);
    }
  }

  prev.addEventListener('click', () => {
    scrollToPosition(currentPosition() - 1);
    restartAutoplay();
  });
  next.addEventListener('click', () => {
    scrollToPosition(currentPosition() + 1);
    restartAutoplay();
  });
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);

  carousel.addEventListener('pointerenter', (event) => { hovered = event.pointerType === 'mouse'; });
  carousel.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') {
      hovered = false;
      restartAutoplay();
    }
  });
  carousel.addEventListener('focusin', () => { hovered = true; });
  carousel.addEventListener('focusout', () => { hovered = false; restartAutoplay(); });
  carousel.addEventListener('touchstart', () => { hovered = true; }, { passive: true });
  carousel.addEventListener('touchend', () => { hovered = false; restartAutoplay(); }, { passive: true });

  new IntersectionObserver((entries) => {
    inView = entries[0].isIntersecting;
  }).observe(carousel);

  container.replaceChildren(carousel);
  update();
  restartAutoplay();
}

const homeReviews = document.getElementById('home-reviews');

if (homeReviews) {
  renderReviewsCarousel(homeReviews, HOME_REVIEWS, 'Отзывы покупателей');
}

/* ===============================
   4. Страницы: главная, каталог, товар
   =============================== */

// Главная: популярные товары (хиты).
const popularGrid = document.getElementById('popular-grid');

if (popularGrid) {
  const hits = products.filter((product) => product.isHit);
  const rest = products.filter((product) => !product.isHit && product.inStock);

  renderProducts(popularGrid, hits.concat(rest).slice(0, 4), true);
}

// Каталог: фильтр.
const catalogGrid = document.getElementById('catalog-grid');
const catalogForm = document.getElementById('catalog-form');
const filtersDetails = document.getElementById('filters-details');

// Фильтры сворачиваются на телефоне и планшете; от 1024px всегда раскрыты.
if (filtersDetails) {
  const wideScreen = window.matchMedia('(min-width: 1024px)');

  wideScreen.addEventListener('change', () => {
    filtersDetails.open = wideScreen.matches;
  });

  filtersDetails.querySelector('summary').addEventListener('click', (event) => {
    if (wideScreen.matches) {
      event.preventDefault();
    }
  });
}

if (catalogGrid && catalogForm) {
  const countText = document.getElementById('catalog-count');
  const emptyText = document.getElementById('catalog-empty');
  const searchInput = document.getElementById('catalog-search');
  const sortSelect = document.getElementById('catalog-sort');

  let firstRender = true;
  const readNumber = (value) => (value === '' ? null : Number(value));

  const applyFilters = () => {
    const data = new FormData(catalogForm);

    const filters = {
      types: data.getAll('type'),
      priceFrom: readNumber(data.get('price-from')),
      priceTo: readNumber(data.get('price-to')),
      inStockOnly: data.has('in-stock'),
      onSaleOnly: data.has('on-sale')
    };

    const filtered = filterProducts(products, filters);
    const result = sortProducts(searchProducts(filtered, searchInput.value), sortSelect.value);

    renderProducts(catalogGrid, result, firstRender);
    firstRender = false;
    emptyText.hidden = result.length > 0;
    countText.textContent = `Найдено товаров: ${result.length} из ${products.length}`;
  };

  catalogForm.addEventListener('submit', (event) => {
    event.preventDefault();
    applyFilters();
  });

  catalogForm.addEventListener('reset', () => {
    searchInput.value = '';
    sortSelect.value = 'default';
    setTimeout(applyFilters, 0);
  });

  searchInput.addEventListener('input', applyFilters);
  sortSelect.addEventListener('change', applyFilters);

  const typeFromUrl = new URLSearchParams(window.location.search).get('type');

  if (typeFromUrl) {
    const checkbox = catalogForm.querySelector(`input[name="type"][value="${typeFromUrl}"]`);

    if (checkbox) {
      checkbox.checked = true;
    }
  }

  applyFilters();
}

// Страница товара: данные берём из массива по ?id=.
const productPage = document.getElementById('product-page');

if (productPage) {
  const id = Number(new URLSearchParams(window.location.search).get('id')) || 1;
  const product = products.find((item) => item.id === id);

  if (!product) {
    document.title = 'Товар не найден — Накал';
    productPage.innerHTML = `
      <section class="section">
        <h1>Товар не найден</h1>
        <p>Возможно, ссылка устарела. Вернитесь в каталог и выберите лампу заново.</p>
        <a class="button" href="catalog.html">Перейти в каталог</a>
      </section>`;
  } else {
    productPage.innerHTML = createProductPageHtml(product);
    document.title = `${product.name} — Накал`;

    const related = products.filter((item) => item.id !== product.id && item.type === product.type);
    const others = products.filter((item) => item.id !== product.id && item.type !== product.type);

    renderProducts(document.getElementById('related-grid'), related.concat(others).slice(0, 3), true);
    renderReviewsCarousel(document.getElementById('product-reviews'), REVIEWS[product.id], `Отзывы о товаре: ${product.name}`);
  }
}

function createProductPageHtml(product) {
  const status = getProductStatus(product);
  const image = getImageSet(product.id);
  const article = `NK-${String(product.id).padStart(4, '0')}`;

  const rows = Object.entries(product.specs)
    .map(([name, value]) => `<tr><th class="product-table__cell" scope="row">${name}</th><td class="product-table__cell">${value}</td></tr>`)
    .join('');

  const kit = PRODUCT_KITS[product.type]
    .map((item) => `<li class="product-details__item">${item};</li>`)
    .join('')
    .replace(/;<\/li>$/, '.</li>');

  return `
    <nav class="breadcrumbs" aria-label="Хлебные крошки">
      <a class="breadcrumbs__link" href="index.html">Главная</a>
      <a class="breadcrumbs__link" href="catalog.html">Каталог</a>
      <span class="breadcrumbs__current" aria-current="page">${product.name}</span>
    </nav>

    <section class="section">
      <article class="product-details">
        <img class="product-details__image" src="${image.src}" srcset="${image.srcset}"
          sizes="(max-width: 767px) 100vw, 50vw" alt="${product.alt}" width="640" height="480">

        <div class="product-details__info">
          ${status.label ? `<p class="product-details__badge product-details__badge--${status.key}">${status.label}</p>` : ''}
          <h1 class="product-details__title">${product.name}</h1>
          <p class="product-details__category">${PRODUCT_TYPES[product.type]}, артикул ${article}</p>
          <p class="product-details__description">${product.description}</p>

          <h2 class="product-details__subtitle">Комплектация</h2>
          <ul class="product-details__list">${kit}</ul>

          <p class="product-details__price">${getPriceHtml(product, 'product-details__price')}</p>
          <p class="product-details__availability${product.inStock ? '' : ' product-details__availability--no'}">
            ${product.inStock ? 'В наличии' : 'Нет в наличии'}
          </p>
          <div class="product-card__actions">
            ${product.inStock
              ? `<button class="button" type="button" data-add-to-cart="${product.id}">В корзину</button>`
              : ''}
            <button class="button button--secondary favorite-button favorite-button--text${isFavorite(product.id) ? ' is-active' : ''}" type="button"
              data-favorite="${product.id}" aria-pressed="${isFavorite(product.id)}">${HEART_ICON}<span class="favorite-button__label">${isFavorite(product.id) ? 'В избранном' : 'В избранное'}</span></button>
          </div>
        </div>
      </article>
    </section>

    <section class="section">
      <div class="table-wrapper">
        <table class="product-table">
          <caption class="product-table__caption">Характеристики товара</caption>
          <thead>
            <tr>
              <th class="product-table__heading" scope="col">Параметр</th>
              <th class="product-table__heading" scope="col">Значение</th>
            </tr>
          </thead>
          <tbody>
            <tr><th class="product-table__cell" scope="row">Артикул</th><td class="product-table__cell">${article}</td></tr>
            <tr><th class="product-table__cell" scope="row">Тип</th><td class="product-table__cell">${PRODUCT_TYPES[product.type]}</td></tr>
            ${rows}
            <tr><th class="product-table__cell" scope="row">Гарантия</th><td class="product-table__cell">2 года</td></tr>
            <tr><th class="product-table__cell" scope="row">Срок доставки</th><td class="product-table__cell">1–3 дня по Москве, 3–7 дней по России</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="section">
      <h2 class="section__title">Отзывы покупателей</h2>

      <div id="product-reviews"></div>
    </section>

    <section class="section">
      <h2 class="section__title">Похожие товары</h2>
      <div class="products-grid" id="related-grid"></div>
    </section>`;
}

logProductReport(products);

// Проверочный блок на странице каталога: текст выводится через textContent, не через innerHTML.
const jsMessage = document.querySelector('.js-message');
const productOutput = document.querySelector('.product-output');

if (jsMessage) {
  jsMessage.textContent = 'JavaScript подключён корректно.';
}

if (productOutput) {
  productOutput.textContent = createProductSummary(products[0]);
}

/* ===============================
   5. Заказ: общие функции
   =============================== */

const DELIVERY_PRICE = 500;
const FREE_DELIVERY_FROM = 10000;
const MAX_QUANTITY = 10;

// Стоимость доставки: курьер платный до 10 000 ₽, самовывоз бесплатный.
function calculateDelivery(subtotal, method) {
  if (method !== 'courier') {
    return 0;
  }

  return subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_PRICE;
}

function readQuantity(input) {
  const value = Math.floor(Number(input.value)) || 1;
  return Math.min(MAX_QUANTITY, Math.max(1, value));
}

// Мини-карточка товара для сводки заказа.
function createOrderItemHtml(product, quantity) {
  const unit = calculateFinalPrice(product.price, product.discount);

  return `
    <img class="order-item__image" src="${getImageSet(product.id).src}" alt="${product.alt}" width="96" height="72">
    <div class="order-item__info">
      <p class="order-item__name">${product.name}</p>
      <p class="order-item__meta">${PRODUCT_TYPES[product.type]}</p>
      <p class="order-item__price">${formatPrice(unit)} × ${quantity}</p>
    </div>`;
}

// Проверка формы: помечаем неверные поля через aria-invalid.
function validateForm(form) {
  const elements = Array.from(form.elements).filter((element) => element.willValidate);

  elements.forEach((element) => element.removeAttribute('aria-invalid'));

  if (form.checkValidity()) {
    return true;
  }

  elements.forEach((element) => {
    if (!element.checkValidity()) {
      element.setAttribute('aria-invalid', 'true');
    }
  });

  form.reportValidity();
  return false;
}

/* ===============================
   6. Страница корзины
   =============================== */

const cartPage = document.getElementById('cart-page');

if (cartPage) {
  const cartList = document.getElementById('cart-list');
  const cartEmpty = document.getElementById('cart-empty');
  const cartContent = document.getElementById('cart-content');

  const createCartItem = ({ product, quantity }) => {
    const unit = calculateFinalPrice(product.price, product.discount);
    const link = `product.html?id=${product.id}`;
    const item = document.createElement('li');

    item.className = 'cart-item';
    item.dataset.id = product.id;
    item.innerHTML = `
      <a class="cart-item__media" href="${link}" tabindex="-1" aria-hidden="true">
        <img class="cart-item__image" src="${getImageSet(product.id).src}" alt="${product.alt}" width="96" height="72">
      </a>
      <div class="cart-item__info">
        <a class="cart-item__name" href="${link}">${product.name}</a>
        <p class="cart-item__meta">${PRODUCT_TYPES[product.type]}</p>
        <p class="cart-item__price">${product.discount > 0 ? `<del class="cart-item__old">${formatPrice(product.price)}</del> ` : ''}${formatPrice(unit)}</p>
      </div>
      <div class="cart-item__controls">
        <div class="qty">
          <button class="qty__button" type="button" data-cart-step="-1" aria-label="Уменьшить количество: ${product.name}">−</button>
          <input class="qty__input" type="number" min="1" max="${MAX_QUANTITY}" value="${quantity}" inputmode="numeric" data-cart-qty aria-label="Количество: ${product.name}">
          <button class="qty__button" type="button" data-cart-step="1" aria-label="Увеличить количество: ${product.name}">+</button>
        </div>
        <p class="cart-item__total">${formatPrice(unit * quantity)}</p>
        <button class="cart-item__remove" type="button" data-cart-remove aria-label="Удалить из корзины: ${product.name}">Удалить</button>
      </div>`;

    return item;
  };

  const renderCart = () => {
    const items = getCartItems();
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + calculateFinalPrice(item.product.price, item.product.discount) * item.quantity, 0);
    const savings = items.reduce((sum, item) => sum + calculateDiscount(item.product.price, item.product.discount) * item.quantity, 0);

    cartEmpty.hidden = items.length > 0;
    cartContent.hidden = items.length === 0;
    cartList.replaceChildren(...items.map(createCartItem));

    document.getElementById('cart-count-label').textContent = `Товары (${count} шт.)`;
    document.getElementById('cart-subtotal').textContent = formatPrice(subtotal + savings);
    document.getElementById('cart-savings-row').hidden = savings === 0;
    document.getElementById('cart-savings').textContent = `−${formatPrice(savings)}`;
    document.getElementById('cart-total').textContent = formatPrice(subtotal);
    document.getElementById('cart-delivery-note').textContent = subtotal >= FREE_DELIVERY_FROM
      ? 'Доставка курьером бесплатна. Самовывоз тоже бесплатный.'
      : `До бесплатной доставки курьером не хватает ${formatPrice(FREE_DELIVERY_FROM - subtotal)}. Самовывоз бесплатный.`;
  };

  const setQuantity = (id, quantity) => {
    const list = getCart();
    const entry = list.find((item) => item.id === id);

    if (!entry) {
      return;
    }

    entry.quantity = Math.min(MAX_QUANTITY, Math.max(1, quantity));
    saveCart(list);
    renderCart();
  };

  cartList.addEventListener('click', (event) => {
    const row = event.target.closest('.cart-item');
    const stepButton = event.target.closest('[data-cart-step]');
    const removeButton = event.target.closest('[data-cart-remove]');

    if (!row) {
      return;
    }

    const id = Number(row.dataset.id);

    if (stepButton) {
      const entry = getCart().find((item) => item.id === id);
      const step = Number(stepButton.dataset.cartStep);

      if (entry.quantity + step < 1) {
        saveCart(getCart().filter((item) => item.id !== id));
        renderCart();
        return;
      }

      setQuantity(id, entry.quantity + step);
      cartList.querySelector(`[data-id="${id}"] [data-cart-step="${step}"]`)?.focus();
    }

    if (removeButton) {
      saveCart(getCart().filter((item) => item.id !== id));
      renderCart();
    }
  });

  cartList.addEventListener('change', (event) => {
    const input = event.target.closest('[data-cart-qty]');

    if (input) {
      setQuantity(Number(input.closest('.cart-item').dataset.id), Math.floor(Number(input.value)) || 1);
    }
  });

  document.getElementById('cart-clear').addEventListener('click', () => {
    saveCart([]);
    renderCart();
  });

  renderCart();
}

/* ===============================
   7. Страница оформления заказа
   =============================== */

const orderForm = document.getElementById('order-form');

if (orderForm) {
  const productSelect = document.getElementById('order-product');
  const qtyInput = document.getElementById('order-qty');
  const deliveryFields = document.getElementById('delivery-fields');
  const summaryItem = document.getElementById('summary-item');
  const submitButton = document.getElementById('order-submit');
  const success = document.getElementById('order-success');

  const fromCart = new URLSearchParams(window.location.search).get('from') === 'cart' && getCart().length > 0;

  products.forEach((product) => {
    const option = document.createElement('option');
    const price = formatPrice(calculateFinalPrice(product.price, product.discount));

    option.value = product.id;
    option.textContent = product.inStock ? `${product.name}, ${price}` : `${product.name}, нет в наличии`;
    option.disabled = !product.inStock;
    productSelect.append(option);
  });

  fillFromProfile(orderForm, { name: 'name', phone: 'phone', email: 'email', city: 'city' });

  if (fromCart) {
    document.getElementById('order-product-fieldset').hidden = true;
    productSelect.disabled = true;
    qtyInput.disabled = true;
    summaryItem.className = 'order-items';
  }

  const idFromUrl = Number(new URLSearchParams(window.location.search).get('id'));
  const preselected = products.find((product) => product.id === idFromUrl && product.inStock);

  if (preselected) {
    productSelect.value = preselected.id;
  }

  const updateSummary = () => {
    const product = products.find((item) => item.id === Number(productSelect.value));
    const quantity = readQuantity(qtyInput);
    const method = orderForm.elements.delivery.value;
    const isCourier = method === 'courier';

    deliveryFields.hidden = !isCourier;
    deliveryFields.querySelectorAll('input').forEach((input) => {
      input.disabled = !isCourier;
    });

    if (fromCart) {
      const items = getCartItems();
      const cartSubtotal = items.reduce((sum, item) => sum + calculateFinalPrice(item.product.price, item.product.discount) * item.quantity, 0);
      const cartDelivery = calculateDelivery(cartSubtotal, method);
      const cartTotal = cartSubtotal + cartDelivery;

      summaryItem.innerHTML = items.map((item) => `<div class="order-item">${createOrderItemHtml(item.product, item.quantity)}</div>`).join('');
      document.getElementById('summary-subtotal').textContent = formatPrice(cartSubtotal);
      document.getElementById('summary-delivery').textContent = cartDelivery === 0 ? 'Бесплатно' : formatPrice(cartDelivery);
      document.getElementById('summary-total').textContent = formatPrice(cartTotal);
      submitButton.textContent = `Оформить заказ · ${formatPrice(cartTotal)}`;

      return {
        label: items.map((item) => `${item.product.name} × ${item.quantity}`).join(', '),
        name: items.map((item) => (item.quantity > 1 ? `${item.product.name} × ${item.quantity}` : item.product.name)).join(', '),
        quantity: items.reduce((sum, item) => sum + item.quantity, 0),
        delivery: cartDelivery,
        total: cartTotal,
        isCourier
      };
    }

    if (!product) {
      summaryItem.innerHTML = '<p class="order-summary__empty">Выберите лампу, чтобы увидеть состав заказа.</p>';
      document.getElementById('summary-subtotal').textContent = formatPrice(0);
      document.getElementById('summary-delivery').textContent = formatPrice(0);
      document.getElementById('summary-total').textContent = formatPrice(0);
      submitButton.textContent = 'Оформить заказ';
      return null;
    }

    const subtotal = calculateFinalPrice(product.price, product.discount) * quantity;
    const delivery = calculateDelivery(subtotal, method);

    summaryItem.innerHTML = createOrderItemHtml(product, quantity);
    document.getElementById('summary-subtotal').textContent = formatPrice(subtotal);
    document.getElementById('summary-delivery').textContent = delivery === 0 ? 'Бесплатно' : formatPrice(delivery);
    document.getElementById('summary-total').textContent = formatPrice(subtotal + delivery);
    submitButton.textContent = `Оформить заказ · ${formatPrice(subtotal + delivery)}`;

    return { label: `${product.name} × ${quantity}`, name: product.name, quantity, delivery, total: subtotal + delivery, isCourier };
  };

  orderForm.addEventListener('input', updateSummary);
  orderForm.addEventListener('change', updateSummary);

  orderForm.querySelectorAll('.qty__button').forEach((button) => {
    button.addEventListener('click', () => {
      const next = readQuantity(qtyInput) + Number(button.dataset.step);

      qtyInput.value = Math.min(MAX_QUANTITY, Math.max(1, next));
      updateSummary();
    });
  });

  orderForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const order = updateSummary();

    if (!validateForm(orderForm) || !order) {
      return;
    }

    const number = createOrderNumber();
    const way = order.isCourier ? 'Доставим курьером' : 'Заберёте в шоуруме на Тверской, 12';

    document.getElementById('order-success-text').textContent =
      `Заказ № ${number}: ${order.label}, итого ${formatPrice(order.total)}. ` +
      `${way}. Менеджер свяжется с вами для подтверждения.`;

    saveOrder({
      number,
      date: new Date().toLocaleDateString('ru-RU'),
      product: order.name,
      quantity: order.quantity,
      delivery: order.isCourier ? 'Курьер' : 'Самовывоз',
      total: order.total
    });

    if (fromCart) {
      saveCart([]);
    }

    orderForm.hidden = true;
    success.hidden = false;
    document.getElementById('order-success-title').focus();
  });

  updateSummary();
}

/* ===============================
   8. Личный кабинет
   =============================== */

const tabs = Array.from(document.querySelectorAll('.tabs__tab'));

if (tabs.length) {
  const selectTab = (tab) => {
    tabs.forEach((item) => {
      const active = item === tab;

      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
    });
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));

    tab.addEventListener('keydown', (event) => {
      const next = {
        ArrowRight: tabs[(index + 1) % tabs.length],
        ArrowLeft: tabs[(index - 1 + tabs.length) % tabs.length],
        Home: tabs[0],
        End: tabs[tabs.length - 1]
      }[event.key];

      if (next) {
        event.preventDefault();
        next.focus();
        selectTab(next);
      }
    });
  });

  const fromHash = tabs.find((tab) => tab.id === `tab-${window.location.hash.slice(1)}`);
  selectTab(fromHash || tabs[0]);

  const favoritesGrid = document.getElementById('favorites-grid');
  const favoritesEmpty = document.getElementById('favorites-empty');

  let firstFavorites = true;

  onFavoritesChange = () => {
    const ids = getFavorites();
    const list = products.filter((product) => ids.includes(product.id));

    favoritesEmpty.hidden = list.length > 0;
    renderProducts(favoritesGrid, list, firstFavorites);
    firstFavorites = false;
  };

  onFavoritesChange();

  const orders = getOrders();

  document.getElementById('orders-empty').hidden = orders.length > 0;
  document.getElementById('orders-wrap').hidden = orders.length === 0;
  // Данные заказов лежат в localStorage, поэтому строки таблицы собираем через textContent.
  const ordersList = document.getElementById('orders-list');

  ordersList.textContent = '';

  orders.forEach((order) => {
    const row = document.createElement('tr');
    const values = [order.number, order.date, order.product, order.quantity, order.delivery, formatPrice(order.total), 'Новый'];

    values.forEach((value, index) => {
      const cell = document.createElement(index === 0 ? 'th' : 'td');

      cell.className = 'product-table__cell';
      cell.textContent = value;

      if (index === 0) {
        cell.scope = 'row';
      }

      row.append(cell);
    });

    ordersList.append(row);
  });

  const profileForm = document.getElementById('profile-form');
  const profileSuccess = document.getElementById('profile-success');
  const profile = getProfile();

  Object.keys(profile).forEach((key) => {
    const field = profileForm.elements[key];

    if (!field) {
      return;
    }

    if (field.type === 'checkbox') {
      field.checked = Boolean(profile[key]);
    } else {
      field.value = profile[key];
    }
  });

  profileForm.addEventListener('submit', (event) => {
    event.preventDefault();
    profileSuccess.hidden = true;

    if (!validateForm(profileForm)) {
      return;
    }

    writeStorage(PROFILE_KEY, {
      name: profileForm.elements.name.value.trim(),
      email: profileForm.elements.email.value.trim(),
      phone: profileForm.elements.phone.value.trim(),
      city: profileForm.elements.city.value.trim(),
      news: profileForm.elements.news.checked
    });

    profileSuccess.hidden = false;
  });
}

/* ===============================
   9. Вопрос менеджеру (кнопка чата)
   =============================== */

const managerDialog = document.getElementById('manager-dialog');

if (managerDialog) {
  const managerForm = document.getElementById('manager-form');
  const managerSuccess = document.getElementById('manager-success');

  document.querySelectorAll('[data-open-manager]').forEach((button) => {
    button.addEventListener('click', () => {
      managerForm.reset();
      fillFromProfile(managerForm, { name: 'name', email: 'email' });
      managerForm.hidden = false;
      managerSuccess.hidden = true;
      managerDialog.showModal();
    });
  });

  managerForm.addEventListener('submit', (event) => {
    event.preventDefault();

    if (!validateForm(managerForm)) {
      return;
    }

    managerForm.hidden = true;
    managerSuccess.hidden = false;
  });

  document.getElementById('close-manager').addEventListener('click', () => managerDialog.close());
  document.getElementById('close-manager-icon').addEventListener('click', () => managerDialog.close());

  managerDialog.addEventListener('click', (event) => {
    if (event.target !== managerDialog) {
      return;
    }

    const rect = managerDialog.getBoundingClientRect();

    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
      managerDialog.close();
    }
  });
}

/* ===============================
   10. Кнопка «Наверх»
   =============================== */

const toTop = document.querySelector('.to-top');

if (toTop) {
  const chatButton = document.querySelector('.chat-button');

  const updateToTop = () => {
    const scrolled = window.scrollY >= 300;

    toTop.classList.toggle('to-top--hidden', !scrolled);

    if (chatButton) {
      chatButton.classList.toggle('chat-button--raised', scrolled);
    }
  };

  window.addEventListener('scroll', updateToTop, { passive: true });
  updateToTop();
}

/* ===============================
   9. Анимации: появление блоков, числа, FAQ
   =============================== */

// Блоки с классом reveal появляются, когда попадают на экран; числа в [data-count] «прокручиваются».
function yearsWord(n) {
  if (n % 10 === 1 && n % 100 !== 11) {
    return 'год';
  }

  return [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'года' : 'лет';
}

function formatCounter(element, value) {
  const prefix = element.dataset.prefix || '';
  const suffix = element.dataset.suffix || '';
  const years = element.hasAttribute('data-years') ? ` ${yearsWord(value)}` : '';

  return `${prefix}${value}${suffix}${years}`;
}

function animateCounter(element) {
  const target = Number(element.dataset.count);
  const duration = 1600;
  const start = performance.now();

  const frame = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);

    element.textContent = formatCounter(element, Math.round(target * eased));

    if (progress < 1) {
      requestAnimationFrame(frame);
    }
  };

  requestAnimationFrame(frame);
}

const animatedItems = document.querySelectorAll('.reveal, [data-count]');

if (animatedItems.length) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) {
        return;
      }

      entry.target.classList.add('is-visible');

      if (entry.target.dataset.count) {
        animateCounter(entry.target);
      }

      observer.unobserve(entry.target);
    });
  }, { threshold: 0.3 });

  animatedItems.forEach((element) => {
    element.style.setProperty('--i', Array.from(element.parentElement.children).indexOf(element));

    if (reduceMotion) {
      element.classList.add('is-visible');
      return;
    }

    if (element.dataset.count) {
      element.textContent = formatCounter(element, 0);
    }

    observer.observe(element);
  });
}

// FAQ: плавное раскрытие и закрытие ответа.
document.querySelectorAll('.faq__item').forEach((details) => {
  const summary = details.querySelector('summary');

  summary.addEventListener('click', (event) => {
    if (reduceMotion) {
      return;
    }

    event.preventDefault();

    const style = getComputedStyle(details);
    const extra = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) +
      parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
    const closedHeight = summary.offsetHeight + extra;
    const opening = !details.open;

    if (details.animation) {
      details.animation.cancel();
    }

    details.style.overflow = 'hidden';

    if (opening) {
      details.open = true;
    }

    const openHeight = opening ? details.offsetHeight : details.offsetHeight;
    const from = opening ? closedHeight : openHeight;
    const to = opening ? openHeight : closedHeight;

    details.animation = details.animate(
      { height: [`${from}px`, `${to}px`] },
      { duration: 300, easing: 'ease' }
    );

    details.animation.onfinish = () => {
      details.open = opening;
      details.style.overflow = '';
      details.animation = null;
    };
  });
});

