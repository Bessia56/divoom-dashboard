const express = require('express');
const router = express.Router();

const { hourMode } = require('../controllers/hourMode');

/**
 * Маршрут изменения формата отображения времени.
 *
 * @route POST /api/divoom/screen/hour
 * @param {number} mode - Формат времени: 0 или 1.
 * @returns {Object} 200 - Результат изменения формата времени.
 * @returns {Object} 400 - Ошибка валидации.
 */
router.post('/screen/hour', hourMode);

module.exports = router;
