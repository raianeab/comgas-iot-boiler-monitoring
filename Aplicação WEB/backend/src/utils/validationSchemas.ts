/**
 * Schemas de Validação usando Zod
 * Centraliza todas as validações de entrada da API
 */

import { z } from 'zod';

/**
 * Schema de validação para login
 */
export const loginSchema = z.object({
  email: z
    .string('Email é obrigatório')
    .email('Email inválido')
    .min(1, 'Email não pode estar vazio'),
  password: z
    .string('Senha é obrigatória')
    .min(6, 'Senha deve ter no mínimo 6 caracteres')
    .max(100, 'Senha muito longa'),
});

/**
 * Schema de validação para registro
 */
export const registerSchema = z.object({
  email: z
    .string('Email é obrigatório')
    .email('Email inválido')
    .min(1, 'Email não pode estar vazio'),
  password: z
    .string('Senha é obrigatória')
    .min(6, 'Senha deve ter no mínimo 6 caracteres')
    .max(100, 'Senha muito longa'),
  full_name: z
    .string('Nome completo é obrigatório')
    .min(2, 'Nome deve ter no mínimo 2 caracteres')
    .max(100, 'Nome muito longo'),
  role: z.enum(['admin', 'engenheiro', 'operador', 'visualizador']),
});

/**
 * Schema de validação para mensagem do chatbot
 */
export const chatbotMessageSchema = z.object({
  message: z
    .string('Mensagem é obrigatória')
    .min(1, 'Mensagem não pode estar vazia')
    .max(2000, 'Mensagem muito longa (máximo 2000 caracteres)'),
  isVoiceMode: z.boolean().optional().default(false),
});

/**
 * Schema de validação para criação de regra de alarme
 */
export const createAlertRuleSchema = z.object({
  name: z
    .string('Nome é obrigatório')
    .min(3, 'Nome deve ter no mínimo 3 caracteres')
    .max(100, 'Nome muito longo'),
  metric: z.enum(['temperature_ida', 'temperature_retorno', 'flow_rate', 'calculated_kwh', 'gas_m3', 'delta_t']),
  condition: z.enum(['greater_than', 'less_than', 'equals', 'between']),
  threshold_value: z.number().optional(),
  threshold_min: z.number().optional(),
  threshold_max: z.number().optional(),
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  notification_email: z.string().email().optional().nullable(),
}).refine(
  (data) => {
    // Se condition é 'between', precisa de threshold_min e threshold_max
    if (data.condition === 'between') {
      return data.threshold_min !== undefined && data.threshold_max !== undefined;
    }
    // Caso contrário, precisa de threshold_value
    return data.threshold_value !== undefined;
  },
  {
    message: 'Threshold inválido para a condição especificada',
  }
);

/**
 * Schema de validação para exportação de dados
 */
export const exportDataSchema = z.object({
  startDate: z.string().datetime('Data de início inválida'),
  endDate: z.string().datetime('Data de fim inválida'),
  granularity: z.enum(['raw', 'hourly', 'daily']),
  metrics: z.array(z.string()).min(1, 'Selecione pelo menos uma métrica'),
  format: z.enum(['csv', 'xlsx']),
}).refine(
  (data) => {
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    return end >= start;
  },
  {
    message: 'Data de fim não pode ser anterior à data de início',
    path: ['endDate'],
  }
).refine(
  (data) => {
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    const diffDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays <= 180;
  },
  {
    message: 'Intervalo máximo permitido é de 180 dias',
    path: ['endDate'],
  }
);

/**
 * Schema de validação para atualização de regra de alarme
 */
export const updateAlertRuleSchema = z.object({
  name: z.string().min(3).max(100).optional(),
  metric: z.enum(['temperature_ida', 'temperature_retorno', 'flow_rate', 'calculated_kwh', 'gas_m3', 'delta_t']).optional(),
  condition: z.enum(['greater_than', 'less_than', 'equals', 'between']).optional(),
  threshold_value: z.number().optional(),
  threshold_min: z.number().optional(),
  threshold_max: z.number().optional(),
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  notification_email: z.string().email().optional().nullable(),
  is_active: z.boolean().optional(),
});

/**
 * Schema de validação para toggle de regra de alarme
 */
export const toggleAlertRuleSchema = z.object({
  is_active: z.boolean('is_active deve ser um booleano'),
});

/**
 * Schema de validação para query de dados do dispositivo
 */
export const getDataQuerySchema = z.object({
  deviceId: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  limit: z.string().regex(/^\d+$/).optional(),
});

/**
 * Schema de validação para atualização de configuração do dispositivo
 */
export const updateDeviceConfigSchema = z.object({
  efficiency: z.number().min(0).max(100, 'Eficiência deve estar entre 0 e 100'),
  calorific_value: z.number().positive('Valor calorífico deve ser positivo'),
  reading_interval_sec: z.number().int().positive('Intervalo de leitura deve ser um inteiro positivo'),
  sending_interval_sec: z.number().int().positive('Intervalo de envio deve ser um inteiro positivo'),
});

/**
 * Schema de validação para query de estatísticas diárias
 */
export const getDailyStatsQuerySchema = z.object({
  startDate: z.string().datetime('Data de início inválida'),
  endDate: z.string().datetime('Data de fim inválida'),
}).refine(
  (data) => {
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    return end >= start;
  },
  {
    message: 'Data de fim não pode ser anterior à data de início',
    path: ['endDate'],
  }
);

/**
 * Schema de validação para atualização de localização do dispositivo via CEP
 */
export const updateDeviceLocationSchema = z.object({
  cep: z.string().regex(/^\d{5}-?\d{3}$/, 'CEP inválido. Use formato: 12345-678 ou 12345678'),
});

/**
 * Schema de validação para query de alertas
 */
export const getAlertsQuerySchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  acknowledged: z.enum(['true', 'false']).optional(),
  limit: z.string().regex(/^\d+$/).optional(),
});

/**
 * Schema de validação para reconhecimento de alerta
 */
export const acknowledgeAlertSchema = z.object({
  acknowledged: z.boolean('acknowledged deve ser um booleano'),
  acknowledged_by: z.string().optional(),
  notes: z.string().max(500, 'Notas muito longas (máximo 500 caracteres)').optional(),
});

/**
 * Middleware de validação genérico para body
 */
export function validateRequest<T>(schema: z.ZodSchema<T>) {
  return (req: any, res: any, next: any) => {
    try {
      const validatedData = schema.parse(req.body);
      req.body = validatedData;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        }));
        return res.status(400).json({
          error: 'Dados inválidos',
          details: errors,
        });
      }
      return res.status(500).json({ error: 'Erro ao validar dados' });
    }
  };
}

/**
 * Middleware de validação genérico para query params
 */
export function validateQuery<T>(schema: z.ZodSchema<T>) {
  return (req: any, res: any, next: any) => {
    try {
      const validatedData = schema.parse(req.query);
      req.query = validatedData;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        }));
        return res.status(400).json({
          error: 'Parâmetros inválidos',
          details: errors,
        });
      }
      return res.status(500).json({ error: 'Erro ao validar parâmetros' });
    }
  };
}

