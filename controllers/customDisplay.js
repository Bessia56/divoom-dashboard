const { sendCustomDisplay } = require('../services/divoom.service');
const { validate } = require('../validation/validate');
const { customDisplayBodySchema } = require('../validation/layout.schemas');
const { schemasByType } = require('../validation/displayElement.schemas');

/**
 * Создаёт и отправляет готовую композицию на дисплей.
 *
 * @param {Object} req - HTTP-запрос.
 * @param {Object} res - HTTP-ответ.
 */
async function customDisplayController(req, res) {
  await validate(customDisplayBodySchema, req.body);
  const { backgroundUrl, elements } = req.body;

  for (const element of elements) {
    await validate(schemasByType[element.type], element.options);
  }

  const result = await sendCustomDisplay(backgroundUrl, elements);

  res.status(200).json({
    message: 'Композиция успешно отправлена на дисплей',
    result,
  });
}

module.exports = { customDisplayController };
