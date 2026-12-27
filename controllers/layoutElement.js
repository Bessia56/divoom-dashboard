const {
  addLayoutElement,
  updateLayoutElement,
  deleteLayoutElement,
  getLayoutElement,
} = require('../services/divoom.service');
const { validate } = require('../validation/validate');
const {
  layoutElementBodySchema,
  layoutElementUpdateBodySchema,
} = require('../validation/layout.schemas');
const { schemasByType } = require('../validation/displayElement.schemas');

/**
 * Добавляет элемент в макет дисплея.
 *
 * @param {Object} req - HTTP-запрос Express.
 * @param {Object} res - HTTP-ответ Express.
 * @returns {Promise<void>}
 */
async function addLayoutElementController(req, res) {
  const { layoutId } = req.params;
  await validate(layoutElementBodySchema, req.body);
  const { type, key, options } = req.body;
  await validate(schemasByType[type], options);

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
  await validate(layoutElementUpdateBodySchema, req.body);
  const { options } = req.body;

  const existingElement = await getLayoutElement(layoutId, key);
  const mergedOptions = { ...existingElement.options, ...options };
  await validate(schemasByType[existingElement.type], mergedOptions);

  const element = await updateLayoutElement(layoutId, key, options);

  res.status(200).json({
    message: 'Layout element updated successfully',
    layoutId,
    key,
    element,
  });
}

async function deleteLayoutElementController(req, res) {
  const { layoutId, key } = req.params;

  await deleteLayoutElement(layoutId, key);

  res.status(200).json({
    message: 'Layout element deleted successfully',
    layoutId,
    key,
  });
}

module.exports = {
  addLayoutElementController,
  updateLayoutElementController,
  deleteLayoutElementController,
};
