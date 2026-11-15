# Manual de Políticas Financieras, Comerciales y de Operación

## 1. Reglas Fiscales y de Proveedores (Deducibilidad y 69-B)

- **[FIS-01]** PROHIBIDO deducir o pagar facturas cuyo emisor aparezca en el listado del artículo 69-B del SAT (EFOS Presunto o Definitivo). Si ya se recibió un CFDI de un RFC en 69-B, se debe bloquear el pago y presentar declaración complementaria o acreditar materialidad en los 30 días siguientes.
- **[FIS-02]** OBLIGATORIO que toda factura emitida o recibida con método de pago `PPD` (Pago en Parcialidades o Diferido) cuente con su Complemento de Recepción de Pagos (`REP`) a más tardar el día 5 natural del mes siguiente al cobro o pago.
- **[FIS-03]** PROHIBIDO pagar gastos mayores a $2,000.00 MXN en efectivo (`FormaPago = 01`); para ser deducibles deben pagarse mediante transferencia electrónica (`03`), tarjeta (`04`/`28`) o cheque nominativo (`02`).

## 2. Política Comercial y de Descuentos

- **[COM-01]** PERMITIDO otorgar hasta un 10% de descuento comercial directo por los ejecutivos de cuenta en contratos anuales pagados en una sola exhibición (`PUE`).
- **[COM-02]** REQUIERE APROBACION escrita de Dirección de Finanzas cualquier descuento superior al 10% o cualquier plazo de crédito mayor a 45 días.

## 3. Niveles de Servicio (SLA) y Operaciones de Almacén

- **[SLA-01]** OBLIGATORIO responder incidencias de severidad crítica (S1 - producción caída) en menos de 30 minutos y mitigar en menos de 4 horas.
- **[ALM-01]** OBLIGATORIO colocar en cuarentena preventiva cualquier lote de cámara fría cuya fecha de caducidad esté a menos de 20 días naturales.
