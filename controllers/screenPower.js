const { turnOn: powerOn, turnOff: powerOff } = require("../services/divoom.service"); 

/**
 * Контроллер включения экрана Divoom.
 *
 * Вызывает сервис для включения экрана.
 *
 * @param {import('express').Request} req - HTTP-запрос.
 * @param {import('express').Response} res - HTTP-ответ.
 * @returns {Promise<void>} Отправляет результат включения экрана.
 *
 * @throws {Error} Передаёт ошибку в централизованный обработчик ошибок.
 *
 * @module controllers/screenPower
 */
async function turnOn(req, res) {
    const result = await powerOn();
    res.status(200).json(result);
}

/**
 * Контроллер выключения экрана Divoom.
 *
 * Вызывает сервис для выключения экрана.
 *
 * @param {import('express').Request} req - HTTP-запрос.
 * @param {import('express').Response} res - HTTP-ответ.
 * @returns {Promise<void>} Отправляет результат выключения экрана.
 *
 * @throws {Error} Передаёт ошибку в централизованный обработчик ошибок.
 */
async function turnOff(req, res) {
    const result = await powerOff();
    res.status(200).json(result);
}


module.exports = { turnOn, turnOff };
