// Dados mock para a aplicação

export interface Reading {
  timestamp: string;
  kwh: number;
  m3: number;
  tempIda: number;
  tempRetorno: number;
  vazao: number;
}

export interface Alert {
  id: string;
  timestamp: string;
  type: "warning" | "error";
  message: string;
  status: "new" | "seen";
}

// Gera dados das últimas 24 horas
export function generateLast24HoursData(): Reading[] {
  const data: Reading[] = [];
  const now = new Date();
  
  for (let i = 23; i >= 0; i--) {
    const timestamp = new Date(now.getTime() - i * 60 * 60 * 1000);
    const hour = timestamp.getHours();
    
    // Simulação: consumo maior durante o dia, menor à noite
    const baseConsumption = hour >= 6 && hour <= 22 ? 1.5 : 0.5;
    const randomFactor = 0.5 + secureRand();
    
    data.push({
      timestamp: timestamp.toISOString(),
      kwh: baseConsumption * randomFactor,
      m3: (baseConsumption * randomFactor) / 10, // Aproximadamente 10 kWh por m³
      tempIda: 70 + secureRand() * 10,
      tempRetorno: 50 + secureRand() * 10,
      vazao: 15 + secureRand() * 5,
    });
  }
  
  return data;
}

// Gera dados para os últimos N dias
export function generateDailyData(days: number): Reading[] {
  const data: Reading[] = [];
  const now = new Date();
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    date.setHours(12, 0, 0, 0);
    
    const dayOfWeek = date.getDay();
    // Consumo maior durante a semana, menor no fim de semana
    const baseConsumption = dayOfWeek >= 1 && dayOfWeek <= 5 ? 25 : 15;
    const randomFactor = 0.8 + secureRand() * 0.4;
    
    data.push({
      timestamp: date.toISOString(),
      kwh: baseConsumption * randomFactor,
      m3: (baseConsumption * randomFactor) / 10,
      tempIda: 72 + secureRand() * 8,
      tempRetorno: 52 + secureRand() * 8,
      vazao: 16 + secureRand() * 4,
    });
  }
  
  return data;
}

// Alertas mock
export const mockAlerts: Alert[] = [
  {
    id: "1",
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    type: "warning",
    message: "Baixo Delta T detectado (15°C). Verificar circulação.",
    status: "new",
  },
  {
    id: "2",
    timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    type: "warning",
    message: "Consumo 20% acima da média para este horário.",
    status: "seen",
  },
  {
    id: "3",
    timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    type: "error",
    message: "Dispositivo offline por 10 minutos. Reconectado automaticamente.",
    status: "seen",
  },
  {
    id: "4",
    timestamp: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
    type: "warning",
    message: "Temperatura de ida acima de 85°C detectada.",
    status: "seen",
  },
  {
    id: "5",
    timestamp: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(),
    type: "warning",
    message: "Vazão abaixo de 12 L/min por período prolongado.",
    status: "seen",
  },
];

// Status atual do dispositivo
export const deviceStatus = {
  status: "normal" as "normal" | "warning" | "error",
  lastUpdate: new Date().toISOString(),
  todayKwh: 18.5,
  todayM3: 1.85,
};

// Informações do dispositivo
export const deviceInfo = {
  id: "COMGAS-BV-001",
  macAddress: "A4:CF:12:8E:9D:4B",
  firmwareVersion: "v2.3.1",
  online: true,
  lastSeen: new Date().toISOString(),
};

// Parâmetros configuráveis
export const deviceParameters = {
  efficiency: 92,
  gasPower: 10.2,
  readingInterval: 30,
  sendingInterval: 300,
};
function secureRand(): number {
  try {
    const arr = new Uint32Array(1);
    (typeof crypto !== 'undefined' ? crypto : (globalThis as any).crypto).getRandomValues(arr);
    return arr[0] / 0xffffffff;
  } catch {
    return 0.5;
  }
}
