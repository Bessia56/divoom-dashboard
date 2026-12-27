const express = require('express');
const router = express.Router();

const {
  createLayoutController,
  sendLayoutController,
  deleteLayoutController,
} = require('../controllers/layout');

const {
  addLayoutElementController,
  updateLayoutElementController,
  deleteLayoutElementController,
} = require('../controllers/layoutElement');

const {
  listLayoutsController,
  getLayoutController,
  updateLayoutBackgroundController,
} = require('../controllers/layoutList');

// Список всех макетов
router.get('/layouts', listLayoutsController);

// Макет с фоном и элементами
router.get('/layout/:layoutId', getLayoutController);

// Смена фона существующего макета
router.patch('/layout/:layoutId', updateLayoutBackgroundController);

// Создание макета
router.post('/layout', createLayoutController);

// Добавление элемента в макет
router.post('/layout/:layoutId/elements', addLayoutElementController);
// Обновление элемента макета
router.patch('/layout/:layoutId/elements/:key', updateLayoutElementController);
// Отправка макета на устройство
router.post('/layout/:layoutId/send', sendLayoutController);

// Удаление макета
router.delete('/layout/:layoutId', deleteLayoutController);

// Удаление отдельного элемента макета
router.delete('/layout/:layoutId/elements/:key', deleteLayoutElementController);

module.exports = router;
