const express = require("express");
const router = express.Router();

const {hourMode} = require("../controllers/hourMode");

router.post("/screen/hour", hourMode);

       

module.exports = router;