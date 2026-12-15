/**
 * Контроллер изменения яркости.
 * @param {Object} req - Объект запроса.
 * @param {Object} res - Объект ответа.
 */
function changeBrightness(req, res) {
    async (req, res) => {
        const { brightness } = req.body;
        
        if (
            typeof brightness !== "number" ||
            !Number.isFinite(brightness) ||
            brightness < 0 ||
            brightness > 100
        ) {
            return res.status(400).json({
                error: "Brightness must be a number between 0 and 100",
            });
        }
        const result = await changeBrightness(brightness);
        res.status(200).json(result);

        res.status(500).json({ error: error.message });
    };
}

module.exports = { changeBrightness };
