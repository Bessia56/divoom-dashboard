const API_URL = '/api/divoom';

async function request(
  endpoint,
  { method = 'GET', data = null, isFormData = false } = {},
) {
  const options = { method, headers: {} };

  if (data !== null) {
    if (isFormData) {
      options.body = data;
    } else {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(data);
    }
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
    const error = new Error(
      result?.error || result?.message || `Ошибка сервера: ${response.status}`,
    );
    error.status = response.status;
    throw error;
  }

  return result;
}

function post(endpoint, data = null) {
  return request(endpoint, { method: 'POST', data });
}

export function changeBrightness(brightness) {
  return post('/brightness', { brightness });
}
export function turnOn() {
  return post('/screen/on');
}
export function turnOff() {
  return post('/screen/off');
}
export function setMirrorMode(mode) {
  return post('/screen/mirror', { mode });
}
export function setHourMode(mode) {
  return post('/screen/hour', { mode });
}
export function setWeatherLocation(longitude, latitude) {
  return post('/screen/weather', { longitude, latitude });
}

export async function uploadImage(file) {
  const formData = new FormData();
  formData.append('image', file);
  return request('/upload', {
    method: 'POST',
    data: formData,
    isFormData: true,
  });
}

export async function createLayout(backgroundUrl) {
  return post('/layout', { backgroundUrl });
}

export async function addLayoutElement(layoutId, type, key, options) {
  return post(`/layout/${encodeURIComponent(layoutId)}/elements`, {
    type,
    key,
    options,
  });
}

export async function updateLayoutElement(layoutId, key, options) {
  return request(
    `/layout/${encodeURIComponent(layoutId)}/elements/${encodeURIComponent(key)}`,
    { method: 'PATCH', data: { options } },
  );
}

export async function deleteLayoutElement(layoutId, key) {
  return request(
    `/layout/${encodeURIComponent(layoutId)}/elements/${encodeURIComponent(key)}`,
    { method: 'DELETE' },
  );
}

export async function sendLayout(layoutId) {
  // The endpoint sends the layout already stored on the server by layoutId.
  // Pass an explicit JSON object so Express parses req.body as {} rather than
  // leaving it undefined for a POST with no body/content type.
  return post(`/layout/${encodeURIComponent(layoutId)}/send`, {});
}

export async function deleteLayout(layoutId) {
  return request(`/layout/${encodeURIComponent(layoutId)}`, {
    method: 'DELETE',
  });
}

export async function listLayouts() {
  return request('/layouts');
}

export async function getLayout(layoutId) {
  return request(`/layout/${encodeURIComponent(layoutId)}`);
}

export async function updateLayoutBackground(layoutId, backgroundUrl) {
  return request(`/layout/${encodeURIComponent(layoutId)}`, {
    method: 'PATCH',
    data: { backgroundUrl },
  });
}

export async function getSchedule() {
  return request('/schedule');
}

export async function saveSchedule(schedule) {
  return request('/schedule', { method: 'PUT', data: schedule });
}

export async function deleteSchedule() {
  return request('/schedule', { method: 'DELETE' });
}
