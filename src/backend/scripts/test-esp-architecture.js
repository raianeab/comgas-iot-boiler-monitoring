const mqtt = require('mqtt');

const brokerUrl = process.env.MQTT_URL || 'mqtt://192.168.0.10:1883';
const client = mqtt.connect(brokerUrl);

client.on('connect', () => {
  client.subscribe([
    'sensor/temperatura_ida',
    'sensor/temperatura_ida/heartbeat',
    'sensor/temperatura_volta',
    'sensor/temperatura_volta/heartbeat',
    'sensor/vazao',
    'sensor/vazao/heartbeat',
    'sensor/consolidated',
    'sensor/consolidated/heartbeat',
  ]);
  process.stdout.write('Subscribed to topics\n');
});

client.on('message', (topic, payload) => {
  try {
    const msg = JSON.parse(payload.toString());
    process.stdout.write(`[${new Date().toISOString()}] ${topic} ${JSON.stringify(msg)}\n`);
  } catch (e) {
    process.stdout.write(`[${new Date().toISOString()}] ${topic} ${payload.toString()}\n`);
  }
});

