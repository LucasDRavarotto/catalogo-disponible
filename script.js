// script.js

// =========================
// Cotización USDT → ARS y Cálculo de Cuotas
// =========================

// Función asíncrona para obtener la cotización del Dólar Cripto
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

// Lista de archivos de datos a cargar
const dataSources = [
    { title: "Samsung", filename: "Samsung.json" },
    { title: "Xiaomi", filename: "Xiaomi.json" },
    { title: "Apple Watch", filename: "AppleWatch.json" }
];

// Función para obtener los productos desde un archivo JSON
async function obtenerProductos(filename) {
    try {
        const respuesta = await fetch(filename);
        const productos = await respuesta.json();
        return productos;
    } catch (error) {
        console.error(`Error al obtener los productos de ${filename}:`, error);
        return [];
    }
}

// Objeto con los costos de financiamiento (valores aproximados de CFT para la mayoría de las tarjetas)
// La clave es el número de cuotas y el valor es el porcentaje de recargo.
const costosFinanciacion = {
    '1': 0,      // 1 cuota sin interés
    '2': 11.5,   // 11.5% de CFT
    '3': 18.5,   // 18.5% de CFT
    '6': 36.5,   // 36.5% de CFT
    '9': 58.0,   // 58.0% de CFT
    '12': 85.0   // 85.0% de CFT
};

// Función para actualizar todos los precios y el catálogo
async function actualizarPrecios() {
    const cotizacion = await obtenerCotizacionCripto();
    const elementoValorUSDT = document.getElementById("valor-usdt");
    const catalogoContainer = document.getElementById('catalogo-container');

    if (!cotizacion) {
        elementoValorUSDT.innerHTML = `<div class="alert-error">❌ No se pudo conectar para cotizar el Dólar Cripto.</div>`;
        catalogoContainer.innerHTML = '';
        return;
    }

    elementoValorUSDT.textContent = `Dólar Cripto: AR$ ${cotizacion.toLocaleString('es-AR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;

    catalogoContainer.innerHTML = '';

    for (const source of dataSources) {
        const productos = await obtenerProductos(source.filename);
        if (productos.length === 0) continue; 

        let nuevosHTML = '';
        let usadosHTML = '';
        
        productos.forEach(producto => {
            const ars = producto.usdt * cotizacion;
            const precioARSFormateado = ars.toLocaleString('es-AR', {
                style: 'currency',
                currency: 'ARS',
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });

            const filaHTML = `
                <tr>
                    <td>${producto.modelo} (${producto.almacenamiento})</td>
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
                nuevosHTML += filaHTML;
            } else if (producto.estado === 'usado') {
                usadosHTML += filaHTML;
            }
        });

        let sectionHTML = `
            <div class="s12 m6 l6">
                <div class="row section-header align-center">
                    <div class="badge primary">
                        <h6>${source.title} - Nuevos</h6>
                    </div>
                </div>
                <div class="scroll">
                    <div class="table-container">
                        <table class="responsive card">
                            <thead>
                                <tr>
                                    <th>Modelo</th>
                                    <th>Precio (USDT)</th>
                                    <th>Precio en ARS</th>
                                    <th>Cuotas</th>
                                </tr>
                            </thead>
                            <tbody>${nuevosHTML}</tbody>
                        </table>
                    </div>
                </div>
            </div>
            `;
        
        if (usadosHTML) {
            sectionHTML += `
            <div class="s12 m6 l6">
                <div class="row section-header align-center">
                    <div class="badge primary">
                        <h6>${source.title} - Usados</h6>
                    </div>
                </div>
                <div class="scroll">
                    <div class="table-container">
                        <table class="responsive card">
                            <thead>
                                <tr>
                                    <th>Modelo</th>
                                    <th>Precio (USDT)</th>
                                    <th>Precio en ARS</th>
                                    <th>Cuotas</th>
                                </tr>
                            </thead>
                            <tbody>${usadosHTML}</tbody>
                        </table>
                    </div>
                </div>
            </div>
            `;
        }
        
        catalogoContainer.innerHTML += sectionHTML;
    }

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
    
    // Generamos el HTML usando los valores del objeto costosFinanciacion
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