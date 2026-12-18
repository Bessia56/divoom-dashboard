import { changeBrightness, turnOn, turnOff, setMirrorMode, setHourMode, setWeatherLocation } from './api.js';
import { initEditor } from './editor.js';

document.addEventListener('DOMContentLoaded', () => {
  const notificationContainer = document.createElement('div');
  notificationContainer.className = 'notification-container';
  document.body.appendChild(notificationContainer);

  function showNotification(message, type = 'success') {
    const item = document.createElement('div');
    item.className = `notification notification-${type}`;
    item.textContent = message;
    notificationContainer.appendChild(item);
    window.setTimeout(() => { item.classList.add('notification-hide'); window.setTimeout(() => item.remove(), 300); }, 3000);
  }
  async function runAction(action, message) {
    try { await action(); showNotification(message); return true; }
    catch (error) { console.error(error); showNotification(error.message || 'Произошла ошибка', 'error'); return false; }
  }

  const brightness = document.getElementById('brightness');
  const brightnessValue = document.getElementById('brightness-value');
  if (brightness && brightnessValue) {
    brightnessValue.textContent = `${brightness.value}%`;
    brightness.addEventListener('input', () => { brightnessValue.textContent = `${brightness.value}%`; });
    brightness.addEventListener('change', () => runAction(() => changeBrightness(Number(brightness.value)), 'Яркость изменена'));
  }

  const onButton = document.getElementById('turn-on');
  const offButton = document.getElementById('turn-off');
  function setPowerState(state) {
    onButton.classList.toggle('active', state === 'on');
    offButton.classList.toggle('active', state === 'off');
    onButton.setAttribute('aria-pressed', String(state === 'on'));
    offButton.setAttribute('aria-pressed', String(state === 'off'));
  }
  if (onButton && offButton) {
    setPowerState(null);
    onButton.addEventListener('click', async () => {
      onButton.disabled = true;
      try { await turnOn(); setPowerState('on'); showNotification('Экран включён'); }
      catch (error) { showNotification(error.message, 'error'); }
      finally { onButton.disabled = false; }
    });
    offButton.addEventListener('click', async () => {
      offButton.disabled = true;
      try { await turnOff(); setPowerState('off'); showNotification('Экран выключен'); }
      catch (error) { showNotification(error.message, 'error'); }
      finally { offButton.disabled = false; }
    });
  }

  const mirror = document.getElementById('mirror-mode');
  if (mirror) {
    mirror.addEventListener('change', async () => {
      const requested = mirror.checked;
      mirror.disabled = true;
      const ok = await runAction(() => setMirrorMode(requested ? 1 : 0), 'Зеркальный режим изменён');
      if (!ok) mirror.checked = !requested;
      mirror.disabled = false;
    });
  }

  const hourInputs = [...document.querySelectorAll('input[name="hour-mode"]')];
  let currentHourMode = hourInputs.find((item) => item.checked)?.value ?? '0';
  hourInputs.forEach((input) => input.addEventListener('change', async () => {
    if (!input.checked) return;
    const previous = currentHourMode;
    const ok = await runAction(() => setHourMode(Number(input.value)), 'Формат времени изменён');
    if (ok) currentHourMode = input.value;
    else { input.checked = false; hourInputs.find((item) => item.value === previous).checked = true; }
  }));

  const longitude = document.getElementById('longitude');
  const latitude = document.getElementById('latitude');
  const saveLocation = document.getElementById('save-location');
  if (longitude && latitude && saveLocation) saveLocation.addEventListener('click', () => {
    const lon = Number(longitude.value), lat = Number(latitude.value);
    if (!longitude.value.trim() || !latitude.value.trim() || !Number.isFinite(lon) || !Number.isFinite(lat) || lon < -180 || lon > 180 || lat < -90 || lat > 90) {
      showNotification('Проверь координаты: долгота от -180 до 180, широта от -90 до 90', 'error'); return;
    }
    runAction(() => setWeatherLocation(lon, lat), 'Координаты сохранены');
  });

  initEditor(showNotification);
});
