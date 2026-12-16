const express = require('express');
const router = express.Router();

const { changeBrightness } = require('../controllers/changeBrightness');

/**
 * Маршрут изменения яркости экрана Divoom.
 *
 * @route POST /api/divoom/brightness
 * @param {number} brightness - Уровень яркости от 0 до 100.
 * @returns {Object} 200 - Результат изменения яркости.
 * @returns {Object} 400 - Ошибка валидации.
 */
router.post('/brightness', changeBrightness);

module.exports = router;
