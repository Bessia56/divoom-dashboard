const express = require('express');
const router = express.Router();

const {
  createLayoutController,
  sendLayoutController,
  deleteLayoutController,
} = require('../controllers/layout');

const { addLayoutElementController } = require('../controllers/layoutElement');

// Создание макета
router.post('/layout', createLayoutController);

// Добавление элемента в макет
router.post('/layout/:layoutId/elements', addLayoutElementController);

// Отправка макета на устройство
router.post('/layout/:layoutId/send', sendLayoutController);

// Удаление макета
router.delete('/layout/:layoutId', deleteLayoutController);

module.exports = router;
