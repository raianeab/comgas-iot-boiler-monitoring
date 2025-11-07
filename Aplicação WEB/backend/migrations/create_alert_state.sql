-- Tabela para rastrear estado de alarmes ativos
-- Evita duplicatas e permite reenvio periódico

CREATE TABLE IF NOT EXISTS alert_state (
  id SERIAL PRIMARY KEY,
  device_id INTEGER NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  rule_id INTEGER NOT NULL REFERENCES alert_rules(id) ON DELETE CASCADE,
  metric VARCHAR(50) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  first_triggered_at TIMESTAMPTZ NOT NULL,
  last_alerted_at TIMESTAMPTZ NOT NULL,
  alert_count INTEGER DEFAULT 1,
  last_value REAL,
  resolved_at TIMESTAMPTZ,
  UNIQUE(device_id, rule_id)
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_alert_state_device ON alert_state(device_id);
CREATE INDEX IF NOT EXISTS idx_alert_state_active ON alert_state(is_active);
CREATE INDEX IF NOT EXISTS idx_alert_state_rule ON alert_state(rule_id);

-- Comentários
COMMENT ON TABLE alert_state IS 'Rastreia estado de alarmes ativos para evitar duplicatas';
COMMENT ON COLUMN alert_state.is_active IS 'TRUE = alarme ainda ativo, FALSE = resolvido';
COMMENT ON COLUMN alert_state.first_triggered_at IS 'Quando o alarme foi disparado pela primeira vez';
COMMENT ON COLUMN alert_state.last_alerted_at IS 'Última vez que o alerta foi enviado';
COMMENT ON COLUMN alert_state.alert_count IS 'Quantas vezes o alerta foi reenviado';
COMMENT ON COLUMN alert_state.resolved_at IS 'Quando a condição foi resolvida';
