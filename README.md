# Counter-Strike 1.6 — macOS Edition (`de_dust2`)

Clon 3D fluido de **Counter-Strike 1.6** optimizado para **macOS (Apple Silicon e Intel)** a **60–120 FPS**, con mapa `de_dust2`, armas clásicas, retroceso, compra con `B`, bots 5v5, radar y bomba C4.

## Instalación en tu Mac

### Opción 1: Descargar el instalador `.dmg` (más fácil)
1. Ve a la pestaña **[Releases](../../releases)** de este repositorio.
2. Descarga `Counter-Strike 1.6-1.0.0-arm64.dmg` (Mac con chip M1/M2/M3/M4) o `Counter-Strike 1.6-1.0.0.dmg` (Mac Intel).
3. Abre el `.dmg` y arrastra **Counter-Strike 1.6** a **Aplicaciones**.
4. Si macOS pide permiso la primera vez (app sin firma de Apple), ejecuta una vez en Terminal:
   ```bash
   xattr -cr "/Applications/Counter-Strike 1.6.app"
   ```

### Opción 2: Instalar desde Terminal en 1 comando
```bash
git clone https://github.com/falbarra/counter-strike-16-mac.git && cd counter-strike-16-mac && ./install-mac.sh
```
Esto compila `Counter-Strike 1.6.app` nativamente para tu Mac, lo instala en `/Applications` y lo abre automáticamente.

## Controles
- **WASD**: Moverse · **Space**: Saltar · **Ctrl / C**: Agacharse · **Shift**: Caminar
- **Click Izq**: Disparar · **Click Der / F**: Mira AWP (2x/4x) / Silenciador M4A1-USP / Puñalada
- **R**: Recargar · **1–5**: Cambiar arma · **B**: Menú de Compra · **E**: Plantar / Desactivar C4 · **Tab**: Marcador
