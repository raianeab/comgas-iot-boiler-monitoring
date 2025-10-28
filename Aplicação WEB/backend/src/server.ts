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
import { startMqttClient } from './services/mqttService';

// Carregar variáveis de ambiente
dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 3000;

// Middlewares globais
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/', (req, res) => {
  res.status(200).json({ 
    status: 'ok',
    message: 'API IoT Backend está funcionando',
    timestamp: new Date().toISOString()
  });
});

// Rotas
app.use('/auth', authRoutes);
app.use('/api', apiRoutes);
app.use('/export', exportRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/device-status', deviceStatusRoutes);
app.use('/api/daily-stats', dailyStatsRoutes);
app.use('/api/alert-rules', alertRulesRoutes);

// Tratamento de rotas não encontradas
app.use((req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

// Iniciar cliente MQTT
startMqttClient();

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
  console.log(`Ambiente: ${process.env.NODE_ENV || 'development'}`);
});

export default app;
