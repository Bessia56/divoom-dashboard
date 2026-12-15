const { DivoomClient, Screen } = require("divoom-api");

const client = new DivoomClient("192.168.1.100");
const screen = new Screen(client);

async function changeBrightness(brightness) {
    return screen.changeBrightness(brightness);

}

module.exports = { client, screen, changeBrightness };
