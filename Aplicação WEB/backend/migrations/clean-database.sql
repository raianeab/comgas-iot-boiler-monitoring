-- Script para limpar dados de teste do banco de dados
-- Execute este script no Supabase SQL Editor

-- 1. Deletar todas as leituras de sensores
DELETE FROM sensor_readings;

-- 2. Deletar todas as configurações de dispositivos
DELETE FROM device_configs;

-- 3. Deletar todos os dispositivos
DELETE FROM devices;

-- 4. Verificar se foi limpo
SELECT 
  'devices' as tabela,
  COUNT(*) as total
FROM devices

UNION ALL

SELECT 
  'device_configs' as tabela,
  COUNT(*) as total
FROM device_configs

UNION ALL

SELECT 
  'sensor_readings' as tabela,
  COUNT(*) as total
FROM sensor_readings;

-- Resultado esperado: todas as tabelas com 0 registros
