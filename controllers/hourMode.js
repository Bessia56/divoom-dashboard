const { hourMode: setHourMode } = require("../services/divoom.service");

/**
 * Контроллер изменения формата отображения времени.
 *
 * Получает режим отображения времени из тела запроса,
 * проверяет допустимое значение и передаёт его в сервис.
 *
 * @param {import('express').Request} req - HTTP-запрос.
 * @param {import('express').Response} res - HTTP-ответ.
 * @returns {Promise<void>} Отправляет результат изменения формата времени.
 *
 * @throws {Error} Передаёт ошибку в централизованный обработчик ошибок.
 *
 * @module controllers/hourMode
 */
async function hourMode(req, res) {
    const { mode } = req.body;

    if (
        typeof mode !== "number" ||
        !Number.isFinite(mode) ||
        mode !== 0 &&
        mode !== 1
    ) {
        return res.status(400).json({
            error: "Mode must be a number between 0 and 1",
        });
    }
    const result = await setHourMode(mode);
    res.status(200).json(result);
}

module.exports = { hourMode };
