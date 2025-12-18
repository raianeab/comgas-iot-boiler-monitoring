import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { requireAdminOrEngineer } from '../middleware/accessControlMiddleware';
import { validateOrigin } from '../config/corsConfig';
import { createResourceLimiter, exportLimiter } from '../middleware/rateLimitMiddleware';
import { validateCsrfToken } from '../middleware/csrfMiddleware';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import mqtt from 'mqtt';

const router = Router();

// ============================================
// CONFIGURAÇÃO DO MULTER (UPLOAD)
// ============================================

const storage = multer.diskStorage({
  destination: (_req: Request, _file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
    const uploadDir = path.join(__dirname, '../../uploads/firmware');
    
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: (_req: Request, _file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
    const timestamp = Date.now();
    cb(null, `firmware-${timestamp}.bin`);
  }
});

const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  if (file.originalname.endsWith('.bin')) {
    cb(null, true);
  } else {
    cb(new Error('Apenas arquivos .bin são permitidos!'));
  }
};

const upload = multer({ 
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  }
});

// ============================================
// CLIENTE MQTT
// ============================================

const MQTT_BROKER = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';
console.log(`[OTA] Conectando ao broker MQTT: ${MQTT_BROKER}`);

const mqttClient = mqtt.connect(MQTT_BROKER);

mqttClient.on('connect', () => {
  console.log('✅ [OTA] Conectado ao broker MQTT');
});

mqttClient.on('error', (error) => {
  console.error('❌ [OTA] Erro MQTT:', error);
});

// ============================================
// ROTAS - APENAS LOCAL
// ============================================

/**
 * POST /api/ota/upload
 * Faz upload do firmware para servidor local
 */
router.post('/upload', authenticateToken, requireAdminOrEngineer, validateOrigin, createResourceLimiter, validateCsrfToken, upload.single('firmware'), (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Nenhum arquivo enviado' });
    }

    const filename = req.file.filename;
    const fileSize = req.file.size;
    
    // Obter IP real do servidor
    const host = req.get('host') || 'localhost:3000';
    let serverHost = host;
    
    if (host.includes('localhost') || host.includes('127.0.0.1')) {
      const os = require('node:os');
      const networkInterfaces = os.networkInterfaces();
      
      for (const interfaceName in networkInterfaces) {
        const interfaces = networkInterfaces[interfaceName];
        if (interfaces) {
          for (const iface of interfaces) {
            if (iface.family === 'IPv4' && !iface.internal) {
              serverHost = `${iface.address}:${process.env.PORT || 3000}`;
              break;
            }
          }
        }
      }
    }
    
    const firmwareUrl = `${req.protocol}://${serverHost}/api/ota/firmware/${filename}`;

    console.log('\n========================================');
    console.log('📦 [OTA] FIRMWARE RECEBIDO');
    console.log('========================================');
    console.log(`Arquivo: ${filename}`);
    console.log(`Tamanho: ${(fileSize / 1024).toFixed(2)} KB`);
    console.log(`URL: ${firmwareUrl}`);
    console.log('========================================\n');

    res.json({
      success: true,
      filename,
      fileSize,
      firmwareUrl,
      message: 'Firmware enviado com sucesso!'
    });
  } catch (error: any) {
    console.error('❌ [OTA] Erro no upload:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/ota/firmware/:filename
 * Serve o arquivo de firmware
 */
router.get('/firmware/:filename', (req: Request, res: Response) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(__dirname, '../../uploads/firmware', filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Firmware não encontrado' });
    }

    console.log(`📥 [OTA] Servindo firmware: ${filename}`);

    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.sendFile(filePath);
  } catch (error: any) {
    console.error('❌ [OTA] Erro ao servir firmware:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/ota/deploy
 * Envia comando OTA para o dispositivo via MQTT
 */
router.post('/deploy', authenticateToken, requireAdminOrEngineer, validateOrigin, createResourceLimiter, validateCsrfToken, (req: Request, res: Response) => {
  try {
    const { deviceUuid, firmwareUrl, version } = req.body;

    if (!deviceUuid || !firmwareUrl) {
      return res.status(400).json({ 
        error: 'deviceUuid e firmwareUrl são obrigatórios' 
      });
    }

    const topic = `comgas/prototype/${deviceUuid}/ota`;
    const payload = {
      action: 'start',
      firmware_url: firmwareUrl,
      version: version || 'unknown',
      timestamp: new Date().toISOString()
    };

    console.log('\n========================================');
    console.log('🚀 [OTA] ENVIANDO COMANDO DE ATUALIZAÇÃO');
    console.log('========================================');
    console.log(`Dispositivo: ${deviceUuid}`);
    console.log(`Versão: ${version || 'unknown'}`);
    console.log(`URL: ${firmwareUrl}`);
    console.log(`Tópico: ${topic}`);
    console.log('========================================\n');

    if (!mqttClient.connected) {
      console.error('❌ [OTA] Cliente MQTT não está conectado!');
      return res.status(503).json({ 
        error: 'Broker MQTT não está conectado'
      });
    }

    mqttClient.publish(topic, JSON.stringify(payload), { qos: 1 }, (error) => {
      if (error) {
        console.error('❌ [OTA] Erro ao publicar:', error);
        return res.status(500).json({ error: 'Erro ao enviar comando OTA' });
      }

      console.log('✅ [OTA] Comando enviado com sucesso!\n');
      
      res.json({
        success: true,
        message: 'Comando OTA enviado ao dispositivo',
        deviceUuid,
        firmwareUrl,
        version,
        topic
      });
    });
  } catch (error: any) {
    console.error('❌ [OTA] Erro no deploy:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/ota/list
 * Lista todos os firmwares disponíveis
 */
router.get('/list', authenticateToken, requireAdminOrEngineer, validateOrigin, (req: Request, res: Response) => {
  try {
    const uploadDir = path.join(__dirname, '../../uploads/firmware');

    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
      return res.json({ firmwares: [] });
    }

    const files = fs.readdirSync(uploadDir);
    const host = req.get('host') || 'localhost:3000';
    let serverHost = host;
    
    if (host.includes('localhost') || host.includes('127.0.0.1')) {
      const os = require('node:os');
      const networkInterfaces = os.networkInterfaces();
      
      for (const interfaceName in networkInterfaces) {
        const interfaces = networkInterfaces[interfaceName];
        if (interfaces) {
          for (const iface of interfaces) {
            if (iface.family === 'IPv4' && !iface.internal) {
              serverHost = `${iface.address}:${process.env.PORT || 3000}`;
              break;
            }
          }
        }
      }
    }
    
    const firmwares = files
      .filter(file => file.endsWith('.bin'))
      .map(file => {
        const filePath = path.join(uploadDir, file);
        const stats = fs.statSync(filePath);
        
        return {
          filename: file,
          size: stats.size,
          uploadDate: stats.mtime,
          url: `${req.protocol}://${serverHost}/api/ota/firmware/${file}`
        };
      })
      .sort((a, b) => b.uploadDate.getTime() - a.uploadDate.getTime());

    res.json({ firmwares });
  } catch (error: any) {
    console.error('❌ [OTA] Erro ao listar firmwares:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * DELETE /api/ota/firmware/:filename
 * Remove um firmware
 */
router.delete('/firmware/:filename', authenticateToken, requireAdminOrEngineer, validateOrigin, exportLimiter, validateCsrfToken, (req: Request, res: Response) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(__dirname, '../../uploads/firmware', filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Firmware não encontrado' });
    }

    fs.unlinkSync(filePath);
    console.log(`🗑️  [OTA] Firmware removido: ${filename}`);

    res.json({ 
      success: true, 
      message: 'Firmware removido com sucesso' 
    });
  } catch (error: any) {
    console.error('❌ [OTA] Erro ao remover firmware:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/ota/status
 * Verifica status do sistema OTA
 */
router.get('/status', (req: Request, res: Response) => {
  res.json({
    mqtt: {
      connected: mqttClient.connected,
      broker: MQTT_BROKER
    },
    mode: 'local',
    message: 'Sistema OTA Local ativo'
  });
});

export default router;
