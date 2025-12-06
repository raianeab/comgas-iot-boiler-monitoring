import time
import json
import threading
from paho.mqtt import client as mqtt

BROKER_HOST = "test.mosquitto.org"
BROKER_PORT = 1883

BASE_UUID = "550e8400-e29b-41d4-a716-446655440000"
CENTRAL_UUID = BASE_UUID
FLOW_UUID = BASE_UUID + "-sensorVazao"
TEMP_IDA_UUID = BASE_UUID + "-sensorTempIda"
TEMP_VOLTA_UUID = BASE_UUID + "-sensorTempVolta"

def topic_telemetry(uuid):
    return f"comgas/prototype/{uuid}/telemetry"

def topic_status(uuid):
    return f"comgas/prototype/{uuid}/status"

class CentralAggregator:
    def __init__(self, client):
        self.client = client
        self.last_temp_ida = None
        self.last_temp_volta = None
        self.last_vazao = None
        self.ts_temp_ida = 0
        self.ts_temp_volta = 0
        self.ts_vazao = 0
        self.sending_interval_sec = 5
        self.timeout_ms = 10000
        self.last_publish = 0

    def on_message(self, _client, _userdata, msg):
        try:
            payload = json.loads(msg.payload.decode("utf-8"))
        except Exception:
            return
        ts = int(payload.get("timestamp", int(time.time()*1000)))
        if "temperature_ida" in payload:
            self.last_temp_ida = float(payload.get("temperature_ida"))
            self.ts_temp_ida = ts
        if "temperature_volta" in payload:
            self.last_temp_volta = float(payload.get("temperature_volta"))
            self.ts_temp_volta = ts
        if "flow_rate_lpm" in payload or "vazao_lpm" in payload:
            v = payload.get("flow_rate_lpm", payload.get("vazao_lpm"))
            self.last_vazao = float(v)
            self.ts_vazao = ts

    def publish_cycle(self):
        now_ms = int(time.time()*1000)
        if now_ms - self.last_publish < self.sending_interval_sec*1000:
            return
        st = "ok"
        err = None
        if (now_ms - self.ts_temp_ida) > self.timeout_ms or (now_ms - self.ts_temp_volta) > self.timeout_ms or (now_ms - self.ts_vazao) > self.timeout_ms:
            st = "error"; err = "timeout_sensor"
        elif self.last_temp_ida is not None and self.last_temp_volta is not None and self.last_temp_volta >= self.last_temp_ida:
            st = "error"; err = "temp_return_gt_supply"
        if st == "ok":
            tel = {
                "device_uuid": CENTRAL_UUID,
                "timestamp": now_ms,
                "temperatura_ida": self.last_temp_ida,
                "temperatura_volta": self.last_temp_volta,
                "vazao_lpm": self.last_vazao,
            }
            self.client.publish(topic_telemetry(CENTRAL_UUID), json.dumps(tel))
        st_doc = {"device_uuid": CENTRAL_UUID, "timestamp": now_ms, "status": st}
        if err:
            st_doc["error"] = err
        self.client.publish(topic_status(CENTRAL_UUID), json.dumps(st_doc))
        self.last_publish = now_ms

def make_client(cid):
    c = mqtt.Client(client_id=cid, clean_session=True)
    c.connect(BROKER_HOST, BROKER_PORT, keepalive=30)
    return c

def run_sensor_flow():
    c = make_client("sensor-flow")
    lpm = 12.34
    while True:
        now_ms = int(time.time()*1000)
        tel = {"device_uuid": FLOW_UUID, "timestamp": now_ms, "flow_rate_lpm": lpm, "vazao_lpm": lpm}
        c.publish(topic_telemetry(FLOW_UUID), json.dumps(tel))
        time.sleep(2)

def run_sensor_temp_ida():
    c = make_client("sensor-temp-ida")
    t = 73.8
    while True:
        now_ms = int(time.time()*1000)
        tel = {"device_uuid": TEMP_IDA_UUID, "timestamp": now_ms, "temperature_ida": t}
        c.publish(topic_telemetry(TEMP_IDA_UUID), json.dumps(tel))
        time.sleep(2)

def run_sensor_temp_volta():
    c = make_client("sensor-temp-volta")
    t = 68.1
    while True:
        now_ms = int(time.time()*1000)
        tel = {"device_uuid": TEMP_VOLTA_UUID, "timestamp": now_ms, "temperature_volta": t}
        c.publish(topic_telemetry(TEMP_VOLTA_UUID), json.dumps(tel))
        time.sleep(2)

def main():
    central = make_client("central-subscriber")
    agg = CentralAggregator(central)
    central.on_message = agg.on_message
    central.subscribe("comgas/prototype/+/telemetry")
    central.loop_start()

    th1 = threading.Thread(target=run_sensor_flow, daemon=True)
    th2 = threading.Thread(target=run_sensor_temp_ida, daemon=True)
    th3 = threading.Thread(target=run_sensor_temp_volta, daemon=True)
    th1.start(); th2.start(); th3.start()

    start = time.time()
    while time.time() - start < 25:
        agg.publish_cycle()
        time.sleep(0.5)

    central.loop_stop()
    central.disconnect()

if __name__ == "__main__":
    main()

