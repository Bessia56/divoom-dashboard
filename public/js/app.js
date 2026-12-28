import { initEditor } from './editor.js';
import { initSchedule } from './schedule.js';
import {
  changeBrightness,
  turnOn,
  turnOff,
  setMirrorMode,
  setHourMode,
  setWeatherLocation,
} from './api.js';

document.addEventListener('DOMContentLoaded', () => {
  // Контейнер уведомлений
  const notificationContainer = document.createElement('div');
  notificationContainer.className = 'notification-container';
  document.body.appendChild(notificationContainer);

  function showNotification(message, type = 'success') {
    const notification = document.createElement('div');

    notification.className = `notification notification-${type}`;
    notification.textContent = message;

    notificationContainer.appendChild(notification);

    setTimeout(() => {
      notification.classList.add('notification-hide');

      setTimeout(() => {
        notification.remove();
      }, 300);
    }, 3000);
  }

  initEditor(showNotification);
  initSchedule(showNotification);

  async function runAction(action, successMessage) {
    try {
      await action();
      showNotification(successMessage, 'success');
      return true;
    } catch (error) {
      console.error(error);
      showNotification(error.message || 'Произошла ошибка', 'error');
      return false;
    }
  }

  // ==========================
  // Яркость
  // ==========================

  const brightnessInput = document.getElementById('brightness');
  const brightnessValue = document.getElementById('brightness-value');

  if (brightnessInput && brightnessValue) {
    brightnessValue.textContent = `${brightnessInput.value}%`;

    brightnessInput.addEventListener('input', () => {
      brightnessValue.textContent = `${brightnessInput.value}%`;
    });

    brightnessInput.addEventListener('change', () => {
      const brightness = Number(brightnessInput.value);

      runAction(() => changeBrightness(brightness), 'Яркость успешно изменена');
    });
  }

  // ==========================
  // Питание экрана
  // ==========================

  const turnOnButton = document.getElementById('turn-on');
  const turnOffButton = document.getElementById('turn-off');

  if (turnOnButton && turnOffButton) {
    turnOnButton.addEventListener('click', async () => {
      const success = await runAction(turnOn, 'Экран включён');

      if (success) {
        turnOnButton.classList.add('active');
        turnOffButton.classList.remove('active');
      }
    });

    turnOffButton.addEventListener('click', async () => {
      const success = await runAction(turnOff, 'Экран выключен');

      if (success) {
        turnOffButton.classList.add('active');
        turnOnButton.classList.remove('active');
      }
    });
  }

  // ==========================
  // Зеркальный режим
  // ==========================

  const mirrorInput = document.getElementById('mirror-mode');

  if (mirrorInput) {
    mirrorInput.addEventListener('change', () => {
      const mode = mirrorInput.checked ? 1 : 0;

      runAction(() => setMirrorMode(mode), 'Зеркальный режим обновлён');
    });
  }

  // ==========================
  // Формат времени
  // ==========================

  const hourInputs = document.querySelectorAll('input[name="hour-mode"]');

  hourInputs.forEach((input) => {
    input.addEventListener('change', () => {
      if (!input.checked) return;

      const mode = Number(input.value);

      runAction(() => setHourMode(mode), 'Формат времени изменён');
    });
  });

  // ==========================
  // Координаты погоды
  // ==========================

  const longitudeInput = document.getElementById('longitude');
  const latitudeInput = document.getElementById('latitude');
  const saveLocationButton = document.getElementById('save-location');

  if (longitudeInput && latitudeInput && saveLocationButton) {
    saveLocationButton.addEventListener('click', () => {
      const longitude = Number(longitudeInput.value);
      const latitude = Number(latitudeInput.value);

      if (
        longitudeInput.value.trim() === '' ||
        latitudeInput.value.trim() === ''
      ) {
        showNotification('Заполни оба поля координат', 'error');
        return;
      }

      runAction(
        () => setWeatherLocation(longitude, latitude),
        'Координаты успешно сохранены',
      );
    });
  }
});
