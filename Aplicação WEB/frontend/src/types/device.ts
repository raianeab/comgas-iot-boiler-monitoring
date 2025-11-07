export interface Device {
  id: number;
  device_uuid: string;
  name: string;
  location: string;
  created_at: string;
}

export interface DeviceConfig {
  id: number;
  device_id: number;
  efficiency: number;
  calorific_value: number;
  reading_interval_sec: number;
  sending_interval_sec: number;
  created_at: string;
  updated_at: string;
}

export interface SensorReading {
  time: string;
  device_id: number;
  temperature_ida: number;
  temperature_retorno: number;
  flow_rate_lpm: number;
  calculated_kwh: number;
}

export interface DeviceInfo {
  deviceId: string;
  macAddress: string;
  firmwareVersion: string;
  status: 'online' | 'offline';
}
