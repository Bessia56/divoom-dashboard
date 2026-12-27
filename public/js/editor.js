import {
  uploadImage,
  createLayout,
  addLayoutElement,
  updateLayoutElement,
  deleteLayoutElement,
  sendLayout,
  deleteLayout,
  listLayouts,
  getLayout,
  updateLayoutBackground,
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
  image:
    '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  'calendar-days':
    '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/>',
  calendar:
    '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h8M8 17h5"/>',
  'calendar-check':
    '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m8 15 2 2 5-5"/>',
  thermometer:
    '<path d="M14 14.76V5a2 2 0 0 0-4 0v9.76a4 4 0 1 0 4 0Z"/><path d="M12 11v6"/>',
  'cloud-sun':
    '<path d="M12 2v2M4.93 4.93l1.42 1.42M2 12h2M20 12h2M17.65 6.35l1.42-1.42"/><path d="M16 16a4 4 0 0 0-7.75-1.3A3.5 3.5 0 1 0 8.5 21H16a3 3 0 0 0 0-6Z"/>',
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

const DISPLAY_WIDTH = 800;
const DISPLAY_HEIGHT = 1280;
const RESIZE_HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

const SUPPORTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

function validateImageFile(file) {
  if (!SUPPORTED_TYPES.includes(file.type) || file.size > MAX_FILE_SIZE) {
    return 'Поддерживаются JPG, PNG и WEBP размером до 10 МБ.';
  }
  return null;
}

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
  const layoutSelect = $('layout-select');
  const openLayoutButton = $('open-layout');

  let backgroundUrl = '';
  let layoutId = null;
  let counter = 0;
  let selectedKey = null;
  let backgroundBlobUrl = null;
  const elements = new Map();
  // Все изменения макета и отправки выполняются последовательно, чтобы
  // устройство получало актуальное состояние после каждого изменения.
  let updateQueue = Promise.resolve();
  let pendingUpdates = 0;

  function queueLayoutChange(
    id,
    change,
    successMessage,
    { send = false } = {},
  ) {
    pendingUpdates += 1;
    updateActionButtons();

    const task = updateQueue.then(async () => {
      await change();
      if (!send) {
        setStatus(successMessage);
        return true;
      }
      try {
        await sendLayout(id);
        setStatus(successMessage);
        return true;
      } catch (error) {
        console.error(
          'Макет сохранён, но отправка на устройство не удалась:',
          error,
        );
        setStatus(
          'Изменения сохранены, но не удалось отправить макет на устройство. Нажми «Отправить на устройство», чтобы повторить попытку.',
        );
        notify(
          'Изменения сохранены, но не удалось отправить макет на устройство.',
          'error',
        );
        return false;
      }
    });

    updateQueue = task.catch(() => {});
    return task.finally(() => {
      pendingUpdates -= 1;
      updateActionButtons();
    });
  }

  const setStatus = (message) => {
    status.textContent = message;
  };

  function updateActionButtons() {
    const hasBackground = Boolean(backgroundUrl || fileInput.files?.[0]);
    createButton.disabled = !hasBackground || pendingUpdates > 0;
    createButton.textContent = layoutId ? 'Сохранить фон' : 'Создать макет';
    sendButton.disabled = !layoutId || pendingUpdates > 0;
    deleteButton.disabled = !layoutId || pendingUpdates > 0;
  }

  function renderTools() {
    toolsContainer.innerHTML = '';
    TYPES.forEach((item) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tool-button';
      button.disabled = !layoutId;
      button.title = layoutId
        ? `Добавить: ${item.label}`
        : 'Сначала создай макет';
      button.setAttribute('aria-label', `Добавить ${item.label}`);
      button.innerHTML = `
        <span class="tool-glyph" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[item.icon]}</svg>
        </span><span class="tool-label">${item.label}</span>`;
      button.addEventListener('click', () => addElement(item.type));
      toolsContainer.appendChild(button);
    });
  }

  function addPropertyField(labelText, name, type, currentValue, limits = {}) {
    const label = document.createElement('label');
    label.className = 'property-field';
    label.append(document.createTextNode(labelText));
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
      if (
        type === 'number' &&
        (!Number.isFinite(value) ||
          (limits.min !== undefined && value < limits.min) ||
          (limits.max !== undefined && value > limits.max))
      ) {
        notify(`Недопустимое значение: ${labelText}`, 'error');
        input.value = item.options[name] ?? '';
        return;
      }
      if (type === 'number') value = Math.round(value);
      const next = { ...item.options, [name]: value };
      if (name === 'width') next.x = Math.min(next.x, DISPLAY_WIDTH - value);
      if (name === 'height') next.y = Math.min(next.y, DISPLAY_HEIGHT - value);
      try {
        await queueLayoutChange(
          layoutId,
          () =>
            updateLayoutElement(layoutId, item.key, {
              [name]: value,
              ...(name === 'width' ? { x: next.x } : {}),
              ...(name === 'height' ? { y: next.y } : {}),
            }),
          'Изменения элемента сохранены и отправлены на устройство.',
        );
        item.options = next;
        drawElement(item.key);
        renderProperties();
      } catch (error) {
        console.error(error);
        notify(error.message || 'Не удалось обновить элемент', 'error');
        input.value = item.options[name] ?? '';
      }
    });
    label.appendChild(input);
    propertiesContainer.appendChild(label);
  }

  function addSizeSlider(labelText, name, value, max) {
    const wrap = document.createElement('label');
    wrap.className = 'size-control';
    const top = document.createElement('span');
    top.className = 'size-control-heading';
    const title = document.createElement('span');
    title.textContent = labelText;
    const output = document.createElement('output');
    output.textContent = `${value} px`;
    top.append(title, output);
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '1';
    slider.max = String(max);
    slider.step = '1';
    slider.value = String(value);
    slider.addEventListener('input', () => {
      output.textContent = `${slider.value} px`;
    });
    slider.addEventListener('change', async () => {
      const item = elements.get(selectedKey);
      if (!item || !layoutId) return;
      const newValue = Number(slider.value);
      const next = { ...item.options, [name]: newValue };
      if (name === 'width') next.x = Math.min(next.x, DISPLAY_WIDTH - newValue);
      if (name === 'height')
        next.y = Math.min(next.y, DISPLAY_HEIGHT - newValue);
      try {
        const patch = { [name]: newValue };
        if (name === 'width') patch.x = next.x;
        if (name === 'height') patch.y = next.y;
        await queueLayoutChange(
          layoutId,
          () => updateLayoutElement(layoutId, item.key, patch),
          'Размер элемента сохранён и отправлен на устройство.',
        );
        item.options = next;
        drawElement(item.key);
        renderProperties();
      } catch (error) {
        console.error(error);
        notify(error.message || 'Не удалось изменить размер', 'error');
        renderProperties();
      }
    });
    wrap.append(top, slider);
    propertiesContainer.appendChild(wrap);
  }

  function renderProperties() {
    propertiesContainer.innerHTML = '';
    const item = elements.get(selectedKey);
    if (!item) {
      const empty = document.createElement('p');
      empty.className = 'empty-properties';
      empty.textContent = 'Выбери элемент на рабочей области.';
      propertiesContainer.appendChild(empty);
      return;
    }

    const heading = document.createElement('h4');
    heading.textContent =
      TYPES.find((type) => type.type === item.type)?.label || item.type;
    propertiesContainer.appendChild(heading);

    if (item.type === 'Text')
      addPropertyField('Текст', 'text', 'text', item.options.text);
    if (item.type === 'Image') {
      addPropertyField('URL изображения', 'url', 'url', item.options.url);
      const uploadLabel = document.createElement('label');
      uploadLabel.className = 'property-field';
      uploadLabel.textContent = 'Загрузить изображение';
      const upload = document.createElement('input');
      upload.type = 'file';
      upload.accept = 'image/jpeg,image/png,image/webp';
      upload.addEventListener('change', async () => {
        const file = upload.files?.[0];
        if (!file) return;
        const error = validateImageFile(file);
        if (error) {
          notify(error, 'error');
          upload.value = '';
          return;
        }
        try {
          const uploaded = await uploadImage(file);
          if (!uploaded?.url)
            throw new Error('Сервер не вернул URL изображения');
          const sent = await queueLayoutChange(
            layoutId,
            () =>
              updateLayoutElement(layoutId, item.key, { url: uploaded.url }),
            'Изображение обновлено и отправлено на устройство.',
          );
          item.options.url = uploaded.url;
          drawElement(item.key);
          renderProperties();
          if (sent) notify('Изображение загружено и отправлено на устройство');
        } catch (error) {
          console.error(error);
          notify(error.message || 'Не удалось загрузить изображение', 'error');
        }
      });
      uploadLabel.appendChild(upload);
      propertiesContainer.appendChild(uploadLabel);
    }
    if (['Weather', 'NetData'].includes(item.type)) {
      addPropertyField('URL', 'url', 'url', item.options.url);
    }
    if (item.type === 'NetData') {
      addPropertyField(
        'Правило разбора',
        'ruleInfo',
        'text',
        item.options.ruleInfo,
      );
      addPropertyField(
        'Интервал (сек.)',
        'requestTime',
        'number',
        item.options.requestTime,
        { min: 11 },
      );
    }

    addPropertyField('Координата X', 'x', 'number', item.options.x, {
      min: 0,
      max: DISPLAY_WIDTH - item.options.width,
    });
    addPropertyField('Координата Y', 'y', 'number', item.options.y, {
      min: 0,
      max: DISPLAY_HEIGHT - item.options.height,
    });
    addSizeSlider('Ширина', 'width', item.options.width, DISPLAY_WIDTH);
    addSizeSlider('Высота', 'height', item.options.height, DISPLAY_HEIGHT);

    if (item.type !== 'Image') {
      addPropertyField(
        'Выравнивание (0 — слева, 1 — справа, 2 — центр)',
        'align',
        'number',
        item.options.align,
        { min: 0, max: 2 },
      );
      addPropertyField(
        'Размер шрифта',
        'fontSize',
        'number',
        item.options.fontSize,
        { min: 1, max: 255 },
      );
      addPropertyField('ID шрифта', 'fontId', 'number', item.options.fontId, {
        min: 0,
        max: 255,
      });
      addPropertyField(
        'Цвет текста',
        'fontColor',
        'color',
        item.options.fontColor,
      );
      addPropertyField('Цвет фона', 'bgColor', 'color', item.options.bgColor);
    }

    const deleteElementButton = document.createElement('button');
    deleteElementButton.type = 'button';
    deleteElementButton.className = 'element-delete-button';
    deleteElementButton.textContent = 'Удалить элемент';
    deleteElementButton.addEventListener('click', () =>
      removeElement(item.key),
    );
    propertiesContainer.appendChild(deleteElementButton);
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
    setStatus(
      local
        ? 'Файл выбран. Нажми «Создать макет», чтобы загрузить его на сервер.'
        : 'Ссылка выбрана. Нажми «Создать макет».',
    );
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
      if (backgroundBlobUrl) URL.revokeObjectURL(backgroundBlobUrl);
      backgroundBlobUrl = null;
      selectBackground(value);
      notify('Фоновое изображение выбрано');
    };
    image.onerror = () =>
      notify('Не удалось открыть изображение по этой ссылке', 'error');
    image.src = value;
  });

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const error = validateImageFile(file);
    if (error) {
      notify(error, 'error');
      fileInput.value = '';
      updateActionButtons();
      return;
    }
    if (backgroundBlobUrl) URL.revokeObjectURL(backgroundBlobUrl);
    backgroundBlobUrl = URL.createObjectURL(file);
    fileName.textContent = file.name;
    selectBackground(backgroundBlobUrl, true);
  });

  async function refreshLayoutList(selectedId = '') {
    const layouts = await listLayouts();
    layoutSelect.innerHTML = '<option value="">Выбери макет…</option>';
    layouts.forEach((layout, index) => {
      const option = document.createElement('option');
      option.value = layout.id;
      option.textContent = `Макет ${index + 1} · ${layout.id.slice(0, 8)}`;
      layoutSelect.appendChild(option);
    });
    layoutSelect.value = selectedId;
  }

  async function openLayout(id) {
    const layout = await getLayout(id);
    resetCanvas();
    layoutId = layout.id;
    backgroundUrl = layout.backgroundUrl;
    fileInput.value = '';
    fileName.textContent = 'Файл не выбран';
    showBackground(layout.backgroundUrl);

    layout.elements.forEach((element) => {
      elements.set(element.key, {
        key: element.key,
        type: element.type,
        options: element.options,
      });
      const suffix = Number(element.key.split('-').pop());
      if (Number.isFinite(suffix)) counter = Math.max(counter, suffix);
      drawElement(element.key);
    });

    renderTools();
    updateActionButtons();
    setStatus('Макет открыт. Можно менять фон, элементы и их расположение.');
  }

  openLayoutButton.addEventListener('click', async () => {
    const id = layoutSelect.value;
    if (!id) {
      notify('Сначала выбери макет', 'error');
      return;
    }
    try {
      await openLayout(id);
      notify('Макет открыт');
    } catch (error) {
      console.error(error);
      notify(error.message || 'Не удалось открыть макет', 'error');
    }
  });

  createButton.addEventListener('click', async () => {
    createButton.disabled = true;
    setStatus('Создаём макет...');
    try {
      if (fileInput.files?.[0]) {
        const uploaded = await uploadImage(fileInput.files[0]);
        if (!uploaded?.url)
          throw new Error('Сервер не вернул ссылку на изображение');
        backgroundUrl = uploaded.url;
      }
      if (!backgroundUrl) throw new Error('Сначала выбери фоновое изображение');
      if (layoutId) {
        await updateLayoutBackground(layoutId, backgroundUrl);
        await refreshLayoutList(layoutId);
        updateActionButtons();
        setStatus('Фон макета обновлён.');
        notify('Фон макета обновлён');
        return;
      }
      const result = await createLayout(backgroundUrl);
      if (!result?.layoutId)
        throw new Error('Сервер не вернул идентификатор макета');
      layoutId = result.layoutId;
      await refreshLayoutList(layoutId);
      updateActionButtons();
      renderTools();
      setStatus('Макет создан. Теперь можно добавлять элементы.');
      notify('Макет создан');
    } catch (error) {
      console.error(error);
      setStatus(error.message);
      notify(error.message || 'Не удалось создать макет', 'error');
      updateActionButtons();
    }
  });

  function getDefaultOptions(type) {
    if (type === 'Image') {
      return {
        x: BASE_OPTIONS.x,
        y: BASE_OPTIONS.y,
        width: 240,
        height: 240,
        url: '',
      };
    }

    const options = { ...BASE_OPTIONS };
    if (type === 'Text') options.text = 'Новый текст';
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

  function drawElement(key) {
    const item = elements.get(key);
    if (!item) return;
    let node = [...canvas.querySelectorAll('.canvas-element')].find(
      (el) => el.dataset.key === key,
    );
    if (!node) {
      node = document.createElement('div');
      node.className = 'canvas-element';
      node.dataset.key = key;
      node.addEventListener('click', (event) => {
        event.stopPropagation();
        selectElement(key);
      });
      node.addEventListener('pointerdown', (event) => {
        if (event.target.closest('.resize-handle')) return;
        startMove(event, key);
      });
      canvas.appendChild(node);
    }

    const options = item.options;
    node.style.left = `${(options.x / DISPLAY_WIDTH) * 100}%`;
    node.style.top = `${(options.y / DISPLAY_HEIGHT) * 100}%`;
    node.style.width = `${(options.width / DISPLAY_WIDTH) * 100}%`;
    node.style.height = `${(options.height / DISPLAY_HEIGHT) * 100}%`;
    node.style.color = options.fontColor || '#FFFFFF';
    node.style.backgroundColor = options.bgColor || 'transparent';
    node.style.fontSize = `${Math.max(8, (options.fontSize || 24) * 0.35)}px`;
    node.style.textAlign =
      options.align === 0 ? 'left' : options.align === 1 ? 'right' : 'center';
    node.textContent =
      item.type === 'Text'
        ? options.text || 'Текст'
        : item.type === 'Image'
          ? options.url
            ? 'Изображение'
            : '＋ Изображение'
          : {
              Time: '12:45',
              Mday: '18',
              MonYear: 'ДЕКАБРЬ 2026',
              Week: 'ПЯТНИЦА',
              Temperature: '+18°',
              Weather: 'Погода',
              NetData: 'Данные',
            }[item.type] || item.type;

    if (item.type === 'Image' && options.url) {
      node.textContent = '';
      const image = document.createElement('img');
      image.src = options.url;
      image.alt = 'Элемент изображения';
      image.draggable = false;
      node.appendChild(image);
    }
    node.classList.toggle('selected', selectedKey === key);
    if (selectedKey === key) addResizeHandles(node);
    else
      node
        .querySelectorAll('.resize-handle')
        .forEach((handle) => handle.remove());
  }

  function addResizeHandles(node) {
    node
      .querySelectorAll('.resize-handle')
      .forEach((handle) => handle.remove());
    RESIZE_HANDLES.forEach((direction) => {
      const handle = document.createElement('button');
      handle.type = 'button';
      handle.className = `resize-handle resize-${direction}`;
      handle.setAttribute('aria-label', `Изменить размер: ${direction}`);
      handle.addEventListener('pointerdown', (event) =>
        startResize(event, node.dataset.key, direction),
      );
      handle.addEventListener('click', (event) => event.stopPropagation());
      node.appendChild(handle);
    });
  }

  function selectElement(key) {
    selectedKey = key;
    canvas.querySelectorAll('.canvas-element').forEach((node) => {
      node.classList.toggle('selected', node.dataset.key === key);
      if (node.dataset.key === key) addResizeHandles(node);
      else
        node
          .querySelectorAll('.resize-handle')
          .forEach((handle) => handle.remove());
    });
    renderProperties();
  }

  async function persistGeometry(item, previous) {
    try {
      await queueLayoutChange(
        layoutId,
        () =>
          updateLayoutElement(layoutId, item.key, {
            x: item.options.x,
            y: item.options.y,
            width: item.options.width,
            height: item.options.height,
          }),
        'Размер и положение сохранены и отправлены на устройство.',
      );
    } catch (error) {
      item.options = { ...previous };
      drawElement(item.key);
      notify(
        error.message || 'Не удалось сохранить изменения элемента',
        'error',
      );
    }
    renderProperties();
  }

  function startMove(event, key) {
    if (event.button !== 0 || !layoutId) return;
    event.preventDefault();
    event.stopPropagation();
    selectElement(key);
    const item = elements.get(key);
    const initial = { ...item.options };
    const rect = canvas.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const move = (moveEvent) => {
      const dx = ((moveEvent.clientX - startX) / rect.width) * DISPLAY_WIDTH;
      const dy = ((moveEvent.clientY - startY) / rect.height) * DISPLAY_HEIGHT;
      item.options.x = Math.max(
        0,
        Math.min(
          DISPLAY_WIDTH - item.options.width,
          Math.round(initial.x + dx),
        ),
      );
      item.options.y = Math.max(
        0,
        Math.min(
          DISPLAY_HEIGHT - item.options.height,
          Math.round(initial.y + dy),
        ),
      );
      drawElement(key);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      persistGeometry(item, initial);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up, { once: true });
  }

  function startResize(event, key, direction) {
    if (event.button !== 0 || !layoutId) return;
    event.preventDefault();
    event.stopPropagation();
    const item = elements.get(key);
    const initial = { ...item.options };
    const rect = canvas.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const move = (moveEvent) => {
      const dx = ((moveEvent.clientX - startX) / rect.width) * DISPLAY_WIDTH;
      const dy = ((moveEvent.clientY - startY) / rect.height) * DISPLAY_HEIGHT;
      let left = initial.x,
        top = initial.y;
      let right = initial.x + initial.width,
        bottom = initial.y + initial.height;
      if (direction.includes('e'))
        right = Math.max(
          left + 1,
          Math.min(DISPLAY_WIDTH, initial.x + initial.width + dx),
        );
      if (direction.includes('s'))
        bottom = Math.max(
          top + 1,
          Math.min(DISPLAY_HEIGHT, initial.y + initial.height + dy),
        );
      if (direction.includes('w'))
        left = Math.max(0, Math.min(right - 1, initial.x + dx));
      if (direction.includes('n'))
        top = Math.max(0, Math.min(bottom - 1, initial.y + dy));
      item.options.x = Math.round(left);
      item.options.y = Math.round(top);
      item.options.width = Math.max(1, Math.round(right - left));
      item.options.height = Math.max(1, Math.round(bottom - top));
      drawElement(key);
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      persistGeometry(item, initial);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up, { once: true });
  }

  function requestImageSource() {
    return new Promise((resolve) => {
      const dialog = document.createElement('dialog');
      dialog.className = 'image-source-dialog';
      dialog.innerHTML = `
        <form method="dialog" class="image-source-form">
          <div class="image-source-heading">
            <h3>Добавить изображение</h3>
            <p>Выбери файл с компьютера или укажи публичную ссылку.</p>
          </div>
          <label class="image-source-upload">
            <span class="image-source-upload-icon">＋</span>
            <strong>Выбрать файл</strong>
            <small>JPG, PNG или WEBP · до 10 МБ</small>
            <input class="image-source-file" type="file" accept="image/jpeg,image/png,image/webp" />
          </label>
          <p class="image-source-filename">Файл не выбран</p>
          <div class="image-source-divider">или ссылка</div>
          <label class="image-source-url-label">
            URL изображения
            <input class="image-source-url" type="url" placeholder="https://example.com/image.jpg" />
          </label>
          <p class="image-source-error" role="alert"></p>
          <div class="image-source-actions">
            <button class="image-source-cancel" type="button">Отмена</button>
            <button class="image-source-submit" value="default">Добавить изображение</button>
          </div>
        </form>`;

      const form = dialog.querySelector('form');
      const fileInput = dialog.querySelector('.image-source-file');
      const fileName = dialog.querySelector('.image-source-filename');
      const urlInput = dialog.querySelector('.image-source-url');
      const errorNode = dialog.querySelector('.image-source-error');
      const submitButton = dialog.querySelector('.image-source-submit');
      let settled = false;

      const finish = (value) => {
        if (settled) return;
        settled = true;
        dialog.close();
        dialog.remove();
        resolve(value);
      };

      fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (!file) {
          fileName.textContent = 'Файл не выбран';
          return;
        }
        urlInput.value = '';
        fileName.textContent = file.name;
        errorNode.textContent = '';
      });

      urlInput.addEventListener('input', () => {
        if (urlInput.value.trim()) {
          fileInput.value = '';
          fileName.textContent = 'Файл не выбран';
        }
        errorNode.textContent = '';
      });

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const file = fileInput.files?.[0];
        const url = urlInput.value.trim();

        if (!file && !url) {
          errorNode.textContent = 'Выбери файл или укажи ссылку.';
          return;
        }

        if (file) {
          const error = validateImageFile(file);
          if (error) {
            errorNode.textContent = error;
            return;
          }
          submitButton.disabled = true;
          submitButton.textContent = 'Загружаем файл…';
          try {
            const uploaded = await uploadImage(file);
            if (!uploaded?.url)
              throw new Error('Сервер не вернул ссылку на изображение.');
            finish({ url: uploaded.url });
          } catch (error) {
            submitButton.disabled = false;
            submitButton.textContent = 'Добавить изображение';
            errorNode.textContent =
              error.message || 'Не удалось загрузить изображение.';
          }
          return;
        }

        let parsed;
        try {
          parsed = new URL(url);
          if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
        } catch {
          errorNode.textContent = 'Укажи корректную ссылку HTTP или HTTPS.';
          return;
        }

        submitButton.disabled = true;
        submitButton.textContent = 'Проверяем ссылку…';
        const image = new Image();
        const checkTimeout = setTimeout(() => {
          image.src = '';
          submitButton.disabled = false;
          submitButton.textContent = 'Добавить изображение';
          errorNode.textContent = 'Превышено время ожидания ответа сервера.';
        }, 8000);
        image.onload = () => {
          clearTimeout(checkTimeout);
          finish({ url: parsed.href });
        };
        image.onerror = () => {
          clearTimeout(checkTimeout);
          submitButton.disabled = false;
          submitButton.textContent = 'Добавить изображение';
          errorNode.textContent =
            'Не удалось загрузить изображение по этой ссылке.';
        };
        image.src = parsed.href;
      });

      dialog
        .querySelector('.image-source-cancel')
        .addEventListener('click', () => finish(null));
      dialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        finish(null);
      });
      dialog.addEventListener('close', () => finish(null));
      document.body.appendChild(dialog);
      dialog.showModal();
    });
  }

  async function addElement(type) {
    if (!layoutId) return;
    const options = getDefaultOptions(type);
    if (type === 'Image') {
      const source = await requestImageSource();
      if (!source) return;
      options.url = source.url;
    }
    const key = `${type.toLowerCase()}-${++counter}`;
    const button = [...toolsContainer.querySelectorAll('.tool-button')].find(
      (el) =>
        el.getAttribute('aria-label') ===
        `Добавить ${TYPES.find((item) => item.type === type).label}`,
    );
    if (button) button.disabled = true;
    try {
      const sent = await queueLayoutChange(
        layoutId,
        () => addLayoutElement(layoutId, type, key, options),
        `Элемент «${TYPES.find((item) => item.type === type).label}» добавлен и отправлен на устройство.`,
      );
      elements.set(key, { key, type, options });
      drawElement(key);
      selectElement(key);
      if (sent) notify('Элемент добавлен');
    } catch (error) {
      counter -= 1;
      console.error(error);
      notify(error.message || 'Не удалось добавить элемент', 'error');
    } finally {
      renderTools();
    }
  }

  async function removeElement(key) {
    if (!layoutId || !elements.has(key)) return;
    const item = elements.get(key);
    if (
      !window.confirm(
        `Удалить элемент «${TYPES.find((entry) => entry.type === item.type)?.label || item.type}»?`,
      )
    )
      return;
    const button = propertiesContainer.querySelector('.element-delete-button');
    if (button) button.disabled = true;
    try {
      const sent = await queueLayoutChange(
        layoutId,
        () => deleteLayoutElement(layoutId, key),
        'Элемент удалён и макет отправлен на устройство.',
      );
      elements.delete(key);
      canvas.querySelectorAll('.canvas-element').forEach((node) => {
        if (node.dataset.key === key) node.remove();
      });
      selectedKey = null;
      renderProperties();
      if (sent) notify('Элемент удалён');
    } catch (error) {
      console.error(error);
      notify(error.message || 'Не удалось удалить элемент', 'error');
      if (elements.has(key)) renderProperties();
    }
  }

  canvas.addEventListener('click', (event) => {
    if (
      event.target === canvas ||
      event.target === preview ||
      event.target === placeholder
    ) {
      selectElement(null);
    }
  });

  sendButton.addEventListener('click', async () => {
    if (!layoutId) return;
    try {
      const sent = await queueLayoutChange(
        layoutId,
        async () => {},
        'Макет отправлен на устройство.',
        { send: true },
      );
      if (sent) notify('Макет отправлен на Divoom');
    } catch (error) {
      console.error(error);
      notify(error.message || 'Ошибка отправки макета', 'error');
    }
  });

  deleteButton.addEventListener('click', async () => {
    if (!layoutId || !window.confirm('Удалить весь макет?')) return;
    deleteButton.disabled = true;
    try {
      await deleteLayout(layoutId);
      resetCanvas();
      backgroundUrl = '';
      fileInput.value = '';
      fileName.textContent = 'Файл не выбран';
      preview.hidden = true;
      preview.removeAttribute('src');
      placeholder.hidden = false;
      caption.textContent = 'Фоновое изображение не выбрано';
      setStatus('Макет удалён.');
      notify('Макет удалён');
    } catch (error) {
      console.error(error);
      notify(error.message || 'Ошибка удаления макета', 'error');
      deleteButton.disabled = false;
    }
  });

  renderTools();
  renderProperties();
  updateActionButtons();
  refreshLayoutList().catch((error) => {
    console.error(error);
    notify('Не удалось загрузить список макетов', 'error');
  });
}
