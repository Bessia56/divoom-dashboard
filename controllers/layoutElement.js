const {
  addLayoutElement,
  updateLayoutElement,
} = require('../services/divoom.service');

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

/**
 * Обновляет параметры существующего элемента макета.
 *
 * @param {Object} req - HTTP-запрос Express.
 * @param {Object} res - HTTP-ответ Express.
 * @returns {Promise<void>}
 */
async function updateLayoutElementController(req, res) {
  const { layoutId, key } = req.params;
  const { options } = req.body;

  const element = updateLayoutElement(layoutId, key, options);

  res.status(200).json({
    message: 'Layout element updated successfully',
    layoutId,
    key,
    element,
  });
}

module.exports = { addLayoutElementController, updateLayoutElementController };
