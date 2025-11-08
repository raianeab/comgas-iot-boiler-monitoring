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
import testRoutes from './routes/testRoutes';
import geminiTtsRoutes from './routes/geminiTts';
import otaRoutes from './routes/ota';
import { startMqttClient } from './services/mqttService';
import { startAlarmMonitoring } from './services/alarmMonitor';
import { testEmailConfiguration } from './services/emailService';
import { errorHandler } from './utils/errors';
import { requestLogger } from './middleware/loggingMiddleware';
import { sanitizeInputs } from './middleware/sanitizationMiddleware';
import { generalLimiter } from './middleware/rateLimitMiddleware';
import { logInfo, logError } from './utils/logger';

// Carregar variáveis de ambiente
dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 3000;

// Middlewares globais (ordem importa!)
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 1. Logging de requisições (primeiro para capturar tudo)
app.use(requestLogger);

// 2. Sanitização de inputs (antes de qualquer processamento)
app.use(sanitizeInputs);

// 3. Rate limiting geral (protege contra abuso)
app.use('/api', generalLimiter);

// Health check
app.get('/', (req, res) => {
  res.status(200).json({ 
    status: 'ok',
    message: 'API IoT Backend está funcionando',
    timestamp: new Date().toISOString()
  });
});

// Teste direto no server
app.get('/direct-test', (req, res) => {
  res.json({ message: 'Rota direta funcionando!' });
});

// Rotas
logInfo('📍 Registrando rotas...');
app.use('/test', testRoutes);
logInfo('✅ /test registrado');
app.use('/auth', authRoutes);
// Rota Gemini TTS SEM autenticação
app.use('/api/gemini-tts', geminiTtsRoutes);
logInfo('✅ /api/gemini-tts/generate-speech registrado (SEM autenticação)');
// Rota OTA SEM autenticação
app.use('/api/ota', otaRoutes);
logInfo('✅ /api/ota registrado (upload, deploy, firmware)');
// Rotas específicas ANTES de /api genérico
app.use('/api/chatbot', chatbotRoutes);
logInfo('✅ /api/chatbot registrado');
app.use('/api', deviceLocationRoutes);
logInfo('✅ /api/devices/:id/location e /weather registrados');
app.use('/api/alerts', alertsRoutes);
app.use('/api/device-status', deviceStatusRoutes);
app.use('/api/daily-stats', dailyStatsRoutes);
app.use('/api/alert-rules', alertRulesRoutes);
// Rota genérica /api por último
app.use('/api', apiRoutes);
app.use('/export', exportRoutes);

// Tratamento de rotas não encontradas
app.use((req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

// Middleware de tratamento de erros global (deve ser o último)
app.use(errorHandler);

// Iniciar cliente MQTT
startMqttClient();

// Iniciar monitoramento de alarmes com envio de email
console.log('\n' + '='.repeat(80));
console.log('📧 Iniciando sistema de notificação por email...');
console.log('='.repeat(80));

testEmailConfiguration().then((isValid) => {
  if (isValid) {
    console.log('✅ Configuração de email válida');
    console.log(`📬 Emails serão enviados para: ${process.env.TEST_EMAIL}`);
    console.log('🔍 Iniciando monitoramento de alarmes...');
    startAlarmMonitoring(30); // Verificar a cada 30 segundos
    console.log('✅ Sistema de notificação ativo!');
  } else {
    console.log('⚠️ Email não configurado - alarmes NÃO serão enviados por email');
    console.log('💡 Configure EMAIL_USER e EMAIL_PASSWORD no .env');
  }
  console.log('='.repeat(80) + '\n');
});

// Iniciar servidor
app.listen(PORT, () => {
  logInfo(`🚀 Servidor rodando na porta ${PORT}`);
  logInfo(`🌍 Ambiente: ${process.env.NODE_ENV || 'development'}`);
  logInfo(`📝 Logs sendo salvos em: logs/`);
  logInfo(`🛡️ Rate limiting ativo`);
  logInfo(`🧹 Sanitização de inputs ativa`);
});

export default app;
