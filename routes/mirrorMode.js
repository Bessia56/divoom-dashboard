const express = require('express');
const router = express.Router();

const { setMirrorMode } = require('../controllers/mirrorMode');

/**
 * Маршрут управления зеркальным режимом экрана.
 *
 * @route POST /api/divoom/screen/mirror
 * @param {number} mode - Режим зеркального отображения: 0 или 1.
 * @returns {Object} 200 - Результат изменения режима.
 * @returns {Object} 400 - Ошибка валидации.
 */
router.post('/screen/mirror', setMirrorMode);

module.exports = router;
