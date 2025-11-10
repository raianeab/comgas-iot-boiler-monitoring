#!/bin/bash
# Script para executar o SonarQube Scanner no Linux/Mac
# Uso: ./run-sonar.sh [local|cloud]

set -e

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Verificar se o Sonar Scanner está instalado
if ! command -v sonar-scanner &> /dev/null; then
    echo -e "${RED}ERRO: Sonar Scanner não encontrado no PATH.${NC}"
    echo "Por favor, instale o Sonar Scanner ou adicione ao PATH."
    echo "Você pode instalar usando: npm install -g sonarqube-scanner"
    exit 1
fi

# Verificar se as variáveis de ambiente estão configuradas
if [ -z "$SONAR_TOKEN" ]; then
    echo -e "${YELLOW}AVISO: Variável SONAR_TOKEN não encontrada.${NC}"
    echo "Por favor, configure a variável de ambiente ou defina no arquivo .env"
    echo "Exemplo: export SONAR_TOKEN=seu-token-aqui"
    read -p "Pressione ENTER para continuar ou CTRL+C para cancelar..."
fi

# Determinar o modo (local ou cloud)
MODE=${1:-local}

if [ "$MODE" = "local" ]; then
    echo "Executando SonarQube Scanner em modo LOCAL..."
    echo ""
    SONAR_HOST_URL=${SONAR_HOST_URL:-http://localhost:9000}
    sonar-scanner -Dsonar.host.url="$SONAR_HOST_URL" -Dsonar.login="$SONAR_TOKEN"
elif [ "$MODE" = "cloud" ]; then
    echo "Executando SonarQube Scanner em modo CLOUD (SonarCloud)..."
    echo ""
    SONAR_HOST_URL=${SONAR_HOST_URL:-https://sonarcloud.io}
    if [ -z "$SONAR_ORGANIZATION" ]; then
        echo -e "${RED}ERRO: Variável SONAR_ORGANIZATION não encontrada.${NC}"
        echo "Por favor, configure a variável de ambiente."
        exit 1
    fi
    sonar-scanner \
        -Dsonar.host.url="$SONAR_HOST_URL" \
        -Dsonar.login="$SONAR_TOKEN" \
        -Dsonar.organization="$SONAR_ORGANIZATION" \
        -Dsonar.projectKey=thermoflow
else
    echo "Uso: ./run-sonar.sh [local|cloud]"
    echo ""
    echo "Exemplos:"
    echo "  ./run-sonar.sh local    - Executa scanner para SonarQube local"
    echo "  ./run-sonar.sh cloud    - Executa scanner para SonarCloud"
    exit 1
fi

if [ $? -eq 0 ]; then
    echo ""
    echo -e "${GREEN}========================================"
    echo "Scanner executado com sucesso!"
    echo "========================================${NC}"
    echo ""
    echo "Acesse o dashboard para ver os resultados:"
    if [ "$MODE" = "local" ]; then
        echo "http://localhost:9000"
    else
        echo "https://sonarcloud.io"
    fi
else
    echo ""
    echo -e "${RED}========================================"
    echo "ERRO: Falha ao executar o scanner"
    echo "========================================${NC}"
    echo ""
    echo "Verifique:"
    echo "1. Se o SonarQube/SonarCloud está acessível"
    echo "2. Se o token está correto"
    echo "3. Se o projeto foi criado no SonarQube/SonarCloud"
    echo "4. Consulte o arquivo SONARQUBE_SETUP.md para mais detalhes"
    exit 1
fi

