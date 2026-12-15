/**
 *Контроллер проверки работоспособности.
 * @module controllers/health.controller
 */

function healthCheck(req, res) {
    res.status(200).json({ status: "OK" });
}



module.exports = { healthCheck };
