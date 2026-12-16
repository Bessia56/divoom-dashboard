const express = require('express');
const router = express.Router();

const { weatherLocation } = require('../controllers/weatherLocation');
/**
 * Маршрут изменения географического положения устройства.
 *
 * @route POST /api/divoom/screen/weather
 * @param {number} longitude - Географическая долгота от -180 до 180.
 * @param {number} latitude - Географическая широта от -90 до 90.
 * @returns {Object} 200 - Результат изменения местоположения.
 * @returns {Object} 400 - Ошибка валидации.
 */
router.post('/screen/weather', weatherLocation);

module.exports = router;
