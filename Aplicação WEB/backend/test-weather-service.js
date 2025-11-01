/**
 * Testar serviço de clima diretamente
 */

require('dotenv').config();
const { getCoordinatesFromCEP, getCurrentWeather, getWeatherForecast, updateDeviceLocationFromCEP } = require('./dist/services/weatherService');

async function test() {
  try {
    console.log('🌤️ TESTE DO SERVIÇO DE CLIMA\n');
    
    // 1. Buscar coordenadas por CEP
    console.log('📍 Teste 1: Buscar coordenadas por CEP (01310-100 - Av. Paulista, SP)');
    const coords = await getCoordinatesFromCEP('01310-100');
    if (coords) {
      console.log('✅ Coordenadas encontradas:');
      console.log(`   Cidade: ${coords.city}`);
      console.log(`   Estado: ${coords.state}`);
      console.log(`   Latitude: ${coords.lat}`);
      console.log(`   Longitude: ${coords.lon}`);
    } else {
      console.log('❌ Não foi possível obter coordenadas');
    }
    console.log('');
    
    if (!coords) return;
    
    // 2. Buscar clima atual
    console.log('🌡️ Teste 2: Buscar clima atual');
    const weather = await getCurrentWeather(coords.lat, coords.lon);
    if (weather) {
      console.log('✅ Clima obtido:');
      console.log(`   Temperatura: ${weather.temperature}°C`);
      console.log(`   Sensação: ${weather.feelsLike}°C`);
      console.log(`   Umidade: ${weather.humidity}%`);
      console.log(`   Vento: ${weather.windSpeed} m/s`);
      console.log(`   Descrição: ${weather.description}`);
    } else {
      console.log('❌ Não foi possível obter clima');
    }
    console.log('');
    
    // 3. Buscar previsão
    console.log('📅 Teste 3: Buscar previsão (7 dias)');
    const forecast = await getWeatherForecast(coords.lat, coords.lon);
    if (forecast.length > 0) {
      console.log(`✅ Previsão obtida (${forecast.length} dias):`);
      forecast.slice(0, 3).forEach((day, i) => {
        const date = day.date.toLocaleDateString('pt-BR');
        console.log(`   ${i + 1}. ${date}: ${day.tempMin}°C - ${day.tempMax}°C | ${day.description}`);
      });
    } else {
      console.log('❌ Não foi possível obter previsão');
    }
    console.log('');
    
    // 4. Atualizar dispositivo
    console.log('💾 Teste 4: Atualizar localização do dispositivo 1');
    const success = await updateDeviceLocationFromCEP(1, '01310-100');
    if (success) {
      console.log('✅ Localização atualizada no banco de dados');
    } else {
      console.log('❌ Falha ao atualizar localização');
    }
    console.log('');
    
    console.log('🎉 TESTES CONCLUÍDOS!');
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
    console.error(error.stack);
  }
  
  process.exit(0);
}

test();
