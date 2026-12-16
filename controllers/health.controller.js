/**
 * Контроллер проверки работоспособности сервера.
 *
 * Возвращает статус OK, если сервер доступен.
 *
 * @param {import('express').Request} req - HTTP-запрос.
 * @param {import('express').Response} res - HTTP-ответ.
 * @returns {void} Отправляет статус сервера.
 *
 * @module controllers/health.controller
 */

function healthCheck(req, res) {
    res.status(200).json({ status: "OK" });
}



module.exports = { healthCheck };
