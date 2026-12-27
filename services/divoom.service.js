const {
  DivoomClient,
  Screen,
  CustomDisplay,
  DisplayLayout,
} = require('divoom-api');
const { randomUUID } = require('crypto');
const db = require('../db/knex');

const customDisplay = new CustomDisplay();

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
 * Создаёт ошибку с HTTP-статусом 404.
 *
 * @param {string} message - Текст ошибки.
 * @returns {Error}
 */
function notFoundError(message) {
  const error = new Error(message);
  error.status = 404;
  return error;
}

/**
 * Возвращает строку макета из базы данных.
 *
 * @param {string} layoutId - ID макета.
 * @returns {Promise<Object>}
 * @throws {Error} Если макет не найден.
 */
async function findLayoutRow(layoutId) {
  const row = await db('layouts').where({ id: layoutId }).first();

  if (!row) {
    throw notFoundError(`Layout with id ${layoutId} not found`);
  }

  return row;
}

/**
 * Создаёт новый макет и сохраняет его в базе данных.
 *
 * @param {string} backgroundUrl - URL фонового изображения.
 * @returns {Promise<string>} Уникальный идентификатор созданного макета.
 */
async function createLayout(backgroundUrl) {
  const layoutId = randomUUID();

  await db('layouts').insert({ id: layoutId, background_url: backgroundUrl });

  return layoutId;
}

/**
 * Удаляет макет и все его элементы из базы данных.
 *
 * @param {string} layoutId - Уникальный идентификатор макета.
 * @returns {Promise<boolean>} Результат удаления.
 * @throws {Error} Если макет с указанным ID не найден.
 */
async function deleteLayout(layoutId) {
  const deleted = await db('layouts').where({ id: layoutId }).del();

  if (!deleted) {
    throw notFoundError(`Layout with id ${layoutId} not found`);
  }

  return true;
}

/**
 * Получает элемент макета из базы данных.
 *
 * @param {string} layoutId - ID макета.
 * @param {string} key - Ключ элемента.
 * @returns {Promise<Object>} Строка элемента с распарсенными параметрами.
 * @throws {Error} Если макет или элемент не найдены.
 */
async function getLayoutElement(layoutId, key) {
  await findLayoutRow(layoutId);

  const row = await db('layout_elements')
    .where({ layout_id: layoutId, key })
    .first();

  if (!row) {
    throw notFoundError(
      `Element with key ${key} not found in layout ${layoutId}`,
    );
  }

  return { ...row, options: JSON.parse(row.options) };
}

/**
 * Собирает DisplayLayout из данных базы для отправки на устройство.
 *
 * @param {string} layoutId - ID макета.
 * @returns {Promise<DisplayLayout>}
 */
async function loadLayout(layoutId) {
  const row = await findLayoutRow(layoutId);

  const elementRows = await db('layout_elements')
    .where({ layout_id: layoutId })
    .orderBy('id');

  const layout = new DisplayLayout(client, row.background_url);

  for (const element of elementRows) {
    layout.add(
      await createDisplayElement(
        element.type,
        element.key,
        JSON.parse(element.options),
      ),
    );
  }

  return layout;
}

/**
 * Возвращает список всех макетов.
 *
 * @returns {Promise<Array<{id: string, backgroundUrl: string}>>}
 */
async function listLayouts() {
  const rows = await db('layouts')
    .orderBy('created_at', 'asc')
    .select('id', 'background_url');

  return rows.map((row) => ({ id: row.id, backgroundUrl: row.background_url }));
}

/**
 * Возвращает макет с фоном и элементами.
 *
 * @param {string} layoutId - ID макета.
 * @returns {Promise<Object>}
 */
async function getLayoutDetails(layoutId) {
  const row = await findLayoutRow(layoutId);

  const elementRows = await db('layout_elements')
    .where({ layout_id: layoutId })
    .orderBy('id');

  return {
    id: row.id,
    backgroundUrl: row.background_url,
    elements: elementRows.map((element) => ({
      key: element.key,
      type: element.type,
      options: JSON.parse(element.options),
    })),
  };
}

/**
 * Меняет фон существующего макета.
 *
 * @param {string} layoutId - ID макета.
 * @param {string} backgroundUrl - Новый URL фона.
 * @returns {Promise<Object>}
 */
async function updateLayoutBackground(layoutId, backgroundUrl) {
  await findLayoutRow(layoutId);

  await db('layouts')
    .where({ id: layoutId })
    .update({ background_url: backgroundUrl });

  return getLayoutDetails(layoutId);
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
  await findLayoutRow(layoutId);

  const existing = await db('layout_elements')
    .where({ layout_id: layoutId, key })
    .first();

  if (existing) {
    const error = new Error(`Element key ${key} already exists in layout`);
    error.status = 400;
    throw error;
  }

  await db('layout_elements').insert({
    layout_id: layoutId,
    key,
    type,
    options: JSON.stringify(options),
  });

  return { key, type, options };
}

/**
 * Отправляет сохранённый макет на устройство Divoom.
 *
 * @param {string} layoutId - Идентификатор макета.
 * @returns {Promise<*>} Результат отправки макета.
 */
async function sendLayout(layoutId) {
  const layout = await loadLayout(layoutId);

  const convertDisplayElement = require('divoom-api/src/converters/displayElementConverter');

  const displayList = layout.elements.map((element, index) =>
    convertDisplayElement(element, index + 1),
  );

  console.log('DispList before send:', JSON.stringify(displayList, null, 2));

  const hiddenElement = {
    ID: displayList.length + 1,
    Type: 'Text',
    StartX: 0,
    StartY: 0,
    Width: 1,
    Height: 1,
    Align: 0,
    FontSize: 1,
    FontID: 52,
    FontColor: '#000000',
    BgColor: '#000000',
    TextMessage: ' ',
  };

  await client.sendCommand({
    Command: 'Device/EnterCustomControlMode',
    BackgroudImageAddr: layout.backgroundUrl,
    BackgroudImageLocalFlag: 0,
    DispList: [...displayList, hiddenElement],
  });

  await new Promise((resolve) => setTimeout(resolve, 1500));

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
 * @returns {Promise<Object>} Обновлённый элемент.
 * @throws {Error} Если макет или элемент не найдены.
 */
async function updateLayoutElement(layoutId, key, options) {
  const element = await getLayoutElement(layoutId, key);
  const mergedOptions = { ...element.options, ...options };

  await db('layout_elements')
    .where({ id: element.id })
    .update({ options: JSON.stringify(mergedOptions) });

  return { key, type: element.type, options: mergedOptions };
}

/**
 * Удаляет отдельный элемент из макета.
 *
 * @param {string} layoutId - ID макета.
 * @param {string} key - Уникальный ключ элемента.
 * @returns {Promise<boolean>} Результат удаления.
 */
async function deleteLayoutElement(layoutId, key) {
  await findLayoutRow(layoutId);

  const deleted = await db('layout_elements')
    .where({ layout_id: layoutId, key })
    .del();

  if (!deleted) {
    throw notFoundError(
      `Element with key ${key} not found in layout ${layoutId}`,
    );
  }

  return true;
}

module.exports = {
  client,
  screen,
  customDisplay,
  DisplayLayout,

  changeBrightness,
  turnOn,
  turnOff,
  mirrorMode,
  hourMode,
  weatherLocation,

  createLayout,
  deleteLayout,
  getLayoutElement,
  listLayouts,
  getLayoutDetails,
  updateLayoutBackground,
  addLayoutElement,
  sendLayout,
  sendCustomDisplay,
  updateLayoutElement,
  deleteLayoutElement,
};
