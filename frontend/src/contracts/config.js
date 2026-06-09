// ============================================================
//  INSTRUCCIONES:
//  1. Después de hacer "npx hardhat run scripts/deploy.js --network localhost"
//     copia la dirección que aparece en consola y pégala en CONTRACT_ADDRESS.
//  2. El ABI ya está aquí completo — no necesitas cambiarlo.
// ============================================================

// ⚠️ REEMPLAZA ESTA DIRECCIÓN después de hacer el deploy
export const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";


// ABI completo generado desde el contrato Certificados.sol
export const CONTRACT_ABI = [
  {
    "inputs": [],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true,  "internalType": "string",  "name": "codigo",           "type": "string"  },
      { "indexed": false, "internalType": "string",  "name": "nombreEstudiante", "type": "string"  },
      { "indexed": false, "internalType": "string",  "name": "hashDocumento",    "type": "string"  },
      { "indexed": false, "internalType": "address", "name": "emisor",           "type": "address" },
      { "indexed": false, "internalType": "uint256", "name": "fecha",            "type": "uint256" }
    ],
    "name": "CertificadoEmitido",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true,  "internalType": "string",  "name": "codigo", "type": "string"  },
      { "indexed": false, "internalType": "string",  "name": "motivo", "type": "string"  },
      { "indexed": false, "internalType": "address", "name": "quien",  "type": "address" },
      { "indexed": false, "internalType": "uint256", "name": "fecha",  "type": "uint256" }
    ],
    "name": "CertificadoRevocado",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true,  "internalType": "address", "name": "emisor", "type": "address" },
      { "indexed": false, "internalType": "uint256", "name": "fecha",  "type": "uint256" }
    ],
    "name": "EmisorAgregado",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true,  "internalType": "address", "name": "emisor", "type": "address" },
      { "indexed": false, "internalType": "uint256", "name": "fecha",  "type": "uint256" }
    ],
    "name": "EmisorRemovido",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "admin",
    "outputs": [{ "internalType": "address", "name": "", "type": "address" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "address", "name": "nuevoEmisor", "type": "address" }],
    "name": "agregarEmisor",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "string", "name": "codigo", "type": "string" }],
    "name": "consultarCertificado",
    "outputs": [
      {
        "components": [
          { "internalType": "string",  "name": "codigo",           "type": "string"  },
          { "internalType": "string",  "name": "nombreEstudiante", "type": "string"  },
          { "internalType": "string",  "name": "carrera",          "type": "string"  },
          { "internalType": "string",  "name": "hashDocumento",    "type": "string"  },
          { "internalType": "uint256", "name": "fechaEmision",     "type": "uint256" },
          { "internalType": "address", "name": "emisor",           "type": "address" },
          { "internalType": "bool",    "name": "revocado",         "type": "bool"    },
          { "internalType": "string",  "name": "motivoRevocacion", "type": "string"  }
        ],
        "internalType": "struct Certificados.Certificado",
        "name": "",
        "type": "tuple"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "string", "name": "codigo",           "type": "string" },
      { "internalType": "string", "name": "nombreEstudiante", "type": "string" },
      { "internalType": "string", "name": "carrera",          "type": "string" },
      { "internalType": "string", "name": "hashDocumento",    "type": "string" }
    ],
    "name": "emitirCertificado",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "address", "name": "", "type": "address" }],
    "name": "emisoresAutorizados",
    "outputs": [{ "internalType": "bool", "name": "", "type": "bool" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "uint256", "name": "indice", "type": "uint256" }],
    "name": "obtenerCodigoPorIndice",
    "outputs": [{ "internalType": "string", "name": "", "type": "string" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "address", "name": "emisor", "type": "address" }],
    "name": "removerEmisor",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "string", "name": "codigo", "type": "string" },
      { "internalType": "string", "name": "motivo", "type": "string" }
    ],
    "name": "revocarCertificado",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "totalCertificados",
    "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "string", "name": "codigo",        "type": "string" },
      { "internalType": "string", "name": "hashDocumento", "type": "string" }
    ],
    "name": "verificarCertificado",
    "outputs": [
      { "internalType": "bool",   "name": "esValido", "type": "bool"   },
      { "internalType": "string", "name": "mensaje",  "type": "string" }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
    "name": "listaCodigos",
    "outputs": [{ "internalType": "string", "name": "", "type": "string" }],
    "stateMutability": "view",
    "type": "function"
  }
];
