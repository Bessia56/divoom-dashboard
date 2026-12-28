const cron = require('node-cron');
const db = require('../db/knex');
const { sendLayout } = require('./divoom.service');

const TIMEZONE = 'Europe/Moscow';
const SCHEDULE_ID = 1;
let queue = Promise.resolve();

/**
 * Выполняет задачи по очереди, чтобы макеты не отправлялись параллельно.
 *
 * @param {Function} job - Асинхронная задача.
 * @returns {Promise<*>}
 */
function enqueue(job) {
  queue = queue.then(job).catch((error) => {
    console.error('[SCHEDULE ERROR]', error);
  });
  return queue;
}

/**
 * Возвращает дату и время по часовому поясу Москвы.
 *
 * @param {Date} date - Момент времени.
 * @returns {{year: number, month: number, day: number, minutesOfDay: number}}
 */
function getMskParts(date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(date);

  const value = (type) =>
    Number(parts.find((part) => part.type === type).value);

  return {
    year: value('year'),
    month: value('month'),
    day: value('day'),
    minutesOfDay: value('hour') * 60 + value('minute'),
  };
}

/**
 * Подбирает форму слова «день» под число.
 *
 * @param {number} count - Количество дней.
 * @returns {string}
 */
function pluralDays(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) return 'день';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'дня';
  return 'дней';
}

/**
 * Формирует текст обратного отсчёта до Нового года.
 *
 * @param {{year: number, month: number, day: number}} date - Дата по Москве.
 * @returns {string}
 */
function countdownText({ year, month, day }) {
  if (month === 1) return 'С Новым Годом!';

  const days = Math.round(
    (Date.UTC(year + 1, 0, 1) - Date.UTC(year, month - 1, day)) / 86400000,
  );

  return `До Нового года ${days} ${pluralDays(days)}!`;
}

/**
 * Formats a slot-specific countdown. Dates are stored as ISO instants; all
 * schedule boundaries and displayed countdown values use Moscow time.
 */
function configuredCountdownText(countdown, date = new Date()) {
  const targetTime = Date.parse(countdown.targetAt);
  const startTime = countdown.startAt ? Date.parse(countdown.startAt) : null;
  const now = date.getTime();

  if (startTime !== null && now < startTime) return countdown.beforeStartText;
  if (now >= targetTime) return countdown.completedText;

  const totalSeconds = Math.ceil((targetTime - now) / 1000);
  const values = {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
  };

  return countdown.template.replace(/\{(days|hours|minutes)\}/g, (_, unit) =>
    String(values[unit]),
  );
}

/**
 * Возвращает ключ текущего окна расписания по МСК (дата и начало интервала).
 *
 * @param {{intervalMinutes: number}} schedule - Расписание.
 * @param {Date} [date] - Момент времени.
 * @returns {string}
 */
function currentWindowKey(schedule, date = new Date()) {
  const msk = getMskParts(date);
  const windowStart =
    Math.floor(msk.minutesOfDay / schedule.intervalMinutes) *
    schedule.intervalMinutes;
  const index =
    Math.floor(msk.minutesOfDay / schedule.intervalMinutes) %
    schedule.slots.length;
  const countdown = schedule.slots[index]?.countdown;
  const countdownState =
    countdown?.mode === 'custom'
      ? countdown.startAt && date.getTime() < Date.parse(countdown.startAt)
        ? 'before-start'
        : date.getTime() < Date.parse(countdown.targetAt)
          ? 'running'
          : 'completed'
      : '';
  const countdownWindow =
    countdown?.mode === 'custom' && countdownState === 'running'
      ? Math.ceil(
          (Date.parse(countdown.targetAt) - date.getTime()) /
            (countdown.updateEveryMinutes * 60000),
        )
      : null;

  const baseWindow = `${msk.year}-${msk.month}-${msk.day}-${windowStart}`;
  return countdown?.mode === 'custom'
    ? `${baseWindow}-${index}-${countdownWindow}-${countdownState}`
    : baseWindow;
}

/**
 * Определяет, какой макет и какой текст должны быть показаны в данный момент.
 * Макеты чередуются по порядку слотов, каждый интервал — следующий слот.
 *
 * @param {{slots: Array<{layoutId: string, textElementKey: string}>, intervalMinutes: number}} schedule - Расписание.
 * @param {Date} [date] - Момент времени.
 * @returns {{layoutId: string, textElementKey: string, text: string}}
 */
function computeDesiredState(schedule, date = new Date()) {
  const msk = getMskParts(date);
  const index =
    Math.floor(msk.minutesOfDay / schedule.intervalMinutes) %
    schedule.slots.length;
  const slot = schedule.slots[index];

  return {
    layoutId: slot.layoutId,
    textElementKey: slot.textElementKey,
    text:
      slot.countdown?.mode === 'custom'
        ? configuredCountdownText(slot.countdown, date)
        : countdownText(msk),
  };
}

/**
 * Приводит строку расписания из базы к объекту приложения.
 *
 * @param {Object} row - Строка таблицы display_schedules.
 * @returns {Object}
 */
function toSchedule(row) {
  return {
    slots: JSON.parse(row.slots),
    intervalMinutes: row.interval_minutes,
    enabled: Boolean(row.enabled),
    appliedLayoutId: row.applied_layout_id,
    appliedText: row.applied_text,
    lastStatus: row.last_status,
    lastError: row.last_error,
    updatedAt: row.updated_at,
  };
}

/**
 * Применяет актуальное состояние расписания и отправляет нужный макет на устройство.
 * Если макет и текст совпадают с последней отправкой, ничего не делает.
 *
 * @returns {Promise<void>}
 */
async function applySchedule() {
  const row = await db('display_schedules')
    .where({ id: SCHEDULE_ID, enabled: 1 })
    .first();

  if (!row) return;

  const schedule = toSchedule(row);
  const desired = computeDesiredState(schedule);
  const windowKey = currentWindowKey(schedule);

  if (row.applied_window === windowKey) {
    return;
  }

  try {
    await db.transaction(async (trx) => {
      const element = await trx('layout_elements')
        .where({
          layout_id: desired.layoutId,
          key: desired.textElementKey,
        })
        .first();

      if (!element) {
        throw new Error(
          `Text element ${desired.textElementKey} not found in layout ${desired.layoutId}`,
        );
      }

      const options = { ...JSON.parse(element.options), text: desired.text };

      await trx('layout_elements')
        .where({ id: element.id })
        .update({ options: JSON.stringify(options) });
    });

    await sendLayout(desired.layoutId);

    await db('display_schedules').where({ id: SCHEDULE_ID }).update({
      applied_layout_id: desired.layoutId,
      applied_text: desired.text,
      applied_window: windowKey,
      last_status: 'ok',
      last_error: null,
      updated_at: db.fn.now(),
    });
  } catch (error) {
    console.error('[SCHEDULE ERROR]', error.message);

    await db('display_schedules').where({ id: SCHEDULE_ID }).update({
      last_status: 'error',
      last_error: error.message,
      updated_at: db.fn.now(),
    });
  }
}

/**
 * Запускает проверку расписания каждую минуту по московскому времени.
 *
 * @returns {void}
 */
function startScheduler() {
  cron.schedule(
    '* * * * *',
    () => {
      enqueue(applySchedule);
    },
    { timezone: TIMEZONE },
  );

  enqueue(applySchedule);
}

/**
 * Создаёт ошибку с HTTP-статусом.
 *
 * @param {number} status - HTTP-статус.
 * @param {string} message - Текст ошибки.
 * @returns {Error}
 */
function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

/**
 * Создаёт или заменяет расписание чередования макетов.
 *
 * @param {Object} body - Проверенные параметры расписания.
 * @returns {Promise<Object>}
 */
async function saveSchedule(body) {
  for (const slot of body.slots) {
    const layout = await db('layouts').where({ id: slot.layoutId }).first();

    if (!layout) {
      throw httpError(400, `Layout with id ${slot.layoutId} not found`);
    }

    const element = await db('layout_elements')
      .where({ layout_id: slot.layoutId, key: slot.textElementKey })
      .first();

    if (!element || element.type !== 'Text') {
      throw httpError(
        400,
        `Text element with key ${slot.textElementKey} not found in layout ${slot.layoutId}`,
      );
    }
  }

  await db('display_schedules')
    .insert({
      id: SCHEDULE_ID,
      slots: JSON.stringify(body.slots),
      interval_minutes: body.intervalMinutes,
      enabled: body.enabled === false ? 0 : 1,
      applied_window: null,
      updated_at: db.fn.now(),
    })
    .onConflict('id')
    .merge([
      'slots',
      'interval_minutes',
      'enabled',
      'applied_window',
      'updated_at',
    ]);

  enqueue(applySchedule);

  return getSchedule();
}

/**
 * Возвращает текущее расписание.
 *
 * @returns {Promise<Object>}
 */
async function getSchedule() {
  const row = await db('display_schedules').where({ id: SCHEDULE_ID }).first();

  if (!row) {
    throw httpError(404, 'Schedule not found');
  }

  return toSchedule(row);
}

/**
 * Удаляет расписание.
 *
 * @returns {Promise<boolean>}
 */
async function deleteSchedule() {
  const deleted = await db('display_schedules')
    .where({ id: SCHEDULE_ID })
    .del();

  if (!deleted) {
    throw httpError(404, 'Schedule not found');
  }

  return true;
}

module.exports = {
  startScheduler,
  computeDesiredState,
  countdownText,
  configuredCountdownText,
  saveSchedule,
  getSchedule,
  deleteSchedule,
};
