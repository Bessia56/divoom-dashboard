const { DivoomClient, Screen } = require("divoom-api");

const client = new DivoomClient("192.168.1.41");
const screen = new Screen(client);

async function changeBrightness(brightness) {
    return await screen.setBrightness(brightness);
}

async function turnOn() {
    return await screen.turnOn();
}

async function turnOff() {
    return await screen.turnOff();
}

async function mirrorMode(mode) {
    return await screen.setMirrorMode(mode);
}

async function hourMode(mode) {
    return await screen.setHourMode(mode);
}

async function weatherLocation(longitude, latitude) {
    return await screen.setWeatherLocation(longitude, latitude);
}

module.exports = { client, screen, changeBrightness, turnOn, turnOff, mirrorMode, hourMode, weatherLocation };
