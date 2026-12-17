
const express = require('express');
const router = express.Router();

const { customDisplay } = require('../controllers/customDisplay.controller');

/**
 * Маршрут создания и отправки пользовательского экрана Divoom.
 *
 * @route POST /api/divoom/custom-display
 * @param {string} backgroundUrl - URL фонового изображения.
 * @param {Array} elements - массив элементов пользовательского экрана.
 * @returns {Object} Результат отправки пользовательского экрана.
 */

router.post('/custom-display', customDisplay);

module.exports = router;
