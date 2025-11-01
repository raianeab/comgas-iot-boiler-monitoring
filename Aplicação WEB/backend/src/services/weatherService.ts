import axios from 'axios';
import pool from '../config/supabaseClient';

// API Open-Meteo (100% gratuita, sem limite, sem API key!)
const OPEN_METEO_BASE_URL = 'https://api.open-meteo.com/v1';

// API ViaCEP (gratuita, sem limite)
const VIACEP_BASE_URL = 'https://viacep.com.br/ws';

// API Nominatim (OpenStreetMap - gratuita)
const NOMINATIM_BASE_URL = 'https://nominatim.openstreetmap.org';

export interface WeatherData {
  temperature: number;
  feelsLike: number;
  humidity: number;
  pressure: number;
  description: string;
  windSpeed: number;
  cloudiness: number;
  city: string;
  state?: string;
  timestamp: Date;
}

export interface WeatherForecast {
  date: Date;
  tempMin: number;
  tempMax: number;
  description: string;
  humidity: number;
  precipitation: number;
}

/**
 * Busca coordenadas (lat/lon) a partir do CEP
 */
export async function getCoordinatesFromCEP(cep: string): Promise<{ lat: number; lon: number; city: string; state: string } | null> {
  try {
    // Remover formatação do CEP
    const cleanCEP = cep.replace(/\D/g, '');
    
    // Buscar dados do CEP via ViaCEP
    const viaCepResponse = await axios.get(`${VIACEP_BASE_URL}/${cleanCEP}/json/`);
    
    if (viaCepResponse.data.erro) {
      console.log('❌ CEP não encontrado');
      return null;
    }
    
    const { localidade: city, uf: state } = viaCepResponse.data;
    
    // Buscar coordenadas via Nominatim (OpenStreetMap)
    const geoResponse = await axios.get(
      `${NOMINATIM_BASE_URL}/search?city=${encodeURIComponent(city)}&state=${state}&country=Brazil&format=json&limit=1`,
      {
        headers: {
          'User-Agent': 'ThermoFlow-IoT-App/1.0' // Nominatim requer User-Agent
        }
      }
    );
    
    if (geoResponse.data.length === 0) {
      console.log('❌ Coordenadas não encontradas');
      return null;
    }
    
    const { lat, lon } = geoResponse.data[0];
    
    console.log(`✅ Coordenadas encontradas: ${city}/${state} (${lat}, ${lon})`);
    
    return { 
      lat: parseFloat(lat), 
      lon: parseFloat(lon), 
      city, 
      state 
    };
  } catch (error: any) {
    console.error('❌ Erro ao buscar coordenadas:', error.message);
    return null;
  }
}

/**
 * Busca clima atual baseado em coordenadas usando Open-Meteo
 */
export async function getCurrentWeather(lat: number, lon: number): Promise<WeatherData | null> {
  try {
    const response = await axios.get(
      `${OPEN_METEO_BASE_URL}/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m&timezone=America/Sao_Paulo`
    );
    
    const current = response.data.current;
    
    // Mapear weather_code para descrição em português
    const weatherDescriptions: { [key: number]: string } = {
      0: 'céu limpo',
      1: 'principalmente limpo',
      2: 'parcialmente nublado',
      3: 'nublado',
      45: 'neblina',
      48: 'neblina com geada',
      51: 'garoa leve',
      53: 'garoa moderada',
      55: 'garoa intensa',
      61: 'chuva leve',
      63: 'chuva moderada',
      65: 'chuva forte',
      71: 'neve leve',
      73: 'neve moderada',
      75: 'neve forte',
      77: 'granizo',
      80: 'pancadas de chuva leves',
      81: 'pancadas de chuva moderadas',
      82: 'pancadas de chuva fortes',
      85: 'pancadas de neve leves',
      86: 'pancadas de neve fortes',
      95: 'tempestade',
      96: 'tempestade com granizo leve',
      99: 'tempestade com granizo forte',
    };
    
    return {
      temperature: Math.round(current.temperature_2m * 10) / 10,
      feelsLike: Math.round(current.apparent_temperature * 10) / 10,
      humidity: current.relative_humidity_2m,
      pressure: Math.round(current.pressure_msl),
      description: weatherDescriptions[current.weather_code] || 'desconhecido',
      windSpeed: Math.round(current.wind_speed_10m * 10) / 10,
      cloudiness: current.cloud_cover,
      city: '', // Será preenchido depois
      timestamp: new Date(),
    };
  } catch (error: any) {
    console.error('❌ Erro ao buscar clima atual:', error.message);
    return null;
  }
}

/**
 * Busca previsão do tempo para os próximos 7 dias usando Open-Meteo
 */
export async function getWeatherForecast(lat: number, lon: number): Promise<WeatherForecast[]> {
  try {
    const response = await axios.get(
      `${OPEN_METEO_BASE_URL}/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weather_code,relative_humidity_2m_mean&timezone=America/Sao_Paulo&forecast_days=7`
    );
    
    const daily = response.data.daily;
    const forecasts: WeatherForecast[] = [];
    
    // Mapear weather_code para descrição
    const weatherDescriptions: { [key: number]: string } = {
      0: 'céu limpo',
      1: 'principalmente limpo',
      2: 'parcialmente nublado',
      3: 'nublado',
      45: 'neblina',
      48: 'neblina com geada',
      51: 'garoa leve',
      53: 'garoa moderada',
      55: 'garoa intensa',
      61: 'chuva leve',
      63: 'chuva moderada',
      65: 'chuva forte',
      71: 'neve leve',
      73: 'neve moderada',
      75: 'neve forte',
      80: 'pancadas de chuva',
      95: 'tempestade',
    };
    
    for (let i = 0; i < daily.time.length; i++) {
      forecasts.push({
        date: new Date(daily.time[i]),
        tempMin: Math.round(daily.temperature_2m_min[i] * 10) / 10,
        tempMax: Math.round(daily.temperature_2m_max[i] * 10) / 10,
        description: weatherDescriptions[daily.weather_code[i]] || 'desconhecido',
        humidity: Math.round(daily.relative_humidity_2m_mean[i]),
        precipitation: Math.round(daily.precipitation_probability_max[i]),
      });
    }
    
    return forecasts;
  } catch (error: any) {
    console.error('❌ Erro ao buscar previsão:', error.message);
    return [];
  }
}

/**
 * Busca clima para um dispositivo específico
 */
export async function getDeviceWeather(deviceId: number): Promise<{ current: WeatherData | null; forecast: WeatherForecast[] }> {
  try {
    // Buscar coordenadas do dispositivo
    const result = await pool.query(
      'SELECT latitude, longitude, city, state FROM devices WHERE id = $1',
      [deviceId]
    );
    
    if (result.rows.length === 0) {
      console.log('❌ Dispositivo não encontrado');
      return { current: null, forecast: [] };
    }
    
    const { latitude, longitude } = result.rows[0];
    
    if (!latitude || !longitude) {
      console.log('⚠️ Dispositivo sem coordenadas configuradas');
      return { current: null, forecast: [] };
    }
    
    // Buscar clima atual e previsão
    const [current, forecast] = await Promise.all([
      getCurrentWeather(latitude, longitude),
      getWeatherForecast(latitude, longitude),
    ]);
    
    return { current, forecast };
  } catch (error: any) {
    console.error('❌ Erro ao buscar clima do dispositivo:', error.message);
    return { current: null, forecast: [] };
  }
}

/**
 * Atualiza coordenadas do dispositivo baseado no CEP
 */
export async function updateDeviceLocationFromCEP(deviceId: number, cep: string): Promise<boolean> {
  try {
    const coords = await getCoordinatesFromCEP(cep);
    
    if (!coords) {
      return false;
    }
    
    await pool.query(
      'UPDATE devices SET cep = $1, latitude = $2, longitude = $3, city = $4, state = $5 WHERE id = $6',
      [cep, coords.lat, coords.lon, coords.city, coords.state, deviceId]
    );
    
    console.log(`✅ Localização atualizada para dispositivo ${deviceId}`);
    return true;
  } catch (error: any) {
    console.error('❌ Erro ao atualizar localização:', error.message);
    return false;
  }
}

/**
 * Formata dados de clima para o chatbot
 */
export function formatWeatherForChatbot(current: WeatherData | null, forecast: WeatherForecast[]): string {
  if (!current) {
    return '⚠️ Dados de clima não disponíveis. Configure o CEP do dispositivo.';
  }
  
  let text = `🌤️ **CLIMA ATUAL** (${current.city})\n`;
  text += `🌡️ Temperatura: ${current.temperature}°C (sensação: ${current.feelsLike}°C)\n`;
  text += `💧 Umidade: ${current.humidity}%\n`;
  text += `🌬️ Vento: ${current.windSpeed} m/s\n`;
  text += `☁️ Nebulosidade: ${current.cloudiness}%\n`;
  text += `📝 Condição: ${current.description}\n\n`;
  
  if (forecast.length > 0) {
    text += `📅 **PREVISÃO (próximos ${forecast.length} dias)**\n`;
    forecast.forEach((day, i) => {
      const date = day.date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
      text += `${i + 1}. ${date}: ${day.tempMin}°C - ${day.tempMax}°C | ${day.description} | 💧${day.humidity}% | 🌧️${day.precipitation}%\n`;
    });
  }
  
  return text;
}
