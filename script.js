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

// Objeto con los costos de financiamiento de Mercado Pago (valores actualizados)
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
    const catalogoContainer = document.getElementById('catalogo-container');
    
    elementoValorUSDT.textContent = 'Dólar Cripto: ...';
    catalogoContainer.innerHTML = '<p class="align-center">Cargando catálogo...</p>';

    const cotizacion = await obtenerCotizacionCripto();

    if (!cotizacion) {
        elementoValorUSDT.innerHTML = `<div class="alert-error">❌ No se pudo conectar para cotizar el Dólar Cripto.</div>`;
        catalogoContainer.innerHTML = '';
        return;
    }

    elementoValorUSDT.textContent = `Dólar Cripto: AR$ ${cotizacion.toLocaleString('es-AR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;

    catalogoContainer.innerHTML = ''; // Limpiamos el contenedor para empezar a generar el contenido

    // Itera sobre cada fuente de datos (Samsung, Xiaomi, etc.)
    for (const source of dataSources) {
        const productos = await obtenerProductos(source.filename);
        if (productos.length === 0) continue; // Si no hay productos, salta a la siguiente fuente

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

        // Genera la sección completa de la marca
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
                            <tbody id="${source.id}-nuevos-body">${nuevosHTML}</tbody>
                        </table>
                    </div>
                </div>
            </div>
            `;
        
        // Si hay productos usados, crea una segunda tabla en la misma columna o en una nueva (depende del layout)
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
                            <tbody id="${source.id}-usados-body">${usadosHTML}</tbody>
                        </table>
                    </div>
                </div>
            </div>
            `;
        }
        
        catalogoContainer.innerHTML += sectionHTML;
    }


    // Agregamos los event listeners después de que todas las tablas se hayan cargado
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