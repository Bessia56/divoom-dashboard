const { turnOn: powerOn, turnOff: powerOff } = require("../services/divoom.service"); 

async function turnOn(req, res) {
    const result = await powerOn();
    res.status(200).json(result);
}

async function turnOff(req, res) {
    const result = await powerOff();
    res.status(200).json(result);
}


module.exports = { turnOn, turnOff };
