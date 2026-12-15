const express = require('express');
const app = express();

const { DivoomClient, Screen } = require('divoom-api');

const client = new DivoomClient('192.168.1.100');
const screen = new Screen(client);

const healthRoutes = require('./routes/health.routes');

app.use('/api', healthRoutes);




app.use(express.json());

const PORT = process.env.PORT || 3000;


















app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`);
});