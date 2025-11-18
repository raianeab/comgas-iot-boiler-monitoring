/**
 * Serviço de Email
 * 
 * Gerencia envio de emails de notificação de alarmes usando Nodemailer.
 * Utiliza React Email para templates HTML responsivos e profissionais.
 * 
 * Configuração necessária no .env:
 * - EMAIL_SERVICE: Serviço de email (gmail, outlook, etc)
 * - EMAIL_USER: Email remetente
 * - EMAIL_PASSWORD: Senha ou app password
 * - TEST_EMAIL: Email destinatário para testes
 */

import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { render } from '@react-email/components';
import AlarmEmail from '../emails/AlarmEmail';

dotenv.config();

/**
 * Cria transporter do Nodemailer (lazy loading)
 * 
 * O transporter é criado sob demanda para evitar inicialização
 * desnecessária se o serviço de email não estiver configurado.
 * 
 * @returns Transporter configurado do Nodemailer
 */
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

/**
 * Envia email de notificação de alarme
 * 
 * Gera email HTML usando template React Email e envia via SMTP.
 * O email inclui informações detalhadas sobre o alarme e link para o dashboard.
 * 
 * @param recipientEmail - Email do destinatário
 * @param alarmData - Dados do alarme a ser notificado
 * @returns true se email foi enviado com sucesso, false caso contrário
 */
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
    const dashboardUrl = process.env.DASHBOARD_URL || '';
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
        dashboardUrl,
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

Dashboard: ${dashboardUrl || 'ACESSE O DASHBOARD EM SUA URL CONFIGURADA'}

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
