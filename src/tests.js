import pg from 'pg';
import { config } from './config.js';

const { Pool } = pg;
const pool = new Pool(config.database);

// Создание тестового пользователя
async function createTestUser() {
    try {
        const existingUser = await pool.query(
            'SELECT * FROM users WHERE telegram_id = $1',
            [999999999]
        );

        if (existingUser.rows.length > 0) {
            return { user: existingUser.rows[0], isNew: false };
        }

        const result = await pool.query(
            `INSERT INTO users (
        telegram_id, 
        username, 
        first_name,
        coins, 
        energy, 
        max_energy,
        energy_regen_rate,
        click_power,
        level,
        experience,
        total_taps
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
            [
                999999999,
                'test_user',
                'Тестовый Пользователь',
                50000,
                800,
                1000,
                1,
                5,
                10,
                5000,
                25000
            ]
        );

        return { user: result.rows[0], isNew: true };
    } catch (error) {
        throw new Error(`Ошибка создания пользователя: ${error.message}`);
    }
}

// Создание тестовых услуг
async function createTestServices() {
    try {
        const servicesData = [
            {
                name: 'Профессиональная чистка зубов',
                description: 'Полная профессиональная чистка зубов с удалением зубного камня',
                discount: 30,
                price: 5000,
                coins: 10000,
                icon: '🦷'
            },
            {
                name: 'Отбеливание зубов',
                description: 'Профессиональное отбеливание зубов на 6-8 тонов',
                discount: 50,
                price: 15000,
                coins: 30000,
                icon: '✨'
            },
            {
                name: 'Установка световой пломбы',
                description: 'Установка качественной световой пломбы',
                discount: 40,
                price: 3500,
                coins: 7000,
                icon: '🔧'
            }
        ];

        const services = [];
        let newCount = 0;

        for (const serviceData of servicesData) {
            const existing = await pool.query(
                'SELECT * FROM services WHERE name = $1',
                [serviceData.name]
            );

            if (existing.rows.length === 0) {
                const result = await pool.query(
                    `INSERT INTO services (name, description, discount_percent, original_price, cost_coins, icon, is_active) 
           VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
                    [serviceData.name, serviceData.description, serviceData.discount, serviceData.price, serviceData.coins, serviceData.icon, true]
                );
                services.push(result.rows[0]);
                newCount++;
            } else {
                services.push(existing.rows[0]);
            }
        }

        return { services, newCount };
    } catch (error) {
        throw new Error(`Ошибка создания услуг: ${error.message}`);
    }
}

// Создание покупок услуг
async function createTestUserServices(userId, services) {
    try {
        const purchases = [
            {
                serviceId: services[0].id,
                isUsed: true,
                purchasedAt: new Date('2024-11-01T10:00:00'),
                usedAt: new Date('2024-11-05T14:30:00')
            },
            {
                serviceId: services[1].id,
                isUsed: false,
                purchasedAt: new Date('2024-11-15T16:20:00'),
                usedAt: null
            },
            {
                serviceId: services[2].id,
                isUsed: false,
                purchasedAt: new Date('2024-11-18T11:45:00'),
                usedAt: null
            }
        ];

        let newCount = 0;

        for (const purchase of purchases) {
            const existing = await pool.query(
                'SELECT * FROM user_services WHERE user_id = $1 AND service_id = $2',
                [userId, purchase.serviceId]
            );

            if (existing.rows.length === 0) {
                if (purchase.isUsed) {
                    await pool.query(
                        `INSERT INTO user_services (user_id, service_id, is_used, purchased_at, used_at) 
             VALUES ($1, $2, $3, $4, $5)`,
                        [userId, purchase.serviceId, purchase.isUsed, purchase.purchasedAt, purchase.usedAt]
                    );
                } else {
                    await pool.query(
                        `INSERT INTO user_services (user_id, service_id, is_used, purchased_at) 
             VALUES ($1, $2, $3, $4)`,
                        [userId, purchase.serviceId, purchase.isUsed, purchase.purchasedAt]
                    );
                }
                newCount++;
            }
        }

        return { newCount };
    } catch (error) {
        throw new Error(`Ошибка создания покупок: ${error.message}`);
    }
}

// Главная функция
export async function runTests() {
    try {
        console.log('🧪 Создание тестовых данных...\n');

        const { user, isNew: userIsNew } = await createTestUser();
        const { services, newCount: servicesNew } = await createTestServices();
        const { newCount: purchasesNew } = await createTestUserServices(user.id, services);

        console.log('✅ Тестовые данные успешно созданы!\n');
        console.log('📊 Результаты:');
        console.log(`   ${userIsNew ? '✅ Создан' : '📌 Существует'} пользователь: @${user.username} (ID: ${user.telegram_id})`);
        console.log(`   ${servicesNew > 0 ? `✅ Создано услуг: ${servicesNew}` : '📌 Услуги уже существуют'} (всего: ${services.length})`);
        console.log(`   ${purchasesNew > 0 ? `✅ Создано покупок: ${purchasesNew}` : '📌 Покупки уже существуют'}`);
        console.log('\n💡 Поиск в боте: @test_user или ID: 999999999\n');

        await pool.end();
    } catch (error) {
        console.error('❌ Ошибка:', error.message);
        await pool.end();
        process.exit(1);
    }
}

runTests();
