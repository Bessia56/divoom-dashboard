const express = require('express');
const app = express();

const healthRoutes = require('./routes/health.routes');
const brightnessRoutes = require('./routes/changeBrightness');

app.use(express.json());

app.use('/api', healthRoutes);
app.use('/api/divoom', brightnessRoutes);





const PORT = process.env.PORT || 3000;

















app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`);
});