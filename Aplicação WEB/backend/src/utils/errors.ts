/**
 * Classes de Erro Customizadas
 * Melhora o tratamento de erros assíncronos com tipos específicos
 */

/**
 * Erro base para erros da aplicação
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.name = this.constructor.name;

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Erro de autenticação (401)
 */
export class AuthenticationError extends AppError {
  constructor(message: string = 'Não autenticado') {
    super(message, 401);
  }
}

/**
 * Erro de autorização (403)
 */
export class AuthorizationError extends AppError {
  constructor(message: string = 'Permissão negada') {
    super(message, 403);
  }
}

/**
 * Erro de validação (400)
 */
export class ValidationError extends AppError {
  public readonly details?: any;

  constructor(message: string, details?: any) {
    super(message, 400);
    this.details = details;
  }
}

/**
 * Erro de recurso não encontrado (404)
 */
export class NotFoundError extends AppError {
  constructor(resource: string = 'Recurso') {
    super(`${resource} não encontrado`, 404);
  }
}

/**
 * Erro de conflito (409)
 */
export class ConflictError extends AppError {
  constructor(message: string = 'Conflito de recursos') {
    super(message, 409);
  }
}

/**
 * Erro de limite de requisições (429)
 */
export class RateLimitError extends AppError {
  public readonly retryAfter?: string;

  constructor(message: string = 'Limite de requisições atingido', retryAfter?: string) {
    super(message, 429);
    this.retryAfter = retryAfter;
  }
}

/**
 * Wrapper para tratamento de erros assíncronos
 */
export function asyncHandler(fn: Function) {
  return (req: any, res: any, next: any) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Middleware de tratamento de erros global
 */
export function errorHandler(err: any, req: any, res: any, next: any) {
  // Se já foi enviada uma resposta, passar para o próximo handler
  if (res.headersSent) {
    return next(err);
  }

  // Se for um erro da aplicação, usar statusCode
  if (err instanceof AppError) {
    const response: any = {
      error: err.message,
    };

    // Adicionar details apenas se for ValidationError
    if (err instanceof ValidationError && err.details) {
      response.details = err.details;
    }

    // Adicionar retryAfter apenas se for RateLimitError
    if (err instanceof RateLimitError && err.retryAfter) {
      response.retryAfter = err.retryAfter;
    }

    return res.status(err.statusCode).json(response);
  }

  // Erros de validação do Zod
  if (err.name === 'ZodError' && 'issues' in err) {
    return res.status(400).json({
      error: 'Dados inválidos',
      details: (err as any).issues,
    });
  }

  // Erro genérico (não expor detalhes em produção)
  console.error('Erro não tratado:', err);
  return res.status(500).json({
    error: process.env.NODE_ENV === 'production' 
      ? 'Erro interno do servidor' 
      : err.message,
  });
}

