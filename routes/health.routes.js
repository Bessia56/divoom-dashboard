const express = require('express');
const router = express.Router();

const { healthCheck } = require('../controllers/health.controller');

/**
 * Маршрут проверки работоспособности сервера.
 *
 * @route GET /api/health
 * @returns {Object} 200 - Статус сервера.
 */
router.get('/health', healthCheck);

module.exports = router;
