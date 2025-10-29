-- ============================================
-- Script de População de Dados Históricos
-- ThermoFlow - Sistema de Monitoramento
-- ============================================
-- 
-- Este script gera dados realistas para:
-- - 120 dias de histórico (4 meses)
-- - Leituras a cada 5 minutos
-- - Variações naturais e padrões diários
-- - Padrões sazonais e mensais
-- - Eventos e anomalias distribuídos
--
-- ATENÇÃO: ~34.560 registros serão criados
-- Tempo estimado: 1-2 minutos
-- ============================================

-- Limpar dados existentes
TRUNCATE TABLE sensor_readings CASCADE;

-- Garantir que o dispositivo existe
INSERT INTO devices (device_uuid, name, location)
VALUES ('550e8400-e29b-41d4-a716-446655440000', 'ThermoFlow Principal', 'Planta Industrial')
ON CONFLICT (device_uuid) DO NOTHING;

-- Função para gerar dados realistas
DO $$
DECLARE
    v_device_id INTEGER;
    v_start_date TIMESTAMP := NOW() - INTERVAL '120 days';
    v_end_date TIMESTAMP := NOW();
    v_current_time TIMESTAMP;
    v_hour INTEGER;
    v_day_of_week INTEGER;
    v_month INTEGER;
    v_day_of_month INTEGER;
    
    -- Variáveis para valores base
    v_temp_ida DECIMAL(5,2);
    v_temp_retorno DECIMAL(5,2);
    v_flow_rate DECIMAL(8,2);
    v_kwh DECIMAL(10,4);
    v_gas_m3 DECIMAL(12,6);
    
    -- Variáveis para variação
    v_noise DECIMAL(5,2);
    v_daily_factor DECIMAL(5,2);
    v_weekly_factor DECIMAL(5,2);
    
    -- Contador
    v_count INTEGER := 0;
BEGIN
    -- Buscar o ID do dispositivo
    SELECT id INTO v_device_id 
    FROM devices 
    WHERE device_uuid = '550e8400-e29b-41d4-a716-446655440000';
    
    IF v_device_id IS NULL THEN
        RAISE EXCEPTION 'Dispositivo não encontrado!';
    END IF;
    
    RAISE NOTICE 'Iniciando geração de dados históricos...';
    RAISE NOTICE 'Device ID: %', v_device_id;
    RAISE NOTICE 'Período: % até %', v_start_date, v_end_date;
    
    v_current_time := v_start_date;
    
    WHILE v_current_time <= v_end_date LOOP
        v_hour := EXTRACT(HOUR FROM v_current_time);
        v_day_of_week := EXTRACT(DOW FROM v_current_time); -- 0=Domingo, 6=Sábado
        v_month := EXTRACT(MONTH FROM v_current_time);
        v_day_of_month := EXTRACT(DAY FROM v_current_time);
        
        -- ============================================
        -- PADRÕES DIÁRIOS, SEMANAIS E SAZONAIS
        -- ============================================
        
        -- Fator diário (maior consumo durante o dia)
        IF v_hour >= 6 AND v_hour < 22 THEN
            v_daily_factor := 1.0 + (SIN((v_hour - 6) * PI() / 16) * 0.3);
        ELSE
            v_daily_factor := 0.7; -- Período noturno
        END IF;
        
        -- Fator semanal (menor consumo no fim de semana)
        IF v_day_of_week = 0 OR v_day_of_week = 6 THEN
            v_weekly_factor := 0.6; -- Fim de semana
        ELSE
            v_weekly_factor := 1.0; -- Dia útil
        END IF;
        
        -- Fator sazonal (variação ao longo dos meses)
        -- Simula maior demanda no inverno (meses 6,7,8) e menor no verão (12,1,2)
        CASE 
            WHEN v_month IN (6, 7, 8) THEN
                v_weekly_factor := v_weekly_factor * 1.2; -- Inverno: +20%
            WHEN v_month IN (12, 1, 2) THEN
                v_weekly_factor := v_weekly_factor * 0.85; -- Verão: -15%
            ELSE
                v_weekly_factor := v_weekly_factor * 1.0; -- Primavera/Outono: normal
        END CASE;
        
        -- Padrão mensal (início do mês tem mais atividade)
        IF v_day_of_month <= 5 THEN
            v_weekly_factor := v_weekly_factor * 1.1; -- Início do mês: +10%
        ELSIF v_day_of_month >= 25 THEN
            v_weekly_factor := v_weekly_factor * 0.95; -- Final do mês: -5%
        END IF;
        
        -- ============================================
        -- TEMPERATURA DE IDA (70-85°C)
        -- ============================================
        v_noise := (RANDOM() - 0.5) * 4; -- Ruído de ±2°C
        v_temp_ida := 75.0 + (v_daily_factor * 8) + v_noise;
        
        -- Limitar entre 70 e 85°C
        v_temp_ida := GREATEST(70.0, LEAST(85.0, v_temp_ida));
        
        -- ============================================
        -- TEMPERATURA DE RETORNO (55-70°C)
        -- ============================================
        -- Delta T típico: 10-20°C
        v_noise := (RANDOM() - 0.5) * 3;
        v_temp_retorno := v_temp_ida - 15.0 + v_noise;
        
        -- Limitar entre 55 e 70°C
        v_temp_retorno := GREATEST(55.0, LEAST(70.0, v_temp_retorno));
        
        -- ============================================
        -- VAZÃO (8-18 L/min)
        -- ============================================
        v_noise := (RANDOM() - 0.5) * 2;
        v_flow_rate := 12.0 * v_daily_factor * v_weekly_factor + v_noise;
        
        -- Limitar entre 8 e 18 L/min
        v_flow_rate := GREATEST(8.0, LEAST(18.0, v_flow_rate));
        
        -- ============================================
        -- ENERGIA TÉRMICA (kWh)
        -- ============================================
        -- Fórmula: Q = m * Cp * ΔT
        -- Simplificado: kWh = (vazão * delta_T * fator) / intervalo
        v_kwh := (v_flow_rate * (v_temp_ida - v_temp_retorno) * 0.001163) / 12;
        
        -- ============================================
        -- GÁS ESTIMADO (m³)
        -- ============================================
        -- Aproximadamente 1 m³ de gás = 10 kWh
        v_gas_m3 := v_kwh / 10.0;
        
        -- ============================================
        -- EVENTOS ESPECIAIS (5% de chance)
        -- ============================================
        IF RANDOM() < 0.05 THEN
            -- Simular pequena anomalia
            IF RANDOM() < 0.5 THEN
                -- Pico de temperatura
                v_temp_ida := v_temp_ida + (RANDOM() * 5);
            ELSE
                -- Queda de vazão
                v_flow_rate := v_flow_rate * 0.7;
            END IF;
        END IF;
        
        -- ============================================
        -- INSERIR LEITURA
        -- ============================================
        INSERT INTO sensor_readings (
            device_id,
            time,
            temperature_ida,
            temperature_retorno,
            flow_rate_lpm,
            calculated_kwh
        ) VALUES (
            v_device_id,
            v_current_time,
            v_temp_ida,
            v_temp_retorno,
            v_flow_rate,
            v_kwh
        );
        
        -- Incrementar contador e tempo
        v_count := v_count + 1;
        v_current_time := v_current_time + INTERVAL '5 minutes';
        
        -- Log de progresso a cada 2000 registros
        IF v_count % 2000 = 0 THEN
            RAISE NOTICE 'Processados % registros... (Data: %)', v_count, v_current_time;
        END IF;
    END LOOP;
    
    RAISE NOTICE '============================================';
    RAISE NOTICE 'Geração concluída!';
    RAISE NOTICE 'Total de registros inseridos: %', v_count;
    RAISE NOTICE '============================================';
END $$;

-- ============================================
-- ADICIONAR ALGUNS EVENTOS CRÍTICOS
-- ============================================

-- ============================================
-- EVENTOS ESPECIAIS DISTRIBUÍDOS
-- ============================================

-- Evento 1: Pico de temperatura (há 90 dias - início do período)
UPDATE sensor_readings
SET temperature_ida = temperature_ida + 12,
    calculated_kwh = calculated_kwh * 1.4
WHERE time BETWEEN (NOW() - INTERVAL '90 days') AND (NOW() - INTERVAL '90 days' + INTERVAL '3 hours')
  AND EXTRACT(HOUR FROM time) = 15;

-- Evento 2: Manutenção programada (há 75 dias)
UPDATE sensor_readings
SET flow_rate_lpm = flow_rate_lpm * 0.3,
    calculated_kwh = calculated_kwh * 0.4
WHERE time BETWEEN (NOW() - INTERVAL '75 days') AND (NOW() - INTERVAL '75 days' + INTERVAL '4 hours')
  AND EXTRACT(HOUR FROM time) BETWEEN 9 AND 13;

-- Evento 3: Oscilação de temperatura (há 60 dias)
UPDATE sensor_readings
SET temperature_ida = temperature_ida + (RANDOM() * 12 - 6),
    temperature_retorno = temperature_retorno + (RANDOM() * 10 - 5)
WHERE time BETWEEN (NOW() - INTERVAL '60 days') AND (NOW() - INTERVAL '60 days' + INTERVAL '2 hours')
  AND EXTRACT(HOUR FROM time) = 16;

-- Evento 4: Queda de vazão (há 45 dias)
UPDATE sensor_readings
SET flow_rate_lpm = flow_rate_lpm * 0.6,
    calculated_kwh = calculated_kwh * 0.7
WHERE time BETWEEN (NOW() - INTERVAL '45 days') AND (NOW() - INTERVAL '45 days' + INTERVAL '2 hours')
  AND EXTRACT(HOUR FROM time) = 11;

-- Evento 5: Pico de demanda (há 30 dias)
UPDATE sensor_readings
SET temperature_ida = temperature_ida + 8,
    flow_rate_lpm = flow_rate_lpm * 1.3,
    calculated_kwh = calculated_kwh * 1.5
WHERE time BETWEEN (NOW() - INTERVAL '30 days') AND (NOW() - INTERVAL '30 days' + INTERVAL '5 hours')
  AND EXTRACT(HOUR FROM time) BETWEEN 13 AND 18;

-- Evento 6: Problema de sensor (há 15 dias)
UPDATE sensor_readings
SET temperature_retorno = temperature_retorno + (RANDOM() * 15 - 7.5)
WHERE time BETWEEN (NOW() - INTERVAL '15 days') AND (NOW() - INTERVAL '15 days' + INTERVAL '1 hour')
  AND EXTRACT(HOUR FROM time) = 14;

-- Evento 7: Queda de vazão recente (há 7 dias)
UPDATE sensor_readings
SET flow_rate_lpm = flow_rate_lpm * 0.5,
    calculated_kwh = calculated_kwh * 0.6
WHERE time BETWEEN (NOW() - INTERVAL '7 days') AND (NOW() - INTERVAL '7 days' + INTERVAL '3 hours')
  AND EXTRACT(HOUR FROM time) = 10;

-- Evento 8: Oscilação recente (há 3 dias)
UPDATE sensor_readings
SET temperature_ida = temperature_ida + (RANDOM() * 10 - 5),
    temperature_retorno = temperature_retorno + (RANDOM() * 8 - 4)
WHERE time BETWEEN (NOW() - INTERVAL '3 days') AND (NOW() - INTERVAL '3 days' + INTERVAL '1 hour')
  AND EXTRACT(HOUR FROM time) = 16;

-- ============================================
-- ESTATÍSTICAS FINAIS
-- ============================================

SELECT 
    COUNT(*) as total_registros,
    MIN(time) as primeira_leitura,
    MAX(time) as ultima_leitura,
    ROUND(AVG(temperature_ida)::numeric, 2) as temp_ida_media,
    ROUND(AVG(temperature_retorno)::numeric, 2) as temp_retorno_media,
    ROUND(AVG(flow_rate_lpm)::numeric, 2) as vazao_media,
    ROUND(SUM(calculated_kwh)::numeric, 2) as energia_total_kwh,
    ROUND(SUM(calculated_kwh / 10.0)::numeric, 4) as gas_estimado_m3
FROM sensor_readings;

-- Estatísticas por dia
SELECT 
    DATE(time) as data,
    COUNT(*) as leituras,
    ROUND(AVG(temperature_ida)::numeric, 2) as temp_ida_media,
    ROUND(SUM(calculated_kwh)::numeric, 2) as energia_dia_kwh,
    ROUND(SUM(calculated_kwh / 10.0)::numeric, 4) as gas_estimado_dia_m3
FROM sensor_readings
GROUP BY DATE(time)
ORDER BY data DESC
LIMIT 10;

-- ============================================
-- NOTA: ALERTAS
-- ============================================
-- Os alertas são gerados automaticamente pelo backend
-- baseado nas regras configuradas no sistema.
-- Não é necessário criar alertas manualmente.

RAISE NOTICE '============================================';
RAISE NOTICE 'Script concluído com sucesso!';
RAISE NOTICE 'Dados históricos e alertas foram gerados.';
RAISE NOTICE '============================================';
