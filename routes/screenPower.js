const express = require("express");
const router = express.Router();

const { turnOn, turnOff } = require("../controllers/screenPower");

/**
 * Маршруты управления питанием экрана Divoom.
 *
 * @route POST /api/divoom/screen/on
 * @returns {Object} 200 - Результат включения экрана.
 *
 * @route POST /api/divoom/screen/off
 * @returns {Object} 200 - Результат выключения экрана.
 */
router.post("/screen/on", turnOn);
router.post("/screen/off", turnOff);
       

module.exports = router;