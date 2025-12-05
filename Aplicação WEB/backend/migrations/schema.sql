-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.alert_rules (
  id integer NOT NULL DEFAULT nextval('alert_rules_id_seq'::regclass),
  device_id integer NOT NULL,
  name character varying NOT NULL,
  metric character varying NOT NULL,
  condition character varying NOT NULL,
  threshold_value real,
  threshold_min real,
  threshold_max real,
  severity character varying NOT NULL DEFAULT 'medium'::character varying,
  is_active boolean DEFAULT true,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  notification_email character varying,
  CONSTRAINT alert_rules_pkey PRIMARY KEY (id),
  CONSTRAINT alert_rules_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id),
  CONSTRAINT alert_rules_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.user_profiles(id)
);
CREATE TABLE public.alert_state (
  id integer NOT NULL DEFAULT nextval('alert_state_id_seq'::regclass),
  device_id integer NOT NULL,
  rule_id integer NOT NULL,
  metric character varying NOT NULL,
  is_active boolean DEFAULT true,
  first_triggered_at timestamp with time zone NOT NULL,
  last_alerted_at timestamp with time zone NOT NULL,
  alert_count integer DEFAULT 1,
  last_value real,
  resolved_at timestamp with time zone,
  CONSTRAINT alert_state_pkey PRIMARY KEY (id),
  CONSTRAINT alert_state_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id),
  CONSTRAINT alert_state_rule_id_fkey FOREIGN KEY (rule_id) REFERENCES public.alert_rules(id)
);
CREATE TABLE public.alerts (
  id integer NOT NULL DEFAULT nextval('alerts_id_seq'::regclass),
  device_id integer NOT NULL,
  type character varying NOT NULL,
  severity character varying NOT NULL,
  message text NOT NULL,
  value real,
  threshold real,
  timestamp timestamp with time zone NOT NULL,
  acknowledged boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT alerts_pkey PRIMARY KEY (id),
  CONSTRAINT alerts_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id)
);
CREATE TABLE public.device_configs (
  id integer NOT NULL DEFAULT nextval('device_configs_id_seq'::regclass),
  device_id integer NOT NULL UNIQUE,
  efficiency real DEFAULT 0.85,
  calorific_value real DEFAULT 10.0,
  reading_interval_sec integer DEFAULT 60,
  sending_interval_sec integer DEFAULT 300,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT device_configs_pkey PRIMARY KEY (id),
  CONSTRAINT device_configs_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id)
);
CREATE TABLE public.device_heartbeat (
  device_uuid uuid NOT NULL,
  last_seen timestamp with time zone NOT NULL,
  status character varying DEFAULT 'online'::character varying,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT device_heartbeat_pkey PRIMARY KEY (device_uuid)
);
CREATE TABLE public.devices (
  id integer NOT NULL DEFAULT nextval('devices_id_seq'::regclass),
  device_uuid uuid NOT NULL UNIQUE,
  name character varying,
  location character varying,
  created_at timestamp with time zone DEFAULT now(),
  cep character varying,
  city character varying,
  state character varying,
  latitude numeric,
  longitude numeric,
  CONSTRAINT devices_pkey PRIMARY KEY (id)
);
CREATE TABLE public.price_config (
  id integer NOT NULL DEFAULT nextval('price_config_id_seq'::regclass),
  device_id integer UNIQUE,
  gas_price_per_m3 real NOT NULL DEFAULT 5.0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT price_config_pkey PRIMARY KEY (id),
  CONSTRAINT price_config_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id)
);
CREATE TABLE public.sensor_readings (
  time timestamp with time zone NOT NULL,
  device_id integer NOT NULL,
  temperature_ida real,
  temperature_retorno real,
  flow_rate_lpm real,
  calculated_kwh real,
  gas_m3 real,
  energy_daily real DEFAULT 0,
  gas_daily real DEFAULT 0,
  CONSTRAINT sensor_readings_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id)
);
CREATE TABLE public.user_profiles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  email character varying NOT NULL UNIQUE,
  password_hash character varying NOT NULL,
  full_name character varying,
  role character varying NOT NULL CHECK (role::text = ANY (ARRAY['admin'::character varying, 'operator'::character varying, 'viewer'::character varying, 'engenheiro'::character varying]::text[])),
  can_access_device_id integer,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT user_profiles_pkey PRIMARY KEY (id),
  CONSTRAINT user_profiles_can_access_device_id_fkey FOREIGN KEY (can_access_device_id) REFERENCES public.devices(id)
);


-- ============================================
-- CRIACAO DE USUARIO PADRAO
-- ============================================
-- Cria usuario administrador padrao para primeiro acesso
-- Email: admin@thermoflow.com
-- Senha: admin123
-- IMPORTANTE: Altere a senha apos o primeiro login!

INSERT INTO public.user_profiles (email, password_hash, full_name, role)
VALUES (
  'admin@thermoflow.com',
  '$2b$10$YourHashedPasswordHere', -- Hash bcrypt da senha 'admin123'
  'Administrador',
  'admin'
)
ON CONFLICT (email) DO NOTHING;

-- Nota: O hash acima e um placeholder. 
-- O hash real da senha 'admin123' sera gerado pelo backend na primeira execucao.
-- Para gerar o hash correto, use: bcrypt.hash('admin123', 10)
