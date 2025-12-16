import { Bot } from 'grammy';
import { config } from './config.js';
import { hasAction, getSession } from './utils/session.js';
import { isAdmin } from './utils/auth.js';

import { registerStartHandlers } from './handlers/start.js';
import { registerUsersHandlers } from './handlers/users.js';
import { 
  registerTasksHandlers, 
  handleDailyTaskAdd, 
  handleWeeklyTaskAdd
} from './handlers/tasks.js';
import { registerServicesHandlers } from './handlers/services.js';

function createBot() {
  const bot = new Bot(config.botToken);

  // Регистрация handlers
  registerStartHandlers(bot);
  registerUsersHandlers(bot);
  registerTasksHandlers(bot);
  registerServicesHandlers(bot);

  // Обработка текстовых сообщений
  bot.on('message:text', async (ctx) => {
    if (!isAdmin(ctx.from.id)) return;

    const userId = ctx.from.id;
    if (!hasAction(userId)) return;

    const session = getSession(userId);
    const action = session.action;

    // Обработка добавления заданий
    if (action.startsWith('adding_daily_task_')) {
      await handleDailyTaskAdd(ctx, userId, action);
    } else if (action.startsWith('adding_weekly_task_')) {
      await handleWeeklyTaskAdd(ctx, userId, action);
    }
  });

  // Обработка ошибок
  bot.catch((err) => {
    console.error('Bot error:', err);
  });

  return bot;
}

async function startBot() {
  try {
    console.log('🤖 Starting Telegram Bot...');
    console.log(`📊 Database: ${config.database.host}:${config.database.port}/${config.database.database}`);
    console.log(`👥 Admins: ${config.adminIds.join(', ')}`);
    
    const bot = createBot();
    await bot.start();
    
    console.log('✅ Telegram Bot started successfully');
    console.log(`🌍 Environment: ${config.env}`);
  } catch (error) {
    console.error('❌ Failed to start bot:', error);
    process.exit(1);
  }
}

startBot();