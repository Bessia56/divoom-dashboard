const express = require("express");
const router = express.Router();

const { turnOn, turnOff } = require("../controllers/screenPower");

router.post("/screen/on", turnOn);
router.post("/screen/off", turnOff);
       

module.exports = router;