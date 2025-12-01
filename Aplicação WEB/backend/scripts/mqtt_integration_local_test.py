import time
import json
import threading
from paho.mqtt import client as mqtt

BROKER_HOST = "localhost"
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

def topic_config(uuid):
    return f"comgas/prototype/{uuid}/config"

class CentralAgg:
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
        sensor_id = None
        if (now_ms - self.ts_temp_ida) > self.timeout_ms or (now_ms - self.ts_temp_volta) > self.timeout_ms or (now_ms - self.ts_vazao) > self.timeout_ms:
            st = "error"; err = "timeout_sensor"
            if (now_ms - self.ts_temp_ida) > self.timeout_ms: sensor_id = TEMP_IDA_UUID
            elif (now_ms - self.ts_temp_volta) > self.timeout_ms: sensor_id = TEMP_VOLTA_UUID
            elif (now_ms - self.ts_vazao) > self.timeout_ms: sensor_id = FLOW_UUID
        elif self.last_temp_ida is not None and self.last_temp_volta is not None and self.last_temp_volta >= self.last_temp_ida:
            st = "error"; err = "temp_return_gt_supply"; sensor_id = TEMP_VOLTA_UUID
        if st == "ok":
            lpm = 0.0 if self.last_vazao is None else float(self.last_vazao)
            deltaT = 0.0
            if self.last_temp_ida is not None and self.last_temp_volta is not None:
                deltaT = max(0.0, float(self.last_temp_ida) - float(self.last_temp_volta))
            pkw = (lpm / 60.0) * 4.186 * deltaT
            ekwh = pkw * (self.sending_interval_sec / 3600.0)
            gas_m3 = (lpm * self.sending_interval_sec) / 60.0 / 1000.0
            tel = {
                "device_uuid": CENTRAL_UUID,
                "timestamp": now_ms,
                "temperatura_ida": self.last_temp_ida,
                "temperatura_volta": self.last_temp_volta,
                "vazao_lpm": self.last_vazao,
                "potencia_kw": pkw,
                "energia_kwh": ekwh,
                "energy_kwh": ekwh,
                "calculated_kwh": ekwh,
                "gas_m3": gas_m3,
            }
            self.client.publish(topic_telemetry(CENTRAL_UUID), json.dumps(tel))
            print(f"[CENTRAL][TEL] {tel}")
        st_doc = {"device_uuid": CENTRAL_UUID, "timestamp": now_ms, "status": st}
        if err:
            st_doc["error"] = err
        if sensor_id:
            st_doc["sensor_id"] = sensor_id
        self.client.publish(topic_status(CENTRAL_UUID), json.dumps(st_doc))
        self.last_publish = now_ms

def make_client(cid):
    c = mqtt.Client(client_id=cid, clean_session=True)
    c.connect(BROKER_HOST, BROKER_PORT, keepalive=30)
    print(f"[MQTT] conectado cid={cid} host={BROKER_HOST}:{BROKER_PORT}")
    return c

class SensorFlow:
    def __init__(self):
        self.client = make_client("sensor-flow")
        self.reading_interval_sec = 1
        self.sending_interval_sec = 1
        self.last_calc = 0
        self.last_send = 0
        self.down_until = 0

        def on_cfg(_c, _u, msg):
            try:
                d = json.loads(msg.payload.decode("utf-8"))
            except Exception:
                return
            r = d.get("reading_interval_sec", self.reading_interval_sec)
            s = d.get("sending_interval_sec", self.sending_interval_sec)
            self.reading_interval_sec = int(r)
            self.sending_interval_sec = int(s)
            print(f"[CFG][FLOW] reading={self.reading_interval_sec}s sending={self.sending_interval_sec}s")
        self.client.subscribe(topic_config(BASE_UUID))
        self.client.on_message = on_cfg
        self.client.loop_start()

    def run(self):
        lpm = 12.34
        while True:
            now = int(time.time()*1000)
            if now < self.down_until:
                if (self.down_until - now) % 1000 < 50:
                    print("[FLOW] down simulado")
                time.sleep(0.1)
                continue
            if now - self.last_calc >= self.reading_interval_sec*1000:
                self.last_calc = now
            if now - self.last_send >= self.sending_interval_sec*1000:
                tel = {"device_uuid": FLOW_UUID, "timestamp": now, "flow_rate_lpm": lpm, "vazao_lpm": lpm}
                self.client.publish(topic_telemetry(FLOW_UUID), json.dumps(tel))
                print(f"[FLOW][TEL] {tel}")
                self.last_send = now
            time.sleep(0.05)

class SensorTemp:
    def __init__(self, cid, uuid, base_temp):
        self.client = make_client(cid)
        self.reading_interval_sec = 2
        self.sending_interval_sec = 2
        self.last_read = 0
        self.last_send = 0
        self.uuid = uuid
        self.base_temp = base_temp
        self.down_until = 0

        def on_cfg(_c, _u, msg):
            try:
                d = json.loads(msg.payload.decode("utf-8"))
            except Exception:
                return
            r = d.get("reading_interval_sec", self.reading_interval_sec)
            s = d.get("sending_interval_sec", self.sending_interval_sec)
            self.reading_interval_sec = int(r)
            self.sending_interval_sec = int(s)
            print(f"[CFG][{cid}] reading={self.reading_interval_sec}s sending={self.sending_interval_sec}s")
        self.client.subscribe(topic_config(BASE_UUID))
        self.client.on_message = on_cfg
        self.client.loop_start()

    def run_ida(self):
        while True:
            now = int(time.time()*1000)
            if now < self.down_until:
                time.sleep(0.1)
                continue
            if now - self.last_read >= self.reading_interval_sec*1000:
                self.last_read = now
            if now - self.last_send >= self.sending_interval_sec*1000:
                t = self.base_temp
                tel = {"device_uuid": self.uuid, "timestamp": now, "temperature_ida": t}
                self.client.publish(topic_telemetry(self.uuid), json.dumps(tel))
                print(f"[TEMP_IDA][TEL] {tel}")
                self.last_send = now
            time.sleep(0.05)

    def run_volta(self):
        while True:
            now = int(time.time()*1000)
            if now < self.down_until:
                time.sleep(0.1)
                continue
            if now - self.last_read >= self.reading_interval_sec*1000:
                self.last_read = now
            if now - self.last_send >= self.sending_interval_sec*1000:
                t = self.base_temp
                tel = {"device_uuid": self.uuid, "timestamp": now, "temperature_volta": t}
                self.client.publish(topic_telemetry(self.uuid), json.dumps(tel))
                print(f"[TEMP_VOLTA][TEL] {tel}")
                self.last_send = now
            time.sleep(0.05)

def main():
    central = make_client("central")
    agg = CentralAgg(central)
    central.on_message = agg.on_message
    central.subscribe("comgas/prototype/+/telemetry")
    central.loop_start()

    flow = SensorFlow()
    temp_ida = SensorTemp("temp-ida", TEMP_IDA_UUID, 73.8)
    temp_volta = SensorTemp("temp-volta", TEMP_VOLTA_UUID, 68.1)

    th_flow = threading.Thread(target=flow.run, daemon=True)
    th_ida = threading.Thread(target=temp_ida.run_ida, daemon=True)
    th_volta = threading.Thread(target=temp_volta.run_volta, daemon=True)
    th_flow.start(); th_ida.start(); th_volta.start()

    start = time.time()
    while time.time() - start < 45:
        elapsed = time.time() - start
        if 8 < elapsed < 12:
            cfg = {"reading_interval_sec": 1, "sending_interval_sec": 3}
            central.publish(topic_config(BASE_UUID), json.dumps(cfg))
            print(f"[CFG][PUB] {cfg}")
        if 18 < elapsed < 22:
            cfg = {"reading_interval_sec": 1, "sending_interval_sec": 1}
            central.publish(topic_config(BASE_UUID), json.dumps(cfg))
            print(f"[CFG][PUB] {cfg}")
        if 15 < elapsed < 27:
            flow.down_until = int(time.time()*1000) + 12000
            print("[FLOW] iniciando down de 12s")
        if 30 < elapsed < 34:
            temp_volta.base_temp = 80.0
            print("[TEMP_VOLTA] inconsistencia provocada: volta >= ida")
        agg.publish_cycle()
        now_ms = int(time.time()*1000)
        st = "ok"
        err = None
        if (now_ms - agg.ts_temp_ida) > agg.timeout_ms or (now_ms - agg.ts_temp_volta) > agg.timeout_ms or (now_ms - agg.ts_vazao) > agg.timeout_ms:
            st = "error"; err = "timeout_sensor"
        elif agg.last_temp_ida is not None and agg.last_temp_volta is not None and agg.last_temp_volta >= agg.last_temp_ida:
            st = "error"; err = "temp_return_gt_supply"
        print(f"[CENTRAL][STATE] ida={agg.last_temp_ida} volta={agg.last_temp_volta} vazao={agg.last_vazao} status={st} err={err}")
        time.sleep(0.25)

    central.loop_stop()
    central.disconnect()

if __name__ == "__main__":
    main()
