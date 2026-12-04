import { getPublicImageUrl, isSupabaseConfigured, supabase } from './supabase.js';

const foodGrid = document.querySelector('#food-grid');
const foodFilters = document.querySelector('#food-filters');
const foodStatus = document.querySelector('#food-status');
const eventsGrid = document.querySelector('#events-grid');
const eventFilters = document.querySelector('#event-filters');
const eventsStatus = document.querySelector('#events-status');
const mediaStatus = document.querySelector('#media-status');
const dialog = document.querySelector('#content-dialog');

let foods = [];
let events = [];
let selectedFoodCategory = 'all';
let selectedEventFilter = 'upcoming';

const dateFormatter = new Intl.DateTimeFormat('en-ZA', {
  dateStyle: 'medium',
});
const timeFormatter = new Intl.DateTimeFormat('en-ZA', {
  hour: 'numeric',
  minute: '2-digit',
});
const dateTimeFormatter = new Intl.DateTimeFormat('en-ZA', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function setStatus(element, message, { kind = 'info', retry } = {}) {
  element.replaceChildren();
  element.className = `content-state content-state-${kind}`;
  element.append(makeElement('span', '', message));

  if (retry) {
    const button = makeElement('button', 'text-button', 'Try again');
    button.type = 'button';
    button.addEventListener('click', retry, { once: true });
    element.append(button);
  }

  element.hidden = false;
}

function clearStatus(element) {
  element.replaceChildren();
  element.hidden = true;
}

function createImage(path, alt, className = '') {
  if (!path) return makeElement('div', `content-image-placeholder ${className}`, 'CHILL ZONE');

  const imageUrl = getPublicImageUrl(path);
  if (!imageUrl) return makeElement('div', `content-image-placeholder ${className}`, 'CHILL ZONE');

  const image = makeElement('img', className);
  image.src = imageUrl;
  image.alt = alt || '';
  image.loading = 'lazy';
  image.decoding = 'async';
  image.addEventListener(
    'error',
    () => image.replaceWith(makeElement('div', `content-image-placeholder ${className}`, 'CHILL ZONE')),
    { once: true },
  );
  return image;
}

function safeActionUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;

  try {
    const url = new URL(value, window.location.origin);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

function formatPrice(item) {
  if (item.price === null || item.price === undefined || item.price === '') return 'Ask in store';

  const value = Number(item.price);
  if (!Number.isFinite(value)) return 'Ask in store';

  try {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: item.currency || 'ZAR',
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${item.currency || 'ZAR'} ${value.toFixed(2)}`;
  }
}

function formatEventDate(event) {
  const start = new Date(event.starts_at);
  if (Number.isNaN(start.getTime())) return 'Date to be announced';

  if (!event.ends_at) {
    return `${dateFormatter.format(start)} · ${timeFormatter.format(start)}`;
  }

  const end = new Date(event.ends_at);
  if (Number.isNaN(end.getTime())) {
    return `${dateFormatter.format(start)} · ${timeFormatter.format(start)}`;
  }

  if (start.toDateString() === end.toDateString()) {
    return `${dateFormatter.format(start)} · ${timeFormatter.format(start)}–${timeFormatter.format(end)}`;
  }

  return `${dateTimeFormatter.format(start)} – ${dateTimeFormatter.format(end)}`;
}

function setImageSource(image, media) {
  const imageUrl = getPublicImageUrl(media.image_path);
  if (!imageUrl) return;
  image.src = imageUrl;
  image.alt = media.alt_text || '';
  if (/^[\w% .-]+$/.test(media.object_position || '')) {
    image.style.objectPosition = media.object_position;
  }
  image.hidden = false;
}

async function loadMedia() {
  const { data, error } = await supabase
    .from('landing_media')
    .select('media_key, image_path, alt_text, object_position')
    .eq('is_published', true);

  if (error) throw error;

  const mediaByKey = new Map((data || []).map(item => [item.media_key, item]));
  document.querySelectorAll('[data-media-key]').forEach(image => {
    const media = mediaByKey.get(image.dataset.mediaKey);
    if (media) setImageSource(image, media);
  });

  if (mediaByKey.size) clearStatus(mediaStatus);
  else clearStatus(mediaStatus);
}

function openDetails({ eyebrow, title, description, meta, imagePath, imageAlt, actionLabel, actionUrl }) {
  const dialogEyebrow = dialog.querySelector('[data-dialog-eyebrow]');
  const dialogTitle = dialog.querySelector('[data-dialog-title]');
  const dialogDescription = dialog.querySelector('[data-dialog-description]');
  const dialogMeta = dialog.querySelector('[data-dialog-meta]');
  const dialogImage = dialog.querySelector('[data-dialog-image]');
  const dialogAction = dialog.querySelector('[data-dialog-action]');

  dialogEyebrow.textContent = eyebrow;
  dialogTitle.textContent = title;
  dialogDescription.textContent = description || 'More details coming soon.';
  dialogMeta.textContent = meta || '';
  dialogMeta.hidden = !meta;
  dialogImage.replaceChildren(createImage(imagePath, imageAlt, 'dialog-image'));

  const safeUrl = safeActionUrl(actionUrl);
  if (safeUrl && actionLabel) {
    dialogAction.href = safeUrl;
    dialogAction.textContent = actionLabel;
    dialogAction.hidden = false;
  } else {
    dialogAction.removeAttribute('href');
    dialogAction.hidden = true;
  }

  dialog.showModal();
}

function createFilterButton(group, label, value, selectedValue, onSelect) {
  const button = makeElement('button', 'filter-button', label);
  button.type = 'button';
  button.dataset.value = value;
  button.setAttribute('aria-pressed', String(value === selectedValue));
  button.addEventListener('click', () => onSelect(value));
  group.append(button);
  return button;
}

function renderFoodFilters() {
  const categories = [...new Set(foods.map(item => item.category).filter(Boolean))];
  foodFilters.replaceChildren();

  if (categories.length < 2) {
    foodFilters.hidden = true;
    return;
  }

  createFilterButton(foodFilters, 'All', 'all', selectedFoodCategory, selectFoodCategory);
  categories.forEach(category => {
    createFilterButton(foodFilters, category, category, selectedFoodCategory, selectFoodCategory);
  });
  foodFilters.hidden = false;
}

function selectFoodCategory(category) {
  selectedFoodCategory = category;
  foodFilters.querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.value === category));
  });
  renderFoods();
}

function createFoodCard(item) {
  const article = makeElement('article', 'food-card');
  article.append(createImage(item.image_path, item.image_alt || item.name, 'content-card-image'));

  const copy = makeElement('div', 'food-copy');
  const label = makeElement('p', 'card-label', item.is_available ? item.category : `${item.category} · Unavailable`);
  const titleRow = makeElement('div', 'content-title-row');
  const title = makeElement('h3', '', item.name);
  const price = makeElement('span', 'price', formatPrice(item));
  titleRow.append(title, price);
  copy.append(label, titleRow);

  if (item.description) copy.append(makeElement('p', 'content-description', item.description));

  const actions = makeElement('div', 'content-card-actions');
  const details = makeElement('button', 'details-button', 'View details');
  details.type = 'button';
  details.addEventListener('click', () => {
    openDetails({
      eyebrow: item.category,
      title: item.name,
      description: item.description,
      meta: item.is_available ? formatPrice(item) : `${formatPrice(item)} · Currently unavailable`,
      imagePath: item.image_path,
      imageAlt: item.image_alt || item.name,
      actionLabel: item.action_label,
      actionUrl: item.is_available ? item.action_url : null,
    });
  });
  actions.append(details);

  const actionUrl = safeActionUrl(item.action_url);
  if (actionUrl && item.action_label && item.is_available) {
    const action = makeElement('a', 'content-action-link', item.action_label);
    action.href = actionUrl;
    action.target = '_blank';
    action.rel = 'noopener noreferrer';
    actions.append(action);
  }

  copy.append(actions);
  article.append(copy);
  return article;
}

function renderFoods() {
  const visibleFoods = selectedFoodCategory === 'all'
    ? foods
    : foods.filter(item => item.category === selectedFoodCategory);

  foodGrid.replaceChildren(...visibleFoods.map(createFoodCard));

  if (foods.length === 0) {
    setStatus(foodStatus, 'The menu is getting ready. Check back soon.');
  } else if (visibleFoods.length === 0) {
    setStatus(foodStatus, 'There are no items in this category right now.');
  } else {
    clearStatus(foodStatus);
  }
}

async function loadFoods() {
  const { data, error } = await supabase
    .from('landing_foods')
    .select('id, name, category, description, price, currency, image_path, image_alt, action_label, action_url, is_available, display_order')
    .eq('is_published', true)
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw error;

  foods = data || [];
  if (!foods.some(item => item.category === selectedFoodCategory)) selectedFoodCategory = 'all';
  renderFoodFilters();
  renderFoods();
}

function eventFilterButtons() {
  eventFilters.replaceChildren();
  createFilterButton(eventFilters, 'Upcoming', 'upcoming', selectedEventFilter, selectEventFilter);
  createFilterButton(eventFilters, 'Past', 'past', selectedEventFilter, selectEventFilter);
  createFilterButton(eventFilters, 'All events', 'all', selectedEventFilter, selectEventFilter);
  eventFilters.hidden = events.length === 0;
}

function selectEventFilter(filter) {
  selectedEventFilter = filter;
  eventFilters.querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.value === filter));
  });
  renderEvents();
}

function createEventCard(event) {
  const article = makeElement('article', 'event-card');
  article.append(createImage(event.image_path, event.image_alt || event.title, 'content-card-image'));

  const copy = makeElement('div', 'event-copy');
  const start = new Date(event.starts_at);
  const isUpcoming = !Number.isNaN(start.getTime()) && start.getTime() >= Date.now();
  copy.append(makeElement('p', 'card-label', isUpcoming ? 'Upcoming event' : 'Past event'));
  copy.append(makeElement('h3', '', event.title));
  if (event.description) copy.append(makeElement('p', 'content-description', event.description));

  const meta = makeElement('div', 'event-meta');
  meta.append(makeElement('span', '', formatEventDate(event)));
  if (event.location) meta.append(makeElement('span', '', event.location));
  copy.append(meta);

  const actions = makeElement('div', 'content-card-actions');
  const details = makeElement('button', 'details-button', 'Event details');
  details.type = 'button';
  details.addEventListener('click', () => {
    openDetails({
      eyebrow: isUpcoming ? 'Upcoming event' : 'Past event',
      title: event.title,
      description: event.description,
      meta: [formatEventDate(event), event.location].filter(Boolean).join(' · '),
      imagePath: event.image_path,
      imageAlt: event.image_alt || event.title,
      actionLabel: event.action_label,
      actionUrl: event.action_url,
    });
  });
  actions.append(details);

  const actionUrl = safeActionUrl(event.action_url);
  if (actionUrl && event.action_label) {
    const action = makeElement('a', 'content-action-link', event.action_label);
    action.href = actionUrl;
    action.target = '_blank';
    action.rel = 'noopener noreferrer';
    actions.append(action);
  }

  copy.append(actions);
  article.append(copy);
  return article;
}

function renderEvents() {
  const now = Date.now();
  const visibleEvents = events.filter(event => {
    const startsAt = new Date(event.starts_at).getTime();
    if (selectedEventFilter === 'upcoming') return startsAt >= now;
    if (selectedEventFilter === 'past') return startsAt < now;
    return true;
  });

  eventsGrid.replaceChildren(...visibleEvents.map(createEventCard));

  if (events.length === 0) {
    setStatus(eventsStatus, 'No events are posted right now. Check back for the next Chill Zone gathering.');
  } else if (visibleEvents.length === 0 && selectedEventFilter === 'upcoming') {
    setStatus(eventsStatus, 'No upcoming events are posted. Take a look at past events or check back soon.');
  } else if (visibleEvents.length === 0) {
    setStatus(eventsStatus, 'There are no events in this view.');
  } else {
    clearStatus(eventsStatus);
  }
}

async function loadEvents() {
  const { data, error } = await supabase
    .from('landing_events')
    .select('id, title, description, starts_at, ends_at, location, image_path, image_alt, action_label, action_url, display_order')
    .eq('is_published', true)
    .order('starts_at', { ascending: true })
    .order('display_order', { ascending: true });

  if (error) throw error;

  events = data || [];
  eventFilterButtons();
  renderEvents();
}

async function withContentState(statusElement, contentLabel, loader) {
  try {
    await loader();
  } catch (error) {
    console.error(`Unable to load landing ${contentLabel}:`, error);
    setStatus(statusElement, `The ${contentLabel} could not load. Please try again.`, {
      kind: 'error',
      retry: () => withContentState(statusElement, contentLabel, loader),
    });
  }
}

function initializeMedia() {
  document.querySelectorAll('[data-media-key]').forEach(image => {
    image.dataset.fallbackSrc = image.getAttribute('src') || '';
    image.dataset.fallbackAlt = image.alt;
    image.dataset.fallbackPosition = image.style.objectPosition;
    image.addEventListener(
      'error',
      () => {
        const fallbackSrc = image.dataset.fallbackSrc;
        const fallbackUrl = fallbackSrc ? new URL(fallbackSrc, document.baseURI).href : '';

        if (fallbackUrl && image.src !== fallbackUrl) {
          image.src = fallbackUrl;
          image.alt = image.dataset.fallbackAlt || '';
          image.style.objectPosition = image.dataset.fallbackPosition || '';
          image.hidden = false;
          return;
        }

        image.hidden = true;
        image.removeAttribute('src');
      },
    );
  });
}

function initializeDialog() {
  dialog.querySelector('[data-dialog-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
}

function initializeFooter() {
  document.querySelector('#copyright-year').textContent = String(new Date().getFullYear());
}

function initialize() {
  initializeMedia();
  initializeDialog();
  initializeFooter();

  if (!isSupabaseConfigured) {
    setStatus(foodStatus, 'The menu will appear here once the Supabase connection is configured.');
    setStatus(eventsStatus, 'Upcoming events will appear here once the Supabase connection is configured.');
    clearStatus(mediaStatus);
    return;
  }

  void withContentState(foodStatus, 'menu', loadFoods);
  void withContentState(eventsStatus, 'events', loadEvents);
  void withContentState(mediaStatus, 'photography', loadMedia);
}

initialize();
