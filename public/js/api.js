const API_URL = '/api/divoom';

async function sendRequest(endpoint, { method = 'POST', data = null, isForm = false } = {}) {
  const options = { method, headers: {} };
  if (isForm) options.body = data;
  else if (data !== null) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(data);
  }
  const response = await fetch(`${API_URL}${endpoint}`, options);
  const responseText = await response.text();
  let result = null;
  try { result = responseText ? JSON.parse(responseText) : null; }
  catch { result = responseText; }
  if (!response.ok) {
    throw new Error(result?.error || result?.message || `Ошибка сервера: ${response.status}`);
  }
  return result;
}

export const changeBrightness = (brightness) => sendRequest('/brightness', { data: { brightness } });
export const turnOn = () => sendRequest('/screen/on');
export const turnOff = () => sendRequest('/screen/off');
export const setMirrorMode = (mode) => sendRequest('/screen/mirror', { data: { mode } });
export const setHourMode = (mode) => sendRequest('/screen/hour', { data: { mode } });
export const setWeatherLocation = (longitude, latitude) => sendRequest('/screen/weather', { data: { longitude, latitude } });

export function uploadBackground(file) {
  const formData = new FormData();
  formData.append('image', file);
  return sendRequest('/upload', { data: formData, isForm: true });
}
export const createLayout = (backgroundUrl) => sendRequest('/layout', { data: { backgroundUrl } });
export const addLayoutElement = (layoutId, type, key, options) =>
  sendRequest(`/layout/${encodeURIComponent(layoutId)}/elements`, { data: { type, key, options } });
export const updateLayoutElement = (layoutId, key, options) =>
  sendRequest(`/layout/${encodeURIComponent(layoutId)}/elements/${encodeURIComponent(key)}`, { method: 'PATCH', data: { options } });
export const sendLayout = (layoutId) => sendRequest(`/layout/${encodeURIComponent(layoutId)}/send`);
export const deleteLayout = (layoutId) => sendRequest(`/layout/${encodeURIComponent(layoutId)}`, { method: 'DELETE' });
