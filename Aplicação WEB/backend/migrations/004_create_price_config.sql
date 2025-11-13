-- Migration: Criar tabela de configurações de preço do gás
-- Data: 2025-01-XX
-- Descrição: Armazena preço configurável do gás para cálculos de custo.
-- O custo é calculado apenas pelo consumo de gás (m³), pois a energia (kWh)
-- é apenas uma métrica derivada que mostra quanta energia térmica foi gerada.

-- Tabela de configuração de preço do gás
CREATE TABLE IF NOT EXISTS price_config (
  id SERIAL PRIMARY KEY,
  device_id INTEGER REFERENCES devices(id) ON DELETE CASCADE,
  gas_price_per_m3 REAL NOT NULL DEFAULT 5.0, -- Preço do gás em R$/m³
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(device_id) -- Uma configuração por dispositivo
);

-- Índice para performance
CREATE INDEX IF NOT EXISTS idx_price_config_device ON price_config(device_id);

-- Comentários
COMMENT ON TABLE price_config IS 'Configuração de preço do gás para cálculos de custo';
COMMENT ON COLUMN price_config.gas_price_per_m3 IS 'Preço do gás em reais por metro cúbico (R$/m³). O custo é calculado como: consumo_gás_m3 × preço_gás';

-- Inserir configuração padrão para todos os dispositivos existentes
INSERT INTO price_config (device_id, gas_price_per_m3)
SELECT id, 5.0
FROM devices
WHERE id NOT IN (SELECT device_id FROM price_config WHERE device_id IS NOT NULL)
ON CONFLICT DO NOTHING;

-- Log da migration
SELECT 'Migration 004: Tabela price_config criada com sucesso' as status;

