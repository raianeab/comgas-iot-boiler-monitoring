-- Tabela de Regras de Alarme Personalizáveis
CREATE TABLE IF NOT EXISTS alert_rules (
  id SERIAL PRIMARY KEY,
  device_id INTEGER NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  metric VARCHAR(50) NOT NULL, -- 'energy_daily', 'gas_daily', 'cost_daily', 'temp_ida', 'temp_retorno', 'delta_t', 'flow_rate'
  condition VARCHAR(20) NOT NULL, -- 'greater_than', 'less_than', 'outside_range', 'inside_range'
  threshold_value REAL, -- Para condições simples (>, <)
  threshold_min REAL, -- Para intervalos
  threshold_max REAL, -- Para intervalos
  severity VARCHAR(20) NOT NULL DEFAULT 'medium', -- 'low', 'medium', 'high', 'critical'
  is_active BOOLEAN DEFAULT TRUE,
  created_by UUID REFERENCES user_profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_alert_rules_device ON alert_rules(device_id);
CREATE INDEX IF NOT EXISTS idx_alert_rules_active ON alert_rules(is_active);

-- Comentários
COMMENT ON TABLE alert_rules IS 'Regras de alarme personalizáveis definidas pelos usuários';
COMMENT ON COLUMN alert_rules.metric IS 'Métrica a ser monitorada: energy_daily, gas_daily, cost_daily, temp_ida, temp_retorno, delta_t, flow_rate';
COMMENT ON COLUMN alert_rules.condition IS 'Condição de avaliação: greater_than, less_than, outside_range, inside_range';
COMMENT ON COLUMN alert_rules.severity IS 'Severidade do alarme: low, medium, high, critical';

-- Exemplos de regras (opcional - comentado para evitar erros se não houver dados)
-- Descomente e execute após ter usuários e dispositivos cadastrados

/*
INSERT INTO alert_rules (device_id, name, metric, condition, threshold_value, severity, created_by)
SELECT 
  d.id,
  'Consumo Diário Elevado',
  'gas_daily',
  'greater_than',
  50.0,
  'high',
  u.id
FROM devices d
CROSS JOIN user_profiles u
WHERE u.email = 'admin@thermoflow.com'
LIMIT 1;

INSERT INTO alert_rules (device_id, name, metric, condition, threshold_value, severity, created_by)
SELECT 
  d.id,
  'Temperatura Baixa',
  'temp_ida',
  'less_than',
  60.0,
  'medium',
  u.id
FROM devices d
CROSS JOIN user_profiles u
WHERE u.email = 'admin@thermoflow.com'
LIMIT 1;

INSERT INTO alert_rules (device_id, name, metric, condition, threshold_min, threshold_max, severity, created_by)
SELECT 
  d.id,
  'Delta T Fora do Ideal',
  'delta_t',
  'outside_range',
  10.0,
  20.0,
  'medium',
  u.id
FROM devices d
CROSS JOIN user_profiles u
WHERE u.email = 'admin@thermoflow.com'
LIMIT 1;
*/
