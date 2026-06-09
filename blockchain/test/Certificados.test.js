// test/Certificados.test.js
// Ejecutar con: npx hardhat test

const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Contrato Certificados", function () {
  let certificados;
  let admin;
  let emisor2;
  let usuario;

  // Hash de prueba simulando SHA-256 de un PDF
  const HASH_VALIDO = "a3f5c1b2d4e6f8a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4";
  const HASH_ALTERADO = "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff";
  const CODIGO = "CERT-2026-001";
  const NOMBRE = "Juan Perez";
  const CARRERA = "Ingenieria de Sistemas";

  // Antes de cada test, desplegar un contrato nuevo
  beforeEach(async function () {
    [admin, emisor2, usuario] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("Certificados");
    certificados = await Factory.deploy();
    await certificados.waitForDeployment();
  });

  // ─── TEST 1: Despliegue correcto ──────────────────────────────────────────
  describe("Despliegue", function () {
    it("Debe configurar al deployer como admin", async function () {
      expect(await certificados.admin()).to.equal(admin.address);
    });

    it("El admin debe estar autorizado como emisor", async function () {
      expect(await certificados.emisoresAutorizados(admin.address)).to.be.true;
    });

    it("Debe iniciar con 0 certificados", async function () {
      expect(await certificados.totalCertificados()).to.equal(0);
    });
  });

  // ─── TEST 2: Gestion de emisores ─────────────────────────────────────────
  describe("Gestion de Emisores (RF5)", function () {
    it("Admin puede agregar un emisor", async function () {
      await certificados.agregarEmisor(emisor2.address);
      expect(await certificados.emisoresAutorizados(emisor2.address)).to.be.true;
    });

    it("No-admin NO puede agregar emisores", async function () {
      await expect(
        certificados.connect(usuario).agregarEmisor(emisor2.address)
      ).to.be.revertedWith("Error: Solo el admin puede hacer esto");
    });

    it("Admin puede remover un emisor", async function () {
      await certificados.agregarEmisor(emisor2.address);
      await certificados.removerEmisor(emisor2.address);
      expect(await certificados.emisoresAutorizados(emisor2.address)).to.be.false;
    });
  });

  // ─── TEST 3: Emitir certificado ───────────────────────────────────────────
  describe("RF1: Emitir Certificado", function () {
    it("Emisor autorizado puede emitir un certificado", async function () {
      await certificados.emitirCertificado(CODIGO, NOMBRE, CARRERA, HASH_VALIDO);
      expect(await certificados.totalCertificados()).to.equal(1);
    });

    it("No se puede emitir con codigo duplicado", async function () {
      await certificados.emitirCertificado(CODIGO, NOMBRE, CARRERA, HASH_VALIDO);
      await expect(
        certificados.emitirCertificado(CODIGO, NOMBRE, CARRERA, HASH_VALIDO)
      ).to.be.revertedWith("Error: Ya existe un certificado con ese codigo");
    });

    it("No-emisor NO puede emitir certificados", async function () {
      await expect(
        certificados.connect(usuario).emitirCertificado(CODIGO, NOMBRE, CARRERA, HASH_VALIDO)
      ).to.be.revertedWith("Error: No eres un emisor autorizado");
    });

    it("Debe emitir el evento CertificadoEmitido", async function () {
      await expect(certificados.emitirCertificado(CODIGO, NOMBRE, CARRERA, HASH_VALIDO))
        .to.emit(certificados, "CertificadoEmitido")
        .withArgs(CODIGO, NOMBRE, HASH_VALIDO, admin.address, await getTimestamp());
    });
  });

  // ─── TEST 4: Verificar certificado ───────────────────────────────────────
  describe("RF2: Verificar Certificado", function () {
    beforeEach(async function () {
      await certificados.emitirCertificado(CODIGO, NOMBRE, CARRERA, HASH_VALIDO);
    });

    it("Debe retornar VALIDO con hash correcto", async function () {
      const [esValido, mensaje] = await certificados.verificarCertificado(CODIGO, HASH_VALIDO);
      expect(esValido).to.be.true;
      expect(mensaje).to.include("VALIDO");
    });

    it("Debe retornar INVALIDO con hash alterado", async function () {
      const [esValido, mensaje] = await certificados.verificarCertificado(CODIGO, HASH_ALTERADO);
      expect(esValido).to.be.false;
      expect(mensaje).to.include("no coincide");
    });

    it("Debe fallar si el certificado no existe", async function () {
      await expect(
        certificados.verificarCertificado("INEXISTENTE", HASH_VALIDO)
      ).to.be.revertedWith("Error: No existe un certificado con ese codigo");
    });
  });

  // ─── TEST 5: Revocar certificado ──────────────────────────────────────────
  describe("RF3: Revocar Certificado", function () {
    beforeEach(async function () {
      await certificados.emitirCertificado(CODIGO, NOMBRE, CARRERA, HASH_VALIDO);
    });

    it("Emisor puede revocar un certificado", async function () {
      await certificados.revocarCertificado(CODIGO, "Error en nota final");
      const cert = await certificados.consultarCertificado(CODIGO);
      expect(cert.revocado).to.be.true;
      expect(cert.motivoRevocacion).to.equal("Error en nota final");
    });

    it("No se puede revocar dos veces", async function () {
      await certificados.revocarCertificado(CODIGO, "Primera revocacion");
      await expect(
        certificados.revocarCertificado(CODIGO, "Segunda revocacion")
      ).to.be.revertedWith("Error: El certificado ya estaba revocado");
    });

    it("Certificado revocado devuelve INVALIDO al verificar", async function () {
      await certificados.revocarCertificado(CODIGO, "Motivo de prueba");
      const [esValido, mensaje] = await certificados.verificarCertificado(CODIGO, HASH_VALIDO);
      expect(esValido).to.be.false;
      expect(mensaje).to.equal("CERTIFICADO REVOCADO");
    });

    it("No-emisor NO puede revocar", async function () {
      await expect(
        certificados.connect(usuario).revocarCertificado(CODIGO, "Intento no autorizado")
      ).to.be.revertedWith("Error: No eres un emisor autorizado");
    });
  });

  // ─── TEST 6: Consultar historial ──────────────────────────────────────────
  describe("RF4: Consultar Historial", function () {
    it("Debe retornar todos los datos del certificado", async function () {
      await certificados.emitirCertificado(CODIGO, NOMBRE, CARRERA, HASH_VALIDO);
      const cert = await certificados.consultarCertificado(CODIGO);
      expect(cert.codigo).to.equal(CODIGO);
      expect(cert.nombreEstudiante).to.equal(NOMBRE);
      expect(cert.carrera).to.equal(CARRERA);
      expect(cert.hashDocumento).to.equal(HASH_VALIDO);
      expect(cert.emisor).to.equal(admin.address);
      expect(cert.revocado).to.be.false;
    });

    it("Debe fallar si el certificado no existe", async function () {
      await expect(
        certificados.consultarCertificado("NO-EXISTE")
      ).to.be.revertedWith("Error: No existe un certificado con ese codigo");
    });
  });
});

// Función auxiliar para obtener el timestamp actual del bloque
async function getTimestamp() {
  const block = await ethers.provider.getBlock("latest");
  return block.timestamp;
}
