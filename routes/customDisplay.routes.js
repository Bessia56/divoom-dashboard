
const express = require('express');
const router = express.Router();

const {
  customDisplayController,
} = require('../controllers/customDisplay');

router.post('/custom-display', customDisplayController);

module.exports = router;
