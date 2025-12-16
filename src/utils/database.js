import pg from 'pg';
import { config } from '../config.js';

const { Pool } = pg;
const pool = new Pool(config.database);

// === TASKS ===

export async function createDailyTask(data) {
  const result = await pool.query(
    'INSERT INTO tasks (name, description, period, task_type, requirement_value, reward_coins, reward_boost_duration, reward_boost_multiplier) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
    [
      data.name, 
      data.description, 
      'daily', 
      data.task_type, 
      data.requirement_value, 
      data.reward_coins || 0,
      data.reward_boost_duration || null,
      data.reward_boost_multiplier || null
    ]
  );
  return result.rows[0];
}

export async function createWeeklyTask(data) {
  const result = await pool.query(
    'INSERT INTO tasks (name, description, period, task_type, requirement_value, reward_coins, reward_boost_duration, reward_boost_multiplier) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
    [
      data.name, 
      data.description, 
      'weekly', 
      data.task_type, 
      data.requirement_value, 
      data.reward_coins || 0,
      data.reward_boost_duration || null,
      data.reward_boost_multiplier || null
    ]
  );
  return result.rows[0];
}

// === USERS ===

// Универсальный поиск по username, имени и ID
export async function searchUsers(searchText) {
  const cleanText = searchText.trim().replace('@', '');
  
  // Проверяем является ли это числом (ID)
  const isNumeric = !isNaN(cleanText) && cleanText !== '';
  
  let query = `
    SELECT DISTINCT * FROM users 
    WHERE 
      LOWER(username) LIKE LOWER($1)
      OR LOWER(first_name) LIKE LOWER($1)
  `;
  
  let params = [`%${cleanText}%`];
  
  // Если это число - добавляем поиск по ID
  if (isNumeric) {
    query += ` OR telegram_id = $2`;
    params.push(parseInt(cleanText));
  }
  
  query += ` LIMIT 10`;
  
  const result = await pool.query(query, params);
  return result.rows;
}

export async function getUserById(telegramId) {
  const result = await pool.query(
    'SELECT * FROM users WHERE telegram_id = $1',
    [telegramId]
  );
  return result.rows[0];
}

export async function getUserStats(telegramId) {
  const userResult = await pool.query(
    'SELECT * FROM users WHERE telegram_id = $1',
    [telegramId]
  );
  
  if (!userResult.rows.length) {
    return null;
  }

  const user = userResult.rows[0];
  
  // Получаем купленные услуги
  const servicesResult = await pool.query(
    `SELECT 
      us.id,
      us.purchased_at,
      us.used_at,
      us.is_used,
      s.name as service_name,
      s.description as service_description,
      s.discount_percent,
      s.original_price,
      s.cost_coins
    FROM user_services us
    JOIN services s ON us.service_id = s.id
    WHERE us.user_id = $1
    ORDER BY us.purchased_at DESC`,
    [user.id]
  );

  // Получаем купленные апгрейды
  const upgradesResult = await pool.query(
    `SELECT 
      uu.id,
      u.name as upgrade_name,
      u.type as upgrade_type,
      uu.level,
      uu.purchased_at
    FROM user_upgrades uu
    JOIN upgrades u ON uu.upgrade_id = u.id
    WHERE uu.user_id = $1
    ORDER BY uu.purchased_at DESC`,
    [user.id]
  );

  return {
    user,
    services: servicesResult.rows,
    upgrades: upgradesResult.rows
  };
}

export async function getUserPurchasedServices(userId) {
  const result = await pool.query(
    `SELECT 
      us.id,
      us.purchased_at,
      us.used_at,
      us.is_used,
      s.name as service_name,
      s.description as service_description,
      s.discount_percent,
      s.original_price,
      s.cost_coins
    FROM user_services us
    JOIN services s ON us.service_id = s.id
    WHERE us.user_id = $1
    ORDER BY us.purchased_at DESC`,
    [userId]
  );
  return result.rows;
}

export async function getUserUpgrades(userId) {
  const result = await pool.query(
    `SELECT 
      uu.id,
      uu.level,
      uu.purchased_at,
      u.name as upgrade_name,
      u.type as upgrade_type,
      u.base_value
    FROM user_upgrades uu
    JOIN upgrades u ON uu.upgrade_id = u.id
    WHERE uu.user_id = $1
    ORDER BY uu.purchased_at DESC`,
    [userId]
  );
  return result.rows;
}

// === SERVICES ===

/**
 * Получить последние покупки услуг (для админ-панели)
 * @param {number} limit - количество записей (по умолчанию 20)
 * @returns {Promise<Array>}
 */
export async function getRecentServicePurchases(limit = 20) {
  const result = await pool.query(
    `SELECT 
      us.id,
      us.purchased_at,
      us.is_used,
      us.used_at,
      us.last_used_at,
      us.confirmed_by_admin,
      us.confirmed_at,
      u.telegram_id,
      u.username,
      u.first_name,
      u.coins as user_coins,
      s.name as service_name,
      s.description as service_description,
      s.discount_percent,
      s.cost_coins
    FROM user_services us
    JOIN users u ON us.user_id = u.id
    JOIN services s ON us.service_id = s.id
    ORDER BY us.purchased_at DESC
    LIMIT $1`,
    [limit]
  );
  return result.rows;
}

/**
 * Подтвердить предоставление услуги администратором
 */
export async function confirmServiceByAdmin(userServiceId, adminTelegramId) {
  const result = await pool.query(
    `UPDATE user_services 
     SET confirmed_by_admin = true,
         confirmed_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [userServiceId]
  );
  return result.rows[0];
}