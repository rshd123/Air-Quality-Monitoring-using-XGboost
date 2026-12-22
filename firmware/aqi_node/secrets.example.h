// Copy this file to secrets.h (same folder) and fill in your values.
// secrets.h is listed in .gitignore, so credentials never get committed.
#pragma once

#define WIFI_SSID     "your-wifi-name"
#define WIFI_PASSWORD "your-wifi-password"

// Backend endpoint (web/backend). Use the PC's LAN IP, not localhost, because the ESP32 is a separate device.
#define SERVER_URL    "http://192.168.1.100:5000/api/air-quality"
