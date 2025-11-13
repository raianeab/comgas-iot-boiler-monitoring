-- ============================================
-- Script de População de Dados Históricos (3 Anos)
-- ThermoFlow - Sistema de Monitoramento
-- ============================================
-- 
-- Este script gera dados realistas para:
-- - 3 anos completos de histórico (36 meses)
-- - Leituras a cada 5 minutos
-- - Variações sazonais (mais consumo no inverno)
-- - Padrões diários e semanais realistas
-- - Comparação ano a ano (mesmo mês de anos diferentes)
-- - Custo mensal médio: ~R$ 12.000,00 (para prédio inteiro)
--
-- ATENÇÃO: ~315.360 registros serão criados (3 anos × 365 dias × 288 leituras/dia)
-- Tempo estimado: 5-10 minutos
-- ============================================

-- Verificar se a coluna gas_m3 existe, se não, criar
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'sensor_readings' AND column_name = 'gas_m3'
    ) THEN
        ALTER TABLE sensor_readings ADD COLUMN gas_m3 REAL;
    END IF;
END $$;

-- Garantir que o dispositivo existe
INSERT INTO devices (device_uuid, name, location)
VALUES ('550e8400-e29b-41d4-a716-446655440000', 'ThermoFlow Principal', 'Planta Industrial')
ON CONFLICT (device_uuid) DO NOTHING;

-- Função para gerar dados históricos de 3 anos com padrões sazonais
DO $$
DECLARE
    v_device_id INTEGER;
    v_start_date TIMESTAMP;
    v_end_date TIMESTAMP := NOW();
    v_current_time TIMESTAMP;
    v_hour INTEGER;
    v_day_of_week INTEGER;
    v_month INTEGER;
    v_day_of_month INTEGER;
    v_year INTEGER;
    
    -- Variáveis para valores base
    v_temp_ida DECIMAL(5,2);
    v_temp_retorno DECIMAL(5,2);
    v_flow_rate DECIMAL(8,2);
    v_kwh DECIMAL(10,4);
    v_gas_m3 DECIMAL(12,6);
    
    -- Variáveis para fatores sazonais e diários
    v_seasonal_factor DECIMAL(5,2);  -- Fator sazonal (inverno = mais consumo)
    v_daily_factor DECIMAL(5,2);     -- Fator diário (manhã/tarde = mais consumo)
    v_weekly_factor DECIMAL(5,2);    -- Fator semanal (dias úteis = mais consumo)
    v_noise DECIMAL(5,2);            -- Ruído aleatório
    
    -- Contadores
    v_count INTEGER := 0;
    v_batch_size INTEGER := 1000;
    v_batch_count INTEGER := 0;
    
    -- Acumuladores diários
    v_daily_energy DECIMAL(12,4) := 0;
    v_daily_gas DECIMAL(12,6) := 0;
    v_last_date DATE;
    v_current_date DATE;
BEGIN
    -- Buscar o ID do dispositivo
    SELECT id INTO v_device_id 
    FROM devices 
    WHERE device_uuid = '550e8400-e29b-41d4-a716-446655440000'
    LIMIT 1;
    
    IF v_device_id IS NULL THEN
        RAISE EXCEPTION 'Dispositivo não encontrado. Execute primeiro o schema.sql';
    END IF;
    
    -- Data de início: 3 anos atrás
    v_start_date := v_end_date - INTERVAL '3 years';
    v_current_time := v_start_date;
    v_last_date := NULL;
    
    RAISE NOTICE 'Iniciando geração de dados históricos de 3 anos...';
    RAISE NOTICE 'Período: % até %', v_start_date, v_end_date;
    
    -- Loop através de cada 5 minutos nos últimos 3 anos
    WHILE v_current_time < v_end_date LOOP
        -- Extrair componentes de data/hora
        v_hour := EXTRACT(HOUR FROM v_current_time);
        v_day_of_week := EXTRACT(DOW FROM v_current_time);  -- 0=Domingo, 6=Sábado
        v_month := EXTRACT(MONTH FROM v_current_time);
        v_day_of_month := EXTRACT(DAY FROM v_current_time);
        v_year := EXTRACT(YEAR FROM v_current_time);
        v_current_date := v_current_time::DATE;
        
        -- ============================================
        -- FATOR SAZONAL (Baseado no mês - Hemisfério Sul)
        -- ============================================
        -- Inverno (Jun, Jul, Ago): Alto consumo
        -- Outono/Primavera (Mar-Abr, Set-Out): Médio
        -- Verão (Dez, Jan, Fev): Baixo consumo
        CASE 
            WHEN v_month IN (6, 7, 8) THEN
                -- Inverno: 1.4x a 1.6x do consumo base
                v_seasonal_factor := 1.5 + (RANDOM() * 0.2 - 0.1);
            WHEN v_month IN (5, 9) THEN
                -- Transição inverno: 1.2x a 1.4x
                v_seasonal_factor := 1.3 + (RANDOM() * 0.2 - 0.1);
            WHEN v_month IN (3, 4, 10, 11) THEN
                -- Outono/Primavera: 1.0x a 1.2x
                v_seasonal_factor := 1.1 + (RANDOM() * 0.2 - 0.1);
            WHEN v_month IN (12, 1, 2) THEN
                -- Verão: 0.6x a 0.8x
                v_seasonal_factor := 0.7 + (RANDOM() * 0.2 - 0.1);
            ELSE
                v_seasonal_factor := 1.0;
        END CASE;
        
        -- ============================================
        -- FATOR DIÁRIO (Baseado na hora do dia)
        -- ============================================
        -- Manhã (6-9h): Pico de consumo (aquecimento matinal)
        -- Tarde (12-18h): Consumo médio-alto
        -- Noite (18-22h): Consumo médio
        -- Madrugada (22-6h): Consumo baixo (sistema em standby)
        CASE 
            WHEN v_hour BETWEEN 6 AND 9 THEN
                -- Manhã: 1.3x a 1.5x
                v_daily_factor := 1.4 + (RANDOM() * 0.2 - 0.1);
            WHEN v_hour BETWEEN 12 AND 18 THEN
                -- Tarde: 1.1x a 1.3x
                v_daily_factor := 1.2 + (RANDOM() * 0.2 - 0.1);
            WHEN v_hour BETWEEN 18 AND 22 THEN
                -- Noite: 1.0x a 1.2x
                v_daily_factor := 1.1 + (RANDOM() * 0.2 - 0.1);
            ELSE
                -- Madrugada: 0.5x a 0.7x
                v_daily_factor := 0.6 + (RANDOM() * 0.2 - 0.1);
        END CASE;
        
        -- ============================================
        -- FATOR SEMANAL (Baseado no dia da semana)
        -- ============================================
        -- Segunda a Sexta: Mais consumo (dias úteis)
        -- Sábado e Domingo: Menos consumo
        IF v_day_of_week BETWEEN 1 AND 5 THEN
            -- Dias úteis: 1.1x a 1.2x
            v_weekly_factor := 1.15 + (RANDOM() * 0.1 - 0.05);
        ELSE
            -- Finais de semana: 0.8x a 0.9x
            v_weekly_factor := 0.85 + (RANDOM() * 0.1 - 0.05);
        END IF;
        
        -- ============================================
        -- CÁLCULO DE VALORES BASE
        -- ============================================
        -- Objetivo: Custo mensal médio de ~R$ 12.000,00
        -- Preço do gás: R$ 5,00/m³ (padrão)
        -- Consumo mensal necessário: 12.000 / 5 = 2.400 m³/mês
        -- Leituras por mês: ~8.784 (30,5 dias × 288 leituras/dia)
        -- Consumo base por leitura: 2.400 / 8.784 ≈ 0.273 m³/leitura
        -- Ajustado pelos fatores sazonais, diários e semanais (média ≈ 1.22x)
        -- Para compensar os fatores médios, usamos 0.224 m³ como base neutra
        
        -- Valor base por leitura (ajustado para atingir ~2.400 m³/mês na média)
        v_gas_m3 := (0.224 * v_seasonal_factor * v_daily_factor * v_weekly_factor) 
                    + (RANDOM() * 0.04 - 0.02); -- Ruído ±0.02 m³ para variação natural
        
        -- Garantir que não seja negativo
        IF v_gas_m3 < 0 THEN v_gas_m3 := 0.01; END IF;
        
        -- Energia calculada: gás × valor calorífico (10 kWh/m³) × eficiência (0.85)
        v_kwh := v_gas_m3 * 10.0 * 0.85;
        
        -- Temperaturas baseadas na sazonalidade
        -- Inverno: temperaturas mais altas (sistema trabalhando mais)
        -- Verão: temperaturas mais baixas (sistema em modo reduzido)
        IF v_month IN (6, 7, 8) THEN
            -- Inverno: temp ida 75-85°C, retorno 55-65°C
            v_temp_ida := 80.0 + (RANDOM() * 10 - 5);
            v_temp_retorno := 60.0 + (RANDOM() * 10 - 5);
            v_flow_rate := 18.0 + (RANDOM() * 4 - 2); -- 16-20 L/min
        ELSIF v_month IN (12, 1, 2) THEN
            -- Verão: temp ida 50-60°C, retorno 40-50°C
            v_temp_ida := 55.0 + (RANDOM() * 10 - 5);
            v_temp_retorno := 45.0 + (RANDOM() * 10 - 5);
            v_flow_rate := 10.0 + (RANDOM() * 4 - 2); -- 8-12 L/min
        ELSE
            -- Outono/Primavera: valores intermediários
            v_temp_ida := 65.0 + (RANDOM() * 10 - 5);
            v_temp_retorno := 50.0 + (RANDOM() * 10 - 5);
            v_flow_rate := 14.0 + (RANDOM() * 4 - 2); -- 12-16 L/min
        END IF;
        
        -- Ajustar temperaturas pela hora do dia (manhã mais quente)
        IF v_hour BETWEEN 6 AND 9 THEN
            v_temp_ida := v_temp_ida + 3;
            v_temp_retorno := v_temp_retorno + 2;
        END IF;
        
        -- Ruído aleatório nas temperaturas
        v_temp_ida := v_temp_ida + (RANDOM() * 2 - 1);
        v_temp_retorno := v_temp_retorno + (RANDOM() * 2 - 1);
        
        -- Garantir limites razoáveis
        IF v_temp_ida > 90 THEN v_temp_ida := 90; END IF;
        IF v_temp_ida < 40 THEN v_temp_ida := 40; END IF;
        IF v_temp_retorno > 70 THEN v_temp_retorno := 70; END IF;
        IF v_temp_retorno < 35 THEN v_temp_retorno := 35; END IF;
        IF v_flow_rate < 5 THEN v_flow_rate := 5; END IF;
        IF v_flow_rate > 25 THEN v_flow_rate := 25; END IF;
        
        -- ============================================
        -- ACUMULAÇÃO DIÁRIA
        -- ============================================
        -- Se mudou de dia, resetar acumuladores
        IF v_last_date IS NULL OR v_current_date != v_last_date THEN
            v_daily_energy := 0;
            v_daily_gas := 0;
            v_last_date := v_current_date;
        END IF;
        
        -- Acumular valores do dia ANTES de inserir
        v_daily_energy := v_daily_energy + v_kwh;
        v_daily_gas := v_daily_gas + v_gas_m3;
        
        -- ============================================
        -- INSERIR LEITURA
        -- ============================================
        INSERT INTO sensor_readings (
            time,
            device_id,
            temperature_ida,
            temperature_retorno,
            flow_rate_lpm,
            calculated_kwh,
            gas_m3,
            energy_daily,
            gas_daily
        ) VALUES (
            v_current_time,
            v_device_id,
            v_temp_ida,
            v_temp_retorno,
            v_flow_rate,
            v_kwh,
            v_gas_m3,
            v_daily_energy,
            v_daily_gas
        );
        
        v_count := v_count + 1;
        v_batch_count := v_batch_count + 1;
        
        -- Log de progresso a cada 50.000 registros
        IF v_batch_count >= 50000 THEN
            RAISE NOTICE 'Progresso: % registros inseridos (até %)', v_count, v_current_time;
            v_batch_count := 0;
        END IF;
        
        -- Avançar 5 minutos
        v_current_time := v_current_time + INTERVAL '5 minutes';
    END LOOP;
    
    RAISE NOTICE 'Concluído! Total de registros inseridos: %', v_count;
    RAISE NOTICE 'Período: % até %', v_start_date, v_end_date;
END $$;

-- Estatísticas finais
SELECT 
    COUNT(*) as total_readings,
    MIN(time) as primeira_leitura,
    MAX(time) as ultima_leitura,
    SUM(gas_m3) as total_gas_m3,
    SUM(calculated_kwh) as total_energy_kwh,
    AVG(gas_m3) as media_gas_m3_por_leitura,
    AVG(calculated_kwh) as media_energy_kwh_por_leitura
FROM sensor_readings;

-- Estatísticas por mês (últimos 12 meses)
SELECT 
    DATE_TRUNC('month', time) as mes,
    COUNT(*) as leituras,
    SUM(gas_m3) as total_gas_m3,
    SUM(calculated_kwh) as total_energy_kwh,
    AVG(temperature_ida) as temp_ida_media,
    AVG(temperature_retorno) as temp_retorno_media
FROM sensor_readings
WHERE time >= NOW() - INTERVAL '12 months'
GROUP BY DATE_TRUNC('month', time)
ORDER BY mes DESC;

-- Estatísticas por estação (último ano)
SELECT 
    CASE 
        WHEN EXTRACT(MONTH FROM time) IN (12, 1, 2) THEN 'Verão'
        WHEN EXTRACT(MONTH FROM time) IN (3, 4, 5) THEN 'Outono'
        WHEN EXTRACT(MONTH FROM time) IN (6, 7, 8) THEN 'Inverno'
        ELSE 'Primavera'
    END as estacao,
    COUNT(*) as leituras,
    SUM(gas_m3) as total_gas_m3,
    SUM(calculated_kwh) as total_energy_kwh,
    AVG(gas_m3) as media_gas_m3_por_leitura
FROM sensor_readings
WHERE time >= NOW() - INTERVAL '12 months'
GROUP BY 
    CASE 
        WHEN EXTRACT(MONTH FROM time) IN (12, 1, 2) THEN 'Verão'
        WHEN EXTRACT(MONTH FROM time) IN (3, 4, 5) THEN 'Outono'
        WHEN EXTRACT(MONTH FROM time) IN (6, 7, 8) THEN 'Inverno'
        ELSE 'Primavera'
    END
ORDER BY 
    MIN(
        CASE 
            WHEN EXTRACT(MONTH FROM time) IN (12, 1, 2) THEN 1
            WHEN EXTRACT(MONTH FROM time) IN (3, 4, 5) THEN 2
            WHEN EXTRACT(MONTH FROM time) IN (6, 7, 8) THEN 3
            ELSE 4
        END
    );

SELECT 'Script de população de dados históricos concluído com sucesso!' as status;

