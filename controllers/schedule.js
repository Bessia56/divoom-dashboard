const {
  saveSchedule,
  getSchedule,
  deleteSchedule,
} = require('../services/scheduler.service');
const { validate } = require('../validation/validate');
const { scheduleBodySchema } = require('../validation/schedule.schemas');

/**
 * Создаёт или заменяет расписание чередования макетов.
 *
 * @param {Object} req - HTTP-запрос Express.
 * @param {Object} res - HTTP-ответ Express.
 * @returns {Promise<void>}
 */
async function putScheduleController(req, res) {
  const body = await validate(scheduleBodySchema, req.body);

  const schedule = await saveSchedule(body);

  res.status(200).json({
    message: 'Schedule saved',
    schedule,
  });
}

/**
 * Возвращает текущее расписание.
 *
 * @param {Object} req - HTTP-запрос Express.
 * @param {Object} res - HTTP-ответ Express.
 * @returns {Promise<void>}
 */
async function getScheduleController(req, res) {
  const schedule = await getSchedule();

  res.status(200).json(schedule);
}

/**
 * Удаляет расписание.
 *
 * @param {Object} req - HTTP-запрос Express.
 * @param {Object} res - HTTP-ответ Express.
 * @returns {Promise<void>}
 */
async function deleteScheduleController(req, res) {
  await deleteSchedule();

  res.status(200).json({
    message: 'Schedule deleted',
  });
}

module.exports = {
  putScheduleController,
  getScheduleController,
  deleteScheduleController,
};
