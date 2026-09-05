# Smart Agri local Wokwi simulation

This folder runs the existing ESP32/DHT22/soil-moisture project with the
Wokwi VS Code extension. It uses PlatformIO to produce the firmware files
referenced by `wokwi.toml`.

## Run it

1. Open this `wokwi-simulation-local` folder in VS Code.
2. Press `Ctrl+Shift+B`, or run this in a terminal:

   ```powershell
   & "$env:USERPROFILE\.platformio\penv\Scripts\platformio.exe" run
   ```

3. Wait for `[SUCCESS]`. Source edits do not affect a running simulation
   until the firmware has been rebuilt.
4. Run **Wokwi: Start Simulator** from the command palette. Stop/restart it
   after each build so it loads the latest firmware.
5. Click the running DHT22 to change temperature/humidity. Turn the
   potentiometer to change soil moisture. Data is sent every 10 seconds.
6. Look for `POST 200` in the serial monitor, then check the dashboard.

The potentiometer signal is wired to GPIO 34, matching the firmware. The
original online diagram used `VP` (GPIO 36) while the sketch read GPIO 34,
which prevented the soil control from affecting the reported value.

## Local dashboard endpoint

The default endpoint sends to the deployed Vercel app. To use the locally
running Next.js dashboard, start it from the parent folder with `npm run dev`,
then select the commented `host.wokwi.internal:3000` endpoint in
`src/main.ino`. Rebuild and restart the simulator. This requires Wokwi's
local/private IoT gateway. Do not use `localhost` in ESP32 code because it
refers to the simulated board.

If the serial output says `POST 401`, make `DEVICE_API_KEY` match the web
app's `.env.local`. A negative POST result indicates a gateway, DNS, network,
or TLS connection error. The local simulator still depends on the Wokwi VS
Code extension and its license, but it avoids the online editor/runtime load.
