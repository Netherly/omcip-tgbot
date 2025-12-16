import { checkAdmin } from '../utils/auth.js';
import * as db from '../utils/database.js';
import { InlineKeyboard } from 'grammy';
import pg from 'pg';
import { config } from '../config.js';

const { Pool } = pg;
const pool = new Pool(config.database);

export function registerServicesHandlers(bot) {
  // Команда /services - показать мои услуги
  bot.command('services', async (ctx) => {
    const telegramId = ctx.from.id;
    const user = await db.getUserById(telegramId);
    
    if (!user) {
      await ctx.reply(
        '❌ Пользователь не найден в базе данных.\n\n' +
        'Откройте приложение хотя бы раз, чтобы создать аккаунт.',
        { parse_mode: 'Markdown' }
      );
      return;
    }
    
    const services = await db.getUserPurchasedServices(user.id);
    
    if (services.length === 0) {
      const { getMainMenuKeyboard } = await import('../keyboards/main.js');
      const keyboard = getMainMenuKeyboard(false);
      
      await ctx.reply(
        '💼 *Мои услуги*\n\n' +
        'У вас пока нет купленных услуг.\n\n' +
        'Откройте приложение, чтобы купить услугу!',
        { 
          parse_mode: 'Markdown',
          reply_markup: keyboard
        }
      );
      return;
    }
    
    let message = '💼 *Мои услуги*\n\n';
    
    services.forEach((service, index) => {
      const date = new Date(service.purchased_at).toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      
      const usedStatus = service.is_used 
        ? '✅ Использовано' + (service.used_at ? ` ${new Date(service.used_at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit' })}` : '')
        : '⏳ Не использовано';
      
      const cooldownDays = 7;
      const nextAvailable = service.used_at 
        ? new Date(new Date(service.used_at).getTime() + cooldownDays * 24 * 60 * 60 * 1000)
        : null;
      
      message += `${index + 1}. *${service.service_name}*\n`;
      message += `   📝 ${service.service_description || 'Описание отсутствует'}\n`;
      message += `   💰 Стоимость: ${service.cost_coins?.toLocaleString() || 'N/A'} монет\n`;
      message += `   📅 Куплено: ${date}\n`;
      message += `   ${usedStatus}\n`;
      
      if (nextAvailable && nextAvailable > new Date()) {
        message += `   ⏰ Доступно с: ${nextAvailable.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}\n`;
      }
      
      message += '\n';
    });
    
    const keyboard = new InlineKeyboard()
      .text('🔄 Обновить', 'my_services');
    
    await ctx.reply(message, {
      parse_mode: 'Markdown',
      reply_markup: keyboard
    });
  });
  
  // Показать мои услуги (для обычных пользователей)
  bot.callbackQuery('my_services', async (ctx) => {
    await ctx.answerCallbackQuery();
    
    try {
      const telegramId = ctx.from.id;
      const user = await db.getUserById(telegramId);
      
      if (!user) {
        await ctx.editMessageText(
          '❌ Пользователь не найден в базе данных.\n\n' +
          'Откройте приложение хотя бы раз, чтобы создать аккаунт.',
          { parse_mode: 'Markdown' }
        );
        return;
      }
      
      const services = await db.getUserPurchasedServices(user.id);
      
      if (services.length === 0) {
        const keyboard = new InlineKeyboard()
          .text('◀️ Назад', 'back_to_user_menu');
        
        await ctx.editMessageText(
          '💼 *Мои услуги*\n\n' +
          'У вас пока нет купленных услуг.\n\n' +
          'Откройте приложение, чтобы купить услугу!',
          { 
            parse_mode: 'Markdown',
            reply_markup: keyboard
          }
        );
        return;
      }
      
      let message = '💼 *Мои услуги*\n\n';
      
      services.forEach((service, index) => {
        const date = new Date(service.purchased_at).toLocaleString(\'ru-RU\', {
          day: \'2-digit\',
          month: \'2-digit\',
          year: \'numeric\',
          hour: \'2-digit\',
          minute: \'2-digit\'
        });
        
        const usedStatus = service.is_used 
          ? '✅ Использовано' + (service.used_at ? ` ${new Date(service.used_at).toLocaleString(\'ru-RU\', { day: \'2-digit\', month: \'2-digit\' })}` : '')
          : '⏳ Не использовано';
        
        const cooldownDays = 7; // из вашего бэкенда
        const nextAvailable = service.used_at 
          ? new Date(new Date(service.used_at).getTime() + cooldownDays * 24 * 60 * 60 * 1000)
          : null;
        
        message += `${index + 1}. *${service.service_name}*\n`;
        message += `   📝 ${service.service_description || 'Описание отсутствует'}\n`;
        message += `   💰 Стоимость: ${service.cost_coins?.toLocaleString() || 'N/A'} монет\n`;
        message += `   📅 Куплено: ${date}\n`;
        message += `   ${usedStatus}\n`;
        
        if (nextAvailable && nextAvailable > new Date()) {
          message += `   ⏰ Доступно с: ${nextAvailable.toLocaleString(\'ru-RU\', { day: \'2-digit\', month: \'2-digit\', hour: \'2-digit\', minute: \'2-digit\' })}\n`;
        }
        
        message += '\n';
      });
      
      const keyboard = new InlineKeyboard()
        .text('🔄 Обновить', 'my_services')
        .row()
        .text('◀️ Назад', 'back_to_user_menu');
      
      await ctx.editMessageText(message, {
        parse_mode: 'Markdown',
        reply_markup: keyboard
      });
      
    } catch (error) {
      console.error('[Services] Failed to get user services:', error);
      await ctx.editMessageText(
        '❌ Ошибка при получении данных о ваших услугах',
        { parse_mode: 'Markdown' }
      );
    }
  });
  
  // Возврат в пользовательское меню
  bot.callbackQuery('back_to_user_menu', async (ctx) => {
    await ctx.answerCallbackQuery();
    const { getMainMenuKeyboard } = await import('../keyboards/main.js');
    
    await ctx.editMessageText(
      '👋 Добро пожаловать! 🦷\n\nВыберите действие:',
      { 
        parse_mode: 'Markdown',
        reply_markup: getMainMenuKeyboard(false)
      }
    );
  });
  
  // Показать последние покупки услуг (для админов)
  bot.callbackQuery('services_purchases', checkAdmin, async (ctx) => {
    await ctx.answerCallbackQuery();
    
    try {
      const purchases = await db.getRecentServicePurchases(15);
      
      if (purchases.length === 0) {
        await ctx.editMessageText(
          '💼 *Купленные услуги*\n\n' +
          'Пока нет покупок услуг',
          { parse_mode: 'Markdown' }
        );
        return;
      }
      
      let message = '💼 *Последние покупки услуг*\n\n';
      
      purchases.forEach((purchase, index) => {
        const userName = purchase.first_name || 'Без имени';
        const username = purchase.username ? `@${purchase.username}` : '';
        const date = new Date(purchase.purchased_at).toLocaleString('ru-RU', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
        
        const confirmedStatus = purchase.confirmed_by_admin 
          ? `✅ Услуга оказана ${purchase.confirmed_at ? new Date(purchase.confirmed_at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''}`
          : '⏳ Ожидает подтверждения';
        
        message += `${index + 1}. *${purchase.service_name}*\n`;
        message += `   👤 ${userName} ${username}\n`;
        message += `   💰 Стоимость: ${purchase.cost_coins.toLocaleString()} монет\n`;
        message += `   📅 Куплено: ${date}\n`;
        message += `   ${confirmedStatus}\n\n`;
      });
      
      const keyboard = new InlineKeyboard()
        .text('🔄 Обновить', 'services_purchases')
        .row()
        .text('📋 Неподтвержденные', 'services_unconfirmed')
        .row()
        .text('◀️ Назад в меню', 'back_to_main_menu');
      
      await ctx.editMessageText(message, {
        parse_mode: 'Markdown',
        reply_markup: keyboard
      });
      
    } catch (error) {
      console.error('[Services] Failed to get purchases:', error);
      await ctx.editMessageText(
        '❌ Ошибка при получении данных о покупках',
        { parse_mode: 'Markdown' }
      );
    }
  });
  
  // Показать неподтвержденные услуги (для админов)
  bot.callbackQuery('services_unconfirmed', checkAdmin, async (ctx) => {
    await ctx.answerCallbackQuery();
    
    try {
      const result = await pool.query(
        `SELECT 
          us.id,
          us.purchased_at,
          u.telegram_id,
          u.username,
          u.first_name,
          s.name as service_name,
          s.cost_coins
        FROM user_services us
        JOIN users u ON us.user_id = u.id
        JOIN services s ON us.service_id = s.id
        WHERE us.confirmed_by_admin = false
        ORDER BY us.purchased_at DESC
        LIMIT 15`
      );
      
      const unconfirmed = result.rows;
      
      if (unconfirmed.length === 0) {
        await ctx.editMessageText(
          '✅ *Все услуги подтверждены!*\n\n' +
          'Нет услуг, ожидающих подтверждения.',
          { parse_mode: 'Markdown' }
        );
        
        setTimeout(() => {
          ctx.editMessageText(
            '💼 *Купленные услуги*\n\n' +
            'Выберите действие:',
            { 
              parse_mode: 'Markdown',
              reply_markup: new InlineKeyboard()
                .text('🔄 Обновить список', 'services_purchases')
                .row()
                .text('◀️ Назад в меню', 'back_to_main_menu')
            }
          );
        }, 2000);
        return;
      }
      
      let message = '⏳ *Неподтвержденные услуги*\n\n';
      message += `Всего: ${unconfirmed.length}\n\n`;
      
      const keyboard = new InlineKeyboard();
      
      unconfirmed.forEach((purchase, index) => {
        const userName = purchase.first_name || 'Без имени';
        const username = purchase.username ? `@${purchase.username}` : '';
        const date = new Date(purchase.purchased_at).toLocaleString('ru-RU', {
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit'
        });
        
        message += `${index + 1}. *${purchase.service_name}*\n`;
        message += `   👤 ${userName} ${username}\n`;
        message += `   💰 ${purchase.cost_coins.toLocaleString()} монет\n`;
        message += `   📅 ${date}\n\n`;
        
        // Добавляем кнопку подтверждения (по 2 в ряд)
        if (index % 2 === 0) {
          keyboard.text(`✅ ${index + 1}`, `confirm_service_${purchase.id}`);
        } else {
          keyboard.text(`✅ ${index + 1}`, `confirm_service_${purchase.id}`).row();
        }
      });
      
      // Если нечетное количество, добавляем row
      if (unconfirmed.length % 2 !== 0) {
        keyboard.row();
      }
      
      keyboard
        .text('🔄 Обновить', 'services_unconfirmed')
        .row()
        .text('◀️ К списку услуг', 'services_purchases');
      
      await ctx.editMessageText(message, {
        parse_mode: 'Markdown',
        reply_markup: keyboard
      });
      
    } catch (error) {
      console.error('[Services] Failed to get unconfirmed services:', error);
      await ctx.editMessageText(
        '❌ Ошибка при получении неподтвержденных услуг',
        { parse_mode: 'Markdown' }
      );
    }
  });
  
  // Подтверждение услуги администратором
  bot.callbackQuery(/^confirm_service_(.+)$/, checkAdmin, async (ctx) => {
    const userServiceId = ctx.match[1];
    
    try {
      await ctx.answerCallbackQuery('Подтверждаем услугу...');
      
      const confirmed = await db.confirmServiceByAdmin(userServiceId, ctx.from.id);
      
      if (confirmed) {
        await ctx.answerCallbackQuery({
          text: '✅ Услуга подтверждена!',
          show_alert: true
        });
        
        // Обновляем список неподтвержденных
        // Используем небольшую задержку чтобы пользователь увидел уведомление
        setTimeout(async () => {
          try {
            await ctx.editMessageText('🔄 Обновляем список...');
            
            // Перезагружаем список неподтвержденных услуг
            const result = await pool.query(
              `SELECT 
                us.id,
                us.purchased_at,
                u.telegram_id,
                u.username,
                u.first_name,
                s.name as service_name,
                s.cost_coins
              FROM user_services us
              JOIN users u ON us.user_id = u.id
              JOIN services s ON us.service_id = s.id
              WHERE us.confirmed_by_admin = false
              ORDER BY us.purchased_at DESC
              LIMIT 15`
            );
            
            const unconfirmed = result.rows;
            
            if (unconfirmed.length === 0) {
              await ctx.editMessageText(
                '✅ *Все услуги подтверждены!*\n\n' +
                'Отличная работа!',
                { parse_mode: 'Markdown' }
              );
              
              setTimeout(() => {
                ctx.editMessageText(
                  '💼 *Купленные услуги*\n\n' +
                  'Выберите действие:',
                  { 
                    parse_mode: 'Markdown',
                    reply_markup: new InlineKeyboard()
                      .text('🔄 Обновить список', 'services_purchases')
                      .row()
                      .text('◀️ Назад в меню', 'back_to_main_menu')
                  }
                );
              }, 2000);
              return;
            }
            
            // Формируем обновленный список
            let message = '⏳ *Неподтвержденные услуги*\n\n';
            message += `Всего: ${unconfirmed.length}\n\n`;
            
            const keyboard = new InlineKeyboard();
            
            unconfirmed.forEach((purchase, index) => {
              const userName = purchase.first_name || 'Без имени';
              const username = purchase.username ? `@${purchase.username}` : '';
              const date = new Date(purchase.purchased_at).toLocaleString('ru-RU', {
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
              });
              
              message += `${index + 1}. *${purchase.service_name}*\n`;
              message += `   👤 ${userName} ${username}\n`;
              message += `   💰 ${purchase.cost_coins.toLocaleString()} монет\n`;
              message += `   📅 ${date}\n\n`;
              
              if (index % 2 === 0) {
                keyboard.text(`✅ ${index + 1}`, `confirm_service_${purchase.id}`);
              } else {
                keyboard.text(`✅ ${index + 1}`, `confirm_service_${purchase.id}`).row();
              }
            });
            
            if (unconfirmed.length % 2 !== 0) {
              keyboard.row();
            }
            
            keyboard
              .text('🔄 Обновить', 'services_unconfirmed')
              .row()
              .text('◀️ К списку услуг', 'services_purchases');
            
            await ctx.editMessageText(message, {
              parse_mode: 'Markdown',
              reply_markup: keyboard
            });
          } catch (refreshError) {
            console.error('[Services] Failed to refresh list:', refreshError);
          }
        }, 1000);
      }
      
    } catch (error) {
      console.error('[Services] Failed to confirm service:', error);
      await ctx.answerCallbackQuery({
        text: '❌ Ошибка при подтверждении услуги',
        show_alert: true
      });
    }
  });
  
  // Возврат в главное меню
  bot.callbackQuery('back_to_main_menu', checkAdmin, async (ctx) => {
    await ctx.answerCallbackQuery();
    const { getMainMenuKeyboard } = await import('../keyboards/main.js');
    
    await ctx.editMessageText(
      '🦷 *Админ панель*\n\n' +
      'Выберите действие:',
      { 
        parse_mode: 'Markdown',
        reply_markup: getMainMenuKeyboard(true)
      }
    );
  });
}
