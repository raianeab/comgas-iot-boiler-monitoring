import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { render } from '@react-email/components';
import AlarmEmail from '../emails/AlarmEmail';

// Carregar variáveis de ambiente
dotenv.config();

// Função para criar transporter (lazy loading)
function getTransporter() {
  return nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
  });
}

// Interface para dados do alarme
export interface AlarmData {
  id: number;
  name: string;
  metric: string;
  condition: string;
  threshold?: number;
  thresholdMin?: number;
  thresholdMax?: number;
  currentValue: number;
  severity: 'critical' | 'high' | 'medium' | 'low';
  deviceName: string;
  timestamp: Date;
}

// Função para enviar email de alarme usando React Email
export async function sendAlarmEmail(
  recipientEmail: string,
  alarmData: AlarmData
): Promise<boolean> {
  try {
    // Formatar threshold
    let thresholdText = '';
    if (alarmData.thresholdMin && alarmData.thresholdMax) {
      thresholdText = `${alarmData.thresholdMin} - ${alarmData.thresholdMax}`;
    } else if (alarmData.threshold) {
      thresholdText = `${alarmData.threshold}`;
    }

    // Formatar timestamp
    const timestampFormatted = new Date(alarmData.timestamp).toLocaleString('pt-BR', {
      dateStyle: 'full',
      timeStyle: 'medium',
    });

    // Renderizar template React para HTML
    const htmlContent = await render(
      AlarmEmail({
        alarmName: alarmData.name,
        deviceName: alarmData.deviceName,
        metric: alarmData.metric,
        condition: alarmData.condition,
        threshold: thresholdText,
        currentValue: alarmData.currentValue,
        severity: alarmData.severity,
        timestamp: timestampFormatted,
        dashboardUrl: 'http://localhost:5173/dashboard',
      })
    );

    // Configuração de severidade para o subject
    const severityConfig: { [key: string]: { icon: string; label: string } } = {
      critical: { icon: '🔴', label: 'CRÍTICO' },
      high: { icon: '🟠', label: 'ALTO' },
      medium: { icon: '🟡', label: 'MÉDIO' },
      low: { icon: '🔵', label: 'BAIXO' },
    };

    const config = severityConfig[alarmData.severity] || severityConfig.medium;

    // Texto alternativo
    const textContent = `
THERMOFLOW - SISTEMA DE MONITORAMENTO
ALARME DISPARADO

${alarmData.name}
Severidade: ${config.label}

VALOR ATUAL: ${alarmData.currentValue}${alarmData.metric.includes('temp') ? '°C' : ''}

DETALHES:
- Dispositivo: ${alarmData.deviceName}
- Métrica: ${alarmData.metric}
- Condição: ${alarmData.condition}
- Limite: ${thresholdText}
- Data/Hora: ${timestampFormatted}

AÇÃO NECESSÁRIA:
Acesse o dashboard para mais informações e tome as medidas necessárias.

Dashboard: http://localhost:5173/dashboard

---
Este é um email automático do Sistema de Monitoramento ThermoFlow.
Não responda este email.
    `;

    // Enviar email
    const transporter = getTransporter();
    const info = await transporter.sendMail({
      from: `"${process.env.EMAIL_FROM_NAME || 'ThermoFlow - Sistema de Monitoramento'}" <${process.env.EMAIL_FROM}>`,
      to: recipientEmail,
      subject: `${config.icon} ALARME ${config.label}: ${alarmData.name}`,
      text: textContent,
      html: htmlContent,
    });

    console.log('✅ Email enviado:', info.messageId);
    return true;
  } catch (error) {
    console.error('❌ Erro ao enviar email:', error);
    return false;
  }
}

// Função para testar configuração de email
export async function testEmailConfiguration(): Promise<boolean> {
  try {
    const transporter = getTransporter();
    await transporter.verify();
    console.log('✅ Configuração de email válida');
    return true;
  } catch (error) {
    console.error('❌ Erro na configuração de email:', error);
    return false;
  }
}
