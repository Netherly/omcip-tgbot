import { 
  getTasksMenuKeyboard, 
  getCancelKeyboard,
  getTaskTypesKeyboard,
  getRewardTypeKeyboard
} from '../keyboards/tasks.js';
import { checkAdmin } from '../utils/auth.js';
import { setAction, clearAction, getSession } from '../utils/session.js';
import * as db from '../utils/database.js';

export function registerTasksHandlers(bot) {
  // Главное меню заданий
  bot.hears('📋 Задания', checkAdmin, async (ctx) => {
    await ctx.reply('📋 Управление заданиями:', {
      reply_markup: getTasksMenuKeyboard(),
    });
  });

  // Добавить ежедневное задание
  bot.callbackQuery('daily_task_add', checkAdmin, async (ctx) => {
    await ctx.answerCallbackQuery();
    setAction(ctx.from.id, 'adding_daily_task_name');
    await ctx.reply(
      '➕ *Добавление ежедневного задания*\n\n' +
      'Шаг 1/5: Введите название задания:',
      { 
        parse_mode: 'Markdown',
        reply_markup: getCancelKeyboard()
      }
    );
  });

  // Добавить еженедельное задание
  bot.callbackQuery('weekly_task_add', checkAdmin, async (ctx) => {
    await ctx.answerCallbackQuery();
    setAction(ctx.from.id, 'adding_weekly_task_name');
    await ctx.reply(
      '➕ *Добавление еженедельного задания*\n\n' +
      'Шаг 1/5: Введите название задания:',
      { 
        parse_mode: 'Markdown',
        reply_markup: getCancelKeyboard()
      }
    );
  });

  // === ВЫБОР ТИПА ЗАДАНИЯ (для ежедневных) ===
  
  bot.callbackQuery('task_type_taps', checkAdmin, async (ctx) => {
    await ctx.answerCallbackQuery();
    const session = getSession(ctx.from.id);
    const isDaily = session.action.includes('daily');
    
    session.data.task_type = 'taps';
    setAction(ctx.from.id, isDaily ? 'adding_daily_task_requirement' : 'adding_weekly_task_requirement');
    
    await ctx.editMessageText(
      '✅ Выбран тип: Клики\n\n' +
      'Шаг 4/5: Введите требование (количество кликов):',
      { reply_markup: getCancelKeyboard() }
    );
  });

  bot.callbackQuery('task_type_earn_coins', checkAdmin, async (ctx) => {
    await ctx.answerCallbackQuery();
    const session = getSession(ctx.from.id);
    const isDaily = session.action.includes('daily');
    
    session.data.task_type = 'earn_coins';
    setAction(ctx.from.id, isDaily ? 'adding_daily_task_requirement' : 'adding_weekly_task_requirement');
    
    await ctx.editMessageText(
      '✅ Выбран тип: Заработать зубы\n\n' +
      'Шаг 4/5: Введите требование (количество зубов):',
      { reply_markup: getCancelKeyboard() }
    );
  });

  bot.callbackQuery('task_type_invite_friends', checkAdmin, async (ctx) => {
    await ctx.answerCallbackQuery();
    const session = getSession(ctx.from.id);
    const isDaily = session.action.includes('daily');
    
    session.data.task_type = 'invite_friends';
    setAction(ctx.from.id, isDaily ? 'adding_daily_task_requirement' : 'adding_weekly_task_requirement');
    
    await ctx.editMessageText(
      '✅ Выбран тип: Пригласить друзей\n\n' +
      'Шаг 4/5: Введите требование (количество друзей):',
      { reply_markup: getCancelKeyboard() }
    );
  });

  // === ВЫБОР ТИПА НАГРАДЫ ===

  bot.callbackQuery('reward_type_coins', checkAdmin, async (ctx) => {
    await ctx.answerCallbackQuery();
    const session = getSession(ctx.from.id);
    const isDaily = session.action.includes('daily');
    
    session.data.reward_type = 'coins';
    setAction(ctx.from.id, isDaily ? 'adding_daily_task_reward_coins' : 'adding_weekly_task_reward_coins');
    
    await ctx.editMessageText(
      '✅ Выбрана награда: Зубы\n\n' +
      'Введите количество зубов:',
      { reply_markup: getCancelKeyboard() }
    );
  });

  bot.callbackQuery('reward_type_boost', checkAdmin, async (ctx) => {
    await ctx.answerCallbackQuery();
    const session = getSession(ctx.from.id);
    const isDaily = session.action.includes('daily');
    
    session.data.reward_type = 'boost';
    session.data.reward_coins = 0; // Буст не дает монет
    setAction(ctx.from.id, isDaily ? 'adding_daily_task_boost_duration' : 'adding_weekly_task_boost_duration');
    
    await ctx.editMessageText(
      '✅ Выбрана награда: Буст\n\n' +
      'Введите длительность буста (в секундах):',
      { reply_markup: getCancelKeyboard() }
    );
  });

  // Отмена добавления задания
  bot.callbackQuery('task_cancel', checkAdmin, async (ctx) => {
    await ctx.answerCallbackQuery();
    clearAction(ctx.from.id);
    await ctx.editMessageText(
      '❌ Добавление задания отменено',
      { reply_markup: getTasksMenuKeyboard() }
    );
  });
}

// Обработка добавления ежедневного задания
export async function handleDailyTaskAdd(ctx, userId, action) {
  const session = getSession(userId);
  const text = ctx.message.text;

  switch (action) {
    case 'adding_daily_task_name':
      session.data.name = text;
      setAction(userId, 'adding_daily_task_description');
      await ctx.reply(
        'Шаг 2/5: Введите описание задания:',
        { reply_markup: getCancelKeyboard() }
      );
      break;

    case 'adding_daily_task_description':
      session.data.description = text;
      setAction(userId, 'adding_daily_task_type_select');
      await ctx.reply(
        'Шаг 3/5: Выберите тип задания:',
        { reply_markup: getTaskTypesKeyboard() }
      );
      break;

    case 'adding_daily_task_requirement':
      const requirement = parseInt(text);
      if (isNaN(requirement) || requirement < 1) {
        await ctx.reply(
          '❌ Неверный формат. Введите число больше 0:',
          { reply_markup: getCancelKeyboard() }
        );
        return;
      }
      session.data.requirement_value = requirement;
      setAction(userId, 'adding_daily_task_reward_type_select');
      await ctx.reply(
        'Шаг 5/5: Выберите тип награды:',
        { reply_markup: getRewardTypeKeyboard() }
      );
      break;

    case 'adding_daily_task_reward_coins':
      const coins = parseInt(text);
      if (isNaN(coins) || coins < 1) {
        await ctx.reply(
          '❌ Неверный формат. Введите число больше 0:',
          { reply_markup: getCancelKeyboard() }
        );
        return;
      }
      session.data.reward_coins = coins;

      try {
        const newTask = await db.createDailyTask(session.data);
        await ctx.reply(
          `✅ Ежедневное задание добавлено!\n\n` +
          `Название: ${newTask.name}\n` +
          `Тип: ${newTask.task_type}\n` +
          `Требование: ${newTask.requirement_value}\n` +
          `Награда: ${newTask.reward_coins} зубов`,
          { reply_markup: getTasksMenuKeyboard() }
        );
      } catch (error) {
        console.error('Error creating daily task:', error);
        await ctx.reply(
          '❌ Ошибка при создании задания. Попробуйте снова.',
          { reply_markup: getTasksMenuKeyboard() }
        );
      }

      clearAction(userId);
      break;

    case 'adding_daily_task_boost_duration':
      const duration = parseInt(text);
      if (isNaN(duration) || duration < 1) {
        await ctx.reply(
          '❌ Неверный формат. Введите число больше 0:',
          { reply_markup: getCancelKeyboard() }
        );
        return;
      }
      session.data.reward_boost_duration = duration;
      setAction(userId, 'adding_daily_task_boost_multiplier');
      await ctx.reply(
        'Введите множитель буста (например, 2 для x2):',
        { reply_markup: getCancelKeyboard() }
      );
      break;

    case 'adding_daily_task_boost_multiplier':
      const multiplier = parseFloat(text);
      if (isNaN(multiplier) || multiplier < 1) {
        await ctx.reply(
          '❌ Неверный формат. Введите число больше 1:',
          { reply_markup: getCancelKeyboard() }
        );
        return;
      }
      session.data.reward_boost_multiplier = multiplier;

      try {
        const newTask = await db.createDailyTask(session.data);
        await ctx.reply(
          `✅ Ежедневное задание добавлено!\n\n` +
          `Название: ${newTask.name}\n` +
          `Тип: ${newTask.task_type}\n` +
          `Требование: ${newTask.requirement_value}\n` +
          `Награда: Буст x${newTask.reward_boost_multiplier} на ${newTask.reward_boost_duration}с`,
          { reply_markup: getTasksMenuKeyboard() }
        );
      } catch (error) {
        console.error('Error creating daily task:', error);
        await ctx.reply(
          '❌ Ошибка при создании задания. Попробуйте снова.',
          { reply_markup: getTasksMenuKeyboard() }
        );
      }

      clearAction(userId);
      break;
  }
}

// Обработка добавления еженедельного задания
export async function handleWeeklyTaskAdd(ctx, userId, action) {
  const session = getSession(userId);
  const text = ctx.message.text;

  switch (action) {
    case 'adding_weekly_task_name':
      session.data.name = text;
      setAction(userId, 'adding_weekly_task_description');
      await ctx.reply(
        'Шаг 2/5: Введите описание задания:',
        { reply_markup: getCancelKeyboard() }
      );
      break;

    case 'adding_weekly_task_description':
      session.data.description = text;
      setAction(userId, 'adding_weekly_task_type_select');
      await ctx.reply(
        'Шаг 3/5: Выберите тип задания:',
        { reply_markup: getTaskTypesKeyboard() }
      );
      break;

    case 'adding_weekly_task_requirement':
      const requirement = parseInt(text);
      if (isNaN(requirement) || requirement < 1) {
        await ctx.reply(
          '❌ Неверный формат. Введите число больше 0:',
          { reply_markup: getCancelKeyboard() }
        );
        return;
      }
      session.data.requirement_value = requirement;
      setAction(userId, 'adding_weekly_task_reward_type_select');
      await ctx.reply(
        'Шаг 5/5: Выберите тип награды:',
        { reply_markup: getRewardTypeKeyboard() }
      );
      break;

    case 'adding_weekly_task_reward_coins':
      const coins = parseInt(text);
      if (isNaN(coins) || coins < 1) {
        await ctx.reply(
          '❌ Неверный формат. Введите число больше 0:',
          { reply_markup: getCancelKeyboard() }
        );
        return;
      }
      session.data.reward_coins = coins;

      try {
        const newTask = await db.createWeeklyTask(session.data);
        await ctx.reply(
          `✅ Еженедельное задание добавлено!\n\n` +
          `Название: ${newTask.name}\n` +
          `Тип: ${newTask.task_type}\n` +
          `Требование: ${newTask.requirement_value}\n` +
          `Награда: ${newTask.reward_coins} зубов`,
          { reply_markup: getTasksMenuKeyboard() }
        );
      } catch (error) {
        console.error('Error creating weekly task:', error);
        await ctx.reply(
          '❌ Ошибка при создании задания. Попробуйте снова.',
          { reply_markup: getTasksMenuKeyboard() }
        );
      }

      clearAction(userId);
      break;

    case 'adding_weekly_task_boost_duration':
      const duration = parseInt(text);
      if (isNaN(duration) || duration < 1) {
        await ctx.reply(
          '❌ Неверный формат. Введите число больше 0:',
          { reply_markup: getCancelKeyboard() }
        );
        return;
      }
      session.data.reward_boost_duration = duration;
      setAction(userId, 'adding_weekly_task_boost_multiplier');
      await ctx.reply(
        'Введите множитель буста (например, 2 для x2):',
        { reply_markup: getCancelKeyboard() }
      );
      break;

    case 'adding_weekly_task_boost_multiplier':
      const multiplier = parseFloat(text);
      if (isNaN(multiplier) || multiplier < 1) {
        await ctx.reply(
          '❌ Неверный формат. Введите число больше 1:',
          { reply_markup: getCancelKeyboard() }
        );
        return;
      }
      session.data.reward_boost_multiplier = multiplier;

      try {
        const newTask = await db.createWeeklyTask(session.data);
        await ctx.reply(
          `✅ Еженедельное задание добавлено!\n\n` +
          `Название: ${newTask.name}\n` +
          `Тип: ${newTask.task_type}\n` +
          `Требование: ${newTask.requirement_value}\n` +
          `Награда: Буст x${newTask.reward_boost_multiplier} на ${newTask.reward_boost_duration}с`,
          { reply_markup: getTasksMenuKeyboard() }
        );
      } catch (error) {
        console.error('Error creating weekly task:', error);
        await ctx.reply(
          '❌ Ошибка при создании задания. Попробуйте снова.',
          { reply_markup: getTasksMenuKeyboard() }
        );
      }

      clearAction(userId);
      break;
  }
}