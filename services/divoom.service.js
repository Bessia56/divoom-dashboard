const {
  DivoomClient,
  Screen,
  CustomDisplay,
  DisplayLayout,
} = require('divoom-api');
const { randomUUID } = require('crypto');

const customDisplay = new CustomDisplay();
const layouts = new Map();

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
 * Создаёт новый макет и сохраняет его во временном хранилище.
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

/**
 * Удаляет макет из временного хранилища.
 *
 * @param {string} layoutId - Уникальный идентификатор макета.
 * @returns {boolean} Результат удаления.
 * @throws {Error} Если макет с указанным ID не найден.
 */
function deleteLayout(layoutId) {
  if (!layouts.has(layoutId)) {
    const error = new Error(`Layout with id ${layoutId} not found`);
    error.status = 404;
    throw error;
  }

  return layouts.delete(layoutId);
}

/**
 * Получает макет из временного хранилища по его идентификатору.
 *
 * @param {string} layoutId - Уникальный идентификатор макета.
 * @returns {DisplayLayout} Экземпляр класса DisplayLayout.
 * @throws {Error} Если макет с указанным ID не найден.
 */
function getLayout(layoutId) {
  const layout = layouts.get(layoutId);

  if (!layout) {
    const error = new Error(`Layout with id ${layoutId} not found`);
    error.status = 404;
    throw error;
  }

  return layout;
}
/**
 * Создаёт элемент дисплея указанного типа.
 *
 * @param {string} type - Тип элемента.
 * @param {string} key - Уникальный ключ элемента.
 * @param {Object} options - Параметры элемента.
 * @returns {Promise<DisplayElement>}
 */
async function createDisplayElement(type, key, options) {
  switch (type) {
    case 'Text':
      return customDisplay.showText(key, options.text, options);

    case 'Image':
      return customDisplay.showImage(key, options.url, options);

    case 'Time':
      return customDisplay.showTime(key, options);

    case 'Mday':
      return customDisplay.showMday(key, options);

    case 'MonYear':
      return customDisplay.showMonYear(key, options);

    case 'Week':
      return customDisplay.showWeek(key, options);

    case 'Temperature':
      return customDisplay.showTemperature(key, options);

    case 'Weather':
      return customDisplay.showWeather(key, options);

    case 'NetData':
      return customDisplay.showNetData(key, options);

    default:
      throw new Error(`Unknown display element type: ${type}`);
  }
}

/**
 * Добавляет элемент в существующий макет.
 *
 * @param {string} layoutId - ID макета.
 * @param {string} type - Тип элемента.
 * @param {string} key - Уникальный ключ элемента.
 * @param {Object} options - Параметры элемента.
 * @returns {Promise<Object>}
 */
async function addLayoutElement(layoutId, type, key, options) {
  const layout = getLayout(layoutId);

  const element = await createDisplayElement(type, key, options);

  layout.add(element);

  return element;
}

/**
 * Отправляет сохранённый макет на устройство Divoom.
 *
 * @param {string} layoutId - Идентификатор макета.
 * @returns {Promise<*>} Результат отправки макета.
 */
async function sendLayout(layoutId) {
  const layout = getLayout(layoutId);

  const convertDisplayElement = require('divoom-api/src/converters/displayElementConverter');

  const displayList = layout.elements.map((element, index) =>
    convertDisplayElement(element, index + 1),
  );

  console.log('DispList before send:', JSON.stringify(displayList, null, 2));

  return await layout.send();
}

/**
 * Создаёт и отправляет готовую композицию на дисплей.
 *
 * @param {string} backgroundUrl - URL фонового изображения.
 * @param {Array<Object>} elements - Массив элементов дисплея.
 * @returns {Promise<Object>}
 */
async function sendCustomDisplay(backgroundUrl, elements) {
  const layout = new DisplayLayout(client, backgroundUrl);

  for (const item of elements) {
    const element = await createDisplayElement(
      item.type,
      item.key,
      item.options,
    );

    layout.add(element);
  }

  return await layout.send();
}

/**
 * Обновляет параметры существующего элемента макета.
 *
 * @param {string} layoutId - ID макета.
 * @param {string} key - Ключ элемента.
 * @param {Object} options - Параметры для обновления.
 * @returns {Object} Обновлённый элемент.
 * @throws {Error} Если макет или элемент не найдены.
 */
function updateLayoutElement(layoutId, key, options) {
  const layout = getLayout(layoutId);

  const element = layout.find(key);

  if (!element) {
    throw new Error(`Element with key ${key} not found in layout ${layoutId}`);
  }

  element.update(options);

  return element;
}

/**
 * Удаляет отдельный элемент из макета.
 *
 * @param {string} layoutId - ID макета.
 * @param {string} key - Уникальный ключ элемента.
 * @returns {boolean} Результат удаления.
 */
function deleteLayoutElement(layoutId, key) {
  const layout = getLayout(layoutId);

  const isRemoved = layout.remove(key);

  if (!isRemoved) {
    const error = new Error(
      `Element with key ${key} not found in layout ${layoutId}`,
    );
    error.status = 404;
    throw error;
  }

  return isRemoved;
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
  deleteLayout,
  getLayout,
  addLayoutElement,
  sendLayout,
  sendCustomDisplay,
  updateLayoutElement,
  deleteLayoutElement,
};
