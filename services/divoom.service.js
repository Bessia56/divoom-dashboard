const {
    DivoomClient,
    Screen,
    CustomDisplay,
    DisplayLayout,
} = require('divoom-api');
const { randomUUID } = require('crypto');

const customDisplay = new CustomDisplay();
const layouts = new Map();

const { randomUUID } = require('crypto');

/**
 * Экземпляр клиента для подключения к устройству Divoom.
 * @type {DivoomClient}
 */
const client = new DivoomClient('192.168.1.41');

/**
 * Экземпляр класса Screen для управления экраном устройства.
 * @type {Screen}
 */
const screen = new Screen(client);

/**
 * Изменяет яркость экрана Divoom.
 *
 * @param {number} brightness - Уровень яркости от 0 до 100.
 * @returns {Promise<*>} Результат выполнения команды устройства.
 */
async function changeBrightness(brightness) {
  return await screen.setBrightness(brightness);
}

/**
 * Включает экран устройства Divoom.
 *
 * @returns {Promise<*>} Результат выполнения команды устройства.
 */
async function turnOn() {
  return await screen.turnOn();
}

/**
 * Выключает экран устройства Divoom.
 *
 * @returns {Promise<*>} Результат выполнения команды устройства.
 */
async function turnOff() {
  return await screen.turnOff();
}

/**
 * Устанавливает режим зеркального отображения экрана.
 *
 * @param {number} mode - Режим зеркального отображения: 0 или 1.
 * @returns {Promise<*>} Результат выполнения команды устройства.
 */
async function mirrorMode(mode) {
  return await screen.setMirrorMode(mode);
}

/**
 * Устанавливает формат отображения времени.
 *
 * @param {number} mode - Формат времени: 0 или 1.
 * @returns {Promise<*>} Результат выполнения команды устройства.
 */
async function hourMode(mode) {
  return await screen.setHourMode(mode);
}

/**
 * Устанавливает географическое положение устройства.
 *
 * @param {number} longitude - Географическая долгота от -180 до 180.
 * @param {number} latitude - Географическая широта от -90 до 90.
 * @returns {Promise<*>} Результат выполнения команды устройства.
 */
async function weatherLocation(longitude, latitude) {
  return await screen.setWeatherLocation(longitude, latitude);
}

/**
 * Создаёт новый макет для устройства Divoom.
 *
 * @param {string} backgroundUrl - URL фонового изображения.
 * @returns {string} Уникальный идентификатор созданного макета.
 */
function createLayout(backgroundUrl) {
    const layoutId = randomUUID();

    const layout = new DisplayLayout(client, backgroundUrl);

    layouts.set(layoutId, layout);

    return layoutId;
}

module.exports = {
    client,
    screen,
    customDisplay,
    DisplayLayout,
    layouts,
    changeBrightness,
    turnOn,
    turnOff,
    mirrorMode,
    hourMode,
    weatherLocation,
    createLayout,
};
