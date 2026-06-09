// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/// @title Sistema de Certificacion Academica
/// @author Universidad Boliviana - Practica 6
/// @notice Permite emitir, verificar, revocar y consultar certificados academicos en Blockchain Ethereum
contract Certificados {

    // ─────────────────────────────────────────────────────────────────────────
    // ESTRUCTURAS DE DATOS
    // ─────────────────────────────────────────────────────────────────────────

    struct Certificado {
        string  codigo;             // Codigo unico, ej: "CERT-2026-001"
        string  nombreEstudiante;   // Nombre completo del estudiante
        string  carrera;            // Carrera universitaria
        string  hashDocumento;      // Hash SHA-256 del PDF en hexadecimal
        uint256 fechaEmision;       // Timestamp Unix de cuando se emitio
        address emisor;             // Wallet del docente/admin que emitio
        bool    revocado;           // true = fue anulado
        string  motivoRevocacion;   // Razon de la revocacion (si aplica)
    }

    // ─────────────────────────────────────────────────────────────────────────
    // VARIABLES DE ESTADO (se guardan en el ledger de Ethereum)
    // ─────────────────────────────────────────────────────────────────────────

    // Mapea codigo => datos del certificado
    mapping(string => Certificado) private certificados;

    // Mapea address => true si esa cuenta puede emitir certificados
    mapping(address => bool) public emisoresAutorizados;

    // Lista de todos los codigos emitidos (para poder listarlos)
    string[] public listaCodigos;

    // La cuenta que despliega el contrato es el administrador
    address public admin;

    // ─────────────────────────────────────────────────────────────────────────
    // EVENTOS (se emiten al blockchain, como logs inmutables)
    // ─────────────────────────────────────────────────────────────────────────

    event CertificadoEmitido(
        string indexed codigo,
        string  nombreEstudiante,
        string  hashDocumento,
        address emisor,
        uint256 fecha
    );

    event CertificadoRevocado(
        string indexed codigo,
        string  motivo,
        address quien,
        uint256 fecha
    );

    event EmisorAgregado(address indexed emisor, uint256 fecha);
    event EmisorRemovido(address indexed emisor, uint256 fecha);

    // ─────────────────────────────────────────────────────────────────────────
    // MODIFICADORES (validaciones reutilizables)
    // ─────────────────────────────────────────────────────────────────────────

    /// Solo el administrador (quien desplegó el contrato)
    modifier soloAdmin() {
        require(msg.sender == admin, "Error: Solo el admin puede hacer esto");
        _;
    }

    /// Solo cuentas que fueron autorizadas como emisores
    modifier soloEmisor() {
        require(
            emisoresAutorizados[msg.sender],
            "Error: No eres un emisor autorizado"
        );
        _;
    }

    /// El certificado con ese codigo debe existir
    modifier existe(string memory codigo) {
        require(
            bytes(certificados[codigo].codigo).length > 0,
            "Error: No existe un certificado con ese codigo"
        );
        _;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CONSTRUCTOR
    // ─────────────────────────────────────────────────────────────────────────

    /// @notice Se ejecuta una sola vez al desplegar el contrato
    constructor() {
        admin = msg.sender;
        // El admin tambien puede emitir certificados por defecto
        emisoresAutorizados[msg.sender] = true;
        emit EmisorAgregado(msg.sender, block.timestamp);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // GESTION DE EMISORES (RF5)
    // ─────────────────────────────────────────────────────────────────────────

    /// @notice Autoriza una nueva cuenta para emitir certificados (solo admin)
    /// @param nuevoEmisor Direccion de la wallet a autorizar
    function agregarEmisor(address nuevoEmisor) public soloAdmin {
        require(nuevoEmisor != address(0), "Error: Direccion invalida");
        require(!emisoresAutorizados[nuevoEmisor], "Error: Ya es emisor");
        emisoresAutorizados[nuevoEmisor] = true;
        emit EmisorAgregado(nuevoEmisor, block.timestamp);
    }

    /// @notice Remueve una cuenta de la lista de emisores (solo admin)
    /// @param emisor Direccion de la wallet a remover
    function removerEmisor(address emisor) public soloAdmin {
        require(emisor != admin, "Error: No puedes remover al admin");
        require(emisoresAutorizados[emisor], "Error: No es emisor");
        emisoresAutorizados[emisor] = false;
        emit EmisorRemovido(emisor, block.timestamp);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // RF1: EMITIR CERTIFICADO
    // ─────────────────────────────────────────────────────────────────────────

    /// @notice Registra un nuevo certificado academico en el blockchain
    /// @param codigo        Codigo unico del certificado, ej: "CERT-2026-001"
    /// @param nombreEstudiante Nombre completo del estudiante
    /// @param carrera       Nombre de la carrera universitaria
    /// @param hashDocumento Hash SHA-256 del PDF en formato hexadecimal
    function emitirCertificado(
        string memory codigo,
        string memory nombreEstudiante,
        string memory carrera,
        string memory hashDocumento
    ) public soloEmisor {
        // Validar que los campos no esten vacios
        require(bytes(codigo).length > 0, "Error: El codigo no puede estar vacio");
        require(bytes(nombreEstudiante).length > 0, "Error: El nombre no puede estar vacio");
        require(bytes(carrera).length > 0, "Error: La carrera no puede estar vacia");
        require(bytes(hashDocumento).length > 0, "Error: El hash no puede estar vacio");

        // No permitir duplicados
        require(
            bytes(certificados[codigo].codigo).length == 0,
            "Error: Ya existe un certificado con ese codigo"
        );

        // Guardar en el blockchain
        certificados[codigo] = Certificado({
            codigo:           codigo,
            nombreEstudiante: nombreEstudiante,
            carrera:          carrera,
            hashDocumento:    hashDocumento,
            fechaEmision:     block.timestamp,
            emisor:           msg.sender,
            revocado:         false,
            motivoRevocacion: ""
        });

        // Agregar a la lista general
        listaCodigos.push(codigo);

        // Emitir evento (queda registrado como log en el blockchain)
        emit CertificadoEmitido(
            codigo,
            nombreEstudiante,
            hashDocumento,
            msg.sender,
            block.timestamp
        );
    }

    // ─────────────────────────────────────────────────────────────────────────
    // RF2: VERIFICAR CERTIFICADO
    // ─────────────────────────────────────────────────────────────────────────

    /// @notice Verifica si un certificado es valido comparando su hash SHA-256
    /// @param codigo        Codigo del certificado a verificar
    /// @param hashDocumento Hash SHA-256 del PDF que quieres verificar
    /// @return esValido     true si el certificado es autentico y no fue revocado
    /// @return mensaje      Descripcion del resultado
    function verificarCertificado(
        string memory codigo,
        string memory hashDocumento
    ) public view existe(codigo) returns (bool esValido, string memory mensaje) {
        Certificado memory c = certificados[codigo];

        // Primero verificar si fue revocado
        if (c.revocado) {
            return (false, "CERTIFICADO REVOCADO");
        }

        // Comparar hashes usando keccak256 (Solidity no puede comparar strings directamente)
        bool hashCoincide = keccak256(bytes(c.hashDocumento)) == keccak256(bytes(hashDocumento));

        if (hashCoincide) {
            return (true, "CERTIFICADO VALIDO - El documento es autentico");
        } else {
            return (false, "CERTIFICADO INVALIDO - El hash no coincide, el documento fue alterado");
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // RF3: REVOCAR CERTIFICADO
    // ─────────────────────────────────────────────────────────────────────────

    /// @notice Revoca un certificado (anula su validez). Solo emisores autorizados.
    /// @param codigo  Codigo del certificado a revocar
    /// @param motivo  Razon de la revocacion (ej: "Error en nota", "Fraude detectado")
    function revocarCertificado(
        string memory codigo,
        string memory motivo
    ) public soloEmisor existe(codigo) {
        require(!certificados[codigo].revocado, "Error: El certificado ya estaba revocado");
        require(bytes(motivo).length > 0, "Error: Debe indicar un motivo de revocacion");

        certificados[codigo].revocado = true;
        certificados[codigo].motivoRevocacion = motivo;

        emit CertificadoRevocado(codigo, motivo, msg.sender, block.timestamp);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // RF4: CONSULTAR HISTORIAL
    // ─────────────────────────────────────────────────────────────────────────

    /// @notice Retorna todos los datos de un certificado dado su codigo
    /// @param codigo Codigo del certificado a consultar
    /// @return Estructura Certificado con todos los campos
    function consultarCertificado(
        string memory codigo
    ) public view existe(codigo) returns (Certificado memory) {
        return certificados[codigo];
    }

    /// @notice Retorna el total de certificados emitidos
    function totalCertificados() public view returns (uint256) {
        return listaCodigos.length;
    }

    /// @notice Retorna el codigo de un certificado por su posicion en la lista
    /// @param indice Posicion (0-based) en la lista de certificados
    function obtenerCodigoPorIndice(uint256 indice) public view returns (string memory) {
        require(indice < listaCodigos.length, "Error: Indice fuera de rango");
        return listaCodigos[indice];
    }
}
