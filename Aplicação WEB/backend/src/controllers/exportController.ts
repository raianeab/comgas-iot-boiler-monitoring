import { Request, Response } from 'express';
import pool from '../config/supabaseClient';
import ExcelJS from 'exceljs';

interface ExportRequest {
  startDate: string;
  endDate: string;
  granularity: 'hourly' | 'daily' | 'raw';
  metrics: string[];
  format: 'csv' | 'xlsx';
}

export const exportData = async (req: Request, res: Response) => {
  try {
    const { startDate, endDate, granularity, metrics, format }: ExportRequest = req.body;
    const userId = (req as any).user?.userId;

    console.log('📤 Exportação solicitada por userId:', userId);
    console.log('📅 Período:', startDate, 'a', endDate);
    console.log('📊 Granularidade:', granularity);
    console.log('📈 Métricas:', metrics);

    // Validações
    if (!startDate || !endDate || !granularity || !metrics || !format) {
      return res.status(400).json({ error: 'Todos os campos são obrigatórios' });
    }
    
    if (!userId) {
      console.error('❌ userId não encontrado no token');
      return res.status(401).json({ error: 'Usuário não autenticado' });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ error: 'Datas inválidas' });
    }

    if (end < start) {
      return res.status(400).json({ error: 'Data de fim não pode ser anterior à data de início' });
    }

    // Limitar intervalo máximo (180 dias)
    const diffDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 180) {
      return res.status(400).json({ error: 'Intervalo máximo permitido é de 180 dias' });
    }

    // Buscar device_id do usuário
    console.log('🔍 Buscando usuário com id:', userId);
    const userResult = await pool.query(
      'SELECT can_access_device_id FROM user_profiles WHERE id = $1',
      [userId]
    );

    console.log('📊 Resultado da busca:', userResult.rows.length, 'usuário(s) encontrado(s)');
    
    if (userResult.rows.length === 0) {
      console.error('❌ Usuário não encontrado no banco. userId:', userId);
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }
    
    console.log('✅ Usuário encontrado. can_access_device_id:', userResult.rows[0].can_access_device_id);

    const deviceId = userResult.rows[0].can_access_device_id;
    
    // Se o usuário não tem device_id específico (NULL), buscar o primeiro dispositivo
    let finalDeviceId = deviceId;
    if (!finalDeviceId) {
      console.log('⚠️ Usuário não tem device_id específico. Buscando primeiro dispositivo...');
      const deviceResult = await pool.query('SELECT id FROM devices LIMIT 1');
      console.log('📊 Dispositivos encontrados:', deviceResult.rows.length);
      
      if (deviceResult.rows.length === 0) {
        console.error('❌ Nenhum dispositivo encontrado no sistema');
        return res.status(404).json({ error: 'Nenhum dispositivo encontrado no sistema' });
      }
      finalDeviceId = deviceResult.rows[0].id;
      console.log('✅ Usando device_id:', finalDeviceId);
    } else {
      console.log('✅ Usando device_id do usuário:', finalDeviceId);
    }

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

    console.log('🔍 Executando query para device_id:', finalDeviceId);
    const result = await pool.query(query, params);
    console.log('📊 Registros encontrados:', result.rows.length);

    if (result.rows.length === 0) {
      console.warn('⚠️ Nenhum dado encontrado para o período selecionado');
      return res.status(404).json({ error: 'Nenhum dado encontrado para o período selecionado' });
    }

    // Gerar arquivo baseado no formato
    if (format === 'csv') {
      console.log('📄 Gerando CSV...');
      const csv = generateCSV(result.rows, metrics, granularity);
      const filename = `relatorio_thermoflow_${startDate}_a_${endDate}.csv`;
      
      console.log('✅ CSV gerado com sucesso. Tamanho:', csv.length, 'bytes');
      
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send('\uFEFF' + csv); // BOM para UTF-8
    } else if (format === 'xlsx') {
      console.log('📊 Gerando Excel...');
      const buffer = await generateExcel(result.rows, metrics, granularity);
      const filename = `relatorio_thermoflow_${startDate}_a_${endDate}.xlsx`;
      
      console.log('✅ Excel gerado com sucesso. Tamanho:', buffer.length, 'bytes');
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } else {
      return res.status(400).json({ error: 'Formato não suportado' });
    }

  } catch (error) {
    console.error('❌ Erro ao exportar dados:', error);
    res.status(500).json({ error: 'Erro ao exportar dados' });
  }
};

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
    if (metrics.includes('energy')) values.push(parseFloat(row.energy_kwh?.toFixed(4) || '0'));
    if (metrics.includes('gas')) values.push(parseFloat(row.gas_m3?.toFixed(6) || '0'));
    if (metrics.includes('temp_in')) values.push(parseFloat(row.temp_in?.toFixed(1) || '0'));
    if (metrics.includes('temp_out')) values.push(parseFloat(row.temp_out?.toFixed(1) || '0'));
    if (metrics.includes('flow')) values.push(parseFloat(row.flow_rate?.toFixed(2) || '0'));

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
