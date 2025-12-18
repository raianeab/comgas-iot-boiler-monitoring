const mqtt = require('mqtt');
const brokerUrl = process.env.MQTT_URL || 'mqtt://192.168.0.10:1883';
const client = mqtt.connect(brokerUrl);
const payload = JSON.stringify({ reading_interval_sec: 2, sending_interval_sec: 2 });
client.on('connect', () => {
  client.subscribe('config/ack');
  client.publish('config', payload);
  process.stdout.write('Config published\n');
});
client.on('message', (topic, msg) => {
  process.stdout.write(`ACK ${topic} ${msg.toString()}\n`);
});
