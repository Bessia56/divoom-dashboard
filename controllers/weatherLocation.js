const { weatherLocation: setWeatherLocation } = require("../services/divoom.service");

/**
 * Контроллер изменения географического положения устройства.
 *
 * Получает долготу и широту из тела запроса,
 * проверяет допустимые диапазоны координат и передаёт их в сервис.
 *
 * @param {import('express').Request} req - HTTP-запрос.
 * @param {import('express').Response} res - HTTP-ответ.
 * @returns {Promise<void>} Отправляет результат изменения местоположения.
 *
 * @throws {Error} Передаёт ошибку в централизованный обработчик ошибок.
 *
 * @module controllers/weatherLocation
 */
async function weatherLocation(req, res) {
    const { longitude, latitude } = req.body;

    if (
        typeof longitude !== "number" ||
        !Number.isFinite(longitude) ||
        longitude < -180 || longitude > 180
    ) {
        return res.status(400).json({
            error: "Longitude must be a number between -180 and 180",
        });
    }

    if (
        typeof latitude !== "number" ||
        !Number.isFinite(latitude) ||
        latitude < -90 || latitude > 90
    ) {
        return res.status(400).json({
            error: "Latitude must be a number between -90 and 90",
        });
    }

    const result = await setWeatherLocation(longitude, latitude);
    res.status(200).json(result);
}

   

module.exports = { weatherLocation };
