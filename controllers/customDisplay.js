
const { sendCustomDisplay } = require('../services/divoom.service');

/**
 * Создаёт и отправляет готовую композицию на дисплей.
 *
 * @param {Object} req - HTTP-запрос.
 * @param {Object} res - HTTP-ответ.
 */
async function customDisplayController(req, res) {
  const { backgroundUrl, elements } = req.body;

  const result = await sendCustomDisplay(backgroundUrl, elements);

  res.status(200).json({
    message: 'Композиция успешно отправлена на дисплей',
    result,
  });
}

module.exports = { customDisplayController };
