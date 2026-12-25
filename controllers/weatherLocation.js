const {
  weatherLocation: setWeatherLocation,
} = require('../services/divoom.service');
const { validate } = require('../validation/validate');
const { weatherLocationBodySchema } = require('../validation/screen.schemas');

/**
 * Контроллер изменения географического положения устройства.
 *
 * Получает долготу и широту из тела запроса,
 * проверяет допустимые диапазоны координат и передаёт их в сервис.
 *
 * @param {import('express').Request} req - HTTP-запрос.
 * @param {import('express').Response} res - HTTP-ответ.
 * @returns {Promise<void>} Отправляет результат изменения местоположения.
 *
 * @throws {Error} Передаёт ошибку в централизованный обработчик ошибок.
 *
 * @module controllers/weatherLocation
 */
async function weatherLocation(req, res) {
  await validate(weatherLocationBodySchema, req.body);
  const { longitude, latitude } = req.body;

  const result = await setWeatherLocation(longitude, latitude);
  res.status(200).json(result);
}

module.exports = { weatherLocation };
