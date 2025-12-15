/**
 * Controller de Exportação de Dados
 * 
 * Permite exportar dados de telemetria em diferentes formatos e granularidades:
 * - CSV: Formato simples, compatível com Excel e outras ferramentas
 * - XLSX: Formato Excel com formatação e estilos
 * 
 * Granularidades suportadas:
 * - raw: Dados brutos (limitado a 10.000 registros)
 * - hourly: Agregação horária (somas e médias)
 * - daily: Agregação diária (somas e médias)
 * 
 * Métricas disponíveis:
 * - energy: Energia em kWh
 * - gas: Gás em m³
 * - temp_in: Temperatura de ida
 * - temp_out: Temperatura de retorno
 * - flow: Vazão em L/min
 */

import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../config/supabaseClient';
import ExcelJS from 'exceljs';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthenticationError, NotFoundError } from '../utils/errors';
import { getUserDeviceIdOrDefault } from '../utils/dbHelpers';

interface ExportRequest {
  startDate: string;
  endDate: string;
  granularity: 'hourly' | 'daily' | 'raw';
  metrics: string[];
  format: 'csv' | 'xlsx';
}

/**
 * Exporta dados de telemetria no formato e granularidade especificados
 * 
 * Gera arquivo CSV ou XLSX com os dados solicitados. O arquivo é enviado
 * como download direto para o cliente.
 * 
 * @note Limite de 10.000 registros para dados brutos (previne timeouts)
 * @note Usa prepared statements para segurança
 */
export const exportData = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { startDate, endDate, granularity, metrics, format }: ExportRequest = req.body;
  const user = req.user;

  if (!user) {
    throw new AuthenticationError('Usuário não autenticado');
  }

  // Buscar device_id usando helper
  const finalDeviceId = await getUserDeviceIdOrDefault(user.userId);

  // Construir query baseada na granularidade
  let query = '';
  let params: any[] = [finalDeviceId, startDate, endDate];

  if (granularity === 'raw') {
      // Dados brutos (limitado a 10000 registros)
      const columns = ['time'];
      if (metrics.includes('energy')) columns.push('calculated_kwh as energy_kwh');
      if (metrics.includes('gas')) {
        // Usar coluna gas_m3 calculada pelo IoT
        columns.push('gas_m3');
      }
      if (metrics.includes('temp_in')) columns.push('temperature_ida as temp_in');
      if (metrics.includes('temp_out')) columns.push('temperature_retorno as temp_out');
      if (metrics.includes('flow')) columns.push('flow_rate_lpm as flow_rate');
      
      query = `
        SELECT ${columns.join(', ')}
        FROM sensor_readings
        WHERE device_id = $1 
          AND time >= $2::timestamp 
          AND time <= $3::timestamp
        ORDER BY time ASC
        LIMIT 10000
      `;
    } else if (granularity === 'hourly') {
      // Agregação horária
      const columns = ["date_trunc('hour', time) as timestamp"];
      if (metrics.includes('energy')) columns.push('SUM(calculated_kwh) as energy_kwh');
      if (metrics.includes('gas')) columns.push('SUM(gas_m3) as gas_m3');
      if (metrics.includes('temp_in')) columns.push('AVG(temperature_ida) as temp_in');
      if (metrics.includes('temp_out')) columns.push('AVG(temperature_retorno) as temp_out');
      if (metrics.includes('flow')) columns.push('AVG(flow_rate_lpm) as flow_rate');
      
      query = `
        SELECT ${columns.join(', ')}
        FROM sensor_readings
        WHERE device_id = $1 
          AND time >= $2::timestamp 
          AND time <= $3::timestamp
        GROUP BY date_trunc('hour', time)
        ORDER BY timestamp ASC
      `;
    } else if (granularity === 'daily') {
      // Agregação diária
      const columns = ["date_trunc('day', time) as timestamp"];
      if (metrics.includes('energy')) columns.push('SUM(calculated_kwh) as energy_kwh');
      if (metrics.includes('gas')) columns.push('SUM(gas_m3) as gas_m3');
      if (metrics.includes('temp_in')) columns.push('AVG(temperature_ida) as temp_in');
      if (metrics.includes('temp_out')) columns.push('AVG(temperature_retorno) as temp_out');
      if (metrics.includes('flow')) columns.push('AVG(flow_rate_lpm) as flow_rate');
      
      query = `
        SELECT ${columns.join(', ')}
        FROM sensor_readings
        WHERE device_id = $1 
          AND time >= $2::timestamp 
          AND time <= $3::timestamp
        GROUP BY date_trunc('day', time)
        ORDER BY timestamp ASC
      `;
    }

  const result = await pool.query(query, params);

  if (result.rows.length === 0) {
    throw new NotFoundError('Dados para o período selecionado');
  }

  // Gerar arquivo baseado no formato
  if (format === 'csv') {
    const csv = generateCSV(result.rows, metrics, granularity);
    const filename = `relatorio_thermoflow_${startDate}_a_${endDate}.csv`;
    
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send('\uFEFF' + csv); // BOM para UTF-8
  } else if (format === 'xlsx') {
    const buffer = await generateExcel(result.rows, metrics, granularity);
    const filename = `relatorio_thermoflow_${startDate}_a_${endDate}.xlsx`;
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }
});

/**
 * Gera arquivo CSV a partir dos dados
 * 
 * Formato simples com cabeçalhos e valores separados por vírgula.
 * Inclui BOM UTF-8 para garantir encoding correto no Excel.
 */
function generateCSV(data: any[], metrics: string[], granularity: string): string {
  if (data.length === 0) return '';

  // Cabeçalhos
  const headers = ['Timestamp'];
  if (metrics.includes('energy')) headers.push('Energia (kWh)');
  if (metrics.includes('gas')) headers.push('Gás (m³)');
  if (metrics.includes('temp_in')) headers.push('Temp. Ida (°C)');
  if (metrics.includes('temp_out')) headers.push('Temp. Retorno (°C)');
  if (metrics.includes('flow')) headers.push('Vazão (L/min)');

  let csv = headers.join(',') + '\n';

  // Dados
  data.forEach(row => {
    const values = [];
    
    // Timestamp
    const timestamp = row.timestamp || row.time;
    values.push(new Date(timestamp).toLocaleString('pt-BR'));

    // Métricas
    if (metrics.includes('energy')) values.push(row.energy_kwh?.toFixed(2) || '0');
    if (metrics.includes('gas')) values.push(row.gas_m3?.toFixed(3) || '0');
    if (metrics.includes('temp_in')) values.push(row.temp_in?.toFixed(1) || '0');
    if (metrics.includes('temp_out')) values.push(row.temp_out?.toFixed(1) || '0');
    if (metrics.includes('flow')) values.push(row.flow_rate?.toFixed(1) || '0');

    csv += values.join(',') + '\n';
  });

  return csv;
}

/**
 * Gera arquivo Excel (XLSX) a partir dos dados
 * 
 * Cria arquivo Excel formatado com:
 * - Cabeçalhos estilizados
 * - Formatação zebrada (linhas alternadas)
 * - Bordas e alinhamento
 * - Larguras de coluna otimizadas
 */
async function generateExcel(data: any[], metrics: string[], granularity: string): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Dados ThermoFlow');

  // Configurar propriedades do workbook
  workbook.creator = 'ThermoFlow System';
  workbook.created = new Date();

  // Definir cabeçalhos
  const headers = ['Data/Hora'];
  if (metrics.includes('energy')) headers.push('Energia (kWh)');
  if (metrics.includes('gas')) headers.push('Gás (m³)');
  if (metrics.includes('temp_in')) headers.push('Temp. Ida (°C)');
  if (metrics.includes('temp_out')) headers.push('Temp. Retorno (°C)');
  if (metrics.includes('flow')) headers.push('Vazão (L/min)');

  // Adicionar cabeçalhos com estilo
  const headerRow = worksheet.addRow(headers);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF4472C4' }
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

  // Adicionar dados
  data.forEach(row => {
    const values: any[] = [];
    
    // Timestamp
    const timestamp = row.timestamp || row.time;
    values.push(new Date(timestamp).toLocaleString('pt-BR'));

    // Métricas
    if (metrics.includes('energy')) values.push(Number.parseFloat(row.energy_kwh?.toFixed(4) || '0'));
    if (metrics.includes('gas')) values.push(Number.parseFloat(row.gas_m3?.toFixed(6) || '0'));
    if (metrics.includes('temp_in')) values.push(Number.parseFloat(row.temp_in?.toFixed(1) || '0'));
    if (metrics.includes('temp_out')) values.push(Number.parseFloat(row.temp_out?.toFixed(1) || '0'));
    if (metrics.includes('flow')) values.push(Number.parseFloat(row.flow_rate?.toFixed(2) || '0'));

    worksheet.addRow(values);
  });

  // Ajustar largura das colunas
  worksheet.columns.forEach((column, index) => {
    if (index === 0) {
      column.width = 20; // Data/Hora
    } else {
      column.width = 15; // Métricas
    }
  });

  // Aplicar bordas e formatação zebrada
  worksheet.eachRow((row, rowNumber) => {
    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    });

    // Linhas alternadas (zebra striping)
    if (rowNumber > 1 && rowNumber % 2 === 0) {
      row.eachCell((cell) => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF2F2F2' }
        };
      });
    }
  });

  // Gerar buffer
  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
