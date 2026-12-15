const express = require("express");
const router = express.Router();

const { changeBrightness } = require("../controllers/changeBrightness");


router.post("/brightness", changeBrightness);

module.exports = router;