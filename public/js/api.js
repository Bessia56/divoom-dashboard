const API_URL = '/api/divoom';

async function sendRequest(endpoint, data = null) {
  const options = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
  };

  if (data !== null) {
    options.body = JSON.stringify(data);
  }

  const response = await fetch(`${API_URL}${endpoint}`, options);

  const responseText = await response.text();

  let result = null;

  try {
    result = responseText ? JSON.parse(responseText) : null;
  } catch {
    result = responseText;
  }

  if (!response.ok) {
    const message =
      result?.error || result?.message || `Ошибка сервера: ${response.status}`;

    throw new Error(message);
  }

  return result;
}

export function changeBrightness(brightness) {
  return sendRequest('/brightness', { brightness });
}

export function turnOn() {
  return sendRequest('/screen/on');
}

export function turnOff() {
  return sendRequest('/screen/off');
}

export function setMirrorMode(mode) {
  return sendRequest('/screen/mirror', { mode });
}

export function setHourMode(mode) {
  return sendRequest('/screen/hour', { mode });
}

export function setWeatherLocation(longitude, latitude) {
  return sendRequest('/screen/weather', {
    longitude,
    latitude,
  });
}
