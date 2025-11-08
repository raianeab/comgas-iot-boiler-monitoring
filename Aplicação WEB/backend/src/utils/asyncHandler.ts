/**
 * Wrapper para capturar erros assíncronos em controllers
 * Elimina a necessidade de try-catch em cada função
 */

import { Request, Response, NextFunction } from 'express';

type AsyncFunction = (req: Request, res: Response, next: NextFunction) => Promise<any>;

/**
 * Wrapper que captura erros assíncronos e passa para o middleware de erro
 * 
 * @example
 * export const myController = asyncHandler(async (req, res) => {
 *   const data = await someAsyncOperation();
 *   res.json(data);
 * });
 */
export function asyncHandler(fn: AsyncFunction) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
