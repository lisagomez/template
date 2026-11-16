# Plan Futuro: Arquitectura SaaS en la Nube, Encriptación de Datos, Protección del Secreto del Sistema y Suscripciones (BYOC Cloudflare)

> **Objetivo Estratégico**: Evolucionar el prototipo local del **Oráculo Empresarial** hacia un modelo **SaaS B2B por Suscripción**, donde:
> 1. **El código fuente, los motores deterministas, los algoritmos de cruce fiscal/financiero y el grafo de reglas ("Lo Defendible") jamás residan en la computadora del cliente**, sino en nuestra nube central consultada vía API / MCP Remoto.
> 2. **Los datos de cada cliente vivan aislados en su propia cuenta de Cloudflare (D1 + R2)** con **encriptación de extremo a extremo por sobre (Envelope Encryption)** para garantizar soberanía, privacidad y cero exposición ante terceros.
> 3. **En la computadora del cliente solo se instale lo estrictamente indispensable**: la configuración del MCP remoto y un micro-puente ligero para sincronización de archivos locales.

---

## 1. Arquitectura de Separación: Lo que queda en la Nube vs. Lo que se instala en el Cliente

Siguiendo la doctrina de **Frontera de Entrega** de Turno 25 (`Defendible` vs. `Entregable`), el sistema se divide en tres planos:

```mermaid
flowchart LR
    subgraph Cliente["1. Máquina del Cliente (Mínimo Indispensable)"]
        IDE["Antigravity / Claude Code"]
        Sync["Micro-Agente de Ingesta Local\n(Binario compilado sin lógica de negocio)"]
        Carpeta["Carpeta Local de Archivos\n(XML, CSV, PDF, MD)"]
    end

    subgraph NubeSaaS["2. Nuestra Nube Central SaaS (El Secreto del Sistema)"]
        Gate["API Gateway + Billing Gate\n(Valida Suscripción Activa + Rate Limit)"]
        McpRemote["Servidor MCP Remoto\n(Streamable HTTP /mcp)"]
        Motores["Motores Propietarios (Ocultos)\n• Motor del Oráculo\n• Grafo de Reglas y 69-B\n• Parser CFDI y Tablas Elásticas\n• KMS / Gestor de Llaves (KEK)"]
    end

    subgraph NubeCliente["3. Cuenta Cloudflare del Cliente (BYOC Data Vault)"]
        D1["Cloudflare D1 (SQLite)\nTablas elásticas + Campos Cifrados\n+ Blind Indexes HMAC"]
        R2["Cloudflare R2 (Object Storage)\nArchivos originales cifrados con AES-256-GCM"]
    end

    IDE <-->|"HTTPS TLS 1.3\nBearer: orac_live_xxx"| Gate
    Carpeta --> Sync
    Sync -->|"Subida cifrada TLS 1.3\nBearer: orac_live_xxx"| Gate
    Gate --> McpRemote
    McpRemote --> Motores
    Motores <-->|"Token Cloudflare Scoped\n+ Desencriptación en Memoria"| D1
    Motores <-->|" Objetos Cifrados AES-256-GCM "| R2
```

### ¿Qué se instala en la computadora del cliente? (Cero Propiedad Intelectual Expuesta)
1. **Archivo `mcp_config.json` / `.mcp.json` apuntando al MCP Remoto**:
   Antigravity soporta nativamente el transporte **Streamable HTTP** (`"url": "https://api.tu-oraculo.com/mcp"`). Gracias a esto, **no hace falta instalar el código del servidor MCP en la máquina del cliente**.
2. **Archivo `AGENTS.md` / `GEMINI.md`** con las instrucciones operativas del chat.
3. **Un binario ligero compilado (`oraculo-sync`)**:
   - Empaquetado como binario nativo (Single Executable Application de Node.js o Go/Rust) sin código fuente legible.
   - Su única función es leer los archivos nuevos de la carpeta local que el cliente elija, calcular su huella `SHA-256` para no re-subir duplicados y transmitirlos por HTTPS al endpoint `/v1/ingestar` usando la llave de suscripción del cliente (`ORACULO_LICENSE_KEY`).
   - **No contiene** el parser de CFDIs, ni el motor de reglas, ni el generador de esquemas SQL, ni el motor financiero.

---

## 2. Plan de Protección del Secreto del Sistema (IP Protection)

Para evitar que un cliente o competidor copie el sistema, inspeccione los prompts/reglas o use el Oráculo sin pagar suscripción:

| Activo a Proteger | Riesgo si vive en Local | Cómo queda protegido en la Arquitectura SaaS |
| :--- | :--- | :--- |
| **Motor de Cruce del Oráculo (`oraculo.ts`)** | El cliente copia el archivo `.ts` y lo usa sin licencia. | Vive exclusivamente en nuestros **Cloudflare Workers / Contenedores Privados**. El cliente solo recibe la respuesta JSON final a través del MCP remoto. |
| **Grafo de Reglas Fiscales, ISO y 69-B (`reglas`, `lector-cfdi.ts`)** | Exposición del *know-how* contable y normativo de la firma. | Las reglas base auditadas viven en nuestra nube central y se actualizan continuamente (ej. nuevas listas 69-B del SAT publicadas en el DOF) como parte del valor de la suscripción. |
| **Inferencia de Tablas Elásticas (`lector-tabular.ts`)** | Ingeniería inversa del transformador de CSV/JSON a SQL. | El binario local solo sube el stream del archivo; la inferencia de tipos, limpieza, cruce de entidades y generación de SQL ocurre en la nube. |
| **Llaves de API y Tokens de Cloudflare** | Un usuario extrae variables de entorno del archivo `.mcp.json`. | En el `.mcp.json` del cliente **solo existe un token opaco de sesión/suscripción (`orac_live_...`)**. Las credenciales hacia Cloudflare D1/R2 del cliente viven cifradas en el Vault de nuestro servidor. |

---

## 3. Plan de Encriptación de Datos y Criptografía (Zero-Trust & Envelope Encryption)

Dado que el sistema procesa información altamente sensible (facturación CFDI, nómina, saldos bancarios, contratos, lista de clientes y precios), el diseño criptográfico debe proteger los datos en **tres capas**:

### Capa 1: Encriptación por Sobre (Envelope Encryption) por Inquilino
Nunca se usa una sola llave global para todos los clientes. Se implementa una jerarquía de dos niveles:
1. **KEK (Key Encryption Key — Llave Maestra en KMS)**:
   - Custodiada en un servicio de gestión de llaves con HSM (Cloudflare Workers Secrets Store / AWS KMS / HashiCorp Vault). Nunca sale del entorno seguro ni se guarda en base de datos.
2. **DEK (Data Encryption Key — Llave de Datos por Cliente)**:
   - Al dar de alta la cuenta de un cliente, se genera una llave aleatoria de 256 bits (`DEK_cliente`) con CSPRNG (`crypto.randomBytes(32)`).
   - La `DEK_cliente` se guarda cifrada con la `KEK` (`DEK_cifrada = AES-256-GCM(KEK, DEK_cliente)`).
   - Cuando el cliente hace una consulta por MCP, el Worker verifica primero que su suscripción esté activa, desencripta en memoria RAM volátil la `DEK_cliente` durante los milisegundos que dura la petición, y la destruye al terminar.

### Capa 2: Encriptación de Columnas Sensibles + «Blind Indexes» en Cloudflare D1
Si alguien abriera directamente la base de datos Cloudflare D1 del cliente sin pasar por nuestro Oráculo:
- **Campos sensibles cifrados (`AES-256-GCM`)**:
  - `datos_json`, `extraido_json`, `concepto`, `resumen`, `cita_textual` se almacenan en formato `v1:<iv_base64>:<auth_tag_base64>:<ciphertext_base64>`.
  - Cada celda usa un vector de inicialización (`IV`) único de 96 bits y etiqueta de autenticación (`AuthTag`) de 128 bits, impidiendo cualquier manipulación (*tampering*).
- **Índices Ciegos (`Blind Indexing` con `HMAC-SHA256`) para consultar sin desencriptar toda la tabla**:
  - Para buscar un RFC, UUID o SKU exacto sin exponerlo en texto plano, se guarda una columna `clave_bidx = HMAC_SHA256(Clave_Indice_Cliente, rfc_normalizado)`.
  - Así el motor puede hacer ` WHERE clave_bidx = ? ` en 1 milisegundo sobre D1 sin que el RFC esté legible en reposo.
- **Montos y agregaciones**:
  - Opción A (*Rendimiento SQL*): Mantener `monto_centavos` numérico y cifrar la identidad (`entidad_nombre`, `concepto`, `datos_json`), de modo que un número suelto no revele a quién pertenece ni qué es.
  - Opción B (*Confidencialidad Total*): Cifrar también los montos y mantener un resumen agregado cifrado en memoria/Durable Object por cliente para cálculos instantáneos.

### Capa 3: Encriptación de Archivos Originales en Cloudflare R2
- Todo archivo original subido por el cliente (XML, PDF, CSV, contrato Markdown) se cifra antes de guardarse en su bucket **Cloudflare R2** usando `AES-256-GCM` con una llave derivada por archivo (`HKDF-SHA256(DEK_cliente, sha256_archivo)`).
- Ni siquiera con acceso directo al bucket R2 se puede abrir un PDF o XML sin pasar por el motor autenticado del Oráculo.

---

## 4. Aprovisionamiento de la Cuenta Cloudflare por Cliente (Modelo BYOC Gestionado)

Para cada cliente nuevo se sigue este flujo estandarizado:

1. **Creación de Cuenta / Tenant de Cloudflare del Cliente**:
   - Se crea la cuenta de Cloudflare del cliente (o nosotros la creamos a su nombre durante el *onboarding*).
   - Se provisionan mediante un script de Terraform / Wrangler API dos recursos que entran holgadamente en el plan gratuito o de $5 USD de Cloudflare:
     - **Base de datos Cloudflare D1**: `oraculo-datos-<slug-cliente>`
     - **Bucket Cloudflare R2**: `oraculo-archivos-<slug-cliente>`
2. **Emisión de un Token de API Acotado (Scoped Token)**:
   - En la cuenta de Cloudflare del cliente se genera un API Token con permisos **exclusivamente** sobre ese D1 y ese bucket R2 (`D1:Edit`, `R2:Edit`), restringido por IP/Worker a nuestra nube SaaS.
3. **Vinculación en nuestro Panel de Suscripciones**:
   - Se registra en nuestro servidor central el vínculo:
     `Licencia_Cliente (orac_live_xxx) -> { Cloudflare_Account_ID, D1_ID, R2_Bucket, Token_Cifrado, DEK_Cifrada, Estado_Suscripcion }`.

---

## 5. Modelo de Suscripción y Monetización (Billing Gate en cada llamada MCP)

Al pasar toda consulta de valor por nuestra API en la nube antes de leer el Cloudflare D1/R2 del cliente, tenemos **control total del modelo de negocio**:

### A. Verificación Instantánea en cada `tools/call` del MCP
Cuando el usuario pregunta algo en Antigravity o Claude Code:
1. El editor envía la llamada JSON-RPC a `https://api.tu-oraculo.com/mcp` con el header `Authorization: Bearer orac_live_xxxx`.
2. Nuestro **Billing Gate** (en Cloudflare KV con latencia < 5 ms) verifica:
   - ¿La licencia existe y no ha sido revocada?
   - ¿La suscripción en **Polar / Stripe** está en estado `active`?
   - ¿El cliente está dentro de la cuota de su plan mensual?
3. **Si la suscripción está activa**:
   - Desencripta las credenciales de acceso al D1/R2 del cliente, ejecuta el motor del Oráculo, actualiza el contador de uso y devuelve la respuesta determinista al chat.
4. **Si la suscripción venció o fue cancelada**:
   - Devuelve al chat un mensaje claro:
     > *"Tu suscripción al Oráculo Empresarial está pausada. Tus datos siguen seguros en tu cuenta de Cloudflare, pero para reactivar las consultas deterministas, el cruce fiscal 69-B y las reglas de negocio, renueva tu suscripción en: [liga de pago]."*

### B. Niveles de Suscripción Sugeridos

| Plan | Perfil de Cliente | Incluye |
| :--- | :--- | :--- |
| **Plan Pyme (Base)** | 1 RFC, hasta 2,000 documentos/mes, 3 usuarios de chat | Ingesta CFDI/CSV/MD, Radiografía financiera, Alertas 69-B y PPD automáticas, 500 consultas al Oráculo/mes. |
| **Plan Corporativo (Pro)** | Hasta 5 RFCs (multiempresa), 25,000 documentos/mes, usuarios ilimitados | Todo lo anterior + Tablas SQL elásticas ilimitadas, Grafo de Reglas personalizado, El Freno con bitácora auditable SHA-256 y soporte prioritario. |
| **Plan Despacho / Consultora (Marca Blanca)** | Multi-inquilino (decenas de pymes clientes del despacho) | Consola para alternar entre empresas desde el chat, cruce masivo 69-B diario y reportes ejecutivos automatizados. |

---

## 6. Hoja de Ruta de Implementación (Siguientes 4 Fases)

1. **Fase A — Cifrado AES-256-GCM + Blind Indexing en el Almacén (`1 semana`)**:
   - Agregar el módulo `src/almacen/cripto-sobre.ts` (usando `node:crypto` nativo con `aes-256-gcm` y `createHmac`) para cifrar `datos_json`, `extraido_json` y los blobs antes de guardarlos en D1/R2.
2. **Fase B — Despliegue del Cerebro en un Cloudflare Worker con Transporte MCP HTTP (`1 semana`)**:
   - Portar `src/mcp.ts` y `src/motores/oraculo.ts` a un Cloudflare Worker (`https://api.tu-oraculo.com/mcp`) usando el estándar **MCP Streamable HTTP**.
   - Dejar en el cliente únicamente el archivo `mcp_config.json` con `"url": "https://api.tu-oraculo.com/mcp"` y su token `orac_live_xxxx`.
3. **Fase C — Micro-CLI Compilado para Subida de Carpetas Locales (`1 semana`)**:
   - Compilar un binario único (`oraculo-sync`) que escanee la carpeta local del cliente y suba los documentos nuevos al endpoint `/v1/ingestar` del Worker.
4. **Fase D — Integración de Pagos y Licencias con Polar / Stripe (`1 semana`)**:
   - Conectar webhooks de suscripción hacia una tabla de licencias en Cloudflare KV para activar, medir o suspender el acceso en tiempo real.
