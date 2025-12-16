import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Загружаем правильный .env файл в зависимости от NODE_ENV
const env = process.env.NODE_ENV || 'development';
const envPath = join(__dirname, '..', `.env.${env}`);

dotenv.config({ path: envPath });

console.log(`🔧 Environment: ${env}`);
console.log(`📁 Loading config from: .env.${env}`);

export const config = {
  env,
  botToken: process.env.TELEGRAM_BOT_TOKEN,
  adminIds: (process.env.ADMIN_IDS || '').split(',').map(id => parseInt(id)).filter(id => !isNaN(id)),
  database: {
    host: process.env.DATABASE_HOST,
    port: parseInt(process.env.DATABASE_PORT),
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_NAME,
  },
};

// Проверка обязательных переменных
if (!config.botToken) {
  console.error('❌ TELEGRAM_BOT_TOKEN not found in environment variables');
  process.exit(1);
}

if (!config.adminIds.length) {
  console.error('❌ ADMIN_IDS not found or invalid in environment variables');
  process.exit(1);
}