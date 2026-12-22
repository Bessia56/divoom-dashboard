const {
  createLayout,
  sendLayout,
  deleteLayout,
} = require('../services/divoom.service');

/**
 * Создаёт новый макет дисплея.
 *
 * @param {Object} req - HTTP-запрос Express.
 * @param {Object} res - HTTP-ответ Express.
 * @returns {void}
 */
function createLayoutController(req, res) {
  const { backgroundUrl } = req.body;

  const layoutId = createLayout(backgroundUrl);

  res.status(201).json({
    message: 'Layout created successfully',
    layoutId,
  });
}

async function sendLayoutController(req, res) {
  const { layoutId } = req.params;

  const result = await sendLayout(layoutId);

  console.log('Divoom send result:', result);

  res.status(200).json({
    message: 'Layout send request completed',
    layoutId,
    result,
  });
}

// /**
//  * Отправляет существующий макет на устройство Divoom.
//  *
//  * @param {Object} req - HTTP-запрос Express.
//  * @param {Object} res - HTTP-ответ Express.
//  * @returns {Promise<void>}
//  */
// async function sendLayoutController(req, res) {
//   const { layoutId } = req.params;

//   await sendLayout(layoutId);

//   res.status(200).json({
//     message: 'Layout sent successfully',
//     layoutId,
//   });
// }

/**
 * Удаляет макет из памяти сервера.
 *
 * @param {Object} req - HTTP-запрос Express.
 * @param {Object} res - HTTP-ответ Express.
 * @returns {void}
 */
function deleteLayoutController(req, res) {
  const { layoutId } = req.params;

  deleteLayout(layoutId);

  res.status(200).json({
    message: 'Layout deleted successfully',
    layoutId,
  });
}

module.exports = {
  createLayoutController,
  sendLayoutController,
  deleteLayoutController,
};
