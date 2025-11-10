# Guia de Instalação e Uso do SonarQube

Este documento fornece instruções completas para instalar e configurar o SonarQube no projeto ThermoFlow.

## Índice

1. [Visão Geral](#visão-geral)
2. [Pré-requisitos](#pré-requisitos)
3. [Opção 1: Instalação Local do SonarQube](#opção-1-instalação-local-do-sonarqube)
4. [Opção 2: Usando SonarCloud (Recomendado)](#opção-2-usando-sonarcloud-recomendado)
5. [Instalação do Sonar Scanner](#instalação-do-sonar-scanner)
6. [Configuração do Projeto](#configuração-do-projeto)
7. [Executando o Scanner](#executando-o-scanner)
8. [Interpretando os Resultados](#interpretando-os-resultados)
9. [Troubleshooting](#troubleshooting)
10. [Referências](#referências)

---

## Visão Geral

O SonarQube é uma plataforma de análise de qualidade de código que ajuda a identificar bugs, vulnerabilidades, code smells e duplicações no código. Ele oferece métricas detalhadas sobre a qualidade do código e ajuda a manter padrões de qualidade.

Este projeto está configurado para trabalhar tanto com SonarQube local quanto com SonarCloud (versão em nuvem).

---

## Pré-requisitos

Antes de começar, certifique-se de ter instalado:

- **Node.js** (versão 16 ou superior)
- **npm** ou **yarn**
- **Java JDK** (versão 11 ou superior) - necessário para o Sonar Scanner
- **Docker** (opcional, apenas para instalação local via Docker)

### Verificando as Instalações

```bash
# Verificar Node.js
node --version

# Verificar npm
npm --version

# Verificar Java
java -version

# Verificar Docker (opcional)
docker --version
```

---

## Opção 1: Instalação Local do SonarQube

### 1.1. Instalação via Docker (Recomendado)

A forma mais fácil de executar o SonarQube localmente é usando Docker:

#### Windows

```powershell
# Baixar e executar o SonarQube
docker run -d --name sonarqube -e SONAR_ES_BOOTSTRAP_CHECKS_DISABLE=true -p 9000:9000 sonarqube:latest
```

#### Linux/Mac

```bash
# Baixar e executar o SonarQube
docker run -d --name sonarqube -e SONAR_ES_BOOTSTRAP_CHECKS_DISABLE=true -p 9000:9000 sonarqube:latest
```

#### Verificar se o container está rodando

```bash
docker ps
```

### 1.2. Acesso ao SonarQube

1. Abra seu navegador e acesse: `http://localhost:9000`
2. Faça login com as credenciais padrão:
   - **Usuário:** `admin`
   - **Senha:** `admin`
3. Você será solicitado a alterar a senha na primeira vez que fizer login

### 1.3. Criar um Token de Autenticação

1. Após fazer login, vá em **My Account** (canto superior direito)
2. Clique na aba **Security**
3. Em **Generate Tokens**, digite um nome para o token (ex: "thermoflow-project")
4. Clique em **Generate**
5. **Copie o token gerado** (você não poderá vê-lo novamente!)

### 1.4. Criar um Novo Projeto

1. No painel principal, clique em **Create Project**
2. Selecione **Manually**
3. Preencha:
   - **Project key:** `thermoflow`
   - **Display name:** `ThermoFlow`
4. Clique em **Set Up**
5. Selecione **Locally** (já que você está usando instalação local)
6. Execute o scanner com o comando fornecido (veremos isso mais adiante)

---

## Opção 2: Usando SonarCloud (Recomendado)

O SonarCloud é a versão em nuvem do SonarQube e não requer instalação local.

### 2.1. Criar Conta no SonarCloud

1. Acesse: https://sonarcloud.io
2. Clique em **Log In**
3. Faça login com sua conta do GitHub, Bitbucket ou GitLab
4. Autorize o SonarCloud a acessar seus repositórios

### 2.2. Criar uma Organização

1. Após fazer login, você será solicitado a criar uma organização
2. Escolha um nome para sua organização
3. Selecione o plano **Free** (gratuito para projetos open source)

### 2.3. Criar um Projeto

1. Clique em **+** (Add New Project)
2. Selecione seu repositório GitHub
3. Selecione o repositório do projeto ThermoFlow
4. Clique em **Set Up**
5. Selecione **With GitHub Actions** ou **Other (for Travis CI, Jenkins, etc.)**
6. Siga as instruções para configurar o projeto

### 2.4. Obter o Token

1. Vá em **My Account** > **Security**
2. Em **Generate Tokens**, digite um nome para o token
3. Clique em **Generate**
4. **Copie o token gerado**

### 2.5. Obter a Organization Key e Project Key

1. No projeto criado, vá em **Project Settings** > **General Settings**
2. Anote o **Organization Key** e o **Project Key**
3. Você precisará desses valores para configurar o scanner

---

## Instalação do Sonar Scanner

O Sonar Scanner é a ferramenta de linha de comando que analisa o código e envia os resultados para o SonarQube/SonarCloud.

### Windows

#### Opção A: Instalação Manual

1. Baixe o Sonar Scanner de: https://docs.sonarqube.org/latest/analyzing-source-code/scanners/sonarscanner/
2. Extraia o arquivo ZIP para um diretório (ex: `C:\sonar-scanner`)
3. Adicione o diretório `bin` ao PATH do sistema:
   - Abra **Variáveis de Ambiente**
   - Edite a variável **Path**
   - Adicione: `C:\sonar-scanner\bin`
4. Verifique a instalação:
   ```powershell
   sonar-scanner --version
   ```

#### Opção B: Usando Chocolatey

```powershell
choco install sonarscanner-msbuild-net46
```

#### Opção C: Usando npm (Recomendado para este projeto)

```powershell
npm install -g sonarqube-scanner
```

### Linux/Mac

#### Opção A: Instalação Manual

```bash
# Baixar o Sonar Scanner
wget https://binaries.sonarsource.com/Distribution/sonar-scanner-cli/sonar-scanner-cli-5.0.1.3006-linux.zip

# Extrair
unzip sonar-scanner-cli-5.0.1.3006-linux.zip

# Mover para um diretório permanente
sudo mv sonar-scanner-5.0.1.3006-linux /opt/sonar-scanner

# Adicionar ao PATH
echo 'export PATH=$PATH:/opt/sonar-scanner/bin' >> ~/.bashrc
source ~/.bashrc

# Verificar instalação
sonar-scanner --version
```

#### Opção B: Usando Homebrew (Mac)

```bash
brew install sonar-scanner
```

#### Opção C: Usando npm

```bash
npm install -g sonarqube-scanner
```

---

## Configuração do Projeto

### 1. Configurar Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto (se não existir) ou adicione as seguintes variáveis:

#### Para SonarQube Local

```env
SONAR_HOST_URL=http://localhost:9000
SONAR_TOKEN=seu-token-aqui
```

#### Para SonarCloud

```env
SONAR_HOST_URL=https://sonarcloud.io
SONAR_TOKEN=seu-token-aqui
SONAR_ORGANIZATION=sua-organizacao
SONAR_PROJECT_KEY=thermoflow
```

### 2. Atualizar sonar-project.properties

O arquivo `sonar-project.properties` já está configurado na raiz do projeto. Se necessário, você pode ajustar as seguintes propriedades:

```properties
# Para SonarQube Local
sonar.host.url=http://localhost:9000
sonar.login=seu-token-aqui

# Para SonarCloud
sonar.host.url=https://sonarcloud.io
sonar.login=seu-token-aqui
sonar.organization=sua-organizacao
sonar.projectKey=thermoflow
```

### 3. Configurar .sonarignore

O arquivo `.sonarignore` já está configurado para excluir arquivos desnecessários da análise. Você pode adicionar mais padrões se necessário.

---

## Executando o Scanner

### Método 1: Usando npm scripts (Recomendado)

#### Para SonarQube Local

Na raiz do projeto:

```bash
# Backend
cd "Aplicação WEB/backend"
npm run sonar:local

# Frontend
cd "Aplicação WEB/frontend"
npm run sonar:local

# Ou na raiz do projeto (analisa tudo)
sonar-scanner -Dsonar.host.url=http://localhost:9000
```

#### Para SonarCloud

```bash
# Backend
cd "Aplicação WEB/backend"
npm run sonar:cloud

# Frontend
cd "Aplicação WEB/frontend"
npm run sonar:cloud

# Ou na raiz do projeto
sonar-scanner -Dsonar.host.url=https://sonarcloud.io
```

### Método 2: Usando sonar-scanner diretamente

#### Para SonarQube Local

```bash
# Na raiz do projeto
sonar-scanner \
  -Dsonar.host.url=http://localhost:9000 \
  -Dsonar.login=seu-token-aqui
```

#### Para SonarCloud

```bash
# Na raiz do projeto
sonar-scanner \
  -Dsonar.host.url=https://sonarcloud.io \
  -Dsonar.login=seu-token-aqui \
  -Dsonar.organization=sua-organizacao \
  -Dsonar.projectKey=thermoflow
```

### Método 3: Usando variáveis de ambiente

```bash
# Windows (PowerShell)
$env:SONAR_HOST_URL="http://localhost:9000"
$env:SONAR_TOKEN="seu-token-aqui"
sonar-scanner

# Linux/Mac
export SONAR_HOST_URL=http://localhost:9000
export SONAR_TOKEN=seu-token-aqui
sonar-scanner
```

---

## Interpretando os Resultados

### Acessando os Resultados

1. **SonarQube Local:** Acesse `http://localhost:9000`
2. **SonarCloud:** Acesse `https://sonarcloud.io` e navegue até seu projeto

### Métricas Principais

- **Bugs:** Erros no código que podem causar comportamento inesperado
- **Vulnerabilities:** Problemas de segurança
- **Code Smells:** Problemas de manutenibilidade
- **Coverage:** Cobertura de testes (se houver testes)
- **Duplications:** Código duplicado

### Quality Gate

O Quality Gate determina se o código atende aos critérios de qualidade:

- **Passed (Verde):** Código atende aos critérios
- **Failed (Vermelho):** Código não atende aos critérios

### Resolvendo Problemas

1. **Bugs e Vulnerabilities:** Clique no problema para ver detalhes e sugestões de correção
2. **Code Smells:** Revise e refatore o código conforme sugerido
3. **Duplications:** Extraia código duplicado para funções reutilizáveis

---

## Troubleshooting

### Erro: "sonar-scanner: command not found"

**Solução:** Verifique se o Sonar Scanner está instalado e no PATH:

```bash
# Verificar instalação
sonar-scanner --version

# Se não funcionar, adicione ao PATH ou use npx
npx sonar-scanner
```

### Erro: "Unable to execute SonarQube Scanner"

**Solução:** Verifique se o Java está instalado:

```bash
java -version
```

### Erro: "Authentication failed"

**Solução:** Verifique se o token está correto e se o SonarQube está acessível:

```bash
# Testar conexão
curl http://localhost:9000/api/system/status

# Verificar token
echo $SONAR_TOKEN
```

### Erro: "Project key already exists"

**Solução:** O projeto já existe no SonarQube. Você pode:
1. Usar o projeto existente
2. Deletar o projeto antigo e criar um novo
3. Alterar o `sonar.projectKey` no `sonar-project.properties`

### Erro: "File not found" ou arquivos não sendo analisados

**Solução:** Verifique se os caminhos no `sonar-project.properties` estão corretos:

```properties
sonar.sources=Aplicação WEB/backend/src,Aplicação WEB/frontend/src
```

### SonarQube não inicia no Docker

**Solução:** Verifique se a porta 9000 está disponível:

```bash
# Verificar porta
netstat -an | findstr :9000

# Parar container existente
docker stop sonarqube
docker rm sonarqube

# Reiniciar com mais memória
docker run -d --name sonarqube -e SONAR_ES_BOOTSTRAP_CHECKS_DISABLE=true -p 9000:9000 -m 2g sonarqube:latest
```

### Problemas com caracteres especiais no Windows

**Solução:** Use aspas nos caminhos:

```properties
sonar.sources="Aplicação WEB/backend/src","Aplicação WEB/frontend/src"
```

---

## Integração com CI/CD

### GitHub Actions

Crie um arquivo `.github/workflows/sonar.yml`:

```yaml
name: SonarQube Analysis

on:
  push:
    branches:
      - main
      - develop
  pull_request:
    branches:
      - main

jobs:
  sonar:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
        with:
          fetch-depth: 0  # Shallow clones should be disabled for better analysis
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: |
          cd "Aplicação WEB/backend"
          npm install
          cd ../frontend
          npm install
      
      - name: Run SonarCloud Scan
        uses: SonarSource/sonarcloud-github-action@master
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}
```

### Configurar Secrets no GitHub

1. Vá em **Settings** > **Secrets** > **Actions**
2. Adicione `SONAR_TOKEN` com o token do SonarCloud

---

## Referências

- [Documentação oficial do SonarQube](https://docs.sonarqube.org/latest/)
- [Documentação do SonarCloud](https://docs.sonarcloud.io/)
- [Guia de instalação do Sonar Scanner](https://docs.sonarqube.org/latest/analyzing-source-code/scanners/sonarscanner/)
- [SonarQube Docker Image](https://hub.docker.com/_/sonarqube)
- [SonarCloud Documentation](https://docs.sonarcloud.io/)

---

## Suporte

Para problemas ou dúvidas:

1. Consulte a documentação oficial
2. Verifique os logs do SonarQube
3. Entre em contato com a equipe de desenvolvimento

---

## Checklist de Configuração

- [ ] Java JDK instalado
- [ ] Sonar Scanner instalado
- [ ] SonarQube/SonarCloud configurado
- [ ] Token de autenticação criado
- [ ] Projeto criado no SonarQube/SonarCloud
- [ ] `sonar-project.properties` configurado
- [ ] Variáveis de ambiente configuradas
- [ ] Scanner executado com sucesso
- [ ] Resultados visualizados no dashboard

---

**Última atualização:** Janeiro 2025

