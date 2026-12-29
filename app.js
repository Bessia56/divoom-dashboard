require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const express = require('express');
const app = express();
const path = require('path');

const healthRoutes = require('./routes/health.routes');
const brightnessRoutes = require('./routes/changeBrightness');
const screenPowerRoutes = require('./routes/screenPower');
const mirrorModeRoutes = require('./routes/mirrorMode');
const hourModeRoutes = require('./routes/hourMode');
const weatherLocationRoutes = require('./routes/weatherLocation');
const customDisplayRoutes = require('./routes/customDisplay.routes');
const layoutRoutes = require('./routes/layout.routes');
const uploadRoutes = require('./routes/upload.routes');
const scheduleRoutes = require('./routes/schedule.routes');
const { startScheduler } = require('./services/scheduler.service');
const { getPublicBaseUrl } = require('./services/public-url.service');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res, next) => {
  console.log('>>', req.method, req.url, req.body);
  next();
});
app.use('/api', healthRoutes);
app.use('/api/divoom', brightnessRoutes);
app.use('/api/divoom', screenPowerRoutes);
app.use('/api/divoom', mirrorModeRoutes);
app.use('/api/divoom', hourModeRoutes);
app.use('/api/divoom', weatherLocationRoutes);
app.use('/api/divoom', customDisplayRoutes);
app.use('/api/divoom', layoutRoutes);
app.use('/api/divoom', uploadRoutes);
app.use('/api/divoom', scheduleRoutes);

// Error middleware
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') {
    console.error(
      '[VALIDATION ERROR]',
      req.method,
      req.originalUrl,
      err.message,
    );

    return res.status(400).json({
      name: 'Ошибка данных',
      error: err.message,
    });
  }

  if (err.isAxiosError) {
    console.error(
      '[DIVOOM API ERROR]',
      req.method,
      req.originalUrl,
      err.message,
    );

    return res.status(502).json({
      name: 'Ошибка подключения к Divoom API',
      error: err.message,
    });
  }
  if (err.status === 404) {
    return res.status(404).json({
      error: err.message,
    });
  }
  if (err.status === 400) {
    return res.status(400).json({
      error: err.message,
    });
  }
  console.error('[INTERNAL ERROR]', req.method, req.originalUrl, err);

  return res.status(500).json({
    name: 'Внутренняя ошибка сервера',
    error: 'Внутренняя ошибка сервера',
  });
});

const PORT = process.env.PORT || 3000;

const db = require('./db/knex');

db.migrate
  .latest()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server started on port ${PORT}`);
      console.log(`PORT=${PORT}`);
      console.log(
        `PUBLIC_BASE_URL=${process.env.PUBLIC_BASE_URL?.trim() || '(not set; automatic detection)'}`,
      );
      console.log(`Effective public URL=${getPublicBaseUrl()}`);
      startScheduler();
    });
  })
  .catch((error) => {
    console.error('[DATABASE ERROR]', error);
    process.exit(1);
  });
