-- Adicionar campo CEP na tabela devices
ALTER TABLE devices 
ADD COLUMN IF NOT EXISTS cep VARCHAR(10);

-- Adicionar campos de localização (opcional, mas útil)
ALTER TABLE devices 
ADD COLUMN IF NOT EXISTS city VARCHAR(100),
ADD COLUMN IF NOT EXISTS state VARCHAR(2),
ADD COLUMN IF NOT EXISTS latitude DECIMAL(10, 8),
ADD COLUMN IF NOT EXISTS longitude DECIMAL(11, 8);

-- Comentários
COMMENT ON COLUMN devices.cep IS 'CEP do local onde o dispositivo está instalado (formato: 12345-678)';
COMMENT ON COLUMN devices.city IS 'Cidade onde o dispositivo está instalado';
COMMENT ON COLUMN devices.state IS 'Estado (UF) onde o dispositivo está instalado';
COMMENT ON COLUMN devices.latitude IS 'Latitude para API de clima';
COMMENT ON COLUMN devices.longitude IS 'Longitude para API de clima';
