const express = require('express');
const router = express.Router();

const {
  putScheduleController,
  getScheduleController,
  deleteScheduleController,
} = require('../controllers/schedule');

// Расписание чередования макетов
router.put('/schedule', putScheduleController);
router.get('/schedule', getScheduleController);
router.delete('/schedule', deleteScheduleController);

module.exports = router;
