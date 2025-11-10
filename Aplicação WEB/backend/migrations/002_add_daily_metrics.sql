-- Migration: Adicionar métricas diárias à tabela sensor_readings
-- Data: 2025-11-09
-- Descrição: Adiciona colunas para energia diária e gás diário

-- Adicionar coluna energy_daily (kWh acumulado no dia)
ALTER TABLE sensor_readings 
ADD COLUMN IF NOT EXISTS energy_daily REAL DEFAULT 0;

-- Adicionar coluna gas_daily (m³ acumulado no dia)
ALTER TABLE sensor_readings 
ADD COLUMN IF NOT EXISTS gas_daily REAL DEFAULT 0;

-- Adicionar comentários nas colunas
COMMENT ON COLUMN sensor_readings.energy_daily IS 'Energia acumulada no dia (kWh)';
COMMENT ON COLUMN sensor_readings.gas_daily IS 'Gás acumulado no dia (m³)';

-- Criar índice simples na coluna time (sem função DATE)
CREATE INDEX IF NOT EXISTS idx_sensor_readings_time 
ON sensor_readings (time DESC);

-- Log da migration
SELECT 'Migration 002: Colunas energy_daily e gas_daily adicionadas com sucesso' as status;
