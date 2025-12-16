const sessions = new Map();
const searchTimeouts = new Map();

export function getSession(userId) {
  if (!sessions.has(userId)) {
    sessions.set(userId, {
      action: null,
      data: {},
    });
  }
  return sessions.get(userId);
}

export function setAction(userId, action, data = {}) {
  const session = getSession(userId);
  session.action = action;
  session.data = { ...session.data, ...data };
}

export function clearAction(userId) {
  const session = getSession(userId);
  session.action = null;
  session.data = {};
  
  // Очищаем таймаут поиска если есть
  if (searchTimeouts.has(userId)) {
    clearTimeout(searchTimeouts.get(userId));
    searchTimeouts.delete(userId);
  }
}

export function hasAction(userId) {
  const session = getSession(userId);
  return session.action !== null;
}

// Debounce для поиска (оптимизация)
export function setSearchTimeout(userId, callback, delay = 500) {
  // Очищаем предыдущий таймаут если есть
  if (searchTimeouts.has(userId)) {
    clearTimeout(searchTimeouts.get(userId));
  }
  
  // Устанавливаем новый таймаут
  const timeout = setTimeout(callback, delay);
  searchTimeouts.set(userId, timeout);
}

export function clearSearchTimeout(userId) {
  if (searchTimeouts.has(userId)) {
    clearTimeout(searchTimeouts.get(userId));
    searchTimeouts.delete(userId);
  }
}