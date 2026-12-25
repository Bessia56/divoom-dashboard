const {
  changeBrightness: setBrightness,
} = require('../services/divoom.service');
const { validate } = require('../validation/validate');
const { brightnessBodySchema } = require('../validation/screen.schemas');

/**
 * Контроллер изменения яркости экрана Divoom.
 *
 * Получает значение яркости из тела запроса,
 * проверяет его и передаёт в сервис.
 *
 * @param {import('express').Request} req - HTTP-запрос.
 * @param {import('express').Response} res - HTTP-ответ.
 * @returns {Promise<void>} Отправляет результат изменения яркости.
 *
 * @throws {Error} Передаёт ошибку в централизованный обработчик ошибок.
 *
 * @module controllers/changeBrightness
 */
async function changeBrightness(req, res) {
  await validate(brightnessBodySchema, req.body);
  const { brightness } = req.body;

  const result = await setBrightness(brightness);

  res.status(200).json(result);
}

module.exports = { changeBrightness };
