const { hourMode: setHourMode } = require('../services/divoom.service');
const { validate } = require('../validation/validate');
const { hourModeBodySchema } = require('../validation/screen.schemas');

/**
 * Контроллер изменения формата отображения времени.
 *
 * Получает режим отображения времени из тела запроса,
 * проверяет допустимое значение и передаёт его в сервис.
 *
 * @param {import('express').Request} req - HTTP-запрос.
 * @param {import('express').Response} res - HTTP-ответ.
 * @returns {Promise<void>} Отправляет результат изменения формата времени.
 *
 * @throws {Error} Передаёт ошибку в централизованный обработчик ошибок.
 *
 * @module controllers/hourMode
 */
async function hourMode(req, res) {
  await validate(hourModeBodySchema, req.body);
  const { mode } = req.body;
  const result = await setHourMode(mode);
  res.status(200).json(result);
}

module.exports = { hourMode };
