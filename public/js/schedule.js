import {
  getLayout,
  getSchedule,
  listLayouts,
  saveSchedule,
  deleteSchedule,
} from './api.js';

const TIME_ZONE = 'Europe/Moscow';

function formatLayoutName(layout, index) {
  return `Макет ${index + 1} · ${layout.id.slice(0, 8)}`;
}

function formatCount(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  const word =
    mod10 === 1 && mod100 !== 11
      ? 'макет'
      : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
        ? 'макета'
        : 'макетов';
  return `${count} ${word}`;
}

function getMoscowParts(date) {
  const values = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  return Object.fromEntries(values.map(({ type, value }) => [type, value]));
}

function createIconButton(label, icon, onClick, disabled = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'schedule-icon-button';
  button.textContent = icon;
  button.setAttribute('aria-label', label);
  button.title = label;
  button.disabled = disabled;
  button.addEventListener('click', onClick);
  return button;
}

export function initSchedule(notify) {
  const library = document.getElementById('schedule-layout-list');
  const queueNode = document.getElementById('schedule-queue');
  const countNode = document.getElementById('schedule-count');
  const intervalInput = document.getElementById('schedule-interval');
  const unitInput = document.getElementById('schedule-unit');
  const enabledInput = document.getElementById('schedule-enabled');
  const saveButton = document.getElementById('schedule-save');
  const deleteButton = document.getElementById('schedule-delete');
  const refreshButton = document.getElementById('schedule-refresh');
  const statusNode = document.getElementById('schedule-status');
  const nextNode = document.getElementById('schedule-next-switch');

  if (!library || !queueNode) return;

  let layouts = [];
  let queue = [];
  let appliedLayoutId = null;
  let scheduleExists = false;
  let draggedIndex = null;
  let lastIntervalMinutes = 60;

  function getIntervalMinutes() {
    const value = Number(intervalInput.value);
    return unitInput.value === 'hours' ? value * 60 : value;
  }

  function setIntervalFromMinutes(minutes) {
    lastIntervalMinutes = minutes;
    if (minutes % 60 === 0) {
      unitInput.value = 'hours';
      intervalInput.value = String(minutes / 60);
    } else {
      unitInput.value = 'minutes';
      intervalInput.value = String(minutes);
    }

    intervalInput.max = unitInput.value === 'hours' ? '24' : '1440';
    intervalInput.step = unitInput.value === 'hours' ? 'any' : '1';
  }

  async function loadLibrary() {
    library.replaceChildren();
    library.innerHTML = '<p class="schedule-empty">Загружаем макеты…</p>';

    const listedLayouts = await listLayouts();
    layouts = await Promise.all(
      listedLayouts.map(async (layout, index) => {
        try {
          const details = await getLayout(layout.id);
          return {
            ...layout,
            ...details,
            name: formatLayoutName(layout, index),
          };
        } catch (error) {
          console.error('Failed to load layout', layout.id, error);
          return {
            ...layout,
            name: formatLayoutName(layout, index),
            elements: [],
          };
        }
      }),
    );

    renderLibrary();
  }

  function renderLibrary() {
    library.replaceChildren();

    if (!layouts.length) {
      library.innerHTML =
        '<p class="schedule-empty">Сохранённых макетов пока нет. Создай макет в редакторе.</p>';
      return;
    }

    layouts.forEach((layout) => {
      const card = document.createElement('article');
      card.className = 'schedule-library-item';

      const preview = document.createElement('div');
      preview.className = 'schedule-thumb';
      preview.setAttribute('aria-label', 'Предпросмотр фона макета');
      const previewImage = document.createElement('img');
      previewImage.src = layout.backgroundUrl;
      previewImage.alt = '';
      preview.appendChild(previewImage);

      const info = document.createElement('div');
      info.className = 'schedule-layout-info';
      const title = document.createElement('strong');
      title.textContent = layout.name;
      const id = document.createElement('small');
      id.textContent = layout.id;
      const textElements = layout.elements.filter(
        (element) => element.type === 'Text',
      );
      const description = document.createElement('small');
      description.textContent = textElements.length
        ? `Текстовых блоков: ${textElements.length}`
        : 'Нет текстового блока для отсчёта';
      info.append(title, id, description);

      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'schedule-add-button';
      add.textContent = 'Добавить';
      add.disabled = textElements.length === 0;
      add.addEventListener('click', () => {
        queue.push({
          layoutId: layout.id,
          textElementKey: textElements[0].key,
        });
        renderQueue();
        renderLibrary();
      });

      card.append(preview, info, add);
      library.appendChild(card);
    });
  }

  function renderQueue() {
    queueNode.replaceChildren();
    countNode.textContent = formatCount(queue.length);
    const currentSlotIndex = queue.findIndex(
      (slot) => slot.layoutId === appliedLayoutId,
    );

    if (!queue.length) {
      const empty = document.createElement('div');
      empty.className = 'schedule-empty schedule-queue-empty';
      empty.textContent = 'Добавь макеты из библиотеки слева.';
      queueNode.appendChild(empty);
      renderLibrary();
      updateNextSwitch();
      return;
    }

    queue.forEach((slot, index) => {
      const layout = layouts.find((item) => item.id === slot.layoutId);
      const card = document.createElement('article');
      card.className = `schedule-queue-item${index === currentSlotIndex ? ' is-current' : ''}`;
      card.draggable = true;
      card.dataset.index = String(index);
      card.addEventListener('dragstart', (event) => {
        draggedIndex = index;
        card.classList.add('is-dragging');
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', String(index));
      });
      card.addEventListener('dragend', () => {
        draggedIndex = null;
        card.classList.remove('is-dragging');
        queueNode
          .querySelectorAll('.is-drop-target')
          .forEach((node) => node.classList.remove('is-drop-target'));
      });
      card.addEventListener('dragover', (event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        card.classList.add('is-drop-target');
      });
      card.addEventListener('dragleave', () =>
        card.classList.remove('is-drop-target'),
      );
      card.addEventListener('drop', (event) => {
        event.preventDefault();
        card.classList.remove('is-drop-target');
        const from =
          draggedIndex ?? Number(event.dataTransfer.getData('text/plain'));
        if (!Number.isInteger(from) || from === index) return;
        const [moved] = queue.splice(from, 1);
        queue.splice(index, 0, moved);
        renderQueue();
      });

      const number = document.createElement('span');
      number.className = 'schedule-order-number';
      number.textContent = String(index + 1).padStart(2, '0');
      const thumb = document.createElement('div');
      thumb.className = 'schedule-thumb schedule-queue-thumb';
      if (layout?.backgroundUrl) {
        const image = document.createElement('img');
        image.src = layout.backgroundUrl;
        image.alt = '';
        thumb.appendChild(image);
      }

      const detail = document.createElement('div');
      detail.className = 'schedule-queue-info';
      const name = document.createElement('strong');
      name.textContent = layout?.name || `Макет ${slot.layoutId.slice(0, 8)}`;
      detail.appendChild(name);
      if (index === currentSlotIndex) {
        const current = document.createElement('small');
        current.className = 'schedule-current-label';
        current.textContent = 'Сейчас на рамке';
        detail.appendChild(current);
      }
      const keyLabel = document.createElement('label');
      keyLabel.className = 'schedule-key-field';
      keyLabel.append(document.createTextNode('Текстовый блок'));
      const keySelect = document.createElement('select');
      keySelect.className = 'editor-input schedule-key-select';
      const textElements = (layout?.elements || []).filter(
        (element) => element.type === 'Text',
      );
      textElements.forEach((element) => {
        const option = document.createElement('option');
        option.value = element.key;
        option.textContent = `${element.key} · ${element.options.text || 'Текстовый блок'}`;
        keySelect.appendChild(option);
      });
      keySelect.value = slot.textElementKey;
      keySelect.addEventListener('change', () => {
        queue[index].textElementKey = keySelect.value;
      });
      keyLabel.appendChild(keySelect);
      detail.appendChild(keyLabel);

      const controls = document.createElement('div');
      controls.className = 'schedule-item-controls';
      controls.append(
        createIconButton(
          'Переместить вверх',
          '↑',
          () => moveItem(index, -1),
          index === 0,
        ),
        createIconButton(
          'Переместить вниз',
          '↓',
          () => moveItem(index, 1),
          index === queue.length - 1,
        ),
        createIconButton('Убрать из очереди', '×', () => removeItem(index)),
      );

      card.append(number, thumb, detail, controls);
      queueNode.appendChild(card);
    });

    renderLibrary();
    updateNextSwitch();
  }

  function moveItem(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= queue.length) return;
    [queue[index], queue[target]] = [queue[target], queue[index]];
    renderQueue();
  }

  function removeItem(index) {
    queue.splice(index, 1);
    renderQueue();
  }

  function updateStatus(schedule = null) {
    appliedLayoutId = schedule?.appliedLayoutId || null;
    const activeLayout = layouts.find((item) => item.id === appliedLayoutId);
    statusNode.classList.remove('is-error', 'is-success');

    if (!schedule) {
      statusNode.textContent = 'Расписание ещё не создано.';
      deleteButton.hidden = true;
    } else if (schedule.lastStatus === 'error') {
      statusNode.textContent = `Ошибка отправки: ${schedule.lastError || 'устройство не подтвердило макет'}`;
      statusNode.classList.add('is-error');
      deleteButton.hidden = false;
    } else if (activeLayout) {
      statusNode.textContent = `${schedule.enabled ? 'Активен' : 'Остановлено'} · ${activeLayout.name}`;
      statusNode.classList.add('is-success');
      deleteButton.hidden = false;
    } else {
      statusNode.textContent = schedule.enabled
        ? 'Расписание активно; ждём первой отправки.'
        : 'Расписание остановлено.';
      deleteButton.hidden = false;
    }

    updateNextSwitch(schedule?.enabled !== false);
  }

  function updateNextSwitch(enabled = enabledInput.checked) {
    if (!enabled || !queue.length) {
      nextNode.textContent = enabled
        ? 'Следующее переключение: —'
        : 'Расписание временно остановлено.';
      return;
    }

    const interval = getIntervalMinutes();
    if (!Number.isFinite(interval) || interval < 1) {
      nextNode.textContent = 'Укажи корректный интервал.';
      return;
    }

    const now = new Date();
    const parts = getMoscowParts(now);
    const totalMinutes = Number(parts.hour) * 60 + Number(parts.minute);
    const untilNext = interval - (totalMinutes % interval);
    const next = new Date(now.getTime() + untilNext * 60000);
    const nextParts = getMoscowParts(next);
    const nextWindowMinute = (totalMinutes + untilNext) % 1440;
    const nextIndex = Math.floor(nextWindowMinute / interval) % queue.length;
    const nextLayout = layouts.find(
      (item) => item.id === queue[nextIndex]?.layoutId,
    );
    nextNode.textContent = `Следующее переключение по Москве: ${nextParts.hour}:${nextParts.minute}${nextLayout ? ` · ${nextLayout.name}` : ''}`;
  }

  async function refreshScheduleStatus() {
    try {
      const schedule = await getSchedule();
      scheduleExists = true;
      updateStatus(schedule);
      renderQueue();
    } catch (error) {
      if (error.status === 404) {
        scheduleExists = false;
        updateStatus(null);
      } else {
        console.error('Failed to refresh schedule status', error);
      }
    }
  }

  async function loadCurrentSchedule() {
    try {
      const schedule = await getSchedule();
      scheduleExists = true;
      queue = schedule.slots.map((slot) => ({ ...slot }));
      enabledInput.checked = schedule.enabled;
      setIntervalFromMinutes(schedule.intervalMinutes);
      updateStatus(schedule);
    } catch (error) {
      if (error.status !== 404) console.error(error);
      scheduleExists = false;
      updateStatus(null);
    }
    renderQueue();
  }

  saveButton.addEventListener('click', async () => {
    const intervalMinutes = getIntervalMinutes();
    if (!queue.length) {
      notify('Добавь хотя бы один макет в очередь', 'error');
      return;
    }
    if (
      !Number.isInteger(intervalMinutes) ||
      intervalMinutes < 1 ||
      intervalMinutes > 1440
    ) {
      notify(
        'Интервал должен быть целым числом от 1 минуты до 24 часов',
        'error',
      );
      return;
    }

    saveButton.disabled = true;
    try {
      const response = await saveSchedule({
        slots: queue.map(({ layoutId, textElementKey }) => ({
          layoutId,
          textElementKey,
        })),
        intervalMinutes,
        enabled: enabledInput.checked,
      });
      scheduleExists = true;
      queue = response.schedule.slots.map((slot) => ({ ...slot }));
      updateStatus(response.schedule);
      renderQueue();
      notify(
        response.schedule.enabled
          ? 'Расписание сохранено. Отправка текущего макета поставлена в очередь.'
          : 'Расписание сохранено и приостановлено.',
      );
    } catch (error) {
      console.error(error);
      notify(error.message || 'Не удалось сохранить расписание', 'error');
    } finally {
      saveButton.disabled = false;
    }
  });

  deleteButton.addEventListener('click', async () => {
    if (
      !scheduleExists ||
      !window.confirm('Удалить расписание переключения макетов?')
    )
      return;
    deleteButton.disabled = true;
    try {
      await deleteSchedule();
      scheduleExists = false;
      appliedLayoutId = null;
      queue = [];
      renderQueue();
      updateStatus(null);
      notify('Расписание удалено');
    } catch (error) {
      notify(error.message || 'Не удалось удалить расписание', 'error');
    } finally {
      deleteButton.disabled = false;
    }
  });

  refreshButton.addEventListener('click', async () => {
    refreshButton.disabled = true;
    try {
      await loadLibrary();
      await loadCurrentSchedule();
      notify('Список макетов обновлён');
    } catch (error) {
      notify(error.message || 'Не удалось обновить макеты', 'error');
    } finally {
      refreshButton.disabled = false;
    }
  });

  intervalInput.addEventListener('input', () => {
    lastIntervalMinutes = getIntervalMinutes();
    updateNextSwitch();
  });
  unitInput.addEventListener('change', () => {
    intervalInput.max = unitInput.value === 'hours' ? '24' : '1440';
    intervalInput.step = unitInput.value === 'hours' ? 'any' : '1';
    intervalInput.value =
      unitInput.value === 'hours'
        ? String(Number((lastIntervalMinutes / 60).toFixed(4)))
        : String(lastIntervalMinutes);
    updateNextSwitch();
  });
  enabledInput.addEventListener('change', () => updateNextSwitch());

  loadLibrary()
    .then(loadCurrentSchedule)
    .catch((error) => {
      console.error(error);
      library.innerHTML =
        '<p class="schedule-empty">Не удалось загрузить данные. Проверь соединение с сервером.</p>';
      notify('Не удалось загрузить расписание', 'error');
    });

  window.setInterval(() => {
    updateNextSwitch();
    if (scheduleExists) refreshScheduleStatus();
  }, 15000);
}
