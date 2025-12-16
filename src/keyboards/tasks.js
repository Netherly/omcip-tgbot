import { InlineKeyboard } from 'grammy';

export function getTasksMenuKeyboard() {
  return new InlineKeyboard()
    .text('📅 Добавить ежедневное', 'daily_task_add')
    .row()
    .text('📆 Добавить еженедельное', 'weekly_task_add')
    .row()
    .text('« Назад', 'back_main');
}

export function getCancelKeyboard() {
  return new InlineKeyboard()
    .text('❌ Отмена', 'task_cancel');
}

// Клавиатура выбора типа задания
export function getTaskTypesKeyboard() {
  return new InlineKeyboard()
    .text('👆 Клики', 'task_type_taps')
    .row()
    .text('💰 Заработать монет', 'task_type_earn_coins')
    .row()
    .text('👥 Пригласить друзей', 'task_type_invite_friends')
    .row()
    .text('❌ Отмена', 'task_cancel');
}

// Клавиатура выбора типа награды
export function getRewardTypeKeyboard() {
  return new InlineKeyboard()
    .text('🦷 Зубы (монеты)', 'reward_type_coins')
    .row()
    .text('⚡ Буст', 'reward_type_boost')
    .row()
    .text('❌ Отмена', 'task_cancel');
}