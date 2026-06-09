# 🎓 Práctica 6 — Sistema de Certificación Académica Blockchain

## Estructura del proyecto
```
practica6-blockchain/
├── blockchain/                  ← Smart Contract + Hardhat
│   ├── contracts/
│   │   └── Certificados.sol     ← El contrato inteligente
│   ├── scripts/
│   │   └── deploy.js            ← Script para desplegar
│   ├── test/
│   │   └── Certificados.test.js ← Pruebas automatizadas
│   ├── hardhat.config.js        ← Configuración de Hardhat
│   └── package.json
│
└── frontend/                    ← Aplicación React (DApp)
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── contracts/
    │   │   └── config.js        ← ABI + dirección del contrato
    │   ├── App.jsx              ← Interfaz principal
    │   └── index.js
    └── package.json
```

---

## ⚙️ PASO 1 — Instalar dependencias del blockchain

Abre VS Code, luego abre la terminal integrada (`Ctrl + ñ`):

```bash
cd practica6-blockchain/blockchain
npm install
```

---

## ⚙️ PASO 2 — Compilar el Smart Contract

```bash
npx hardhat compile
```

✅ Debe decir: `Compiled 1 Solidity file successfully`

Si hay error de descarga del compilador, ejecuta esto primero:
```bash
npx hardhat compile --force
```

---

## ⚙️ PASO 3 — Levantar la blockchain local

**Abre una nueva terminal** (click en el `+` de terminales en VS Code) y ejecuta:

```bash
cd practica6-blockchain/blockchain
npx hardhat node
```

Verás esto (copia las private keys para MetaMask):
```
Accounts
========
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (10000 ETH)
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

Account #1: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 (10000 ETH)
Private Key: 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
```

⚠️ **NO CIERRES ESTA TERMINAL** — debe quedar corriendo siempre.

---

## ⚙️ PASO 4 — Desplegar el contrato

En la **primera terminal** (no en la del nodo):

```bash
cd practica6-blockchain/blockchain
npx hardhat run scripts/deploy.js --network localhost
```

Verás:
```
✅ Contrato desplegado exitosamente!
📍 Direccion del contrato: 0x5FbDB2315678afecb367f032d93F642f64180aa3
```

**IMPORTANTE**: Copia esa dirección.

---

## ⚙️ PASO 5 — Actualizar la dirección en el frontend

Abre el archivo: `frontend/src/contracts/config.js`

Busca esta línea y reemplaza con tu dirección:
```javascript
export const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
//                               ↑ Reemplaza con la dirección que obtuviste
```

---

## ⚙️ PASO 6 — Configurar MetaMask

1. Abre MetaMask en Chrome → Click en el selector de redes (arriba)
2. Click en **"Agregar red"** → **"Agregar red manualmente"**
3. Ingresa estos datos exactos:

| Campo | Valor |
|---|---|
| Nombre de la red | `Hardhat Local` |
| URL RPC nueva | `http://127.0.0.1:8545` |
| ID de cadena | `31337` |
| Símbolo de moneda | `ETH` |

4. Guarda y selecciona la red "Hardhat Local"

5. **Importar cuenta con fondos:**
   - MetaMask → click en el ícono de cuenta → "Importar cuenta"
   - Pega la Private Key #0 de Hardhat:
     `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`
   - Esta cuenta tiene 10,000 ETH de prueba y es el ADMIN

---

## ⚙️ PASO 7 — Instalar y levantar el frontend

En una **nueva terminal**:

```bash
cd practica6-blockchain/frontend
npm install
npm start
```

Se abrirá automáticamente en: `http://localhost:3000`

---

## ⚙️ PASO 8 — Ejecutar las pruebas automatizadas

```bash
cd practica6-blockchain/blockchain
npx hardhat test
```

Deben pasar todos los tests ✅

---

## 🧪 Secuencia de prueba manual

1. **Conectar MetaMask** → click en "Conectar MetaMask"
2. **Emitir**: llena los campos + carga cualquier PDF → "Registrar en Blockchain"
3. **Verificar válido**: mismo código + mismo PDF → debe decir ✅ VÁLIDO
4. **Verificar inválido**: mismo código + PDF diferente → debe decir ❌ INVÁLIDO
5. **Consultar historial**: ingresa el código → ver todos los datos
6. **Revocar**: ingresa código + motivo → "Revocar Certificado"
7. **Verificar revocado**: mismo código → debe decir REVOCADO

---

## ❓ Errores comunes

| Error | Solución |
|---|---|
| `Could not connect to network` | Asegúrate de que `npx hardhat node` esté corriendo |
| `No eres un emisor autorizado` | Conecta MetaMask con la cuenta #0 (la admin) |
| `MetaMask no instalado` | Instala la extensión en Chrome desde metamask.io |
| `nonce too high` | En MetaMask → Configuración → Avanzado → Reiniciar cuenta |
| El contrato no responde | Verifica que CONTRACT_ADDRESS en config.js sea la correcta |
