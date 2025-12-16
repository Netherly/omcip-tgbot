import { InlineKeyboard } from 'grammy';

export function getUsersMenuKeyboard() {
  return new InlineKeyboard()
    .text('❌ Отмена', 'search_cancel');
}