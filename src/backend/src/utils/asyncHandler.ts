/**
 * Wrapper para Captura de Erros Assíncronos
 * 
 * Este utilitário elimina a necessidade de try-catch em cada controller.
 * Qualquer erro lançado (ou rejeitado) em uma função assíncrona é automaticamente
 * capturado e passado para o middleware de tratamento de erros do Express.
 * 
 * Benefícios:
 * - Código mais limpo: sem try-catch repetitivo
 * - Tratamento centralizado de erros
 * - Stack traces preservados
 * 
 * @example
 * // Sem asyncHandler (verboso)
 * export const myController = async (req, res, next) => {
 *   try {
 *     const data = await someAsyncOperation();
 *     res.json(data);
 *   } catch (error) {
 *     next(error);
 *   }
 * };
 * 
 * // Com asyncHandler (limpo)
 * export const myController = asyncHandler(async (req, res) => {
 *   const data = await someAsyncOperation();
 *   res.json(data);
 *   // Erros são automaticamente capturados e passados para errorHandler
 * });
 */

import { Request, Response, NextFunction } from 'express';

type AsyncFunction = (req: Request, res: Response, next: NextFunction) => Promise<any>;

/**
 * Wrapper que captura erros assíncronos e passa para o middleware de erro
 * 
 * Converte uma função assíncrona em um middleware do Express que trata
 * erros automaticamente. Se a Promise for rejeitada, o erro é passado
 * para o próximo middleware (geralmente o errorHandler).
 * 
 * @param fn - Função assíncrona do controller
 * @returns Middleware do Express que trata erros automaticamente
 */
export function asyncHandler(fn: AsyncFunction) {
  return (req: Request, res: Response, next: NextFunction) => {
    // Promise.resolve garante que tanto Promises quanto valores síncronos funcionem
    // .catch(next) passa qualquer erro para o middleware de erro do Express
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
