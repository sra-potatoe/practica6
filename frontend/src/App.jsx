import { useState } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "./contracts/config";

// ─────────────────────────────────────────────────────────────
// COMPONENTE PRINCIPAL
// ─────────────────────────────────────────────────────────────
export default function App() {

  // ── Estado de conexión ──────────────────────────────────────
  const [cuenta, setCuenta]     = useState(null);   // dirección wallet conectada
  const [contrato, setContrato] = useState(null);   // instancia del contrato
  const [esAdmin, setEsAdmin]   = useState(false);  // si la cuenta es admin

  // ── Pestaña activa ──────────────────────────────────────────
  const [tab, setTab] = useState("emitir");

  // ── Resultado de operaciones ────────────────────────────────
  const [resultado, setResultado] = useState(null); // { tipo: "ok"|"error"|"info", msg: "..." }
  const [cargando, setCargando]   = useState(false);

  // ── Formulario: Emitir ──────────────────────────────────────
  const [fEmitir, setFEmitir] = useState({
    codigo: "", nombre: "", carrera: "", hash: "", archivoNombre: ""
  });

  // ── Formulario: Verificar ───────────────────────────────────
  const [fVerif, setFVerif] = useState({
    codigo: "", hash: "", archivoNombre: ""
  });

  // ── Formulario: Revocar ─────────────────────────────────────
  const [fRevocar, setFRevocar] = useState({ codigo: "", motivo: "" });

  // ── Formulario: Consultar ───────────────────────────────────
  const [fConsultar, setFConsultar] = useState({ codigo: "" });
  const [datosCert, setDatosCert]   = useState(null);

  // ── Formulario: Emisores ────────────────────────────────────
  const [fEmisor, setFEmisor] = useState({ address: "" });

  // =============================================================
  // CONECTAR METAMASK — con verificación completa de red
  // =============================================================
  async function conectarMetaMask() {
    if (!window.ethereum) {
      setResultado({
        tipo: "error",
        msg: "❌ MetaMask no está instalado.\nDescárgalo en: https://metamask.io"
      });
      return;
    }

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);

      // PASO 1: Verificar que MetaMask está en la red Hardhat (chainId 31337)
      const network = await provider.getNetwork();
      const chainId = Number(network.chainId);

      if (chainId !== 31337) {
        // Intentar cambiar la red automáticamente
        try {
          await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: "0x7A69" }], // 31337 en hex
          });
        } catch (switchError) {
          // Si la red no existe en MetaMask, pedirle que la agregue
          if (switchError.code === 4902) {
            try {
              await window.ethereum.request({
                method: "wallet_addEthereumChain",
                params: [{
                  chainId: "0x7A69",
                  chainName: "Hardhat Local",
                  rpcUrls: ["http://127.0.0.1:8545"],
                  nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 }
                }],
              });
            } catch (addError) {
              setResultado({
                tipo: "error",
                msg: "❌ No se pudo agregar la red Hardhat.\n\nAgréga la manualmente en MetaMask:\n• Nombre: Hardhat Local\n• URL RPC: http://127.0.0.1:8545\n• Chain ID: 31337\n• Símbolo: ETH"
              });
              return;
            }
          } else {
            setResultado({
              tipo: "error",
              msg: `❌ Red incorrecta (estás en chainId ${chainId}).\n\nCambia a la red "Hardhat Local" en MetaMask.\n• URL RPC: http://127.0.0.1:8545\n• Chain ID: 31337`
            });
            return;
          }
        }
      }

      // PASO 2: Solicitar acceso a la wallet
      await provider.send("eth_requestAccounts", []);
      const signer  = await provider.getSigner();
      const address = await signer.getAddress();

      // PASO 3: Verificar que el contrato existe en esa dirección
      const codigo = await provider.getCode(CONTRACT_ADDRESS);
      if (codigo === "0x") {
        setResultado({
          tipo: "error",
          msg: `❌ El contrato NO está desplegado en la red actual.\n\n` +
               `Solución:\n` +
               `1. Asegúrate de que "npx hardhat node" esté corriendo\n` +
               `2. Ejecuta: npx hardhat run scripts/deploy.js --network localhost\n` +
               `3. Recarga esta página\n\n` +
               `Dirección buscada: ${CONTRACT_ADDRESS}`
        });
        return;
      }

      // PASO 4: Conectar al contrato
      const instancia = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      // PASO 5: Verificar si es admin
      const adminAddress = await instancia.admin();
      const esAdminCuenta = address.toLowerCase() === adminAddress.toLowerCase();

      setCuenta(address);
      setContrato(instancia);
      setEsAdmin(esAdminCuenta);

      setResultado({
        tipo: "ok",
        msg: `✅ Conectado correctamente\n` +
             `📍 Wallet: ${address}\n` +
             `🌐 Red: Hardhat Local (chainId 31337)\n` +
             `📄 Contrato: ${CONTRACT_ADDRESS}\n` +
             `${esAdminCuenta ? "👑 Rol: ADMIN del contrato" : "👤 Rol: Emisor autorizado"}`
      });

    } catch (e) {
      // Errores específicos con mensajes claros
      if (e.code === 4001) {
        setResultado({ tipo: "error", msg: "❌ Rechazaste la conexión en MetaMask. Vuelve a intentarlo." });
      } else {
        setResultado({ tipo: "error", msg: "❌ Error inesperado: " + e.message });
      }
    }
  }

  // =============================================================
  // CALCULAR HASH SHA-256 DE UN ARCHIVO PDF
  // Usamos la API nativa del navegador (crypto.subtle) — no requiere librerías
  // =============================================================
  async function calcularHash(file) {
    const buffer      = await file.arrayBuffer();               // leer el archivo como bytes
    const hashBuffer  = await crypto.subtle.digest("SHA-256", buffer); // calcular SHA-256
    const hashArray   = Array.from(new Uint8Array(hashBuffer)); // convertir a array de bytes
    const hashHex     = hashArray
      .map(b => b.toString(16).padStart(2, "0"))                // cada byte a hex de 2 dígitos
      .join("");                                                 // juntar todo en un string
    return hashHex;
  }

  // Handler para el input de archivo en "Emitir"
  async function onArchivoEmitir(e) {
    const file = e.target.files[0];
    if (!file) return;
    const hash = await calcularHash(file);
    setFEmitir(f => ({ ...f, hash, archivoNombre: file.name }));
    setResultado({ tipo: "info", msg: `📄 Archivo cargado: ${file.name}\n🔑 SHA-256: ${hash}` });
  }

  // Handler para el input de archivo en "Verificar"
  async function onArchivoVerif(e) {
    const file = e.target.files[0];
    if (!file) return;
    const hash = await calcularHash(file);
    setFVerif(f => ({ ...f, hash, archivoNombre: file.name }));
    setResultado({ tipo: "info", msg: `📄 Archivo cargado: ${file.name}\n🔑 SHA-256: ${hash}` });
  }

  // Validación de contrato conectado
  function validarConexion() {
    if (!contrato) {
      setResultado({ tipo: "error", msg: "❌ Primero debes conectar tu wallet MetaMask." });
      return false;
    }
    return true;
  }

  // =============================================================
  // RF1: EMITIR CERTIFICADO
  // =============================================================
  async function emitirCertificado() {
    if (!validarConexion()) return;

    // Validar campos
    if (!fEmitir.codigo || !fEmitir.nombre || !fEmitir.carrera) {
      setResultado({ tipo: "error", msg: "❌ Completa todos los campos (código, nombre, carrera)." });
      return;
    }
    if (!fEmitir.hash) {
      setResultado({ tipo: "error", msg: "❌ Debes cargar el archivo PDF primero." });
      return;
    }

    setCargando(true);
    try {
      // Llamar a la función del Smart Contract
      // Esto abrirá MetaMask para confirmar la transacción
      const tx = await contrato.emitirCertificado(
        fEmitir.codigo,
        fEmitir.nombre,
        fEmitir.carrera,
        fEmitir.hash
      );

      setResultado({ tipo: "info", msg: "⏳ Transacción enviada. Esperando confirmación en la blockchain..." });

      // Esperar que el bloque sea minado
      const receipt = await tx.wait();

      setResultado({
        tipo: "ok",
        msg: `✅ ¡Certificado emitido y registrado en la blockchain!\n\n` +
             `📋 Código: ${fEmitir.codigo}\n` +
             `👤 Estudiante: ${fEmitir.nombre}\n` +
             `🎓 Carrera: ${fEmitir.carrera}\n` +
             `🔑 Hash SHA-256: ${fEmitir.hash.substring(0, 20)}...\n` +
             `⛓️  Tx Hash: ${receipt.hash}`
      });

      // Limpiar formulario
      setFEmitir({ codigo: "", nombre: "", carrera: "", hash: "", archivoNombre: "" });

    } catch (e) {
      // Los errores del contrato vienen en e.reason
      const msg = e.reason || e.message || "Error desconocido";
      setResultado({ tipo: "error", msg: "❌ " + msg });
    }
    setCargando(false);
  }

  // =============================================================
  // RF2: VERIFICAR CERTIFICADO
  // =============================================================
  async function verificarCertificado() {
    if (!validarConexion()) return;
    if (!fVerif.codigo) {
      setResultado({ tipo: "error", msg: "❌ Ingresa el código del certificado." });
      return;
    }
    if (!fVerif.hash) {
      setResultado({ tipo: "error", msg: "❌ Carga el archivo PDF a verificar." });
      return;
    }

    setCargando(true);
    try {
      // verificarCertificado es una función "view" (no modifica estado, no gasta gas)
      const [esValido, mensaje] = await contrato.verificarCertificado(fVerif.codigo, fVerif.hash);

      setResultado({
        tipo: esValido ? "ok" : "error",
        msg: esValido
          ? `✅ ${mensaje}\n\nEl documento PDF es auténtico y coincide con el registro en blockchain.`
          : `❌ ${mensaje}\n\nEl documento no es válido o fue modificado.`
      });
    } catch (e) {
      setResultado({ tipo: "error", msg: "❌ " + (e.reason || e.message) });
    }
    setCargando(false);
  }

  // =============================================================
  // RF3: REVOCAR CERTIFICADO
  // =============================================================
  async function revocarCertificado() {
    if (!validarConexion()) return;
    if (!fRevocar.codigo || !fRevocar.motivo) {
      setResultado({ tipo: "error", msg: "❌ Completa el código y el motivo de revocación." });
      return;
    }

    setCargando(true);
    try {
      const tx = await contrato.revocarCertificado(fRevocar.codigo, fRevocar.motivo);
      setResultado({ tipo: "info", msg: "⏳ Procesando revocación..." });
      await tx.wait();
      setResultado({
        tipo: "ok",
        msg: `✅ Certificado revocado correctamente.\n\n📋 Código: ${fRevocar.codigo}\n📝 Motivo: ${fRevocar.motivo}`
      });
      setFRevocar({ codigo: "", motivo: "" });
    } catch (e) {
      setResultado({ tipo: "error", msg: "❌ " + (e.reason || e.message) });
    }
    setCargando(false);
  }

  // =============================================================
  // RF4: CONSULTAR HISTORIAL
  // =============================================================
  async function consultarCertificado() {
    if (!validarConexion()) return;
    if (!fConsultar.codigo) {
      setResultado({ tipo: "error", msg: "❌ Ingresa un código de certificado." });
      return;
    }

    setCargando(true);
    setDatosCert(null);
    try {
      const cert = await contrato.consultarCertificado(fConsultar.codigo);

      // Convertir timestamp Unix a fecha legible
      const fecha = new Date(Number(cert.fechaEmision) * 1000).toLocaleString("es-BO", {
        year: "numeric", month: "long", day: "numeric",
        hour: "2-digit", minute: "2-digit"
      });

      setDatosCert({
        codigo:    cert.codigo,
        nombre:    cert.nombreEstudiante,
        carrera:   cert.carrera,
        hash:      cert.hashDocumento,
        fecha:     fecha,
        emisor:    cert.emisor,
        revocado:  cert.revocado,
        motivo:    cert.motivoRevocacion
      });

      setResultado(null); // limpiar resultado anterior
    } catch (e) {
      setResultado({ tipo: "error", msg: "❌ " + (e.reason || e.message) });
    }
    setCargando(false);
  }

  // =============================================================
  // RF5: GESTIÓN DE EMISORES
  // =============================================================
  async function agregarEmisor() {
    if (!validarConexion()) return;
    if (!fEmisor.address) {
      setResultado({ tipo: "error", msg: "❌ Ingresa la dirección de wallet del emisor." });
      return;
    }
    // Validar que sea una dirección Ethereum válida
    if (!ethers.isAddress(fEmisor.address)) {
      setResultado({ tipo: "error", msg: "❌ La dirección ingresada no es válida." });
      return;
    }

    setCargando(true);
    try {
      const tx = await contrato.agregarEmisor(fEmisor.address);
      await tx.wait();
      setResultado({ tipo: "ok", msg: `✅ Emisor autorizado: ${fEmisor.address}` });
      setFEmisor({ address: "" });
    } catch (e) {
      setResultado({ tipo: "error", msg: "❌ " + (e.reason || e.message) });
    }
    setCargando(false);
  }

  // =============================================================
  // ESTILOS INLINE (evita necesidad de CSS externo)
  // =============================================================
  const s = {
    input: {
      width: "100%", padding: "9px 12px", margin: "5px 0 10px",
      borderRadius: 6, border: "1px solid #d1d5db",
      fontSize: 14, boxSizing: "border-box", outline: "none"
    },
    btn: (color = "#2563eb") => ({
      padding: "10px 0", borderRadius: 7, border: "none",
      background: color, color: "white", fontWeight: "bold",
      cursor: "pointer", fontSize: 14, width: "100%", marginTop: 4
    }),
    tab: (activo) => ({
      padding: "10px 16px", cursor: "pointer", border: "none",
      background: activo ? "#1e40af" : "#e5e7eb",
      color: activo ? "white" : "#374151",
      fontWeight: activo ? "bold" : "normal",
      borderRadius: "6px 6px 0 0", marginRight: 3, fontSize: 13
    }),
    label: { fontSize: 13, fontWeight: "600", color: "#374151" },
    alerta: (tipo) => ({
      marginTop: 16, padding: 14, borderRadius: 8,
      whiteSpace: "pre-wrap", fontSize: 13, lineHeight: 1.6,
      background: tipo === "ok" ? "#f0fdf4" : tipo === "error" ? "#fef2f2" : "#eff6ff",
      border: `1px solid ${tipo === "ok" ? "#86efac" : tipo === "error" ? "#fca5a5" : "#93c5fd"}`,
      color: tipo === "ok" ? "#166534" : tipo === "error" ? "#991b1b" : "#1e40af"
    })
  };

  const TABS = [
    { id: "emitir",    label: "📤 Emitir"   },
    { id: "verificar", label: "🔍 Verificar" },
    { id: "revocar",   label: "🚫 Revocar"  },
    { id: "consultar", label: "📋 Historial" },
    { id: "emisores",  label: "👥 Emisores"  },
  ];

  // =============================================================
  // RENDER
  // =============================================================
  return (
    <div style={{ maxWidth: 680, margin: "30px auto", fontFamily: "Segoe UI, sans-serif", padding: "0 16px" }}>

      {/* ── HEADER ── */}
      <div style={{ background: "linear-gradient(135deg, #1e3a5f, #2563eb)", color: "white", padding: "22px 26px", borderRadius: 12, marginBottom: 22 }}>
        <h2 style={{ margin: 0, fontSize: 20 }}>🎓 Sistema de Certificación Académica</h2>
        <p style={{ margin: "6px 0 0", opacity: 0.85, fontSize: 13 }}>
          Blockchain Ethereum · Hardhat Local · SHA-256
        </p>
      </div>

      {/* ── BARRA DE CONEXIÓN ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, padding: "12px 16px", background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
        <div>
          <div style={{ fontSize: 12, color: "#64748b", marginBottom: 2 }}>Estado de la wallet</div>
          <div style={{ fontSize: 13, fontWeight: "bold", color: cuenta ? "#16a34a" : "#dc2626" }}>
            {cuenta
              ? `🟢 ${cuenta.substring(0,6)}...${cuenta.substring(38)} ${esAdmin ? "👑 Admin" : ""}`
              : "🔴 No conectado"}
          </div>
        </div>
        <button
          style={{ padding: "8px 16px", borderRadius: 7, border: "none", background: cuenta ? "#dcfce7" : "#2563eb", color: cuenta ? "#166534" : "white", fontWeight: "bold", cursor: "pointer", fontSize: 13 }}
          onClick={conectarMetaMask}
        >
          {cuenta ? "✅ Conectado" : "🦊 Conectar MetaMask"}
        </button>
      </div>

      {/* ── PESTAÑAS ── */}
      <div>
        {TABS.map(t => (
          <button key={t.id} style={s.tab(tab === t.id)} onClick={() => { setTab(t.id); setResultado(null); setDatosCert(null); }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── PANEL ACTIVO ── */}
      <div style={{ border: "2px solid #1e40af", borderRadius: "0 8px 8px 8px", padding: "22px 24px", background: "white" }}>

        {/* ════ TAB: EMITIR ════ */}
        {tab === "emitir" && (
          <div>
            <h3 style={{ margin: "0 0 16px", color: "#1e3a5f" }}>📤 Emitir Nuevo Certificado</h3>
            <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 16px" }}>
              Registra un certificado académico en la blockchain. El hash SHA-256 del PDF garantiza que el documento no ha sido alterado.
            </p>

            <label style={s.label}>Código del certificado *</label>
            <input style={s.input} placeholder="Ej: CERT-2026-001" value={fEmitir.codigo}
              onChange={e => setFEmitir(f => ({ ...f, codigo: e.target.value }))} />

            <label style={s.label}>Nombre completo del estudiante *</label>
            <input style={s.input} placeholder="Ej: Juan Carlos Pérez López" value={fEmitir.nombre}
              onChange={e => setFEmitir(f => ({ ...f, nombre: e.target.value }))} />

            <label style={s.label}>Carrera *</label>
            <input style={s.input} placeholder="Ej: Ingeniería de Sistemas" value={fEmitir.carrera}
              onChange={e => setFEmitir(f => ({ ...f, carrera: e.target.value }))} />

            <label style={s.label}>Documento PDF *</label>
            <div style={{ padding: 14, background: "#f8fafc", borderRadius: 7, border: "1px dashed #94a3b8", marginBottom: 12 }}>
              <input type="file" accept=".pdf" onChange={onArchivoEmitir} />
              {fEmitir.archivoNombre && (
                <>
                  <p style={{ margin: "8px 0 2px", fontSize: 12, color: "#475569" }}>
                    📄 <strong>{fEmitir.archivoNombre}</strong>
                  </p>
                  <p style={{ margin: 0, fontSize: 11, color: "#94a3b8", wordBreak: "break-all" }}>
                    SHA-256: {fEmitir.hash}
                  </p>
                </>
              )}
            </div>

            <button style={s.btn()} onClick={emitirCertificado} disabled={cargando}>
              {cargando ? "⏳ Procesando transacción..." : "📤 Registrar en Blockchain"}
            </button>
          </div>
        )}

        {/* ════ TAB: VERIFICAR ════ */}
        {tab === "verificar" && (
          <div>
            <h3 style={{ margin: "0 0 16px", color: "#1e3a5f" }}>🔍 Verificar Autenticidad</h3>
            <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 16px" }}>
              Carga el PDF original y el sistema comparará su hash con el registrado en blockchain. Si alguien modificó el documento, los hashes no coincidirán.
            </p>

            <label style={s.label}>Código del certificado *</label>
            <input style={s.input} placeholder="Ej: CERT-2026-001" value={fVerif.codigo}
              onChange={e => setFVerif(f => ({ ...f, codigo: e.target.value }))} />

            <label style={s.label}>PDF a verificar *</label>
            <div style={{ padding: 14, background: "#f8fafc", borderRadius: 7, border: "1px dashed #94a3b8", marginBottom: 12 }}>
              <input type="file" accept=".pdf" onChange={onArchivoVerif} />
              {fVerif.archivoNombre && (
                <p style={{ margin: "8px 0 0", fontSize: 12, color: "#475569" }}>
                  📄 <strong>{fVerif.archivoNombre}</strong> — hash calculado ✓
                </p>
              )}
            </div>

            <button style={s.btn("#16a34a")} onClick={verificarCertificado} disabled={cargando}>
              {cargando ? "⏳ Consultando blockchain..." : "🔍 Verificar en Blockchain"}
            </button>
          </div>
        )}

        {/* ════ TAB: REVOCAR ════ */}
        {tab === "revocar" && (
          <div>
            <h3 style={{ margin: "0 0 16px", color: "#1e3a5f" }}>🚫 Revocar Certificado</h3>
            <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 16px" }}>
              Anula un certificado emitido por error. El registro histórico se conserva, pero el certificado será marcado como REVOCADO.
            </p>

            <label style={s.label}>Código del certificado a revocar *</label>
            <input style={s.input} placeholder="Ej: CERT-2026-001" value={fRevocar.codigo}
              onChange={e => setFRevocar(f => ({ ...f, codigo: e.target.value }))} />

            <label style={s.label}>Motivo de revocación *</label>
            <textarea
              style={{ ...s.input, height: 90, resize: "vertical" }}
              placeholder="Ej: Error en la nota final del estudiante"
              value={fRevocar.motivo}
              onChange={e => setFRevocar(f => ({ ...f, motivo: e.target.value }))}
            />

            <button style={s.btn("#dc2626")} onClick={revocarCertificado} disabled={cargando}>
              {cargando ? "⏳ Procesando..." : "🚫 Revocar Certificado"}
            </button>
          </div>
        )}

        {/* ════ TAB: CONSULTAR ════ */}
        {tab === "consultar" && (
          <div>
            <h3 style={{ margin: "0 0 16px", color: "#1e3a5f" }}>📋 Consultar Historial</h3>

            <label style={s.label}>Código del certificado *</label>
            <input style={s.input} placeholder="Ej: CERT-2026-001" value={fConsultar.codigo}
              onChange={e => setFConsultar({ codigo: e.target.value })} />

            <button style={s.btn("#7c3aed")} onClick={consultarCertificado} disabled={cargando}>
              {cargando ? "⏳ Consultando..." : "📋 Ver Historial Completo"}
            </button>

            {/* Tarjeta de resultado */}
            {datosCert && (
              <div style={{ marginTop: 18, padding: 18, background: datosCert.revocado ? "#fef2f2" : "#f0fdf4", borderRadius: 8, border: `1px solid ${datosCert.revocado ? "#fca5a5" : "#86efac"}` }}>
                <div style={{ fontWeight: "bold", fontSize: 15, marginBottom: 12, color: datosCert.revocado ? "#991b1b" : "#166534" }}>
                  {datosCert.revocado ? "🚫 CERTIFICADO REVOCADO" : "✅ CERTIFICADO VÁLIDO"}
                </div>
                {[
                  ["📋 Código",      datosCert.codigo],
                  ["👤 Estudiante",  datosCert.nombre],
                  ["🎓 Carrera",     datosCert.carrera],
                  ["📅 Emitido",     datosCert.fecha],
                  ["🏛️ Emisor",      datosCert.emisor],
                  ["🔑 Hash SHA-256", datosCert.hash.substring(0,32) + "..."],
                  ...(datosCert.revocado ? [["📝 Motivo", datosCert.motivo]] : [])
                ].map(([k, v]) => (
                  <div key={k} style={{ display: "flex", gap: 8, marginBottom: 6, fontSize: 13 }}>
                    <span style={{ fontWeight: "600", minWidth: 120, color: "#374151" }}>{k}:</span>
                    <span style={{ color: "#1e293b", wordBreak: "break-all" }}>{v}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ════ TAB: EMISORES (solo admin) ════ */}
        {tab === "emisores" && (
          <div>
            <h3 style={{ margin: "0 0 8px", color: "#1e3a5f" }}>👥 Gestión de Emisores</h3>
            {!esAdmin && (
              <div style={{ padding: 12, background: "#fef9c3", border: "1px solid #fde68a", borderRadius: 7, marginBottom: 14, fontSize: 13, color: "#713f12" }}>
                ⚠️ Solo el administrador del contrato puede gestionar emisores. Conecta con la cuenta admin (la primera cuenta de Hardhat).
              </div>
            )}
            <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 16px" }}>
              Autoriza cuentas (wallets) para emitir certificados. Solo el admin puede hacer esto.
            </p>

            <label style={s.label}>Dirección wallet del nuevo emisor *</label>
            <input style={s.input} placeholder="0x..." value={fEmisor.address}
              onChange={e => setFEmisor({ address: e.target.value })} />

            <button style={s.btn("#0891b2")} onClick={agregarEmisor} disabled={cargando || !esAdmin}>
              {cargando ? "⏳ Procesando..." : "➕ Autorizar como Emisor"}
            </button>
          </div>
        )}
      </div>

      {/* ── RESULTADO / ALERTA ── */}
      {resultado && (
        <div style={s.alerta(resultado.tipo)}>
          {resultado.msg}
        </div>
      )}

      {/* ── FOOTER ── */}
      <div style={{ marginTop: 24, textAlign: "center", fontSize: 11, color: "#94a3b8" }}>
        Práctica 6 · Sistema de Certificación Blockchain · Ethereum Hardhat Local
      </div>
    </div>
  );
}
