const { mirrorMode: setMirrorMode } = require("../services/divoom.service");

/**
 * Контроллер управления зеркальным режимом экрана.
 *
 * Получает режим из тела запроса,
 * проверяет допустимое значение и передаёт его в сервис.
 *
 * @param {import('express').Request} req - HTTP-запрос.
 * @param {import('express').Response} res - HTTP-ответ.
 * @returns {Promise<void>} Отправляет результат изменения режима.
 *
 * @throws {Error} Передаёт ошибку в централизованный обработчик ошибок.
 *
 * @module controllers/mirrorMode
 */
async function mirrorMode(req, res) {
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
    const result = await setMirrorMode(mode);
    res.status(200).json(result);
}

module.exports = { mirrorMode };
