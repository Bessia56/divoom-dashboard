const express = require('express');
const router = express.Router();

const { upload, uploadImageController } = require('../controllers/upload');

router.post('/upload', upload.single('image'), uploadImageController);

module.exports = router;
