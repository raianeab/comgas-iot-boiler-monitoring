@echo off
REM Script para executar o SonarQube Scanner no Windows
REM Uso: run-sonar.bat [local|cloud]

setlocal

REM Verificar se o Sonar Scanner está instalado
where sonar-scanner >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ERRO: Sonar Scanner não encontrado no PATH.
    echo Por favor, instale o Sonar Scanner ou adicione ao PATH.
    echo Você pode instalar usando: npm install -g sonarqube-scanner
    exit /b 1
)

REM Verificar se as variáveis de ambiente estão configuradas
if "%SONAR_TOKEN%"=="" (
    echo AVISO: Variável SONAR_TOKEN não encontrada.
    echo Por favor, configure a variável de ambiente ou defina no arquivo .env
    echo Exemplo: set SONAR_TOKEN=seu-token-aqui
    pause
    exit /b 1
)

REM Determinar o modo (local ou cloud)
set MODE=%1
if "%MODE%"=="" set MODE=local

if /i "%MODE%"=="local" (
    echo Executando SonarQube Scanner em modo LOCAL...
    echo.
    if "%SONAR_HOST_URL%"=="" set SONAR_HOST_URL=http://localhost:9000
    sonar-scanner -Dsonar.host.url=%SONAR_HOST_URL% -Dsonar.login=%SONAR_TOKEN%
) else if /i "%MODE%"=="cloud" (
    echo Executando SonarQube Scanner em modo CLOUD (SonarCloud)...
    echo.
    if "%SONAR_HOST_URL%"=="" set SONAR_HOST_URL=https://sonarcloud.io
    if "%SONAR_ORGANIZATION%"=="" (
        echo ERRO: Variável SONAR_ORGANIZATION não encontrada.
        echo Por favor, configure a variável de ambiente.
        exit /b 1
    )
    sonar-scanner -Dsonar.host.url=%SONAR_HOST_URL% -Dsonar.login=%SONAR_TOKEN% -Dsonar.organization=%SONAR_ORGANIZATION% -Dsonar.projectKey=thermoflow
) else (
    echo Uso: run-sonar.bat [local|cloud]
    echo.
    echo Exemplos:
    echo   run-sonar.bat local    - Executa scanner para SonarQube local
    echo   run-sonar.bat cloud    - Executa scanner para SonarCloud
    exit /b 1
)

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo Scanner executado com sucesso!
    echo ========================================
    echo.
    echo Acesse o dashboard para ver os resultados:
    if /i "%MODE%"=="local" (
        echo http://localhost:9000
    ) else (
        echo https://sonarcloud.io
    )
) else (
    echo.
    echo ========================================
    echo ERRO: Falha ao executar o scanner
    echo ========================================
    echo.
    echo Verifique:
    echo 1. Se o SonarQube/SonarCloud está acessível
    echo 2. Se o token está correto
    echo 3. Se o projeto foi criado no SonarQube/SonarCloud
    echo 4. Consulte o arquivo SONARQUBE_SETUP.md para mais detalhes
)

endlocal

