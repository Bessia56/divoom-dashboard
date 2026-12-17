const { addLayoutElement } = require('../services/divoom.service');

/**
 * Добавляет элемент в макет дисплея.
 *
 * @param {Object} req - HTTP-запрос Express.
 * @param {Object} res - HTTP-ответ Express.
 * @returns {Promise<void>}
 */
async function addLayoutElementController(req, res) {
  const { layoutId } = req.params;
  const { type, key, options } = req.body;

  const element = await addLayoutElement(layoutId, type, key, options);

  res.status(201).json({
    message: 'Layout element added successfully',
    layoutId,
    element,
  });
}

module.exports = { addLayoutElementController };
