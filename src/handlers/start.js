import { getMainMenuKeyboard } from '../keyboards/main.js';
import { checkAdmin, isAdmin } from '../utils/auth.js';

export function registerStartHandlers(bot) {
  // Для всех пользователей - показываем только кнопку с сайтом
  bot.command('start', async (ctx) => {
    // Проверяем наличие реферального кода в аргументах команды
    const startPayload = ctx.match; // Получаем текст после /start
    
    if (startPayload && startPayload.startsWith('ref_')) {
      console.log(`[Bot] User ${ctx.from.id} joined via referral: ${startPayload}`);
      // Реферальный код будет обработан при первом запуске Mini App
      // через GameContext, который получит его из tg.initDataUnsafe.start_param
    }
    
    if (isAdmin(ctx.from.id)) {
      // Админам показываем админ панель
      await ctx.reply(
        '👋 Добро пожаловать в админ панель!\n\nВыберите раздел:',
        { reply_markup: getMainMenuKeyboard(true) }
      );
    } else {
      // Не-админам показываем только кнопку с сайтом
      const welcomeMessage = startPayload && startPayload.startsWith('ref_')
        ? '👋 Добро пожаловать! 🎁\n\nТвой друг пригласил тебя в игру!\nОткройте приложение ниже и получите бонус:'
        : '👋 Добро пожаловать! 🦷\n\nОткройте приложение ниже:';
      
      await ctx.reply(welcomeMessage, { 
        reply_markup: getMainMenuKeyboard(false)
      });
    }
  });

  bot.command('admin', checkAdmin, async (ctx) => {
    await ctx.reply('🔐 Админ панель', {
      reply_markup: getMainMenuKeyboard(true),
    });
  });

  bot.callbackQuery('back_main', async (ctx) => {
    await ctx.answerCallbackQuery();
    await ctx.editMessageText('🔐 Админ панель\n\nВыберите раздел:');
  });
}