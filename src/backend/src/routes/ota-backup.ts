import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import mqtt from 'mqtt';
import { Octokit } from '@octokit/rest';
import axios from 'axios';

const router = Router();

// Configurar armazenamento do multer
const storage = multer.diskStorage({
  destination: (_req: Request, _file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
    const uploadDir = path.join(__dirname, '../../uploads/firmware');
    
    // Criar diretório se não existir
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: (_req: Request, _file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
    // Nome do arquivo: firmware-{timestamp}.bin
    const timestamp = Date.now();
    cb(null, `firmware-${timestamp}.bin`);
  }
});

// Filtro para aceitar apenas arquivos .bin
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
    fileSize: 5 * 1024 * 1024 // Limite de 5MB
  }
});

// Cliente MQTT
const MQTT_BROKER = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883';
console.log(`[OTA] Conectando ao broker MQTT: ${MQTT_BROKER}`);

const mqttClient = mqtt.connect(MQTT_BROKER);

mqttClient.on('connect', () => {
  console.log('✅ [OTA] Conectado ao broker MQTT');
  console.log(`   Broker: ${MQTT_BROKER}`);
});

mqttClient.on('error', (error) => {
  console.error('❌ [OTA] Erro MQTT:', error);
});

mqttClient.on('offline', () => {
  console.warn('⚠️  [OTA] Cliente MQTT offline');
});

mqttClient.on('reconnect', () => {
  console.log('🔄 [OTA] Reconectando ao broker MQTT...');
});

// ============================================
// ROTAS
// ============================================

/**
 * POST /api/ota/upload
 * Faz upload do firmware e retorna a URL
 */
/**
 * POST /api/ota/upload-to-github
 * Faz upload do firmware para GitHub Releases
 */
router.post('/upload-to-github', upload.single('firmware'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Nenhum arquivo enviado' });
    }

    const { version } = req.body;
    
    if (!version) {
      return res.status(400).json({ 
        error: 'Versão é obrigatória',
        example: { version: '2.0.0' }
      });
    }

    // Verificar se GitHub está configurado
    const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
    const GITHUB_OWNER = process.env.GITHUB_OWNER;
    const GITHUB_REPO = process.env.GITHUB_REPO;
    
    if (!GITHUB_TOKEN || !GITHUB_OWNER || !GITHUB_REPO) {
      return res.status(500).json({
        error: 'GitHub não configurado',
        message: 'Configure GITHUB_TOKEN, GITHUB_OWNER e GITHUB_REPO no arquivo .env',
        required: {
          GITHUB_TOKEN: 'Personal Access Token do GitHub',
          GITHUB_OWNER: 'Seu usuário do GitHub',
          GITHUB_REPO: 'Nome do repositório (ex: esp32-firmwares)'
        }
      });
    }

    console.log('\n========================================');
    console.log('📦 [OTA] UPLOAD PARA GITHUB RELEASES');
    console.log('========================================');
    console.log(`Repositório: ${GITHUB_OWNER}/${GITHUB_REPO}`);
    console.log(`Versão: v${version}`);
    console.log(`Arquivo: ${req.file.originalname}`);
    console.log('----------------------------------------');
    
    // Inicializar Octokit
    const octokit = new Octokit({ auth: GITHUB_TOKEN });
    
    const tag = `v${version}`;
    const filename = req.file.originalname;
    
    // 1. Verificar se release já existe
    let release;
    try {
      const existingRelease = await octokit.repos.getReleaseByTag({
        owner: GITHUB_OWNER,
        repo: GITHUB_REPO,
        tag,
      });
      release = existingRelease.data;
      console.log(`✓ Release ${tag} já existe`);
    } catch (error: any) {
      if (error.status === 404) {
        // 2. Criar nova release
        console.log(`Criando nova release ${tag}...`);
        const newRelease = await octokit.repos.createRelease({
          owner: GITHUB_OWNER,
          repo: GITHUB_REPO,
          tag_name: tag,
          name: `Firmware ${tag}`,
          body: `Firmware ESP32 versão ${version}\n\nUpload automático via sistema OTA`,
          draft: false,
          prerelease: false,
        });
        release = newRelease.data;
        console.log(`✓ Release ${tag} criada`);
      } else {
        throw error;
      }
    }
    
    // 3. Fazer upload do asset
    console.log(`Fazendo upload de ${filename}...`);
    const fileBuffer = fs.readFileSync(req.file.path);
    
    const uploadResponse = await octokit.repos.uploadReleaseAsset({
      owner: GITHUB_OWNER,
      repo: GITHUB_REPO,
      release_id: release.id,
      name: filename,
      data: fileBuffer as any,
    });
    
    // 4. URL do firmware no GitHub
    const githubUrl = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/${tag}/${filename}`;
    
    console.log('========================================');
    console.log('✅ UPLOAD CONCLUÍDO!');
    console.log('========================================');
    console.log(`URL: ${githubUrl}`);
    console.log(`Asset ID: ${uploadResponse.data.id}`);
    console.log(`Tamanho: ${(uploadResponse.data.size / 1024).toFixed(2)} KB`);
    console.log('========================================\n');
    
    res.json({
      success: true,
      message: 'Firmware enviado para GitHub Releases',
      firmwareUrl: githubUrl,
      source: 'github',
      version,
      releaseUrl: release.html_url,
      assetId: uploadResponse.data.id,
      fileSize: uploadResponse.data.size
    });
    
  } catch (error: any) {
    console.error('❌ [OTA] Erro no upload:', error);
    res.status(500).json({ 
      error: error.message,
      details: error.response?.data || error.stack
    });
  }
});

/**
 * POST /api/ota/upload
 * Faz upload do firmware para servidor local
 */
router.post('/upload', upload.single('firmware'), (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Nenhum arquivo enviado' });
    }

    const filename = req.file.filename;
    const fileSize = req.file.size;
    
    // Obter IP real do servidor (não localhost)
    const host = req.get('host') || 'localhost:3000';
    
    // Se for localhost, tentar obter IP da rede
    let serverHost = host;
    if (host.includes('localhost') || host.includes('127.0.0.1')) {
      // Tentar obter IP da rede local
      const os = require('node:os');
      const networkInterfaces = os.networkInterfaces();
      
      // Procurar por interface de rede ativa (não loopback)
      for (const interfaceName in networkInterfaces) {
        const interfaces = networkInterfaces[interfaceName];
        if (interfaces) {
          for (const iface of interfaces) {
            // IPv4, não interno (loopback), e ativo
            if (iface.family === 'IPv4' && !iface.internal) {
              serverHost = `${iface.address}:${process.env.PORT || 3000}`;
              break;
            }
          }
        }
      }
    }
    
    // URL pública do firmware (acessível pelo ESP32)
    const firmwareUrl = `${req.protocol}://${serverHost}/api/ota/firmware/${filename}`;

    console.log('📦 [OTA] Firmware recebido:');
    console.log(`   Arquivo: ${filename}`);
    console.log(`   Tamanho: ${(fileSize / 1024).toFixed(2)} KB`);
    console.log(`   Host original: ${host}`);
    console.log(`   Host usado: ${serverHost}`);
    console.log(`   URL: ${firmwareUrl}`);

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
 * GET /api/ota/proxy-github/:owner/:repo/:tag/:filename
 * Proxy para baixar firmware do GitHub Releases
 * 
 * O ESP32 acessa via HTTP local, e o backend faz HTTPS para o GitHub
 * Isso resolve problemas de SSL/certificados no ESP32
 */
router.get('/proxy-github/:owner/:repo/:tag/:filename', async (req: Request, res: Response) => {
  try {
    const { owner, repo, tag, filename } = req.params;
    const githubUrl = `https://github.com/${owner}/${repo}/releases/download/${tag}/${filename}`;
    
    console.log('\n========================================');
    console.log('🔄 [OTA] PROXY GITHUB');
    console.log('========================================');
    console.log(`GitHub URL: ${githubUrl}`);
    console.log(`Cliente: ${req.ip}`);
    console.log('----------------------------------------');
    
    // Baixar do GitHub com streaming
    const response = await axios.get(githubUrl, {
      responseType: 'stream',
      timeout: 60000, // 60 segundos
      maxRedirects: 5
    });
    
    const contentLength = response.headers['content-length'];
    console.log(`Tamanho: ${(parseInt(contentLength) / 1024).toFixed(2)} KB`);
    console.log(`Content-Type: ${response.headers['content-type']}`);
    console.log('Iniciando streaming para ESP32...');
    
    // Configurar headers para o ESP32
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', contentLength);
    
    // Stream do GitHub para o ESP32
    let bytesTransferred = 0;
    response.data.on('data', (chunk: Buffer) => {
      bytesTransferred += chunk.length;
      const progress = ((bytesTransferred / parseInt(contentLength)) * 100).toFixed(1);
      process.stdout.write(`\r  Progresso: ${progress}%`);
    });
    
    response.data.on('end', () => {
      console.log('\n✅ Download completo!');
      console.log('========================================\n');
    });
    
    response.data.on('error', (error: Error) => {
      console.error('\n❌ Erro no streaming:', error);
      console.log('========================================\n');
    });
    
    // Pipe do GitHub para o ESP32
    response.data.pipe(res);
    
  } catch (error: any) {
    console.error('❌ [OTA] Erro no proxy:', error.message);
    
    if (error.response) {
      console.error(`   Status GitHub: ${error.response.status}`);
      console.error(`   Mensagem: ${error.response.statusText}`);
    }
    
    console.log('========================================\n');
    
    res.status(error.response?.status || 500).json({ 
      error: 'Erro ao baixar firmware do GitHub',
      details: error.message,
      githubStatus: error.response?.status
    });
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

    // Verificar se arquivo existe
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Firmware não encontrado' });
    }

    console.log(`📥 [OTA] Servindo firmware: ${filename}`);

    // Enviar arquivo
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.sendFile(filePath);
  } catch (error: any) {
    console.error('❌ [OTA] Erro ao servir firmware:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/ota/status
 * Verifica status do sistema OTA
 */
router.get('/status', (req: Request, res: Response) => {
  console.log('📊 [OTA] Status solicitado');
  
  res.json({
    mqtt: {
      connected: mqttClient.connected,
      broker: process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883'
    },
    github: {
      configured: !!(process.env.GITHUB_TOKEN && process.env.GITHUB_OWNER && process.env.GITHUB_REPO),
      owner: process.env.GITHUB_OWNER,
      repo: process.env.GITHUB_REPO
    }
  });
});

/**
 * POST /api/ota/deploy
 * Envia comando OTA para o dispositivo via MQTT
 */
router.post('/deploy', (req: Request, res: Response) => {
  // FORÇAR LOG NO CONSOLE
  process.stdout.write('\n========================================\n');
  process.stdout.write('🚀 [OTA] DEPLOY CHAMADO!\n');
  process.stdout.write('========================================\n');
  try {
    const { deviceUuid, firmwareUrl, version } = req.body;

    if (!deviceUuid || !firmwareUrl) {
      return res.status(400).json({ 
        error: 'deviceUuid e firmwareUrl são obrigatórios' 
      });
    }

    // Tópico MQTT do dispositivo
    const topic = `comgas/prototype/${deviceUuid}/ota`;

    // Payload do comando OTA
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
    console.log(`MQTT Conectado: ${mqttClient.connected ? 'SIM' : 'NÃO'}`);
    console.log('----------------------------------------');
    console.log('Payload:');
    console.log(JSON.stringify(payload, null, 2));
    console.log('========================================\n');

    // Verificar se MQTT está conectado
    if (!mqttClient.connected) {
      console.error('❌ [OTA] Cliente MQTT não está conectado!');
      return res.status(503).json({ 
        error: 'Broker MQTT não está conectado',
        details: 'Verifique se o Mosquitto está rodando'
      });
    }

    // Publicar comando via MQTT
    mqttClient.publish(topic, JSON.stringify(payload), { qos: 1 }, (error) => {
      if (error) {
        console.error('❌ [OTA] Erro ao publicar:', error);
        return res.status(500).json({ error: 'Erro ao enviar comando OTA' });
      }

      console.log('✅ [OTA] Comando MQTT publicado com sucesso!');
      console.log(`   Tópico: ${topic}`);
      console.log(`   Tamanho: ${JSON.stringify(payload).length} bytes\n`);
      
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
router.get('/list', (req: Request, res: Response) => {
  try {
    const uploadDir = path.join(__dirname, '../../uploads/firmware');

    // Criar diretório se não existir
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
      return res.json({ firmwares: [] });
    }

    // Listar arquivos
    const files = fs.readdirSync(uploadDir);
    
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
      .sort((a, b) => b.uploadDate.getTime() - a.uploadDate.getTime()); // Mais recente primeiro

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
router.delete('/firmware/:filename', (req: Request, res: Response) => {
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

export default router;
