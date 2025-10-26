-- Script para criar dispositivo de teste
-- Execute ANTES de rodar o mqtt-test-sender.js

-- 1. Criar dispositivo de teste
INSERT INTO devices (device_uuid, name, location)
VALUES ('550e8400-e29b-41d4-a716-446655440000', 'Dispositivo Teste MQTT', 'Laboratório IoT')
ON CONFLICT (device_uuid) DO UPDATE
SET name = EXCLUDED.name, location = EXCLUDED.location;

-- 2. Criar configuração do dispositivo
INSERT INTO device_configs (device_id, efficiency, calorific_value, reading_interval_sec, sending_interval_sec)
SELECT id, 0.85, 10.0, 60, 300 
FROM devices 
WHERE device_uuid = '550e8400-e29b-41d4-a716-446655440000'
ON CONFLICT (device_id) DO UPDATE
SET efficiency = EXCLUDED.efficiency,
    calorific_value = EXCLUDED.calorific_value,
    reading_interval_sec = EXCLUDED.reading_interval_sec,
    sending_interval_sec = EXCLUDED.sending_interval_sec;

-- 3. Verificar se foi criado
SELECT 
  d.id,
  d.device_uuid,
  d.name,
  d.location,
  dc.efficiency,
  dc.calorific_value
FROM devices d
LEFT JOIN device_configs dc ON dc.device_id = d.id
WHERE d.device_uuid = '550e8400-e29b-41d4-a716-446655440000';

-- Resultado esperado: 1 dispositivo com configuração
