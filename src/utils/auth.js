import { config } from '../config.js';

export function isAdmin(userId) {
  return config.adminIds.includes(userId);
}

export async function checkAdmin(ctx, next) {
  // Получаем userId в зависимости от типа события
  const userId = ctx.from?.id || ctx.inlineQuery?.from?.id || ctx.callbackQuery?.from?.id;
  
  if (!userId || !isAdmin(userId)) {
    // Для inline query просто не показываем результаты
    if (ctx.inlineQuery) {
      return;
    }
    // Для обычных сообщений показываем ошибку
    if (ctx.reply) {
      await ctx.reply('❌ У вас нет доступа к админ панели');
    }
    return;
  }
  
  if (next) await next();
}