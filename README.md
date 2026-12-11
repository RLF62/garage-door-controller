# Garage Door Controller

A Raspberry Pi Zero 2 W runs a local web dashboard. A Raspberry Pi Pico handles the garage opener interface, reads door position and environmental sensors, and reports its status to the Pi over UART.

![Simulated dashboard door opening from 100 percent closed to 0 percent open, then closing again](docs/media/door-motion.gif)

*Simulated full travel. The live dashboard uses the same scale and shows a separate Vented state at the calibrated vent position.*

| Feature | What it does |
| --- | --- |
| Dashboard | Open, close, vent, and toggle the light. See door position, Pico health, temperature, humidity, Wi-Fi, and fan status. |
| Automation | Schedule a daily close and allow temperature-based venting during a configured time window. |
| Pushover notifications | Set up private API keys on each Pi; enable Auto Close and Auto Vent alerts independently and send a test from the dashboard. |
| Two doors | Add a dashboard link to another controller, such as the Car Garage from the Truck Garage. Each controller has its own Pi and Pico. |
| Diagnostics | Check the network and fan, inspect Pico status, and enable detailed event logging for troubleshooting. |
| Pico firmware | Check GitHub from the dashboard and transfer a newer `main.py` from the Pi to the Pico over UART. |

## Try the interactive simulation

[Open the Truck Garage phone and door demo](https://rlf62.github.io/garage-door-controller/demo/). Press the controls on the simulated phone to watch the door open, close, stop, and vent. The Light button illuminates the garage interior and updates the phone's light indicator. The active motion button changes to STOP while the door moves. The setup panel demonstrates auto close, the Auto Vent time window and cooldown, and Pushover notification previews. No notification is sent. All data and actions stay in the browser; no command reaches a real door.

## Documentation

- [Installation, wiring, and first startup](docs/installation.md)
- [Dashboard, calibration, and automation](docs/operation.md)
- [Pushover setup and notification options](docs/operation.md#automation-and-notifications)
- [Show your own vehicle in the dashboard](docs/operation.md#show-your-own-vehicle-behind-the-door)
- [Pico firmware installation, updates, and recovery](docs/firmware.md)
- [Architecture, endpoints, and troubleshooting](docs/reference.md)

## Optional Dual Garage Hub

The Hub combines two running door controllers into one dashboard with rearrangeable cards and controls for both doors. [Install the Hub separately](dual_garage/README.md).

## Dashboard screenshots

| Dashboard | Door and sensor setup | Network and door controls |
| --- | --- | --- |
| ![Truck Garage dashboard showing door position, Pico status, and controls](docs/screenshots/dashboard.png) | ![Door setup showing distance and light calibration](docs/screenshots/door-setup.png) | ![Setup showing Wi-Fi roaming, the second door link, and firmware update access](docs/screenshots/network-and-controls.png) |

## Repository layout

| Path | Contents |
| --- | --- |
| [app.py](app.py), [templates/](templates/), [static/](static/) | Flask dashboard and setup pages |
| [serial_reader.py](serial_reader.py), [fan_control.py](fan_control.py) | Pi-side Pico communication and enclosure fan |
| [deploy/](deploy/), [install.sh](install.sh) | Service definitions, example configuration, and installer |
| [pico/](pico/) | Firmware snapshot, support modules, and dependencies for a USB bootstrap |
| [dual_garage/](dual_garage/) | Optional Dual Garage Hub with its own installation and service |

The dashboard downloads updates from the separate [Pico OTA repository](https://github.com/RLF62/ota_garage_door_opener). This project includes a snapshot of its firmware at commit `4321b28998dc1124a532f241245752c33145b995`.

Keep the dashboard on a trusted local network. It has no application login, and its command endpoints can move a physical door.
