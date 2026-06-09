// scripts/deploy.js
// Ejecutar con: npx hardhat run scripts/deploy.js --network localhost

const { ethers } = require("hardhat");

async function main() {
  console.log("==============================================");
  console.log("  Desplegando contrato Certificados...");
  console.log("==============================================\n");

  // Obtener la primera cuenta de Hardhat (el deployer / admin)
  const [deployer] = await ethers.getSigners();

  console.log("Cuenta deployer:", deployer.address);

  const balance = await deployer.provider.getBalance(deployer.address);
  console.log("Balance:", ethers.formatEther(balance), "ETH\n");

  // Obtener el factory del contrato (Hardhat busca en /contracts automáticamente)
  const Certificados = await ethers.getContractFactory("Certificados");

  // Desplegar (esto crea una transacción en la blockchain local)
  console.log("Desplegando...");
  const certificados = await Certificados.deploy();

  // Esperar confirmación
  await certificados.waitForDeployment();

  const direccion = await certificados.getAddress();

  console.log("\n✅ Contrato desplegado exitosamente!");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("📍 Direccion del contrato:", direccion);
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("\n👉 IMPORTANTE: Copia esta direccion y pegala en:");
  console.log("   frontend/src/contracts/config.js");
  console.log("   → const CONTRACT_ADDRESS = \"" + direccion + "\";");
}

main().catch((error) => {
  console.error("\n❌ Error al desplegar:", error.message);
  process.exitCode = 1;
});
