const mqtt = require('mqtt')
const readline = require('readline')

const CENTRAL_UUID = process.env.CENTRAL_UUID || '550e8400-e29b-41d4-a716-446655440000'
const SENSOR_IDA = process.env.SENSOR_IDA || `${CENTRAL_UUID}-sensorTempIda`
const SENSOR_VOLTA = process.env.SENSOR_VOLTA || `${CENTRAL_UUID}-sensorTempVolta`
const SENSOR_VAZAO = process.env.SENSOR_VAZAO || `${CENTRAL_UUID}-sensorVazao`
const BROKER_URL = process.env.MQTT_URL || 'mqtt://localhost:1883'

const TOPICS = {
  central: {
    telemetry: `comgas/prototype/${CENTRAL_UUID}/telemetry`,
    config: `comgas/prototype/${CENTRAL_UUID}/config`,
    ota: `comgas/prototype/${CENTRAL_UUID}/ota`,
    status: `comgas/prototype/${CENTRAL_UUID}/status`,
  },
  sensors: {
    ida: `comgas/prototype/${SENSOR_IDA}/telemetry`,
    volta: `comgas/prototype/${SENSOR_VOLTA}/telemetry`,
    vazao: `comgas/prototype/${SENSOR_VAZAO}/telemetry`,
  },
}

let client = null
let loop = null
let state = { connected: false, tempIdaError: false, timeoutSensor: false, inconsistency: false, offline: false }
let readingIntervalSec = 2
let sendingIntervalSec = 2

function connect() {
  if (client && client.connected) return log('já conectado')
  client = mqtt.connect(BROKER_URL)
  client.on('connect', () => { state.connected = true; log('conectado'); })
  client.on('close', () => { state.connected = false; log('desconectado'); })
  client.on('message', (topic, payload) => {
    try {
      if (topic === TOPICS.central.config) {
        const { reading_interval_sec, sending_interval_sec } = JSON.parse(payload.toString())
        if (typeof reading_interval_sec === 'number') readingIntervalSec = reading_interval_sec
        if (typeof sending_interval_sec === 'number') sendingIntervalSec = sending_interval_sec
        log(`config recebida: leitura=${readingIntervalSec}s envio=${sendingIntervalSec}s`)
        // Reiniciar loop com novo intervalo de envio
        if (loop) { stop(); start(); }
      }
    } catch (e) {
      log('erro ao processar config: ' + e.message)
    }
  })
  client.subscribe(TOPICS.central.config)
}

function disconnect() {
  if (client) client.end(true)
  state.connected = false
}

function publish(topic, payload) {
  if (!client || !client.connected) return log('não conectado')
  client.publish(topic, JSON.stringify(payload))
  if (topic === TOPICS.central.telemetry) {
    const e = typeof payload.energy_kwh === 'number' ? payload.energy_kwh.toFixed(2) : 'n/a'
    const ti = typeof payload.temperatura_ida === 'number' ? payload.temperatura_ida.toFixed(1) : 'n/a'
    const tv = typeof payload.temperatura_volta === 'number' ? payload.temperatura_volta.toFixed(1) : 'n/a'
    const vz = typeof payload.vazao_lpm === 'number' ? payload.vazao_lpm.toFixed(1) : 'n/a'
    log(`telemetry → energia=${e} kWh, ida=${ti} °C, volta=${tv} °C, vazao=${vz} L/min`)
  } else if (topic === TOPICS.central.status) {
    const st = payload.status
    const err = payload.error ? `, error=${payload.error}` : ''
    const sid = payload.sensor_id ? `, sensor=${payload.sensor_id}` : ''
    log(`status → ${st}${err}${sid}`)
  } else {
    log(`pub ${topic}`)
  }
}

function start() {
  stop()
  loop = setInterval(() => {
    if (!client || !client.connected) return
    if (state.offline) return
    const now = Date.now()
    // Gerar valores que produzam energia ~4–5 kWh por envio
    // Ajuste simplificado: publicar campo energy_kwh diretamente
    const ida = 72 + Math.random() * 3     // 72–75 °C
    const volta = 58 + Math.random() * 3   // 58–61 °C
    const vazao = 180 + Math.random() * 40 // 180–220 L/min
    const calculated_kwh = 4 + Math.random()   // 4–5 kWh
    const gas_m3 = 0.8 + Math.random() * 0.4   // 0.8–1.2 m³ por envio
    if (state.tempIdaError) {
      publish(TOPICS.central.status, { device_uuid: CENTRAL_UUID, timestamp: now, status: 'error', error: 'sensor_temp_ida_failed', sensor_id: SENSOR_IDA })
      return
    }
    if (state.timeoutSensor) {
      publish(TOPICS.central.status, { device_uuid: CENTRAL_UUID, timestamp: now, status: 'error', error: 'timeout_sensor', sensor_id: SENSOR_IDA })
      return
    }
    if (state.inconsistency) {
      publish(TOPICS.central.status, { device_uuid: CENTRAL_UUID, timestamp: now, status: 'error', error: 'temp_return_gt_supply', sensor_id: SENSOR_VOLTA })
      return
    }
    publish(TOPICS.central.telemetry, { device_uuid: CENTRAL_UUID, timestamp: now, temperatura_ida: ida, temperatura_volta: volta, vazao_lpm: vazao, calculated_kwh, gas_m3 })
    publish(TOPICS.central.status, { device_uuid: CENTRAL_UUID, timestamp: now, status: 'ok' })
  }, sendingIntervalSec * 1000)
}

function stop() {
  if (loop) clearInterval(loop)
  loop = null
}

function errorTempIda() {
  state.tempIdaError = true
  const now = Date.now()
  publish(TOPICS.central.status, { device_uuid: CENTRAL_UUID, timestamp: now, status: 'error', error: 'sensor_temp_ida_failed', sensor_id: SENSOR_IDA })
}

function errorTimeout() {
  state.timeoutSensor = true
  const now = Date.now()
  publish(TOPICS.central.status, { device_uuid: CENTRAL_UUID, timestamp: now, status: 'error', error: 'timeout_sensor', sensor_id: SENSOR_IDA })
}

function errorInconsistency() {
  state.inconsistency = true
  const now = Date.now()
  publish(TOPICS.central.status, { device_uuid: CENTRAL_UUID, timestamp: now, status: 'error', error: 'temp_return_gt_supply', sensor_id: SENSOR_VOLTA })
}

function setOffline() {
  state.offline = true
  stop()
  disconnect()
}

function recover() {
  state = { connected: state.connected, tempIdaError: false, timeoutSensor: false, inconsistency: false, offline: false }
  connect()
  start()
}

function sendConfig(reading = 2, sending = 2) {
  publish(TOPICS.central.config, { reading_interval_sec: reading, sending_interval_sec: sending })
}

function log(s) { process.stdout.write(s + '\n') }

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
function help() {
  log('comandos:')
  log(' connect            conectar ao broker')
  log(' start              iniciar telemetria')
  log(' stop               parar telemetria')
  log(' error tempIda      simular erro no sensor de temperatura de ida')
  log(' error timeout      simular timeout de sensor')
  log(' error inconsistency simular temperatura de volta > ida')
  log(' offline            simular perda de conexão do central')
  log(' recover            recuperar estado e retomar')
  log(' config r s         enviar configuração (r=reading, s=sending)')
  log(' quit               sair')
}
help()
rl.on('line', (line) => {
  const [cmd, arg1, arg2] = line.trim().split(/\s+/)
  if (cmd === 'connect') connect()
  else if (cmd === 'start') start()
  else if (cmd === 'stop') stop()
  else if (cmd === 'error' && arg1 === 'tempIda') errorTempIda()
  else if (cmd === 'error' && arg1 === 'timeout') errorTimeout()
  else if (cmd === 'error' && arg1 === 'inconsistency') errorInconsistency()
  else if (cmd === 'offline') setOffline()
  else if (cmd === 'recover') recover()
  else if (cmd === 'config') sendConfig(parseInt(arg1 || '2', 10), parseInt(arg2 || '2', 10))
  else if (cmd === 'quit') { stop(); disconnect(); rl.close(); process.exit(0) }
  else help()
})
