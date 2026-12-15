const express = require("express");
const router = express.Router();

const { changeBrightness } = require("../services/divoom.service");


router.post("/brightness", changeBrightness);

module.exports = router;