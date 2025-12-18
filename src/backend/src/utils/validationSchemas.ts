/**
 * Schemas de Validação usando Zod
 * 
 * Centraliza todas as validações de entrada da API usando Zod,
 * uma biblioteca de validação TypeScript-first que fornece:
 * 
 * - Type safety: Tipos inferidos automaticamente
 * - Validação em runtime: Verifica dados em tempo de execução
 * - Mensagens de erro claras: Facilita debugging
 * - Composição: Schemas podem ser combinados e reutilizados
 * 
 * Todos os schemas são aplicados via middleware validateRequest
 * antes dos dados chegarem aos controllers.
 */

import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';

/**
 * Schema de validação para login
 * 
 * Valida email e senha antes de processar autenticação.
 * Senha mínima de 6 caracteres é um mínimo básico (validação
 * de força é feita no authService).
 */
export const loginSchema = z.object({
  email: z.string().email('Email inválido').min(1, 'Email não pode estar vazio'),
  password: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres').max(100, 'Senha muito longa'),
});

/**
 * Schema de validação para registro de usuário
 * 
 * Valida todos os campos necessários para criar novo usuário.
 * Role é restrito a valores específicos para prevenir roles inválidos.
 */
export const registerSchema = z.object({
  email: z.string().email('Email inválido').min(1, 'Email não pode estar vazio'),
  password: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres').max(100, 'Senha muito longa'),
  full_name: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres').max(100, 'Nome muito longo'),
  role: z.enum(['admin', 'engenheiro', 'operador', 'visualizador']),
});

/**
 * Schema de validação para mensagem do chatbot
 * 
 * Valida mensagem do usuário antes de processar.
 * Limite de 2000 caracteres previne mensagens excessivamente longas
 * que poderiam sobrecarregar o processamento.
 */
export const chatbotMessageSchema = z.object({
  message: z.string().min(1, 'Mensagem não pode estar vazia').max(2000, 'Mensagem muito longa'),
  isVoiceMode: z.boolean().optional().default(false),
});

/**
 * Schema de validação para criar regra de alarme
 * 
 * Schema permissivo (passthrough) para aceitar dados do frontend
 * que podem ter campos adicionais. Validação mais específica é
 * feita no controller.
 * 
 * Métricas suportadas:
 * - temperature_ida, temperature_retorno, flow_rate_lpm
 * - calculated_kwh, gas_m3, delta_t
 * - energy_daily, gas_daily (acumulados diários)
 */
export const createAlertRuleSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  metric: z.string(), // Aceita: temperature_ida, temperature_retorno, flow_rate_lpm, calculated_kwh, gas_m3, delta_t, energy_daily, gas_daily
  condition: z.string(),
  threshold_value: z.any().optional().nullable(),
  threshold_min: z.any().optional().nullable(),
  threshold_max: z.any().optional().nullable(),
  severity: z.string(),
  notification_email: z.any().optional().nullable(),
}).passthrough();

/**
 * Schema de validação para atualizar regra de alarme
 */
export const updateAlertRuleSchema = z.object({
  name: z.string().min(3).max(100).optional(),
  metric: z.enum(['temperature_ida', 'temperature_retorno', 'flow_rate_lpm', 'calculated_kwh', 'gas_m3', 'delta_t']).optional(),
  condition: z.enum(['greater_than', 'less_than', 'equals', 'between', 'outside_range']).optional(),
  threshold_value: z.number().optional().nullable(),
  threshold_min: z.number().optional().nullable(),
  threshold_max: z.number().optional().nullable(),
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  notification_email: z.string().email('Email inválido').optional().nullable(),
  is_active: z.boolean().optional(),
});

/**
 * Schema de validação para ativar/desativar regra
 */
export const toggleAlertRuleSchema = z.object({
  is_active: z.boolean(),
});

/**
 * Middleware de validação genérico para body da requisição
 * 
 * Cria middleware que valida req.body usando schema Zod.
 * Se validação falhar, retorna erro 400 com detalhes.
 * Se passar, substitui req.body pelos dados validados (com tipos corretos).
 * 
 * @template T - Tipo TypeScript inferido do schema
 * @param schema - Schema Zod para validação
 * @returns Middleware do Express que valida e tipa req.body
 * 
 * @example
 * router.post('/login', validateRequest(loginSchema), loginController);
 */
export function validateRequest<T>(schema: z.ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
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
 * Schema de validação para query de dados do dispositivo
 */
export const getDataQuerySchema = z.object({
  deviceId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  limit: z.string().regex(/^\d+$/).optional(),
});

/**
 * Schema de validação para atualização de configuração do dispositivo
 */
export const updateDeviceConfigSchema = z.object({
  efficiency: z.number().min(0).max(1, 'Eficiência deve estar entre 0 e 1'),
  calorific_value: z.number().positive('Valor calorífico deve ser positivo'),
  reading_interval_sec: z.number().int().positive('Intervalo de leitura deve ser um inteiro positivo'),
  sending_interval_sec: z.number().int().positive('Intervalo de envio deve ser um inteiro positivo'),
});

/**
 * Schema de validação para atualização de localização do dispositivo via CEP
 */
export const updateDeviceLocationSchema = z.object({
  cep: z.string().regex(/^\d{5}-?\d{3}$/, 'CEP inválido. Use formato: 12345-678 ou 12345678'),
});

/**
 * Schema de validação para exportação de dados
 */
export const exportDataSchema = z.object({
  startDate: z.string(),
  endDate: z.string(),
  granularity: z.enum(['raw', 'hourly', 'daily']),
  metrics: z.array(z.string()).min(1, 'Selecione pelo menos uma métrica'),
  format: z.enum(['csv', 'xlsx']),
});

/**
 * Middleware de validação genérico para query params
 */
export function validateQuery<T>(schema: z.ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = schema.parse(req.query);
      req.query = validatedData as any;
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
/**
 * Schema de configuração de preço do gás
 */
export const priceConfigSchema = z.object({
  gasPricePerM3: z.number().positive('Preço do gás deve ser positivo')
});
