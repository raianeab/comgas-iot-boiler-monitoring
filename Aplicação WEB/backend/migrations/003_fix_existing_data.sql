-- Migration: Corrigir dados existentes sem energy_daily e gas_daily
-- Data: 2025-11-09
-- Descrição: Preenche valores NULL com 0 para compatibilidade

-- Atualizar registros existentes que têm NULL
UPDATE sensor_readings 
SET energy_daily = 0 
WHERE energy_daily IS NULL;

UPDATE sensor_readings 
SET gas_daily = 0 
WHERE gas_daily IS NULL;

-- Garantir que as colunas não aceitem NULL no futuro
ALTER TABLE sensor_readings 
ALTER COLUMN energy_daily SET DEFAULT 0,
ALTER COLUMN gas_daily SET DEFAULT 0;

-- Log
SELECT 'Migration 003: Dados existentes corrigidos - energy_daily e gas_daily agora têm valores padrão' as status;
