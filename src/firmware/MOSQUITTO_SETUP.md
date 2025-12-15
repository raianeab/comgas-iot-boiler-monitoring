# Configuração do Mosquitto com TLS e Autenticação

Este guia explica como configurar o broker Mosquitto para usar conexões seguras (TLS) e autenticação por usuário/senha.

## Credenciais Padrão do Firmware

Os firmwares estão configurados com:
- **Usuário:** `thermoflow`
- **Senha:** `ThermoFlow@2024!`
- **Porta TLS:** `8883`

---

## 1. Criar Arquivo de Senhas

### Linux/macOS

```bash
# Criar arquivo de senhas (primeira vez)
sudo mosquitto_passwd -c /etc/mosquitto/passwd thermoflow

# Adicionar mais usuários (sem -c para não sobrescrever)
sudo mosquitto_passwd /etc/mosquitto/passwd outro_usuario
```

### Windows

```cmd
# No diretório de instalação do Mosquitto
mosquitto_passwd -c passwd thermoflow
```

Quando solicitado, digite a senha: `ThermoFlow@2024!`

---

## 2. Gerar Certificados TLS

### Criar Certificado CA (Autoridade Certificadora)

```bash
# Criar diretório para certificados
sudo mkdir -p /etc/mosquitto/certs
cd /etc/mosquitto/certs

# Gerar chave privada da CA
openssl genrsa -out ca.key 2048

# Gerar certificado da CA (válido por 10 anos)
openssl req -new -x509 -days 3650 -key ca.key -out ca.crt \
  -subj "/C=BR/ST=SP/L=SaoPaulo/O=ThermoFlow/CN=ThermoFlow-CA"
```

### Criar Certificado do Servidor

```bash
# Gerar chave privada do servidor
openssl genrsa -out server.key 2048

# Gerar requisição de certificado (CSR)
# IMPORTANTE: CN deve ser o IP ou hostname do broker
openssl req -new -key server.key -out server.csr \
  -subj "/C=BR/ST=SP/L=SaoPaulo/O=ThermoFlow/CN=10.128.0.144"

# Assinar certificado com a CA
openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key \
  -CAcreateserial -out server.crt -days 3650
```

### Ajustar Permissões

```bash
sudo chown mosquitto:mosquitto /etc/mosquitto/certs/*
sudo chmod 600 /etc/mosquitto/certs/*.key
sudo chmod 644 /etc/mosquitto/certs/*.crt
```

---

## 3. Configurar mosquitto.conf

Edite o arquivo `/etc/mosquitto/mosquitto.conf`:

```conf
# ============================================
# CONFIGURAÇÃO MOSQUITTO - TLS + AUTENTICAÇÃO
# ============================================

# Configurações gerais
persistence true
persistence_location /var/lib/mosquitto/
log_dest file /var/log/mosquitto/mosquitto.log
log_type all

# ============================================
# LISTENER TLS (porta 8883) - PRODUÇÃO
# ============================================
listener 8883
protocol mqtt

# Certificados TLS
cafile /etc/mosquitto/certs/ca.crt
certfile /etc/mosquitto/certs/server.crt
keyfile /etc/mosquitto/certs/server.key

# Versão mínima TLS (recomendado TLS 1.2+)
tls_version tlsv1.2

# ============================================
# AUTENTICAÇÃO
# ============================================
# Desabilitar acesso anônimo
allow_anonymous false

# Arquivo de senhas
password_file /etc/mosquitto/passwd

# ============================================
# LISTENER LOCAL (opcional - apenas para debug)
# ============================================
# Descomente para ter acesso local sem TLS
# listener 1883 127.0.0.1
# allow_anonymous true
```

---

## 4. Reiniciar o Mosquitto

### Linux (systemd)

```bash
sudo systemctl restart mosquitto
sudo systemctl status mosquitto
```

### Linux (service)

```bash
sudo service mosquitto restart
```

### Windows

```cmd
net stop mosquitto
net start mosquitto
```

---

## 5. Testar a Conexão

### Testar com mosquitto_sub (TLS + Auth)

```bash
mosquitto_sub -h 10.128.0.144 -p 8883 \
  --cafile /etc/mosquitto/certs/ca.crt \
  -u thermoflow -P "ThermoFlow@2024!" \
  -t "comgas/prototype/#" -v
```

### Testar com mosquitto_pub (TLS + Auth)

```bash
mosquitto_pub -h 10.128.0.144 -p 8883 \
  --cafile /etc/mosquitto/certs/ca.crt \
  -u thermoflow -P "ThermoFlow@2024!" \
  -t "comgas/prototype/test" \
  -m '{"test": true}'
```

---

## 6. Obter Certificado CA para o Firmware

O certificado CA (`ca.crt`) precisa ser copiado para o firmware. Execute:

```bash
cat /etc/mosquitto/certs/ca.crt
```

Copie o conteúdo (incluindo `-----BEGIN CERTIFICATE-----` e `-----END CERTIFICATE-----`) e substitua no código do firmware na variável `CA_CERT`.

---

## 7. Troubleshooting

### Verificar logs do Mosquitto

```bash
sudo tail -f /var/log/mosquitto/mosquitto.log
```

### Erros comuns

| Erro | Causa | Solução |
|------|-------|---------|
| `Connection refused` | Porta bloqueada | Verificar firewall: `sudo ufw allow 8883` |
| `SSL handshake failed` | Certificado inválido | Verificar CN do certificado = IP do broker |
| `Not authorized` | Senha incorreta | Recriar arquivo de senhas |
| `Certificate verify failed` | CA não corresponde | Usar mesmo ca.crt no cliente e servidor |

### Verificar se porta está aberta

```bash
netstat -tlnp | grep 8883
```

---

## 8. Segurança Adicional (Recomendado)

### Criar usuários separados por dispositivo

```bash
mosquitto_passwd /etc/mosquitto/passwd esp32_central
mosquitto_passwd /etc/mosquitto/passwd sensor_temp_ida
mosquitto_passwd /etc/mosquitto/passwd sensor_temp_retorno
mosquitto_passwd /etc/mosquitto/passwd sensor_vazao
```

### Configurar ACL (Access Control List)

Crie `/etc/mosquitto/acl`:

```conf
# Usuário thermoflow tem acesso total
user thermoflow
topic readwrite comgas/prototype/#

# Sensores só podem publicar em seus tópicos
user sensor_temp_ida
topic write comgas/prototype/+/telemetry
topic read comgas/prototype/+/config
```

Adicione ao `mosquitto.conf`:

```conf
acl_file /etc/mosquitto/acl
```

---

## Resumo dos Arquivos

| Arquivo | Localização | Descrição |
|---------|-------------|-----------|
| `mosquitto.conf` | `/etc/mosquitto/` | Configuração principal |
| `passwd` | `/etc/mosquitto/` | Arquivo de senhas |
| `ca.crt` | `/etc/mosquitto/certs/` | Certificado CA |
| `server.crt` | `/etc/mosquitto/certs/` | Certificado do servidor |
| `server.key` | `/etc/mosquitto/certs/` | Chave privada do servidor |
