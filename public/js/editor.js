import {
  uploadBackground,
  createLayout,
  addLayoutElement,
  updateLayoutElement,
  sendLayout,
  deleteLayout,
} from './api.js';

const TYPES = [
  { type: 'Text', label: 'Текст', icon: 'type' },
  { type: 'Image', label: 'Изображение', icon: 'image' },
  { type: 'Time', label: 'Время', icon: 'clock' },
  { type: 'Mday', label: 'День месяца', icon: 'calendar-days' },
  { type: 'MonYear', label: 'Месяц и год', icon: 'calendar' },
  { type: 'Week', label: 'День недели', icon: 'calendar-check' },
  { type: 'Temperature', label: 'Температура', icon: 'thermometer' },
  { type: 'Weather', label: 'Погода', icon: 'cloud-sun' },
  { type: 'NetData', label: 'Сетевые данные', icon: 'wifi' },
];

const ICONS = {
  type: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  'calendar-days': '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/>',
  calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h8M8 17h5"/>',
  'calendar-check': '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m8 15 2 2 5-5"/>',
  thermometer: '<path d="M14 14.76V5a2 2 0 0 0-4 0v9.76a4 4 0 1 0 4 0Z"/><path d="M12 11v6"/>',
  'cloud-sun': '<path d="M12 2v2M4.93 4.93l1.42 1.42M2 12h2M20 12h2M17.65 6.35l1.42-1.42"/><path d="M16 16a4 4 0 0 0-7.75-1.3A3.5 3.5 0 1 0 8.5 21H16a3 3 0 0 0 0-6Z"/>',
  wifi: '<path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0"/><path d="M12 20h.01"/>',
};

const BASE_OPTIONS = {
  x: 80,
  y: 80,
  width: 360,
  height: 90,
  align: 2,
  fontSize: 36,
  fontId: 52,
  fontColor: '#FFFFFF',
  bgColor: '#000000',
};

export function initEditor(notify) {
  const $ = (id) => document.getElementById(id);
  const canvas = $('editor-canvas');
  const preview = $('background-preview');
  const placeholder = $('canvas-placeholder');
  const fileInput = $('background-file');
  const fileName = $('selected-file-name');
  const urlInput = $('background-url');
  const useUrlButton = $('use-background-url');
  const createButton = $('create-layout');
  const sendButton = $('send-layout');
  const deleteButton = $('delete-layout');
  const toolsContainer = $('editor-tools');
  const propertiesContainer = $('element-properties');
  const status = $('layout-status');
  const caption = $('workspace-caption');

  let backgroundUrl = '';
  let layoutId = null;
  let counter = 0;
  let selectedKey = null;
  let blobUrl = null;
  const elements = new Map();

  function setStatus(message) {
    status.textContent = message;
  }

  function updateActionButtons() {
    createButton.disabled = Boolean(layoutId) || (!backgroundUrl && !fileInput.files?.[0]);
    sendButton.disabled = !layoutId;
    deleteButton.disabled = !layoutId;
  }

  function renderTools() {
    toolsContainer.innerHTML = '';

    TYPES.forEach((item) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tool-button';
      button.disabled = !layoutId;
      button.title = layoutId ? `Добавить: ${item.label}` : 'Сначала создай макет';
      button.setAttribute('aria-label', `Добавить ${item.label}`);
      button.innerHTML = `
        <span class="tool-glyph" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[item.icon]}</svg>
        </span>
        <span class="tool-label">${item.label}</span>
      `;
      button.addEventListener('click', () => addElement(item.type));
      toolsContainer.appendChild(button);
    });
  }

  function renderProperties() {
    propertiesContainer.innerHTML = '';
    const item = elements.get(selectedKey);

    if (!item) {
      const empty = document.createElement('p');
      empty.className = 'empty-properties';
      empty.textContent = 'Выбери элемент на рабочей области, чтобы настроить его.';
      propertiesContainer.appendChild(empty);
      return;
    }

    const heading = document.createElement('h4');
    heading.textContent = TYPES.find((type) => type.type === item.type)?.label || item.type;
    propertiesContainer.appendChild(heading);

    if (item.type === 'Text') addPropertyField('Текст', 'text', 'text', item.options.text);
    if (['Image', 'Weather', 'NetData'].includes(item.type)) {
      addPropertyField('URL', 'url', 'url', item.options.url);
    }
    if (item.type === 'NetData') {
      addPropertyField('Правило разбора', 'ruleInfo', 'text', item.options.ruleInfo);
      addPropertyField('Интервал (сек.)', 'requestTime', 'number', item.options.requestTime, { min: 11 });
    }

    addPropertyField('Координата X', 'x', 'number', item.options.x, { min: 0, max: 799 });
    addPropertyField('Координата Y', 'y', 'number', item.options.y, { min: 0, max: 1279 });
    addPropertyField('Ширина', 'width', 'number', item.options.width, { min: 1, max: 800 });
    addPropertyField('Высота', 'height', 'number', item.options.height, { min: 1, max: 1280 });

    if (item.type !== 'Image') {
      addPropertyField('Выравнивание (0 — слева, 1 — справа, 2 — центр)', 'align', 'number', item.options.align, { min: 0, max: 2 });
      addPropertyField('Размер шрифта', 'fontSize', 'number', item.options.fontSize, { min: 1, max: 255 });
      addPropertyField('ID шрифта', 'fontId', 'number', item.options.fontId, { min: 0, max: 255 });
      addPropertyField('Цвет текста', 'fontColor', 'color', item.options.fontColor);
      addPropertyField('Цвет фона', 'bgColor', 'color', item.options.bgColor);
    }
  }

  function addPropertyField(labelText, name, type, currentValue, limits = {}) {
    const label = document.createElement('label');
    label.className = 'property-field';
    label.textContent = labelText;

    const input = document.createElement('input');
    input.type = type;
    input.value = currentValue ?? '';
    if (type === 'number') {
      if (limits.min !== undefined) input.min = limits.min;
      if (limits.max !== undefined) input.max = limits.max;
      input.step = '1';
    }

    input.addEventListener('change', async () => {
      const item = elements.get(selectedKey);
      if (!item || !layoutId) return;

      let value = type === 'number' ? Number(input.value) : input.value;
      if (type === 'number' && !Number.isFinite(value)) return;
      if (type === 'number' && limits.min !== undefined && value < limits.min) {
        notify(`${labelText}: минимальное значение ${limits.min}`, 'error');
        input.value = item.options[name];
        return;
      }
      if (type === 'number' && limits.max !== undefined && value > limits.max) {
        notify(`${labelText}: максимальное значение ${limits.max}`, 'error');
        input.value = item.options[name];
        return;
      }

      if (type === 'number') value = Math.round(value);

      try {
        await updateLayoutElement(layoutId, item.key, { [name]: value });
        item.options[name] = value;
        drawElement(item.key);
        setStatus(`Параметр «${labelText}» обновлён.`);
      } catch (error) {
        console.error(error);
        notify(error.message || 'Не удалось обновить элемент', 'error');
        input.value = item.options[name] ?? '';
      }
    });

    label.appendChild(input);
    propertiesContainer.appendChild(label);
  }

  function resetCanvas() {
    canvas.querySelectorAll('.canvas-element').forEach((node) => node.remove());
    elements.clear();
    selectedKey = null;
    counter = 0;
    layoutId = null;
    renderProperties();
    renderTools();
    updateActionButtons();
  }

  function showBackground(url) {
    preview.src = url;
    preview.hidden = false;
    placeholder.hidden = true;
    caption.textContent = 'Фоновое изображение выбрано';
  }

  function selectBackground(url, local = false) {
    resetCanvas();
    backgroundUrl = local ? '' : url;
    showBackground(url);
    updateActionButtons();
    setStatus(local
      ? 'Файл выбран. Нажми «Создать макет», чтобы загрузить его на сервер.'
      : 'Ссылка проверена. Нажми «Создать макет».');
  }

  useUrlButton.addEventListener('click', () => {
    const value = urlInput.value.trim();
    try {
      const parsed = new URL(value);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
    } catch {
      notify('Введи корректную ссылку HTTP или HTTPS', 'error');
      return;
    }

    const image = new Image();
    image.onload = () => {
      fileInput.value = '';
      fileName.textContent = 'Файл не выбран';
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      blobUrl = null;
      selectBackground(value);
      notify('Фоновое изображение выбрано');
    };
    image.onerror = () => notify('Не удалось открыть изображение по этой ссылке', 'error');
    image.src = value;
  });

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      notify('Поддерживаются JPG, PNG и WEBP', 'error');
      fileInput.value = '';
      updateActionButtons();
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      notify('Размер изображения не должен превышать 10 МБ', 'error');
      fileInput.value = '';
      updateActionButtons();
      return;
    }
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    blobUrl = URL.createObjectURL(file);
    fileName.textContent = file.name;
    selectBackground(blobUrl, true);
  });

  createButton.addEventListener('click', async () => {
    createButton.disabled = true;
    setStatus('Создаём макет...');

    try {
      if (fileInput.files?.[0]) {
        const uploaded = await uploadBackground(fileInput.files[0]);
        if (!uploaded?.url) throw new Error('Сервер не вернул ссылку на изображение');
        backgroundUrl = uploaded.url;
      }
      if (!backgroundUrl) throw new Error('Сначала выбери фоновое изображение');

      const result = await createLayout(backgroundUrl);
      if (!result?.layoutId) throw new Error('Сервер не вернул идентификатор макета');

      layoutId = result.layoutId;
      updateActionButtons();
      renderTools(); // ВАЖНО: разблокируем инструменты после создания макета.
      setStatus('Макет создан. Теперь можно добавлять элементы.');
      notify('Макет создан');
    } catch (error) {
      console.error(error);
      setStatus(error.message);
      notify(error.message, 'error');
      updateActionButtons();
    }
  });

  function getDefaultOptions(type) {
    const options = { ...BASE_OPTIONS };
    if (type === 'Text') options.text = 'Новый текст';
    if (type === 'Image') {
      options.url = '';
      options.width = 240;
      options.height = 240;
    }
    if (type === 'Weather') options.url = '';
    if (type === 'NetData') {
      options.url = 'https://example.com/api/data';
      options.ruleInfo = 'data,value';
      options.requestTime = 30;
    }
    if (['Time', 'Mday', 'MonYear', 'Week', 'Temperature'].includes(type)) {
      options.width = 300;
      options.height = 80;
    }
    return options;
  }

  function previewText(item) {
    const labels = {
      Time: '12:45',
      Mday: '18',
      MonYear: 'ДЕКАБРЬ 2026',
      Week: 'ПЯТНИЦА',
      Temperature: '+18°',
      Weather: 'Погода',
      NetData: 'Данные',
    };
    if (item.type === 'Text') return item.options.text || 'Текст';
    if (item.type === 'Image') return item.options.url ? 'Изображение' : '＋ Изображение';
    return labels[item.type] || item.type;
  }

  function drawElement(key) {
    const item = elements.get(key);
    if (!item) return;

    let node = canvas.querySelector(`[data-key="${CSS.escape(key)}"]`);
    if (!node) {
      node = document.createElement('div');
      node.className = 'canvas-element';
      node.dataset.key = key;
      node.addEventListener('click', (event) => {
        event.stopPropagation();
        selectElement(key);
      });
      node.addEventListener('pointerdown', (event) => startDrag(event, key));
      canvas.appendChild(node);
    }

    const options = item.options;
    node.style.left = `${options.x / 800 * 100}%`;
    node.style.top = `${options.y / 1280 * 100}%`;
    node.style.width = `${options.width / 800 * 100}%`;
    node.style.height = `${options.height / 1280 * 100}%`;
    node.style.color = options.fontColor || '#FFFFFF';
    node.style.backgroundColor = options.bgColor || 'transparent';
    node.style.fontSize = `${Math.max(8, options.fontSize * 0.35)}px`;
    node.style.textAlign = options.align === 0 ? 'left' : options.align === 1 ? 'right' : 'center';
    node.textContent = previewText(item);
    node.classList.toggle('selected', selectedKey === key);
  }

  function selectElement(key) {
    selectedKey = key;
    canvas.querySelectorAll('.canvas-element').forEach((node) => {
      node.classList.toggle('selected', node.dataset.key === key);
    });
    renderProperties();
  }

  function startDrag(event, key) {
    if (event.button !== 0 || !layoutId) return;
    event.preventDefault();
    event.stopPropagation();
    selectElement(key);

    const item = elements.get(key);
    const rect = canvas.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const initialX = item.options.x;
    const initialY = item.options.y;

    const move = (moveEvent) => {
      const dx = (moveEvent.clientX - startX) / rect.width * 800;
      const dy = (moveEvent.clientY - startY) / rect.height * 1280;
      item.options.x = Math.max(0, Math.min(800 - item.options.width, Math.round(initialX + dx)));
      item.options.y = Math.max(0, Math.min(1280 - item.options.height, Math.round(initialY + dy)));
      drawElement(key);
    };

    const up = async () => {
      window.removeEventListener('pointermove', move);
      try {
        await updateLayoutElement(layoutId, key, {
          x: item.options.x,
          y: item.options.y,
        });
        setStatus('Положение элемента сохранено.');
      } catch (error) {
        console.error(error);
        notify(error.message || 'Не удалось сохранить положение элемента', 'error');
      }
      renderProperties();
    };

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up, { once: true });
  }

  async function addElement(type) {
    if (!layoutId) {
      notify('Сначала создай макет', 'error');
      return;
    }

    const key = `${type.toLowerCase()}-${++counter}`;
    const options = getDefaultOptions(type);
    const button = [...toolsContainer.querySelectorAll('.tool-button')]
      .find((element) => element.getAttribute('aria-label') === `Добавить ${TYPES.find((item) => item.type === type).label}`);
    if (button) button.disabled = true;

    try {
      await addLayoutElement(layoutId, type, key, options);
      elements.set(key, { key, type, options });
      drawElement(key);
      selectElement(key);
      setStatus(`Добавлен элемент «${TYPES.find((item) => item.type === type).label}».`);
      notify('Элемент добавлен');
    } catch (error) {
      console.error(error);
      counter -= 1;
      notify(error.message || 'Не удалось добавить элемент', 'error');
    } finally {
      renderTools();
    }
  }

  canvas.addEventListener('click', () => {
    selectElement(null);
  });

  sendButton.addEventListener('click', async () => {
    if (!layoutId) return;
    sendButton.disabled = true;
    try {
      await sendLayout(layoutId);
      setStatus('Макет отправлен на устройство.');
      notify('Макет отправлен на Divoom');
    } catch (error) {
      console.error(error);
      notify(error.message || 'Ошибка отправки макета', 'error');
    } finally {
      sendButton.disabled = false;
    }
  });

  deleteButton.addEventListener('click', async () => {
    if (!layoutId) return;
    deleteButton.disabled = true;
    try {
      await deleteLayout(layoutId);
      resetCanvas();
      backgroundUrl = '';
      preview.hidden = true;
      placeholder.hidden = false;
      caption.textContent = 'Фоновое изображение не выбрано';
      setStatus('Макет удалён.');
      notify('Макет удалён');
    } catch (error) {
      console.error(error);
      notify(error.message || 'Ошибка удаления', 'error');
      deleteButton.disabled = false;
    }
  });

  renderTools();
  renderProperties();
  updateActionButtons();
}
