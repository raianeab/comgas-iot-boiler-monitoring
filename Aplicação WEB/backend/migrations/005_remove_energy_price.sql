-- Migration: Remover coluna energy_price_per_kwh
-- Data: 2025-01-XX
-- Descrição: A energia é apenas uma métrica derivada do gás. O custo é calculado apenas pelo consumo de gás.

-- Remover coluna energy_price_per_kwh (não é mais necessária)
ALTER TABLE price_config 
DROP COLUMN IF EXISTS energy_price_per_kwh;

-- Atualizar comentários
COMMENT ON TABLE price_config IS 'Configuração de preço do gás para cálculos de custo';
COMMENT ON COLUMN price_config.gas_price_per_m3 IS 'Preço do gás em reais por metro cúbico (R$/m³). O custo é calculado como: consumo_gás_m3 × preço_gás';

-- Log da migration
SELECT 'Migration 005: Coluna energy_price_per_kwh removida com sucesso' as status;


