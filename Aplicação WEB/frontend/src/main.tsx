/**
 * Ponto de entrada da aplicação React
 * 
 * Este arquivo inicializa a aplicação React usando a API moderna createRoot,
 * que substitui o ReactDOM.render() legado. O createRoot permite recursos
 * como streaming SSR e melhor gerenciamento de erros.
 */

import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// O operador ! garante que o elemento existe (TypeScript)
// Em produção, isso deve ser validado ou o HTML deve garantir a existência
createRoot(document.getElementById("root")!).render(<App />);
