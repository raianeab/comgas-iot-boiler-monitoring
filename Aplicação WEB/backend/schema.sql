-- Schema do Banco de Dados para Sistema de Monitoramento de Dispositivos IoT

-- Tabela de Dispositivos
CREATE TABLE IF NOT EXISTS devices (
    id SERIAL PRIMARY KEY,
    device_uuid UUID UNIQUE NOT NULL,
    name VARCHAR(255),
    location VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE devices IS 'Armazena informações dos dispositivos IoT registrados';
COMMENT ON COLUMN devices.device_uuid IS 'Identificador único do dispositivo (UUID)';

-- Tabela de Configurações dos Dispositivos
CREATE TABLE IF NOT EXISTS device_configs (
    id SERIAL PRIMARY KEY,
    device_id INTEGER UNIQUE NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    efficiency REAL DEFAULT 0.85,
    calorific_value REAL DEFAULT 10.0,
    reading_interval_sec INTEGER DEFAULT 60,
    sending_interval_sec INTEGER DEFAULT 300,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE device_configs IS 'Configurações específicas de cada dispositivo';
COMMENT ON COLUMN device_configs.efficiency IS 'Eficiência do sistema (0-1)';
COMMENT ON COLUMN device_configs.calorific_value IS 'Valor calorífico em kWh/m³';

-- Tabela de Leituras dos Sensores
CREATE TABLE IF NOT EXISTS sensor_readings (
    time TIMESTAMPTZ NOT NULL,
    device_id INTEGER NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    temperature_ida REAL,
    temperature_retorno REAL,
    flow_rate_lpm REAL,
    calculated_kwh REAL
);

COMMENT ON TABLE sensor_readings IS 'Armazena as leituras dos sensores dos dispositivos';
COMMENT ON COLUMN sensor_readings.temperature_ida IS 'Temperatura de ida em °C';
COMMENT ON COLUMN sensor_readings.temperature_retorno IS 'Temperatura de retorno em °C';
COMMENT ON COLUMN sensor_readings.flow_rate_lpm IS 'Taxa de fluxo em litros por minuto';
COMMENT ON COLUMN sensor_readings.calculated_kwh IS 'Energia calculada em kWh';

-- Índice para otimizar consultas por dispositivo e tempo
CREATE INDEX IF NOT EXISTS sensor_readings_device_id_time_idx 
ON sensor_readings (device_id, time DESC);

-- Tabela de Perfis de Usuário
CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'operator', 'viewer', 'engenheiro')),
    can_access_device_id INTEGER REFERENCES devices(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE user_profiles IS 'Perfis de usuário com autenticação';
COMMENT ON COLUMN user_profiles.id IS 'UUID do usuário';
COMMENT ON COLUMN user_profiles.email IS 'Email único do usuário';
COMMENT ON COLUMN user_profiles.password_hash IS 'Hash bcrypt da senha';
COMMENT ON COLUMN user_profiles.role IS 'Papel do usuário no sistema';
COMMENT ON COLUMN user_profiles.can_access_device_id IS 'Dispositivo que o usuário pode acessar (NULL = todos)';

-- Habilitar Row Level Security (RLS) - Executar no Supabase
-- ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE device_configs ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE sensor_readings ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Nota: As políticas RLS devem ser criadas no Supabase conforme necessário
