import { Router, Request, Response } from 'express';

const router = Router();

/**
 * GET /api/test/hello
 * Rota de teste simples
 */
router.get('/hello', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Rota de teste funcionando!',
    timestamp: new Date().toISOString(),
  });
});

/**
 * GET /api/test/chatbot-check
 * Verifica se o módulo do chatbot pode ser carregado
 */
router.get('/chatbot-check', async (req: Request, res: Response) => {
  try {
    // Tentar importar o módulo do chatbot
    const chatbotService = await import('../services/chatbotService');
    
    res.json({
      success: true,
      message: 'Módulo do chatbot carregado com sucesso!',
      functions: Object.keys(chatbotService),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
      stack: error.stack,
    });
  }
});

export default router;
