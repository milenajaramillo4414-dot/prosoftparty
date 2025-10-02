// Configuración
const TARIFA_HORA = 2500;
const API_BASE = 'php/';

// Variables globales
let vehiculos = [];
let vehiculoSeleccionado = null;

// Inicialización al cargar la página
document.addEventListener('DOMContentLoaded', function() {
    inicializarFormularios();
    mostrarVehiculos();
});

// Inicializar formularios con valores por defecto
function inicializarFormularios() {
    document.getElementById('horaEntrada').value = new Date().toISOString().slice(0, 16);
    document.getElementById('horaSalida').value = new Date().toISOString().slice(0, 16);
    
    // Convertir placa a mayúsculas automáticamente
    document.getElementById('placa').addEventListener('input', function(e) {
        e.target.value = e.target.value.toUpperCase();
    });
    
    // Event listeners
    document.getElementById('entradaForm').addEventListener('submit', registrarEntrada);
    document.getElementById('salidaForm').addEventListener('submit', registrarSalida);
    document.getElementById('horaSalida').addEventListener('change', calcularCosto);
}

// ========== FUNCIONES DE BASE DE DATOS ==========

// Registrar entrada de vehículo
async function registrarEntrada(e) {
    e.preventDefault();

    const vehiculo = {
        nombre: document.getElementById('nombre').value,
        documento: document.getElementById('documento').value,
        contacto: document.getElementById('contacto').value,
        placa: document.getElementById('placa').value.toUpperCase(),
        tipoVehiculo: document.getElementById('tipoVehiculo').value,
        horaEntrada: document.getElementById('horaEntrada').value
    };

    try {
        const response = await fetch(API_BASE + 'vehiculos.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(vehiculo)
        });

        const result = await response.json();
        
        if (result.success) {
            mostrarMensaje('entradaMessage', '✅ Vehículo registrado exitosamente', 'success');
            mostrarVehiculos();
            e.target.reset();
            document.getElementById('horaEntrada').value = new Date().toISOString().slice(0, 16);
        } else {
            mostrarMensaje('entradaMessage', '❌ ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarMensaje('entradaMessage', '❌ Error de conexión con el servidor', 'error');
    }
}

// Mostrar lista de vehículos activos
async function mostrarVehiculos() {
    try {
        const response = await fetch(API_BASE + 'vehiculos.php');
        const vehiculos = await response.json();

        const lista = document.getElementById('vehiculosList');
        
        if (vehiculos.length === 0) {
            lista.innerHTML = '<div class="no-vehicles">📭 No hay vehículos en el parqueadero</div>';
            return;
        }

        const iconos = {
            carro: '🚗',
            moto: '🏍️',
            camioneta: '🚙',
            bicicleta: '🚲'
        };

        lista.innerHTML = vehiculos.map(v => {
            const entrada = new Date(v.hora_entrada);
            const horaFormateada = entrada.toLocaleString('es-CO', {
                day: '2-digit',
                month: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            });

            const selected = vehiculoSeleccionado?.id === v.id ? 'selected' : '';

            return `
                <div class="vehicle-card ${selected}" onclick="seleccionarVehiculo(${v.id})">
                    <div class="vehicle-header">
                        <span class="vehicle-placa">${iconos[v.tipo_vehiculo]} ${v.placa}</span>
                        <span class="vehicle-time">⏰ ${horaFormateada}</span>
                    </div>
                    <div class="vehicle-info">
                        <div><strong>Propietario:</strong> ${v.nombre_propietario}</div>
                        <div><strong>Doc:</strong> ${v.documento_identidad}</div>
                        <div><strong>Contacto:</strong> ${v.numero_contacto}</div>
                        <div><strong>Tipo:</strong> ${v.tipo_vehiculo}</div>
                    </div>
                </div>
            `;
        }).join('');

        // Actualizar array local para cálculos
        actualizarVehiculosLocal(vehiculos);

    } catch (error) {
        console.error('Error al cargar vehículos:', error);
        mostrarMensaje('entradaMessage', '❌ Error al cargar vehículos', 'error');
    }
}

// Actualizar array local con datos de la base de datos
function actualizarVehiculosLocal(vehiculosDB) {
    vehiculos = vehiculosDB.map(v => ({
        id: v.id,
        nombre: v.nombre_propietario,
        documento: v.documento_identidad,
        contacto: v.numero_contacto,
        placa: v.placa,
        tipoVehiculo: v.tipo_vehiculo,
        horaEntrada: v.hora_entrada,
        estado: v.estado,
        registro_id: v.registro_id
    }));
}

// Seleccionar vehículo para salida
function seleccionarVehiculo(id) {
    vehiculoSeleccionado = vehiculos.find(v => v.id === id);
    mostrarVehiculos();
    calcularCosto();
}

// Calcular costo del servicio
function calcularCosto() {
    const panel = document.getElementById('calculationPanel');
    
    if (!vehiculoSeleccionado) {
        panel.innerHTML = '<div class="no-vehicles">⚠️ Seleccione un vehículo para calcular el costo</div>';
        return;
    }

    const entrada = new Date(vehiculoSeleccionado.horaEntrada);
    const salida = new Date(document.getElementById('horaSalida').value);
    
    // Validar que la hora de salida sea posterior a la de entrada
    if (salida <= entrada) {
        panel.innerHTML = '<div class="no-vehicles">⚠️ La hora de salida debe ser posterior a la de entrada</div>';
        return;
    }

    // Calcular diferencia de tiempo
    const diffMs = salida - entrada;
    const diffHoras = diffMs / (1000 * 60 * 60);
    const horasCobrar = Math.ceil(diffHoras);
    const total = horasCobrar * TARIFA_HORA;

    // Desglosar tiempo
    const dias = Math.floor(diffHoras / 24);
    const horas = Math.floor(diffHoras % 24);
    const minutos = Math.floor((diffHoras % 1) * 60);

    panel.innerHTML = `
        <div class="calculation-panel">
            <div class="calc-row">
                <span>🚗 Vehículo:</span>
                <span>${vehiculoSeleccionado.placa}</span>
            </div>
            <div class="calc-row">
                <span>⏰ Tiempo:</span>
                <span>${dias > 0 ? dias + 'd ' : ''}${horas}h ${minutos}m</span>
            </div>
            <div class="calc-row">
                <span>📊 Horas a cobrar:</span>
                <span>${horasCobrar} hora(s)</span>
            </div>
            <div class="calc-row">
                <span>💵 Tarifa:</span>
                <span>$${TARIFA_HORA.toLocaleString()} x ${horasCobrar}</span>
            </div>
            <div class="calc-row">
                <span>💰 TOTAL:</span>
                <span>$${total.toLocaleString()} COP</span>
            </div>
        </div>
    `;
}

// Registrar salida y generar factura
async function registrarSalida(e) {
    e.preventDefault();

    if (!vehiculoSeleccionado) {
        mostrarMensaje('salidaMessage', '⚠️ Por favor seleccione un vehículo', 'error');
        return;
    }

    const data = {
        vehiculo_id: vehiculoSeleccionado.id,
        hora_salida: document.getElementById('horaSalida').value
    };

    try {
        const response = await fetch(API_BASE + 'salida.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        
        if (result.success) {
            // Calcular datos para el PDF
            const entrada = new Date(vehiculoSeleccionado.horaEntrada);
            const salida = new Date(data.hora_salida);
            const diffMs = salida - entrada;
            const diffHoras = diffMs / (1000 * 60 * 60);
            const horasCobrar = Math.ceil(diffHoras);
            const total = horasCobrar * TARIFA_HORA;

            // Generar PDF con los datos
            generarPDF(vehiculoSeleccionado, salida, diffHoras, horasCobrar, total, result.data.numero_factura);
            
            mostrarMensaje('salidaMessage', '✅ Factura generada exitosamente', 'success');
            vehiculoSeleccionado = null;
            mostrarVehiculos();
            document.getElementById('calculationPanel').innerHTML = '';
            document.getElementById('horaSalida').value = new Date().toISOString().slice(0, 16);
        } else {
            mostrarMensaje('salidaMessage', '❌ ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        mostrarMensaje('salidaMessage', '❌ Error de conexión con el servidor', 'error');
    }
}

// Generar factura en PDF
function generarPDF(vehiculo, horaSalida, tiempoTotal, horasCobrar, total, numeroFactura = '') {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Fondo oscuro
    doc.setFillColor(10, 14, 39);
    doc.rect(0, 0, 210, 297, 'F');

    // Encabezado azul
    doc.setFillColor(0, 123, 255);
    doc.rect(0, 0, 210, 40, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(28);
    doc.text('PARQUEADERO PREMIUM', 105, 20, { align: 'center' });
    
    doc.setFontSize(14);
    doc.text('Factura de Servicio', 105, 30, { align: 'center' });

    // Número de factura
    if (numeroFactura) {
        doc.setFontSize(10);
        doc.text(`Factura: ${numeroFactura}`, 190, 45, { align: 'right' });
    }

    // Sección: Datos del Cliente
    doc.setFillColor(26, 31, 58);
    doc.roundedRect(15, 50, 180, 15, 3, 3, 'F');
    doc.setFontSize(16);
    doc.setTextColor(0, 123, 255);
    doc.text('DATOS DEL CLIENTE', 20, 60);

    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    let y = 75;
    doc.text(`Nombre: ${vehiculo.nombre}`, 20, y);
    doc.text(`Documento: ${vehiculo.documento}`, 20, y + 8);
    doc.text(`Contacto: ${vehiculo.contacto}`, 20, y + 16);

    // Sección: Información del Vehículo
    y += 35;
    doc.setFillColor(26, 31, 58);
    doc.roundedRect(15, y - 10, 180, 15, 3, 3, 'F');
    doc.setFontSize(16);
    doc.setTextColor(0, 123, 255);
    doc.text('INFORMACIÓN DEL VEHÍCULO', 20, y);

    y += 10;
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text(`Placa: ${vehiculo.placa}`, 20, y);
    doc.text(`Tipo: ${vehiculo.tipoVehiculo.toUpperCase()}`, 20, y + 8);

    const entrada = new Date(vehiculo.horaEntrada);
    doc.text(`Entrada: ${entrada.toLocaleString('es-CO')}`, 20, y + 16);
    doc.text(`Salida: ${horaSalida.toLocaleString('es-CO')}`, 20, y + 24);

    const dias = Math.floor(tiempoTotal / 24);
    const horas = Math.floor(tiempoTotal % 24);
    const minutos = Math.floor((tiempoTotal % 1) * 60);
    doc.text(`Tiempo total: ${dias > 0 ? dias + ' días ' : ''}${horas}h ${minutos}m`, 20, y + 32);

    // Sección: Detalle de Cobro
    y += 52;
    doc.setFillColor(26, 31, 58);
    doc.roundedRect(15, y - 10, 180, 15, 3, 3, 'F');
    doc.setFontSize(16);
    doc.setTextColor(0, 123, 255);
    doc.text('DETALLE DE COBRO', 20, y);

    y += 10;
    doc.setFillColor(0, 0, 0);
    doc.roundedRect(15, y, 180, 35, 3, 3, 'F');
    
    doc.setFontSize(11);
    doc.setTextColor(160, 174, 192);
    doc.text('Concepto', 20, y + 10);
    doc.text('Cantidad', 100, y + 10);
    doc.text('Valor', 160, y + 10, { align: 'right' });

    doc.setTextColor(255, 255, 255);
    doc.text(`Tarifa por hora`, 20, y + 20);
    doc.text(`${horasCobrar} hora(s)`, 100, y + 20);
    doc.text(`$${TARIFA_HORA.toLocaleString()}`, 160, y + 20, { align: 'right' });

    // Total a Pagar
    y += 45;
    doc.setFillColor(0, 123, 255);
    doc.roundedRect(15, y, 180, 20, 3, 3, 'F');
    doc.setFontSize(18);
    doc.setTextColor(255, 255, 255);
    doc.text('TOTAL A PAGAR:', 20, y + 13);
    doc.setFontSize(20);
    doc.text(`$${total.toLocaleString()} COP`, 190, y + 13, { align: 'right' });

    // Pie de página
    doc.setFontSize(9);
    doc.setTextColor(160, 174, 192);
    doc.text('Gracias por utilizar nuestro servicio', 105, 280, { align: 'center' });
    doc.text(`Factura generada: ${new Date().toLocaleString('es-CO')}`, 105, 285, { align: 'center' });

    // Guardar PDF
    const fileName = numeroFactura ? `Factura_${numeroFactura}.pdf` : `Factura_${vehiculo.placa}_${Date.now()}.pdf`;
    doc.save(fileName);
}

// Mostrar mensajes de estado
function mostrarMensaje(elementId, texto, tipo) {
    const element = document.getElementById(elementId);
    element.innerHTML = `<div class="message ${tipo}">${texto}</div>`;
    setTimeout(() => {
        element.innerHTML = '';
    }, 5000);
}

// Función de respaldo para modo sin conexión
function modoSinConexion() {
    console.warn('Modo sin conexión activado - usando almacenamiento local');
    // Aquí puedes implementar funcionalidad con localStorage si es necesario
}