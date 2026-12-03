# Navaja de Red 🔪📡

Navaja suiza **defensiva/diagnóstica** de red para Android, vía **Termux**.
Funciona con el **WiFi interno** del teléfono — **sin adaptador externo y sin root**.

## ⚖️ Uso legal (léelo)

Esta herramienta es para auditar redes **tuyas o donde tengas autorización
explícita** (idealmente por escrito de IT/seguridad). Escanear una red ajena
sin permiso —aunque sea solo "mirar"— puede ser delito. Trabajar en un lugar
**no** equivale a tener permiso para escanear su red.

**No incluye ataques** (deauth, captura de handshakes, cracking). Eso requiere
hardware externo y autorización formal; no es el propósito de esta navaja.

## ¿Qué hace?

| Opción | Función |
|--------|---------|
| 1 | **Info de la red**: SSID, BSSID, señal, IP, gateway, DNS, MAC del router |
| 2 | **Inventario**: descubre qué dispositivos están conectados (IP + MAC) |
| 3 | **Puertos**: escaneo TCP de puertos comunes de un host |
| 4 | **Amenazas**: detecta *evil twin* (AP gemelo) y *ARP spoofing*, y vigila si cambia el MAC del gateway |
| 5 | **Reporte**: guarda todo lo visto en un `.txt` en tu carpeta de inicio |

## Instalación (una sola vez)

1. Instala **Termux** desde **F-Droid** (la versión de Play Store está
   desactualizada): https://f-droid.org/packages/com.termux/
2. Opcional pero recomendado: instala también **Termux:API** desde F-Droid
   (da acceso a SSID/BSSID/escaneo WiFi).
3. Abre Termux y ejecuta:

   ```bash
   pkg update -y
   pkg install -y python iproute2 iputils termux-api
   ```

4. Copia `navaja.py` a tu teléfono. La forma más fácil:

   ```bash
   # dentro de Termux, pega el archivo donde lo tengas y muévelo, o:
   termux-setup-storage          # da acceso al almacenamiento
   cp /sdcard/Download/navaja.py ~/
   ```

## Uso

```bash
python ~/navaja.py
```

Te sale un menú. Empieza por la opción **1** (info de la red) y luego la **2**
(inventario). Ejecuta la **4** (amenazas) de vez en cuando: la primera vez
guarda una "línea base" de tu red, y en adelante te avisa si el MAC del router
cambia (señal típica de un ataque MITM).

## Notas

- Sin **Termux:API** sigue funcionando, pero no verá SSID/BSSID ni podrá
  detectar *evil twin* (esos datos los da la API de Android).
- El inventario escanea el rango `/24` de tu red (hasta 254 direcciones);
  tarda entre 10 y 30 segundos.
- La detección de amenazas da **indicios**, no certezas: un BSSID extra puede
  ser un repetidor legítimo. Úsala como alerta temprana, no como veredicto.

## ¿Y si quiero la parte ofensiva (wifite de verdad)?

El chip WiFi interno de Android **no** hace modo monitor ni inyección de
paquetes de forma fiable. Para auditoría ofensiva real (con autorización)
necesitas:

- Un **adaptador WiFi USB** compatible (chip Atheros/Ralink) + cable OTG, y
- **Kali NetHunter** en el teléfono, o una laptop con **Kali Linux**.

Eso ya es otro proyecto y otro presupuesto (~$25–40 USD de adaptador).
