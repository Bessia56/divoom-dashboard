const { mirrorMode: setMirrorMode } = require("../services/divoom.service");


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
