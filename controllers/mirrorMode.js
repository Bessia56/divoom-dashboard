const { mirrorMode: setMirrorMode } = require('../services/divoom.service');
const { validate } = require('../validation/validate');
const { mirrorModeBodySchema } = require('../validation/screen.schemas');

/**
 * Контроллер управления зеркальным режимом экрана.
 *
 * Получает режим из тела запроса,
 * проверяет допустимое значение и передаёт его в сервис.
 *
 * @param {import('express').Request} req - HTTP-запрос.
 * @param {import('express').Response} res - HTTP-ответ.
 * @returns {Promise<void>} Отправляет результат изменения режима.
 *
 * @throws {Error} Передаёт ошибку в централизованный обработчик ошибок.
 *
 * @module controllers/mirrorMode
 */
async function mirrorMode(req, res) {
  await validate(mirrorModeBodySchema, req.body);
  const { mode } = req.body;
  const result = await setMirrorMode(mode);
  res.status(200).json(result);
}

module.exports = { mirrorMode };
