
const { changeBrightness: setBrightness } = require('../services/divoom.service');

/**
 * Контроллер изменения яркости.
 */
async function changeBrightness(req, res) {
    const { brightness } = req.body;

    if (
        typeof brightness !== 'number' ||
        !Number.isFinite(brightness) ||
        brightness < 0 ||
        brightness > 100
    ) {
        return res.status(400).json({
            error: 'Brightness must be a number between 0 and 100',
        });
    }

    const result = await setBrightness(brightness);

    res.status(200).json(result);
}

module.exports = { changeBrightness };
