const express = require('express');
const app = express();

const healthRoutes = require('./routes/health.routes');

app.use('/api', healthRoutes);




app.use(express.json());

const PORT = process.env.PORT || 3000;

















app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`);
});