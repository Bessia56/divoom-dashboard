const express = require("express");
const router = express.Router();

const {weatherLocation} = require("../controllers/weatherLocation");

router.post("/screen/weather", weatherLocation);

module.exports = router;