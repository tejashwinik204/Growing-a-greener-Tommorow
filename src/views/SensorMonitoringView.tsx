import React, { useState } from 'react';
import { 
  Droplets, 
  Thermometer, 
  Wind, 
  Sun, 
  Gauge, 
  CloudRain, 
  Cpu, 
  Wifi, 
  Send, 
  Copy, 
  Check, 
  Radio, 
  Usb, 
  Terminal, 
  RefreshCw, 
  AlertCircle,
  Activity,
  Sliders,
  Code2,
  History,
  Save
} from 'lucide-react';
import { ESP32Device, SensorHistoryPoint, Language } from '../types';
import { translations } from '../i18n/translations';

interface SensorMonitoringViewProps {
  devices: ESP32Device[];
  sensorHistory?: SensorHistoryPoint[];
  language: Language;
  onIngestTelemetry: (payload: {
    deviceId: string;
    soilMoisturePct?: number;
    temperatureC?: number;
    humidityPct?: number;
    lightIntensityLux?: number;
    waterLevelPct?: number;
    waterLevelLitres?: number;
    rainfallMm?: number;
    isRealHardware?: boolean;
  }) => void;
  onRecordSnapshot?: (device: ESP32Device) => void;
  isSimulationRunning: boolean;
  onToggleSimulation: (enable: boolean) => void;
}

export const SensorMonitoringView: React.FC<SensorMonitoringViewProps> = ({
  devices,
  sensorHistory = [],
  language,
  onIngestTelemetry,
  onRecordSnapshot,
  isSimulationRunning,
  onToggleSimulation
}) => {
  const t = translations[language];

  const [selectedNodeId, setSelectedNodeId] = useState<string>(devices[0]?.id || 'esp-node-01');
  const [activeTab, setActiveTab] = useState<'live_gauges' | 'history' | 'simulator' | 'arduino_code' | 'web_serial'>('live_gauges');
  const [isCopiedCode, setIsCopiedCode] = useState(false);
  const [snapshotToast, setSnapshotToast] = useState(false);

  // Virtual ESP32 Packet Transmitter Sliders
  const [simSoilMoisture, setSimSoilMoisture] = useState(0);
  const [simTemp, setSimTemp] = useState(0);
  const [simHumidity, setSimHumidity] = useState(0);
  const [simLight, setSimLight] = useState(0);
  const [simWaterLevel, setSimWaterLevel] = useState(0);
  const [simRainfall, setSimRainfall] = useState(0);
  const [transmitStatus, setTransmitStatus] = useState<string | null>(null);

  // Web Serial Log state
  const [serialLogs, setSerialLogs] = useState<string[]>([
    '[INIT] Web Serial gateway interface ready.',
    '[INFO] To connect a physical ESP32 board, attach via USB and click Connect.'
  ]);
  const [isSerialConnected, setIsSerialConnected] = useState(false);

  const activeDevice = devices.find(d => d.id === selectedNodeId) || devices[0];
  const r = activeDevice?.currentReading || {
    timestamp: new Date().toISOString(),
    soilMoisturePct: 0,
    temperatureC: 0,
    humidityPct: 0,
    lightIntensityLux: 0,
    waterLevelPct: 0,
    waterLevelLitres: 0,
    rainfallMm: 0
  };

  // Sync testbench sliders to active device readings
  React.useEffect(() => {
    if (activeDevice?.currentReading) {
      setSimSoilMoisture(Math.round(activeDevice.currentReading.soilMoisturePct));
      setSimTemp(Math.round(activeDevice.currentReading.temperatureC * 10) / 10);
      setSimHumidity(Math.round(activeDevice.currentReading.humidityPct));
      setSimLight(Math.round(activeDevice.currentReading.lightIntensityLux));
      setSimWaterLevel(Math.round(activeDevice.currentReading.waterLevelPct));
      setSimRainfall(Math.round(activeDevice.currentReading.rainfallMm * 10) / 10);
    }
  }, [activeDevice?.id]);

  const syncSlidersWithLiveReadings = () => {
    if (activeDevice?.currentReading) {
      setSimSoilMoisture(Math.round(activeDevice.currentReading.soilMoisturePct));
      setSimTemp(Math.round(activeDevice.currentReading.temperatureC * 10) / 10);
      setSimHumidity(Math.round(activeDevice.currentReading.humidityPct));
      setSimLight(Math.round(activeDevice.currentReading.lightIntensityLux));
      setSimWaterLevel(Math.round(activeDevice.currentReading.waterLevelPct));
      setSimRainfall(Math.round(activeDevice.currentReading.rainfallMm * 10) / 10);
      setTransmitStatus(t.sensorsView.syncedMsg);
      setTimeout(() => setTransmitStatus(null), 2500);
    }
  };

  const handleTransmitSimulatedPacket = () => {
    onIngestTelemetry({
      deviceId: activeDevice.deviceId,
      soilMoisturePct: Number(simSoilMoisture),
      temperatureC: Number(simTemp),
      humidityPct: Number(simHumidity),
      lightIntensityLux: Number(simLight),
      waterLevelPct: Number(simWaterLevel),
      waterLevelLitres: Math.round(Number(simWaterLevel) * 200),
      rainfallMm: Number(simRainfall),
      isRealHardware: false
    });

    setTransmitStatus(t.sensorsView.ingestedMsg);
    setTimeout(() => setTransmitStatus(null), 3000);
  };

  const copyArduinoCode = () => {
    navigator.clipboard.writeText(sampleArduinoCode);
    setIsCopiedCode(true);
    setTimeout(() => setIsCopiedCode(false), 2000);
  };

  const connectWebSerial = async () => {
    if (!('serial' in navigator)) {
      setSerialLogs(prev => [...prev, '[ERROR] Web Serial API is not supported in this browser. Please use Chrome/Edge or simulated mode.']);
      return;
    }

    try {
      setSerialLogs(prev => [...prev, '[STATUS] Requesting USB Serial Port...']);
      // @ts-ignore
      const port = await (navigator as any).serial.requestPort();
      await port.open({ baudRate: 115200 });
      setIsSerialConnected(true);
      setSerialLogs(prev => [...prev, '[CONNECTED] 115200 Baud serial communication established with ESP32.']);

      const textDecoder = new TextDecoderStream();
      const readableStreamClosed = port.readable.pipeTo(textDecoder.writable);
      const reader = textDecoder.readable.getReader();

      let lineBuffer = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        lineBuffer += value;
        const lines = lineBuffer.split('\n');
        lineBuffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed) {
            setSerialLogs(prev => [...prev.slice(-30), `[RX] ${trimmed}`]);
            try {
              if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
                const json = JSON.parse(trimmed);
                if (json.device_id || json.deviceId) {
                  onIngestTelemetry({
                    deviceId: json.device_id || json.deviceId || activeDevice.deviceId,
                    soilMoisturePct: json.soil_moisture ?? json.soilMoisturePct,
                    temperatureC: json.temperature ?? json.temperatureC,
                    humidityPct: json.humidity ?? json.humidityPct,
                    lightIntensityLux: json.light_lux ?? json.lightIntensityLux,
                    waterLevelPct: json.water_level ?? json.waterLevelPct,
                    rainfallMm: json.rainfall_mm ?? json.rainfallMm,
                    isRealHardware: true
                  });
                }
              }
            } catch (e) {
              // Non JSON line, keep in serial logs
            }
          }
        }
      }
    } catch (err: any) {
      setSerialLogs(prev => [...prev, `[SERIAL CANCELLED] ${err.message}`]);
    }
  };

  const sampleArduinoCode = `/*
 * Sri Sathya Sai Prema Tharu - ESP32 Smart IoT Agro-Sensor Node
 * Target Hardware: ESP32 DevKit V1 (30-pin)
 * Connected Sensors:
 *  - GPIO 34 (ADC1): Capacitive Soil Moisture Sensor v1.2
 *  - GPIO 4: DHT22 Temperature & Humidity Sensor
 *  - GPIO 21 (SDA) / GPIO 22 (SCL): BH1750 Ambient Light Sensor (I2C)
 *  - GPIO 12 (Trig) / GPIO 13 (Echo): HC-SR04 Water Reservoir Level Sensor
 *  - GPIO 35 (ADC1): Tipping Bucket Rain Gauge / Raindrop Sensor
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <DHT.h>
#include <Wire.h>
#include <BH1750.h>
#include <ArduinoJson.h>

// WiFi Configuration
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// Prema Tharu Cloud Endpoint
const char* serverEndpoint = "https://your-domain.run.app/api/esp32/telemetry";
const char* deviceId = "ESP32-PREMA-Z1";

#define DHTPIN 4
#define DHTTYPE DHT22
#define SOIL_PIN 34
#define RAIN_PIN 35
#define TRIG_PIN 12
#define ECHO_PIN 13

DHT dht(DHTPIN, DHTTYPE);
BH1750 lightMeter;

void setup() {
  Serial.begin(115200);
  dht.begin();
  Wire.begin();
  lightMeter.begin();

  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);

  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\\nWiFi Connected. IP: " + WiFi.localIP().toString());
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    // 1. Read Soil Moisture (Analog Calibration: 4095 dry, 1500 wet)
    int rawSoil = analogRead(SOIL_PIN);
    float soilMoisturePct = map(rawSoil, 3500, 1400, 0, 100);
    soilMoisturePct = constrain(soilMoisturePct, 0.0, 100.0);

    // 2. Read DHT22
    float temperature = dht.readTemperature();
    float humidity = dht.readHumidity();

    // 3. Read BH1750 Lux
    float lux = lightMeter.readLightLevel();

    // 4. Ultrasonic Reservoir Measurement
    digitalWrite(TRIG_PIN, LOW);
    delayMicroseconds(2);
    digitalWrite(TRIG_PIN, HIGH);
    delayMicroseconds(10);
    digitalWrite(TRIG_PIN, LOW);
    long duration = pulseIn(ECHO_PIN, HIGH, 30000);
    float distanceCm = duration * 0.034 / 2.0;
    float waterLevelPct = constrain(map(distanceCm, 200, 20, 0, 100), 0, 100);

    // 5. Rainfall Sensor
    int rainRaw = analogRead(RAIN_PIN);
    float rainfallMm = rainRaw < 2000 ? 2.5 : 0.0;

    // Build JSON Payload
    StaticJsonDocument<256> doc;
    doc["device_id"] = deviceId;
    doc["soil_moisture"] = soilMoisturePct;
    doc["temperature"] = temperature;
    doc["humidity"] = humidity;
    doc["light_lux"] = lux;
    doc["water_level"] = waterLevelPct;
    doc["rainfall_mm"] = rainfallMm;

    String jsonString;
    serializeJson(doc, jsonString);
    Serial.println(jsonString); // Also output to USB Serial Monitor

    // HTTP POST
    HTTPClient http;
    http.begin(serverEndpoint);
    http.addHeader("Content-Type", "application/json");
    int httpResponseCode = http.POST(jsonString);
    Serial.printf("HTTP Response code: %d\\n", httpResponseCode);
    http.end();
  }
  delay(30000); // Telemetry cadence: 30 seconds
}`;

  return (
    <div className="space-y-6">
      {/* Title & Gateway Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-display">
              {t.nav.sensorMonitoring}
            </h1>
            {/* Clear Identification of Demo vs Live Data */}
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${
              activeDevice?.isDemoData
                ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:border-amber-900 dark:text-amber-300'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-900 dark:text-emerald-300'
            }`}>
              <Radio className="h-3 w-3" />
              <span>{activeDevice?.isDemoData ? t.sensorsView.demoTelemetryMode : t.sensorsView.liveEsp32Connected}</span>
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t.sensorsView.subtitle}
          </p>
        </div>

        {/* Node Switcher & Simulation Toggle */}
        <div className="flex items-center gap-2.5">
          <select
            value={selectedNodeId}
            onChange={(e) => setSelectedNodeId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {devices.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.deviceId})
              </option>
            ))}
          </select>

          <button
            onClick={() => onToggleSimulation(!isSimulationRunning)}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              isSimulationRunning
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                : 'border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
            }`}
            title={isSimulationRunning ? t.sensorsView.simulatorActive : t.sensorsView.simulatorPaused}
          >
            <Activity className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isSimulationRunning ? t.sensorsView.simulatorActive : t.sensorsView.simulatorPaused}</span>
          </button>

          {onRecordSnapshot && activeDevice && (
            <button
              onClick={() => {
                onRecordSnapshot(activeDevice);
                setSnapshotToast(true);
                setTimeout(() => setSnapshotToast(false), 2000);
              }}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
              title={t.sensorsView.saveReading}
            >
              {snapshotToast ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
              <span>{snapshotToast ? t.sensorsView.savedToast : t.sensorsView.saveReading}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mode Sub-Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('live_gauges')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'live_gauges'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <Gauge className="h-3.5 w-3.5" />
          <span>{t.sensorsView.tabLive}</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'history'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <History className="h-3.5 w-3.5" />
          <span>{t.sensorsView.tabHistory}</span>
        </button>

        <button
          onClick={() => setActiveTab('simulator')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'simulator'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <Sliders className="h-3.5 w-3.5" />
          <span>{t.sensorsView.tabTestbench}</span>
        </button>

        <button
          onClick={() => setActiveTab('arduino_code')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'arduino_code'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          <span>{t.sensorsView.tabFirmware}</span>
        </button>

        <button
          onClick={() => setActiveTab('web_serial')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'web_serial'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <Usb className="h-3.5 w-3.5" />
          <span>{t.sensorsView.tabUsbSerial}</span>
        </button>
      </div>

      {/* TAB 1: 6 LIVE SENSOR CARDS */}
      {activeTab === 'live_gauges' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* 1. Soil Moisture Sensor */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400">
                    <Droplets className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 font-display">
                      {t.sensorsView.soilSensorTitle}
                    </h3>
                    <span className="text-[10px] text-slate-400 font-mono">Capacitive v1.2 · GPIO 34</span>
                  </div>
                </div>
                <span className={`text-xs font-bold font-mono-nums ${
                  r.soilMoisturePct < 25 ? 'text-rose-600' : r.soilMoisturePct < 35 ? 'text-amber-600' : 'text-emerald-700 dark:text-emerald-400'
                }`}>
                  {r.soilMoisturePct < 25 ? t.sensorsView.criticalDeficit : r.soilMoisturePct < 35 ? t.health.attention : t.sensorsView.optimal}
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-3xl font-extrabold text-slate-900 font-display font-mono-nums dark:text-slate-100">
                  {r.soilMoisturePct}%
                </span>
                <span className="text-xs text-slate-400">{t.sensorsView.targetRange}</span>
              </div>

              {/* Progress gauge bar */}
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div 
                  className={`h-full transition-all duration-500 rounded-full ${
                    r.soilMoisturePct < 25 ? 'bg-rose-500' : r.soilMoisturePct < 35 ? 'bg-amber-500' : 'bg-emerald-600'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, r.soilMoisturePct))}%` }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <span>{t.sensorsView.safeThreshold}</span>
                <span className="font-mono-nums">Signal: {Math.round(3500 - (r.soilMoisturePct * 21))}</span>
              </div>
            </div>

            {/* 2. Temperature Sensor */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400">
                    <Thermometer className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 font-display">
                      {t.sensorsView.tempSensorTitle}
                    </h3>
                    <span className="text-[10px] text-slate-400 font-mono">DHT22 Digital · GPIO 4</span>
                  </div>
                </div>
                <span className={`text-xs font-bold font-mono-nums ${r.temperatureC > 35 ? 'text-rose-600' : 'text-emerald-700 dark:text-emerald-400'}`}>
                  {r.temperatureC > 35 ? t.sensorsView.thermalStress : t.sensorsView.nominal}
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-3xl font-extrabold text-slate-900 font-display font-mono-nums dark:text-slate-100">
                  {r.temperatureC}°C
                </span>
                <span className="text-xs text-slate-400">{(r.temperatureC * 9/5 + 32).toFixed(1)}°F</span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div 
                  className={`h-full transition-all duration-500 rounded-full ${r.temperatureC > 35 ? 'bg-rose-500' : 'bg-amber-500'}`}
                  style={{ width: `${Math.min(100, Math.max(0, (r.temperatureC / 50) * 100))}%` }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <span>{t.sensorsView.peakThreshold}</span>
                <span>{t.sensorsView.diurnalRange}</span>
              </div>
            </div>

            {/* 3. Humidity Sensor */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-400">
                    <Wind className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 font-display">
                      {t.sensorsView.humiditySensorTitle}
                    </h3>
                    <span className="text-[10px] text-slate-400 font-mono">DHT22 Digital · GPIO 4</span>
                  </div>
                </div>
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  {t.sensorsView.goodAeration}
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-3xl font-extrabold text-slate-900 font-display font-mono-nums dark:text-slate-100">
                  {r.humidityPct}%
                </span>
                <span className="text-xs text-slate-400">{t.sensorsView.dewPoint}</span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div 
                  className="h-full rounded-full bg-blue-500 transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, r.humidityPct))}%` }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <span>{t.sensorsView.vaporDeficit}</span>
                <span>{t.sensorsView.transpiration}</span>
              </div>
            </div>

            {/* 4. Light Intensity Sensor */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400">
                    <Sun className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 font-display">
                      {t.sensorsView.lightSensorTitle}
                    </h3>
                    <span className="text-[10px] text-slate-400 font-mono">BH1750 (I2C) · 0x23</span>
                  </div>
                </div>
                <span className="text-xs font-bold text-amber-700 dark:text-amber-400">
                  {t.sensorsView.fullSunlight}
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-3xl font-extrabold text-slate-900 font-display font-mono-nums dark:text-slate-100">
                  {r.lightIntensityLux.toLocaleString()} <span className="text-sm font-normal text-slate-500">Lux</span>
                </span>
                <span className="text-xs text-slate-400">Daylight level</span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div 
                  className="h-full rounded-full bg-amber-500 transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, (r.lightIntensityLux / 80000) * 100))}%` }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <span>{t.sensorsView.photoperiod}</span>
                <span>{t.sensorsView.solarInterlock}</span>
              </div>
            </div>

            {/* 5. Water Level Sensor */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-400">
                    <Gauge className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 font-display">
                      {t.sensorsView.waterSensorTitle}
                    </h3>
                    <span className="text-[10px] text-slate-400 font-mono">HC-SR04 Ultrasonic</span>
                  </div>
                </div>
                <span className={`text-xs font-bold font-mono-nums ${r.waterLevelPct < 20 ? 'text-rose-600' : 'text-emerald-700 dark:text-emerald-400'}`}>
                  {r.waterLevelPct < 20 ? t.sensorsView.lowLevel : t.sensorsView.sufficientReserve}
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-3xl font-extrabold text-slate-900 font-display font-mono-nums dark:text-slate-100">
                  {r.waterLevelPct}%
                </span>
                <span className="text-xs font-mono-nums text-slate-500">{r.waterLevelLitres.toLocaleString()} {t.sensorsView.litresUnit}</span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div 
                  className={`h-full transition-all duration-500 rounded-full ${r.waterLevelPct < 20 ? 'bg-rose-500' : 'bg-teal-600'}`}
                  style={{ width: `${Math.min(100, Math.max(0, r.waterLevelPct))}%` }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <span>{t.sensorsView.overheadTank}</span>
                <span>{t.sensorsView.autoRefill}</span>
              </div>
            </div>

            {/* 6. Rainfall Sensor */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-400">
                    <CloudRain className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 font-display">
                      {t.sensorsView.rainSensorTitle}
                    </h3>
                    <span className="text-[10px] text-slate-400 font-mono">Tipping Bucket · GPIO 35</span>
                  </div>
                </div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  {r.rainfallMm > 0 ? t.sensorsView.activeRain : t.sensorsView.dryConditions}
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-3xl font-extrabold text-slate-900 font-display font-mono-nums dark:text-slate-100">
                  {r.rainfallMm} <span className="text-sm font-normal text-slate-500">mm</span>
                </span>
                <span className="text-xs text-slate-400">{t.sensorsView.rainAccum}</span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div 
                  className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, (r.rainfallMm / 20) * 100))}%` }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                <span>{t.sensorsView.rainInterlock}</span>
                <span>{t.sensorsView.weeklyTotal}</span>
              </div>
            </div>
          </div>

          {/* Node Metadata Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              {t.sensorsView.diagnosticsTitle}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40">
                <span className="block text-[10px] text-slate-400">{t.sensorsView.deviceId}</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{activeDevice.deviceId}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40">
                <span className="block text-[10px] text-slate-400">{t.sensorsView.macAddress}</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">{activeDevice.macAddress}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40">
                <span className="block text-[10px] text-slate-400">{t.sensorsView.ipAddress}</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">{activeDevice.ipAddress}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40">
                <span className="block text-[10px] text-slate-400">{t.sensorsView.batteryLevel}</span>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{activeDevice.batteryPct}% {t.sensorsView.solarSuffix}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40">
                <span className="block text-[10px] text-slate-400">{t.sensorsView.firmware}</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">{activeDevice.firmwareVersion}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40">
                <span className="block text-[10px] text-slate-400">{t.sensorsView.lastPing}</span>
                <span className="font-mono text-slate-800 dark:text-slate-200">{activeDevice.lastPing}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: SENSOR READING HISTORY & GRAPHS */}
      {activeTab === 'history' && (() => {
        const nodeHistory = sensorHistory
          .filter((pt) => pt.deviceId === activeDevice?.deviceId)
          .slice(-24);

        const buildPolyline = (getter: (p: SensorHistoryPoint) => number, maxVal: number) => {
          if (nodeHistory.length === 0) return '';
          return nodeHistory
            .map((pt, i) => {
              const x = nodeHistory.length === 1 ? 50 : (i / (nodeHistory.length - 1)) * 600;
              const y = 140 - Math.min(130, Math.max(8, (getter(pt) / maxVal) * 125));
              return `${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(' ');
        };

        return (
          <div className="space-y-6">
            {/* Historical Multi-Metric Chart */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-display">
                    {t.sensorsView.historyTitle} · {activeDevice?.deviceId}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.sensorsView.historySub} ({nodeHistory.length})
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                  <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                    <span className="h-2 w-2 rounded-full bg-emerald-600" /> {t.sensors.soilMoisture} (%)
                  </span>
                  <span className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                    <span className="h-2 w-2 rounded-full bg-amber-500" /> {t.sensors.temperature} (°C)
                  </span>
                  <span className="flex items-center gap-1.5 text-blue-700 dark:text-blue-400">
                    <span className="h-2 w-2 rounded-full bg-blue-500" /> {t.sensors.humidity} (%)
                  </span>
                </div>
              </div>

              {nodeHistory.length < 2 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  {t.sensorsView.collectingPoints}
                </div>
              ) : (
                <div className="w-full overflow-x-auto">
                  <svg viewBox="0 0 600 155" className="w-full h-44 overflow-visible">
                    <line x1="0" y1="35" x2="600" y2="35" stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeDasharray="3 3" />
                    <line x1="0" y1="85" x2="600" y2="85" stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeDasharray="3 3" />
                    <line x1="0" y1="140" x2="600" y2="140" stroke="currentColor" className="text-slate-200 dark:text-slate-700" />

                    <polyline
                      fill="none"
                      stroke="#059669"
                      strokeWidth="2.5"
                      points={buildPolyline((p) => p.soilMoisturePct, 100)}
                    />
                    <polyline
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="2"
                      points={buildPolyline((p) => p.temperatureC, 50)}
                    />
                    <polyline
                      fill="none"
                      stroke="#3b82f6"
                      strokeWidth="2"
                      strokeDasharray="4 2"
                      points={buildPolyline((p) => p.humidityPct, 100)}
                    />
                  </svg>
                </div>
              )}
            </div>

            {/* Timestamped Log Table */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                {t.sensorsView.savedLogTitle} ({nodeHistory.length} {t.sensorsView.entriesSuffix})
              </h3>
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 border-y border-slate-200 dark:bg-slate-800 dark:border-slate-700 sticky top-0">
                    <tr>
                      <th className="py-2 px-3">{t.sensorsView.colTimestamp}</th>
                      <th className="py-2 px-3 text-right">{t.sensorsView.colSoil}</th>
                      <th className="py-2 px-3 text-right">{t.sensorsView.colTemp}</th>
                      <th className="py-2 px-3 text-right">{t.sensorsView.colHumidity}</th>
                      <th className="py-2 px-3 text-right">{t.sensorsView.colLight}</th>
                      <th className="py-2 px-3 text-right">{t.sensorsView.colWater}</th>
                      <th className="py-2 px-3 text-right">{t.sensorsView.colRain}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono-nums">
                    {nodeHistory
                      .slice()
                      .reverse()
                      .map((pt) => (
                        <tr key={pt.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                          <td className="py-2 px-3 text-slate-600 dark:text-slate-300">
                            {new Date(pt.timestamp).toLocaleString()}
                          </td>
                          <td className="py-2 px-3 text-right font-semibold text-emerald-700 dark:text-emerald-400">
                            {pt.soilMoisturePct}%
                          </td>
                          <td className="py-2 px-3 text-right">{pt.temperatureC}°C</td>
                          <td className="py-2 px-3 text-right">{pt.humidityPct}%</td>
                          <td className="py-2 px-3 text-right">{pt.lightIntensityLux.toLocaleString()} lx</td>
                          <td className="py-2 px-3 text-right">{pt.waterLevelPct}%</td>
                          <td className="py-2 px-3 text-right">{pt.rainfallMm} mm</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* TAB 2: VIRTUAL ESP32 TESTBENCH & TRANSMITTER */}
      {activeTab === 'simulator' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">
                {t.sensorsView.testbenchTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.sensorsView.testbenchSub}
              </p>
            </div>
            <button
              onClick={syncSlidersWithLiveReadings}
              className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              title={t.sensorsView.syncLiveBtn}
            >
              <RefreshCw className="h-3 w-3 text-emerald-600" />
              <span>{t.sensorsView.syncLiveBtn}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              {/* Soil Moisture Slider */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold mb-1">
                  <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    <Droplets className="h-4 w-4 text-emerald-600" />
                    {t.sensorsView.sliderSoil}
                  </span>
                  <span className="font-mono font-bold text-emerald-800 dark:text-emerald-400">{simSoilMoisture}%</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="90"
                  step="1"
                  value={simSoilMoisture}
                  onChange={(e) => setSimSoilMoisture(Number(e.target.value))}
                  className="w-full accent-emerald-700 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400">{t.sensorsView.sliderSoilHint}</span>
              </div>

              {/* Temperature Slider */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold mb-1">
                  <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    <Thermometer className="h-4 w-4 text-amber-600" />
                    {t.sensorsView.sliderTemp}
                  </span>
                  <span className="font-mono font-bold text-amber-800 dark:text-amber-400">{simTemp}°C</span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="46"
                  step="0.5"
                  value={simTemp}
                  onChange={(e) => setSimTemp(Number(e.target.value))}
                  className="w-full accent-amber-600 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400">{t.sensorsView.sliderTempHint}</span>
              </div>

              {/* Water Level Slider */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold mb-1">
                  <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    <Gauge className="h-4 w-4 text-teal-600" />
                    {t.sensorsView.sliderWater}
                  </span>
                  <span className="font-mono font-bold text-teal-800 dark:text-teal-400">{simWaterLevel}%</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="100"
                  step="1"
                  value={simWaterLevel}
                  onChange={(e) => setSimWaterLevel(Number(e.target.value))}
                  className="w-full accent-teal-600 cursor-pointer"
                />
              </div>
            </div>

            <div className="space-y-4">
              {/* Humidity Slider */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold mb-1">
                  <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    <Wind className="h-4 w-4 text-blue-600" />
                    {t.sensorsView.sliderHumidity}
                  </span>
                  <span className="font-mono font-bold text-blue-800 dark:text-blue-400">{simHumidity}%</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="95"
                  step="1"
                  value={simHumidity}
                  onChange={(e) => setSimHumidity(Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              {/* Sunlight Slider */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold mb-1">
                  <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    <Sun className="h-4 w-4 text-amber-500" />
                    {t.sensorsView.sliderLight}
                  </span>
                  <span className="font-mono font-bold text-amber-700 dark:text-amber-400">{simLight.toLocaleString()} lx</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="85000"
                  step="1000"
                  value={simLight}
                  onChange={(e) => setSimLight(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              {/* Rainfall Slider */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold mb-1">
                  <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    <CloudRain className="h-4 w-4 text-indigo-600" />
                    {t.sensorsView.sliderRain}
                  </span>
                  <span className="font-mono font-bold text-indigo-800 dark:text-indigo-400">{simRainfall} mm</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="35"
                  step="0.5"
                  value={simRainfall}
                  onChange={(e) => setSimRainfall(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t.sensorsView.targetNode} <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{activeDevice.deviceId}</span>
            </div>

            <div className="flex items-center gap-3">
              {transmitStatus && (
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                  <Check className="h-3.5 w-3.5" />
                  {transmitStatus}
                </span>
              )}
              <button
                onClick={handleTransmitSimulatedPacket}
                className="flex items-center gap-2 rounded-lg bg-emerald-800 px-5 py-2.5 text-xs font-semibold text-white shadow-md hover:bg-emerald-700 transition-colors"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{t.sensorsView.transmitBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ESP32 ARDUINO FIRMWARE CODE */}
      {activeTab === 'arduino_code' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">
                {t.sensorsView.firmwareTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.sensorsView.firmwareSub}
              </p>
            </div>

            <button
              onClick={copyArduinoCode}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition-colors"
            >
              {isCopiedCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{isCopiedCode ? t.sensorsView.copied : t.sensorsView.copySketch}</span>
            </button>
          </div>

          <div className="relative rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-slate-200 max-h-[500px] overflow-y-auto">
            <pre className="whitespace-pre">{sampleArduinoCode}</pre>
          </div>
        </div>
      )}

      {/* TAB 4: WEB SERIAL PHYSICAL USB LINK */}
      {activeTab === 'web_serial' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">
                {t.sensorsView.usbTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.sensorsView.usbSub}
              </p>
            </div>

            <button
              onClick={connectWebSerial}
              className="flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors shrink-0"
            >
              <Usb className="h-4 w-4" />
              <span>{isSerialConnected ? t.sensorsView.reconnectBtn : t.sensorsView.connectBtn}</span>
            </button>
          </div>

          {/* Terminal Console */}
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-emerald-400 min-h-[240px] max-h-[360px] overflow-y-auto space-y-1">
            <div className="flex items-center gap-2 text-slate-500 pb-2 border-b border-slate-800 mb-2">
              <Terminal className="h-4 w-4" />
              <span>{t.sensorsView.consoleTitle}</span>
            </div>
            {serialLogs.map((log, idx) => (
              <div key={idx} className="leading-relaxed">
                {log}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
