const express = require("express");
const router = express.Router();

const {setMirrorMode} = require("../controllers/mirrorMode");

router.post("/screen/mirror", setMirrorMode);

       

module.exports = router;