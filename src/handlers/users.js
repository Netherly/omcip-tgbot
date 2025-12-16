import { getUsersMainKeyboard } from '../keyboards/main.js';
import { checkAdmin, isAdmin } from '../utils/auth.js';
import { clearAction } from '../utils/session.js';
import * as db from '../utils/database.js';
import { InlineKeyboard, InlineQueryResultBuilder } from 'grammy';

export function registerUsersHandlers(bot) {
  // Главное меню пользователей
  bot.hears('👥 Пользователи', checkAdmin, async (ctx) => {
    await ctx.reply(
      '👥 Поиск пользователей\n\n' +
      'Нажмите кнопку ниже и введите username, имя или ID пользователя',
      { reply_markup: getUsersMainKeyboard() }
    );
  });

  // Кнопка для открытия inline поиска
  bot.callbackQuery('users_search_inline', checkAdmin, async (ctx) => {
    await ctx.answerCallbackQuery({
      text: 'Введите имя, username или ID пользователя',
      show_alert: false
    });
    
    // Открываем inline query в текущем чате
    await ctx.reply(
      '🔍 Нажмите кнопку ниже и начните вводить для поиска:',
      {
        reply_markup: new InlineKeyboard().switchInlineCurrent('Поиск пользователя', '')
      }
    );
  });

  // Обработка inline query (поиск в реальном времени)
  bot.on('inline_query', async (ctx) => {
    // Проверяем админа
    if (!isAdmin(ctx.inlineQuery.from.id)) {
      await ctx.answerInlineQuery([], {
        cache_time: 0,
        is_personal: true
      });
      return;
    }

    const query = ctx.inlineQuery.query.trim();

    // Минимум 2 символа для поиска
    if (query.length < 2) {
      await ctx.answerInlineQuery([], {
        cache_time: 0,
        is_personal: true,
        switch_pm_text: 'Введите минимум 2 символа',
        switch_pm_parameter: 'search'
      });
      return;
    }

    try {
      const users = await db.searchUsers(query);

      if (users.length === 0) {
        await ctx.answerInlineQuery([], {
          cache_time: 0,
          is_personal: true,
          switch_pm_text: 'Пользователи не найдены',
          switch_pm_parameter: 'search'
        });
        return;
      }

      // Формируем результаты
      const results = users.map((user, index) => {
        const displayName = user.first_name || 'Без имени';
        const username = user.username ? `@${user.username}` : '';
        
        const title = `${displayName} ${username}`.trim();
        const description = `ID: ${user.telegram_id} | 💰 ${user.coins} | 📊 Lvl ${user.level}`;
        
        // Краткая статистика для preview
        const messageText = 
          `👤 ${displayName} ${username}\n` +
          `ID: ${user.telegram_id}\n` +
          `💰 Монет: ${user.coins.toLocaleString()}\n` +
          `📊 Уровень: ${user.level}\n` +
          `👆 Кликов: ${user.total_taps.toLocaleString()}`;

        // Кнопка для просмотра полной статистики
        const keyboard = new InlineKeyboard()
          .text('📊 Полная статистика', `view_full_stats_${user.telegram_id}`);

        return InlineQueryResultBuilder.article(
          `user_${user.telegram_id}`,
          title,
          {
            description: description,
            reply_markup: keyboard
          }
        ).text(messageText);
      });

      await ctx.answerInlineQuery(results, {
        cache_time: 10,
        is_personal: true
      });

    } catch (error) {
      console.error('Error in inline query:', error);
      await ctx.answerInlineQuery([], {
        cache_time: 0,
        is_personal: true,
        switch_pm_text: 'Ошибка поиска',
        switch_pm_parameter: 'error'
      });
    }
  });

  // Обработка нажатия на "Полная статистика"
  bot.callbackQuery(/^view_full_stats_(\d+)$/, checkAdmin, async (ctx) => {
    const telegramId = parseInt(ctx.match[1]);
    await ctx.answerCallbackQuery('Загрузка...');
    await sendFullUserStats(ctx, telegramId);
  });
}

// Отправка полной статистики пользователя
async function sendFullUserStats(ctx, telegramId) {
  try {
    const stats = await db.getUserStats(telegramId);
    
    // Получаем chat_id из разных источников
    const chatId = ctx.callbackQuery?.message?.chat?.id || 
                   ctx.chat?.id || 
                   ctx.from?.id;
    
    if (!chatId) {
      console.error('Cannot determine chat_id from context');
      return;
    }
    
    if (!stats) {
      await ctx.api.sendMessage(chatId, '❌ Пользователь не найден');
      return;
    }

    const { user, services, upgrades } = stats;

    let message = `👤 ИНФОРМАЦИЯ О ПОЛЬЗОВАТЕЛЕ\n\n`;
    message += `ЛИЧНЫЕ ДАННЫЕ:\n`;
    message += `Имя: ${user.first_name || 'Не указано'}\n`;
    if (user.username) message += `Username: @${user.username}\n`;
    message += `Telegram ID: ${user.telegram_id}\n\n`;

    message += `ИГРОВАЯ СТАТИСТИКА:\n`;
    message += `💰 Монет: ${user.coins.toLocaleString()}\n`;
    message += `⚡ Энергия: ${user.energy}/${user.max_energy}\n`;
    message += `🔋 Восстановление: ${user.energy_regen_rate}/сек\n`;
    message += `💪 Сила клика: ${user.click_power}\n`;
    message += `📊 Уровень: ${user.level}\n`;
    message += `🎯 Опыт: ${user.experience}\n`;
    message += `👆 Всего кликов: ${user.total_taps.toLocaleString()}\n\n`;

    message += `КУПЛЕННЫЕ УСЛУГИ: ${services.length}\n`;
    if (services.length > 0) {
      services.slice(0, 5).forEach((service, index) => {
        message += `\n${index + 1}. ${service.service_name}\n`;
        message += `   Скидка: ${service.discount_percent}% (${service.original_price}₽)\n`;
        message += `   Цена: ${service.cost_coins} монет\n`;
        message += `   Куплено: ${new Date(service.purchased_at).toLocaleDateString('ru-RU')}\n`;
        if (service.is_used) {
          message += `   ✅ Использовано: ${new Date(service.used_at).toLocaleDateString('ru-RU')}\n`;
        } else {
          message += `   ⏳ Не использовано\n`;
        }
      });
      
      if (services.length > 5) {
        message += `\n... и еще ${services.length - 5} услуг(и)\n`;
      }
    } else {
      message += `Услуги не куплены\n`;
    }

    message += `\n`;

    message += `КУПЛЕННЫЕ АПГРЕЙДЫ: ${upgrades.length}\n`;
    if (upgrades.length > 0) {
      const groupedUpgrades = upgrades.reduce((acc, upgrade) => {
        if (!acc[upgrade.upgrade_name]) {
          acc[upgrade.upgrade_name] = {
            name: upgrade.upgrade_name,
            type: upgrade.upgrade_type,
            level: upgrade.level,
          };
        } else {
          acc[upgrade.upgrade_name].level = Math.max(acc[upgrade.upgrade_name].level, upgrade.level);
        }
        return acc;
      }, {});

      Object.values(groupedUpgrades).forEach((upgrade, index) => {
        message += `\n${index + 1}. ${upgrade.name} (${upgrade.type})\n`;
        message += `   Уровень: ${upgrade.level}\n`;
      });
    } else {
      message += `Апгрейды не куплены\n`;
    }

    message += `\n`;

    message += `📅 Регистрация: ${new Date(user.created_at).toLocaleDateString('ru-RU')}\n`;
    message += `🕐 Последняя активность: ${new Date(user.updated_at).toLocaleDateString('ru-RU')}`;

    // Отправляем новое сообщение с полной статистикой
    await ctx.api.sendMessage(chatId, message);
    
  } catch (error) {
    console.error('Error sending full user stats:', error);
    
    // Пытаемся отправить ошибку
    const chatId = ctx.callbackQuery?.message?.chat?.id || 
                   ctx.chat?.id || 
                   ctx.from?.id;
    
    if (chatId) {
      await ctx.api.sendMessage(chatId, '❌ Ошибка при получении статистики пользователя');
    }
  }
}