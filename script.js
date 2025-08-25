// =========================
// Cotización USDT → ARS
// =========================
async function obtenerCotizacionCripto() {
    try {
        const respuesta = await fetch("https://dolarapi.com/v1/dolares/cripto");
        const datos = await respuesta.json();
        return datos.venta;
    } catch (error) {
        console.error("Error al obtener la cotización del Dólar Cripto:", error);
        return null;
    }
}

// Objeto con los datos de tus productos
const productos = [
    { id: "s25u", modelo: "Galaxy S25 Ultra", usdt: 1250, estado: "nuevo" },
    { id: "s25", modelo: "Galaxy S25", usdt: 850, estado: "nuevo" },
    { id: "a56", modelo: "Galaxy A56", usdt: 490, estado: "nuevo" },
    { id: "a55", modelo: "Galaxy A55", usdt: 440, estado: "nuevo" },
    { id: "a36", modelo: "Galaxy A36", usdt: 355, estado: "nuevo" },
    { id: "a16", modelo: "Galaxy A16", usdt: 200, estado: "nuevo" },
    { id: "a54", modelo: "Galaxy A54", usdt: 330, estado: "usado" },
    { id: "s23u", modelo: "Galaxy S23 Ultra", usdt: 580, estado: "usado" },
];

// Objeto con los costos de financiamiento
const costosFinanciacion = {
    '2': 12.0032,
    '3': 15.5485,
    '6': 25.4826,
    '9': 35.8402,
    '12': 43.5479
};

// Función principal para actualizar precios y tablas
async function actualizarPrecios() {
    const elementoValorUSDT = document.getElementById('valor-usdt');
    const tablaNuevosBody = document.getElementById('tabla-nuevos-body');
    const tablaUsadosBody = document.getElementById('tabla-usados-body');

    elementoValorUSDT.textContent = 'Dólar Cripto: ...';
    tablaNuevosBody.innerHTML = '<tr><td colspan="4">Cargando productos...</td></tr>';
    tablaUsadosBody.innerHTML = '<tr><td colspan="4">Cargando productos...</td></tr>';

    const cotizacion = await obtenerCotizacionCripto();

    if (!cotizacion) {
        elementoValorUSDT.innerHTML = `<div class="alert-error">❌ No se pudo conectar para cotizar el Dólar Cripto.</div>`;
        tablaNuevosBody.innerHTML = '';
        tablaUsadosBody.innerHTML = '';
        return;
    }

    elementoValorUSDT.textContent = `Dólar Cripto: AR$ ${cotizacion.toLocaleString('es-AR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;

    tablaNuevosBody.innerHTML = '';
    tablaUsadosBody.innerHTML = '';

    for (const producto of productos) {
        const ars = producto.usdt * cotizacion;
        const precioARSFormateado = ars.toLocaleString('es-AR', {
            style: 'currency',
            currency: 'ARS',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

        const filaHTML = `
            <tr>
                <td>${producto.modelo}</td>
                <td>${producto.usdt}</td>
                <td id="${producto.id}-ars">${precioARSFormateado}</td>
                <td>
                    <button class="button small calculate-btn" data-product-id="${producto.id}-ars">
                        <i class="material-icons">paid</i> Cuotas
                    </button>
                </td>
            </tr>
        `;

        if (producto.estado === 'nuevo') {
            tablaNuevosBody.innerHTML += filaHTML;
        } else if (producto.estado === 'usado') {
            tablaUsadosBody.innerHTML += filaHTML;
        }
    }

    // Agregamos los event listeners después de que las tablas se hayan cargado
    document.querySelectorAll('.calculate-btn').forEach(button => {
        button.addEventListener('click', (event) => {
            const productId = event.currentTarget.getAttribute('data-product-id');
            calcularCuotas(productId);
        });
    });
}

// Función para calcular y mostrar las cuotas
function calcularCuotas(productoId) {
    const precioEnPesosTexto = document.getElementById(productoId).textContent;
    const precioBase = parseFloat(precioEnPesosTexto.replace('$', '').replace(/\./g, '').replace(',', '.'));
    
    const cuotasBackdrop = document.getElementById('cuotas-backdrop');
    const cuotasContainer = document.getElementById('cuotas-container');

    cuotasContainer.innerHTML = '';
    if (isNaN(precioBase)) {
        cuotasContainer.innerHTML = `<p class="padding">Error: No se pudo obtener el precio del producto.</p>`;
        cuotasBackdrop.style.display = 'flex';
        return;
    }

    let htmlCuotas = '';
    
    for (const cuotas in costosFinanciacion) {
        const porcentajeRecargo = costosFinanciacion[cuotas];
        const recargo = precioBase * (porcentajeRecargo / 100);
        const precioTotal = precioBase + recargo;
        const valorCuota = precioTotal / parseInt(cuotas);

        htmlCuotas += `
            <div class="s12 m6 l4">
                <div class="card padding">
                    <p class="h6">${cuotas} cuotas</p>
                    <p>Total: <b>AR$ ${precioTotal.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b></p>
                    <p>Cada cuota: <b>AR$ ${valorCuota.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b></p>
                </div>
            </div>
        `;
    }

    cuotasContainer.innerHTML = htmlCuotas;
    cuotasBackdrop.style.display = 'flex';
}

// Función para cerrar el modal
function ocultarCuotas() {
    document.getElementById('cuotas-backdrop').style.display = 'none';
}

// Event listeners para la página y el modal
document.addEventListener('DOMContentLoaded', actualizarPrecios);
setInterval(actualizarPrecios, 300000); // Actualiza cada 5 minutos

document.getElementById('cuotas-backdrop').addEventListener('click', (event) => {
    if (event.target.id === 'cuotas-backdrop') {
        ocultarCuotas();
    }
});
document.getElementById('close-modal').addEventListener('click', ocultarCuotas);