#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Navaja de Red  -  Auditoría y defensa de red desde Android (Termux)
===================================================================

Herramienta DEFENSIVA / DIAGNÓSTICA. Funciona con el WiFi interno del
teléfono, sin adaptador externo y sin root.

Qué hace:
  1. Info de la red a la que estás conectado (SSID, IP, gateway, DNS).
  2. Inventario de dispositivos conectados a esa red (host discovery).
  3. Escaneo de puertos TCP de un host concreto.
  4. Detección de amenazas: evil twin (AP gemelo) y ARP spoofing,
     más vigilancia del MAC del gateway (línea base).
  5. Guardar un reporte en texto.

Qué NO hace (a propósito): deauth, captura de handshakes, cracking de
contraseñas ni ningún ataque. Eso requiere hardware externo y, sobre
todo, autorización por escrito del dueño de la red.

USO LEGAL: ejecútala solo en redes tuyas o donde tengas permiso
explícito. Escanear una red ajena sin autorización puede ser delito.
"""

import concurrent.futures
import ipaddress
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import time
from datetime import datetime

# ---------------------------------------------------------------------------
# Utilidades de consola
# ---------------------------------------------------------------------------

class C:
    """Colores ANSI (se desactivan si la salida no es una terminal)."""
    _on = sys.stdout.isatty()
    R = "\033[91m" if _on else ""
    G = "\033[92m" if _on else ""
    Y = "\033[93m" if _on else ""
    B = "\033[94m" if _on else ""
    C_ = "\033[96m" if _on else ""
    BOLD = "\033[1m" if _on else ""
    END = "\033[0m" if _on else ""


STATE_DIR = os.path.expanduser("~/.navaja_red")
STATE_FILE = os.path.join(STATE_DIR, "baseline.json")
REPORT_LINES = []


def log(line="", color=""):
    """Imprime en pantalla y guarda para el reporte (sin colores)."""
    print(f"{color}{line}{C.END}" if color else line)
    # quitar códigos de color para el reporte
    REPORT_LINES.append(re.sub(r"\033\[[0-9;]*m", "", line))


def run(cmd, timeout=15):
    """Ejecuta un comando y devuelve stdout (str) o '' si falla."""
    try:
        out = subprocess.run(
            cmd, capture_output=True, text=True, timeout=timeout
        )
        return out.stdout.strip()
    except (subprocess.TimeoutExpired, FileNotFoundError, OSError):
        return ""


def have(binary):
    return shutil.which(binary) is not None


def load_state():
    try:
        with open(STATE_FILE) as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError, OSError):
        return {}


def save_state(state):
    os.makedirs(STATE_DIR, exist_ok=True)
    try:
        with open(STATE_FILE, "w") as f:
            json.dump(state, f, indent=2)
    except OSError as e:
        log(f"No pude guardar la línea base: {e}", C.Y)


# ---------------------------------------------------------------------------
# Lectura de información de red
# ---------------------------------------------------------------------------

def termux_json(cmd):
    """Llama a un comando termux-api que devuelve JSON."""
    raw = run([cmd])
    if not raw:
        return None
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return None


def get_wifi_info():
    """SSID / BSSID / IP vía termux-api si está disponible."""
    info = {}
    data = termux_json("termux-wifi-connectioninfo")
    if data:
        info["ssid"] = str(data.get("ssid", "")).strip('"') or "?"
        info["bssid"] = data.get("bssid", "?")
        info["ip"] = data.get("ip", "")
        info["freq"] = data.get("frequency_mhz", data.get("frequency", "?"))
        info["rssi"] = data.get("rssi", "?")
        info["link_speed"] = data.get("link_speed_mbps", "?")
    return info


def get_ip_and_gateway():
    """Devuelve (ip_local, gateway, interfaz) usando 'ip route'."""
    ip_local = gateway = iface = None
    route = run(["ip", "route", "get", "8.8.8.8"])
    if route:
        m_gw = re.search(r"via (\d+\.\d+\.\d+\.\d+)", route)
        m_ip = re.search(r"src (\d+\.\d+\.\d+\.\d+)", route)
        m_if = re.search(r"dev (\S+)", route)
        gateway = m_gw.group(1) if m_gw else None
        ip_local = m_ip.group(1) if m_ip else None
        iface = m_if.group(1) if m_if else None
    # Respaldo si 'ip route get' no funcionó
    if not ip_local:
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            s.connect(("8.8.8.8", 80))
            ip_local = s.getsockname()[0]
            s.close()
        except OSError:
            pass
    if not gateway:
        default = run(["ip", "route", "show", "default"])
        m = re.search(r"via (\d+\.\d+\.\d+\.\d+)", default)
        gateway = m.group(1) if m else None
    return ip_local, gateway, iface


def get_dns():
    servers = []
    # getprop (Android) suele exponer net.dns1 / net.dns2
    for key in ("net.dns1", "net.dns2"):
        val = run(["getprop", key])
        if val:
            servers.append(val)
    # resolv.conf como respaldo
    try:
        with open("/etc/resolv.conf") as f:
            for ln in f:
                if ln.startswith("nameserver"):
                    servers.append(ln.split()[1])
    except OSError:
        pass
    return list(dict.fromkeys(servers))  # únicos, en orden


def get_neighbors():
    """Tabla ARP/vecinos: lista de (ip, mac)."""
    pairs = []
    out = run(["ip", "neigh"])
    for ln in out.splitlines():
        m = re.search(r"(\d+\.\d+\.\d+\.\d+).*?([0-9a-f]{2}(?::[0-9a-f]{2}){5})",
                      ln, re.I)
        if m:
            pairs.append((m.group(1), m.group(2).lower()))
    return pairs


def mac_vendor(mac):
    """Prefijo OUI legible (no resuelve el fabricante sin base de datos)."""
    return mac.upper()[:8] if mac else "?"


# ---------------------------------------------------------------------------
# 1. Info de la red
# ---------------------------------------------------------------------------

def accion_info_red():
    banner("INFO DE LA RED ACTUAL")
    wifi = get_wifi_info()
    ip_local, gateway, iface = get_ip_and_gateway()

    if wifi:
        log(f"  SSID (red WiFi)   : {wifi.get('ssid','?')}", C.G)
        log(f"  BSSID (MAC del AP): {wifi.get('bssid','?')}")
        log(f"  Señal (RSSI)      : {wifi.get('rssi','?')} dBm")
        log(f"  Frecuencia        : {wifi.get('freq','?')} MHz")
        log(f"  Velocidad enlace  : {wifi.get('link_speed','?')} Mbps")
    else:
        log("  (termux-api no disponible: instala 'pkg install termux-api'", C.Y)
        log("   y la app Termux:API para ver SSID/BSSID.)", C.Y)

    log(f"  IP local          : {ip_local or '?'}")
    log(f"  Gateway (router)  : {gateway or '?'}")
    log(f"  Interfaz          : {iface or '?'}")
    dns = get_dns()
    log(f"  DNS               : {', '.join(dns) if dns else '?'}")

    if gateway:
        gw_mac = next((m for ip, m in get_neighbors() if ip == gateway), None)
        if gw_mac:
            log(f"  MAC del gateway   : {gw_mac}")
    return ip_local, gateway


# ---------------------------------------------------------------------------
# 2. Inventario de dispositivos (host discovery)
# ---------------------------------------------------------------------------

def ping_host(ip):
    """Un ping rápido. Devuelve ip si responde, si no None."""
    # -c1 un paquete, -W1 un segundo de espera
    r = subprocess.run(["ping", "-c", "1", "-W", "1", ip],
                        capture_output=True)
    return ip if r.returncode == 0 else None


def tcp_probe(ip, ports=(80, 443, 22, 445, 139, 8080)):
    """Si el ping falla, intenta un par de puertos comunes."""
    for p in ports:
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            s.settimeout(0.4)
            if s.connect_ex((ip, p)) == 0:
                s.close()
                return ip
            s.close()
        except OSError:
            pass
    return None


def accion_inventario(ip_local=None, gateway=None):
    banner("INVENTARIO DE DISPOSITIVOS EN LA RED")
    if not ip_local:
        ip_local, gateway, _ = get_ip_and_gateway()
    if not ip_local:
        log("No pude determinar tu IP local. ¿Estás conectado a WiFi?", C.R)
        return

    net = ipaddress.ip_network(f"{ip_local}/24", strict=False)
    hosts = [str(h) for h in net.hosts()]
    log(f"Escaneando {net} ({len(hosts)} direcciones)...", C.C_)
    log("Esto tarda ~10-30 s. Solo redes autorizadas.\n", C.Y)

    vivos = {}
    t0 = time.time()
    with concurrent.futures.ThreadPoolExecutor(max_workers=64) as ex:
        for ip in filter(None, ex.map(ping_host, hosts)):
            vivos[ip] = None
    # Segunda pasada TCP para los que no respondieron a ping
    faltan = [ip for ip in hosts if ip not in vivos]
    with concurrent.futures.ThreadPoolExecutor(max_workers=64) as ex:
        for ip in filter(None, ex.map(tcp_probe, faltan)):
            vivos[ip] = None

    # Asociar MAC desde la tabla de vecinos
    neigh = dict(get_neighbors())
    for ip in vivos:
        vivos[ip] = neigh.get(ip, "?")

    log(f"\nDispositivos activos: {len(vivos)} "
        f"(en {time.time()-t0:.1f}s)\n", C.G)
    log(f"  {'IP':<16}{'MAC':<20}{'Rol'}")
    log(f"  {'-'*16}{'-'*20}{'-'*12}")
    for ip in sorted(vivos, key=lambda x: tuple(map(int, x.split(".")))):
        rol = ""
        if ip == gateway:
            rol = "<- router"
        elif ip == ip_local:
            rol = "<- este teléfono"
        log(f"  {ip:<16}{vivos[ip]:<20}{rol}")
    return vivos


# ---------------------------------------------------------------------------
# 3. Escaneo de puertos
# ---------------------------------------------------------------------------

COMMON_PORTS = {
    21: "FTP", 22: "SSH", 23: "Telnet", 25: "SMTP", 53: "DNS",
    80: "HTTP", 110: "POP3", 135: "RPC", 139: "NetBIOS", 143: "IMAP",
    443: "HTTPS", 445: "SMB", 554: "RTSP", 631: "IPP", 993: "IMAPS",
    995: "POP3S", 1723: "PPTP", 3306: "MySQL", 3389: "RDP",
    5000: "UPnP", 5900: "VNC", 8080: "HTTP-alt", 8443: "HTTPS-alt",
    9100: "Impresora",
}


def scan_port(ip, port, timeout=0.6):
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(timeout)
        ok = s.connect_ex((ip, port)) == 0
        s.close()
        return port if ok else None
    except OSError:
        return None


def accion_puertos():
    banner("ESCANEO DE PUERTOS (TCP)")
    objetivo = input("  IP a escanear (ej. 192.168.1.1): ").strip()
    try:
        ipaddress.ip_address(objetivo)
    except ValueError:
        log("IP inválida.", C.R)
        return
    log(f"\nEscaneando {len(COMMON_PORTS)} puertos comunes de {objetivo}...",
        C.C_)
    log("Solo hosts que te pertenecen o estás autorizado a probar.\n", C.Y)

    abiertos = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=50) as ex:
        futs = {ex.submit(scan_port, objetivo, p): p for p in COMMON_PORTS}
        for fut in concurrent.futures.as_completed(futs):
            p = fut.result()
            if p:
                abiertos.append(p)

    if abiertos:
        log(f"Puertos abiertos en {objetivo}:\n", C.G)
        for p in sorted(abiertos):
            log(f"  {p:<6}{COMMON_PORTS.get(p,'?')}")
    else:
        log("No se encontraron puertos comunes abiertos.", C.Y)


# ---------------------------------------------------------------------------
# 4. Detección de amenazas
# ---------------------------------------------------------------------------

def accion_amenazas():
    banner("DETECCIÓN DE AMENAZAS")
    wifi = get_wifi_info()
    ip_local, gateway, _ = get_ip_and_gateway()
    ssid = wifi.get("ssid") if wifi else None
    alertas = []

    # --- Evil twin: mismo SSID con varios BSSID -----------------------------
    scan = termux_json("termux-wifi-scaninfo")
    if scan and ssid and ssid != "?":
        bssids = [ap.get("bssid") for ap in scan
                  if str(ap.get("ssid", "")).strip('"') == ssid]
        bssids = [b for b in bssids if b]
        if len(set(bssids)) > 1:
            alertas.append(
                f"Posible EVIL TWIN: la red '{ssid}' se anuncia desde "
                f"{len(set(bssids))} BSSID distintos: {sorted(set(bssids))}. "
                f"Puede ser legítimo (varios APs) o un AP falso.")
        else:
            log(f"  [ok] '{ssid}' se anuncia desde un solo BSSID.", C.G)
    else:
        log("  (Instala termux-api para la detección de evil twin.)", C.Y)

    # --- ARP spoofing: dos IPs con la misma MAC -----------------------------
    neigh = get_neighbors()
    por_mac = {}
    for ip, mac in neigh:
        por_mac.setdefault(mac, []).append(ip)
    for mac, ips in por_mac.items():
        if len(ips) > 1:
            alertas.append(
                f"Posible ARP SPOOFING: la MAC {mac} responde por varias "
                f"IPs {ips}. Un atacante podría estar suplantando hosts.")

    # --- Vigilancia del gateway (línea base) --------------------------------
    gw_mac = next((m for ip, m in neigh if ip == gateway), None)
    if gateway and gw_mac and ssid:
        state = load_state()
        key = f"{ssid}"
        base = state.get(key)
        if base is None:
            state[key] = {"gateway": gateway, "gw_mac": gw_mac,
                          "visto": datetime.now().isoformat()}
            save_state(state)
            log(f"  [base] Guardé la línea base de '{ssid}': "
                f"gateway {gateway} -> {gw_mac}.", C.C_)
        else:
            if base.get("gw_mac") and base["gw_mac"] != gw_mac:
                alertas.append(
                    f"El MAC del gateway de '{ssid}' CAMBIÓ: antes "
                    f"{base['gw_mac']}, ahora {gw_mac}. Señal clásica de "
                    f"ataque MITM/evil twin (o cambiaron el router).")
            else:
                log(f"  [ok] MAC del gateway sin cambios ({gw_mac}).", C.G)

    log("")
    if alertas:
        log("  SE DETECTARON SEÑALES SOSPECHOSAS:\n", C.R + C.BOLD)
        for a in alertas:
            log(f"  [!] {a}\n", C.R)
    else:
        log("  No se detectaron anomalías evidentes.", C.G + C.BOLD)
        log("  (La ausencia de alertas no garantiza que la red sea segura.)",
            C.Y)


# ---------------------------------------------------------------------------
# 5. Reporte
# ---------------------------------------------------------------------------

def accion_reporte():
    banner("GUARDAR REPORTE")
    nombre = f"reporte_red_{datetime.now():%Y%m%d_%H%M%S}.txt"
    ruta = os.path.join(os.path.expanduser("~"), nombre)
    try:
        with open(ruta, "w") as f:
            f.write("NAVAJA DE RED - Reporte\n")
            f.write(f"Generado: {datetime.now():%Y-%m-%d %H:%M:%S}\n")
            f.write("=" * 60 + "\n\n")
            f.write("\n".join(REPORT_LINES))
        log(f"Reporte guardado en:\n  {ruta}", C.G)
    except OSError as e:
        log(f"No pude guardar el reporte: {e}", C.R)


# ---------------------------------------------------------------------------
# Menú principal
# ---------------------------------------------------------------------------

def banner(titulo):
    log("")
    log("=" * 60, C.B)
    log(f"  {titulo}", C.B + C.BOLD)
    log("=" * 60, C.B)


def check_entorno():
    faltan = [b for b in ("ip", "ping") if not have(b)]
    if faltan:
        log("Faltan herramientas básicas: " + ", ".join(faltan), C.Y)
        log("En Termux: pkg install iputils iproute2\n", C.Y)


def menu():
    os.system("clear" if os.name != "nt" else "cls")
    log(C.BOLD + C.C_ + r"""
   _   _                       _        _      ___         _
  | \ | | __ ___   ____ _  ___| |_ __ _| | ___|  _ \ ___ __| |
  |  \| |/ _` \ \ / / _` |/ _ \ __/ _` | |/ _ \ |_) / _ \/ _` |
  | |\  | (_| |\ V / (_| |  __/ || (_| | |  __/  _ <  __/ (_| |
  |_| \_|\__,_| \_/ \__,_|\___|\__\__,_|_|\___|_| \_\___|\__,_|
""" + C.END)
    log("  Auditoría y defensa de red desde Android (Termux)", C.C_)
    log("  Uso SOLO en redes propias o autorizadas.\n", C.Y)
    check_entorno()

    ip_local = gateway = None
    while True:
        log("")
        log("  1) Info de la red actual")
        log("  2) Inventario de dispositivos (quién está conectado)")
        log("  3) Escaneo de puertos de un host")
        log("  4) Detección de amenazas (evil twin / ARP spoof)")
        log("  5) Guardar reporte de esta sesión")
        log("  0) Salir")
        try:
            op = input(f"\n  {C.BOLD}Opción > {C.END}").strip()
        except (EOFError, KeyboardInterrupt):
            log("\nHasta luego.", C.C_)
            return

        if op == "1":
            ip_local, gateway = accion_info_red()
        elif op == "2":
            accion_inventario(ip_local, gateway)
        elif op == "3":
            accion_puertos()
        elif op == "4":
            accion_amenazas()
        elif op == "5":
            accion_reporte()
        elif op == "0":
            log("\nHasta luego.", C.C_)
            return
        else:
            log("Opción no válida.", C.Y)


if __name__ == "__main__":
    try:
        menu()
    except KeyboardInterrupt:
        print("\nInterrumpido.")
