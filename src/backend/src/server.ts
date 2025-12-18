/**
 * Servidor principal da aplicação ThermoFlow
 * 
 * Este arquivo configura e inicializa o servidor Express com todos os middlewares,
 * rotas e serviços necessários para o funcionamento da plataforma IoT.
 * 
 * A ordem dos middlewares é crítica para a segurança e funcionamento correto:
 * 1. Segurança (Helmet, CORS) - deve ser aplicado antes de qualquer processamento
 * 2. Parsing de dados (JSON, URL encoded)
 * 3. Logging - captura todas as requisições
 * 4. Sanitização - limpa inputs antes do processamento
 * 5. Rate limiting - protege contra abuso
 * 6. Rotas da aplicação
 * 7. Tratamento de erros - sempre por último
 */

import express, { Application } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes';
import apiRoutes from './routes/apiRoutes';
import exportRoutes from './routes/exportRoutes';
import alertsRoutes from './routes/alertsRoutes';
import deviceStatusRoutes from './routes/deviceStatusRoutes';
import dailyStatsRoutes from './routes/dailyStatsRoutes';
import alertRulesRoutes from './routes/alertRulesRoutes';
import chatbotRoutes from './routes/chatbotRoutes';
import deviceLocationRoutes from './routes/deviceLocationRoutes';
import priceConfigRoutes from './routes/priceConfigRoutes';
import monthlyEstimateRoutes from './routes/monthlyEstimateRoutes';
import costAnalysisRoutes from './routes/costAnalysisRoutes';
import testRoutes from './routes/testRoutes';
import geminiTtsRoutes from './routes/geminiTts';
import otaRoutes from './routes/ota';
import debugRoutes from './routes/debugRoutes';
import { startMqttClient } from './services/mqttService';
import { startAlarmMonitoring } from './services/alarmMonitor';
import { testEmailConfiguration } from './services/emailService';
import { errorHandler } from './utils/errors';
import { requestLogger } from './middleware/loggingMiddleware';
import { sanitizeInputs } from './middleware/sanitizationMiddleware';
import { generalLimiter } from './middleware/rateLimitMiddleware';
import { authenticateIfPresent } from './middleware/authMiddleware';
import { logInfo } from './utils/logger';
import { corsOptions } from './config/corsConfig';
import helmet from 'helmet';

dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 3000;

/**
 * Configuração de middlewares globais
 * 
 * IMPORTANTE: A ordem dos middlewares é crítica. Eles são executados sequencialmente,
 * então a segurança deve vir primeiro para proteger todas as requisições.
 */
// Helmet configura headers HTTP de segurança automaticamente
// Aplicado primeiro para garantir que todas as respostas tenham proteção básica
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000, // HSTS por 1 ano - força HTTPS
    includeSubDomains: true,
    preload: true,
  },
  frameguard: {
    action: 'deny', // Previne clickjacking - bloqueia iframes maliciosos
  },
  noSniff: true, // Previne MIME type sniffing - força tipos corretos
  referrerPolicy: { policy: 'no-referrer' },
  crossOriginOpenerPolicy: { policy: 'same-origin' },
  crossOriginResourcePolicy: { policy: 'same-origin' },
}));

// CORS configurado com whitelist de origens permitidas
// Evita requisições de domínios não autorizados
app.use(cors(corsOptions));

// Parsing de JSON e URL-encoded
// extended: true permite objetos aninhados no body
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging de todas as requisições para auditoria e debugging
// Deve vir após o parsing para ter acesso ao body completo
app.use(requestLogger);

// Sanitização remove caracteres perigosos e normaliza inputs
// Aplicado antes das rotas para proteger todos os endpoints
app.use(sanitizeInputs);

// Rate limiting protege contra ataques de força bruta e DDoS
// Limita número de requisições por IP em um período de tempo
app.use('/api', authenticateIfPresent);
app.use('/api', generalLimiter);

// Health check endpoint - usado por load balancers e monitoramento
app.get('/', (req, res) => {
  res.status(200).json({ 
    status: 'ok',
    message: 'API IoT Backend está funcionando',
    timestamp: new Date().toISOString()
  });
});

// Endpoint de teste direto (pode ser removido em produção)
app.get('/direct-test', (req, res) => {
  res.json({ message: 'Rota direta funcionando!' });
});

/**
 * Registro de rotas
 * 
 * IMPORTANTE: A ordem importa! Rotas mais específicas devem vir antes das genéricas.
 * Express usa a primeira rota que corresponde ao padrão.
 * 
 * Exemplo: /api/chatbot deve vir antes de /api para não ser capturada pela rota genérica.
 */
logInfo('📍 Registrando rotas...');

// Rotas de teste e debug (devem ser protegidas em produção)
app.use('/test', testRoutes);
logInfo('✅ /test registrado');

// Autenticação - não requer autenticação prévia (é o ponto de entrada)
app.use('/auth', authRoutes);

// Rotas públicas para dispositivos IoT (não requerem autenticação JWT)
// Essas rotas são acessadas por ESP32 e outros dispositivos sem token
app.use('/api/gemini-tts', geminiTtsRoutes);
logInfo('✅ /api/gemini-tts/generate-speech registrado (requer autenticação)');
app.use('/api/ota', otaRoutes);
logInfo('✅ /api/ota registrado (upload, deploy, firmware) protegido');

// Rotas autenticadas - ordem específica antes da genérica
app.use('/api/chatbot', chatbotRoutes);
logInfo('✅ /api/chatbot registrado');
app.use('/api', deviceLocationRoutes);
logInfo('✅ /api/devices/:id/location e /weather registrados');
app.use('/api/alerts', alertsRoutes);
app.use('/api/device-status', deviceStatusRoutes);
app.use('/api/daily-stats', dailyStatsRoutes);
app.use('/api/alert-rules', alertRulesRoutes);
app.use('/api/price-config', priceConfigRoutes);
app.use('/api/monthly-estimate', monthlyEstimateRoutes);
app.use('/api/cost-analysis', costAnalysisRoutes);

// Rota de debug - apenas para administradores
app.use('/debug', debugRoutes);
logInfo('✅ /debug registrado (apenas admin)');

// Rotas genéricas por último (catch-all para /api)
app.use('/api', apiRoutes);
app.use('/export', exportRoutes);

// Middleware para rotas não encontradas (404)
// Deve vir antes do errorHandler mas após todas as rotas
app.use((req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

// Middleware de tratamento de erros global
// DEVE ser o último middleware - captura todos os erros não tratados
// Converte erros em respostas JSON padronizadas
app.use(errorHandler);

/**
 * Inicialização de serviços em background
 * 
 * Esses serviços rodam independentemente do servidor HTTP e são essenciais
 * para o funcionamento da plataforma IoT.
 */

// Cliente MQTT para receber dados dos dispositivos ESP32
// Conecta-se ao broker MQTT e subscreve aos tópicos dos sensores
if ((process.env.NODE_ENV || '').toLowerCase() !== 'test') {
  startMqttClient();
}

// Sistema de monitoramento de alarmes com notificações por email
// Verifica condições de alarme periodicamente e envia alertas
if ((process.env.NODE_ENV || '').toLowerCase() !== 'test') {
  console.log('\n' + '='.repeat(80));
  console.log('📧 Iniciando sistema de notificação por email...');
  console.log('='.repeat(80));
  testEmailConfiguration().then((isValid) => {
    if (isValid) {
      console.log('✅ Configuração de email válida');
      console.log(`📬 Emails serão enviados para: ${process.env.TEST_EMAIL}`);
      console.log('🔍 Iniciando monitoramento de alarmes...');
      startAlarmMonitoring(30);
      console.log('✅ Sistema de notificação ativo!');
    } else {
      console.log('⚠️ Email não configurado - alarmes NÃO serão enviados por email');
      console.log('💡 Configure EMAIL_USER e EMAIL_PASSWORD no .env');
    }
    console.log('='.repeat(80) + '\n');
  });
}

// Iniciar servidor somente fora de ambiente de teste
if ((process.env.NODE_ENV || '').toLowerCase() !== 'test') {
  app.listen(PORT, () => {
    logInfo(`🚀 Servidor rodando na porta ${PORT}`);
    logInfo(`🌍 Ambiente: ${process.env.NODE_ENV || 'development'}`);
    logInfo(`📝 Logs sendo salvos em: logs/`);
    logInfo(`🛡️ Rate limiting ativo`);
    logInfo(`🧹 Sanitização de inputs ativa`);
  });
}

export default app;
export async function __startBackground(force: boolean = false) {
  const isTest = (process.env.NODE_ENV || '').toLowerCase() === 'test'
  if (force || !isTest) {
    startMqttClient()
    await testEmailConfiguration().then((isValid) => {
      if (isValid) {
        startAlarmMonitoring(30)
      }
    })
    if (force || !isTest) {
      app.listen(PORT, () => {
        logInfo(`🚀 Servidor rodando na porta ${PORT}`)
      })
    }
  }
}
