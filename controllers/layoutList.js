const {
  listLayouts,
  getLayoutDetails,
  updateLayoutBackground,
} = require('../services/divoom.service');
const { validate } = require('../validation/validate');
const { httpUrlSchema } = require('../validation/layout.schemas');
const yup = require('yup');

const layoutBackgroundBodySchema = yup
  .object({ backgroundUrl: httpUrlSchema('Background URL') })
  .exact('Request contains an unsupported parameter')
  .required('Request body is required');

/**
 * Возвращает список всех макетов.
 *
 * @param {Object} req - HTTP-запрос Express.
 * @param {Object} res - HTTP-ответ Express.
 * @returns {Promise<void>}
 */
async function listLayoutsController(req, res) {
  const layouts = await listLayouts();

  res.status(200).json(layouts);
}

/**
 * Возвращает макет с фоном и элементами.
 *
 * @param {Object} req - HTTP-запрос Express.
 * @param {Object} res - HTTP-ответ Express.
 * @returns {Promise<void>}
 */
async function getLayoutController(req, res) {
  const { layoutId } = req.params;

  const layout = await getLayoutDetails(layoutId);

  res.status(200).json(layout);
}

/**
 * Меняет фон существующего макета.
 *
 * @param {Object} req - HTTP-запрос Express.
 * @param {Object} res - HTTP-ответ Express.
 * @returns {Promise<void>}
 */
async function updateLayoutBackgroundController(req, res) {
  const { layoutId } = req.params;
  const body = await validate(layoutBackgroundBodySchema, req.body);

  const layout = await updateLayoutBackground(layoutId, body.backgroundUrl);

  res.status(200).json(layout);
}

module.exports = {
  listLayoutsController,
  getLayoutController,
  updateLayoutBackgroundController,
};
