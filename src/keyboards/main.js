import { Keyboard, InlineKeyboard } from 'grammy';

// Получаем URL Mini App из переменных окружения
const MINI_APP_URL = process.env.MINI_APP_URL || "https://681a459787db.ngrok-free.app";

export function getMainMenuKeyboard(isAdmin = false) {
  if (isAdmin) {
    // Для админов - меню + web_app кнопка
    return new InlineKeyboard()
      .webApp('🦷 Открыть приложение', MINI_APP_URL)
      .row()
      .text('👥 Пользователи', 'users_search_inline')
      .text('📋 Задания', 'tasks_menu')
      .row()
      .text('💼 Купленные услуги', 'services_purchases');
  }
  
  // Для не-админов - кнопка с приложением + кнопка "Мои услуги"
  return new InlineKeyboard()
    .webApp('🦷 Открыть приложение', MINI_APP_URL)
    .row()
    .text('💼 Мои услуги', 'my_services');
}

export function getUsersMainKeyboard() {
  return new InlineKeyboard()
    .text('🔍 Найти пользователя', 'users_search_inline');
}