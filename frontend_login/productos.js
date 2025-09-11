const API_URL = 'http://localhost:3000/api';
let productos = [];

// Elementos del DOM
const productoForm = document.getElementById('productoForm');
const btnCancelar = document.getElementById('btnCancelar');
const imagenInput = document.getElementById('imagen');
const previewImagen = document.getElementById('previewImagen');

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Verificar si el usuario está autenticado
    verificarAutenticacion();

    // Mostrar nombre del usuario si está autenticado
    const usuarioNombre = localStorage.getItem('usuarioNombre');
    const usuarioDescripcion = localStorage.getItem('usuarioDescripcion');

    if (usuarioNombre && usuarioDescripcion) {
        const infoUsuario = document.createElement('div');
        infoUsuario.innerHTML = `
            <p style="background-color: rgb(130, 123, 253); color: white; border-radius:10px; padding:10px;     font-family:'Gill Sans', 'Gill Sans MT', Calibri, 'Trebuchet MS', sans-serif;
display:flex; align-items:center; justify-content:end; gap:10px; font-size:22px">Bienvenido, ${usuarioNombre} ${usuarioDescripcion} |
                <a href="#" id="btnCerrarSesion" style="color:white; background-color:red; padding:5px; border-radius:5px; text-decoration:none; font-family: 'Gill Sans', 'Gill Sans MT', Calibri, 'Trebuchet MS', sans-serif; font-weight: bold; font-size:15px;">Cerrar sesión</a>
            </p>
        `;
        document.body.insertBefore(infoUsuario, document.body.firstChild);

        document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesion);
    }
    
    cargarProductos();
});

productoForm.addEventListener('submit', manejarSubmit);
btnCancelar.addEventListener('click', limpiarFormulario);
imagenInput.addEventListener('change', manejarImagen);

// ==============================
// 🔹 Verificar autenticación
// ==============================
function verificarAutenticacion() {
    const usuarioId = localStorage.getItem('usuarioId');

    if (!usuarioId) {
        window.location.href = 'login.html';
        return;
    }

    fetch(`${API_URL}/auth/verificar/${usuarioId}`)
        .then(response => {
            if (!response.ok) throw new Error('Sesión inválida');
            return response.json();
        })
        .then(data => {
            if (!data.success) {
                localStorage.clear();
                window.location.href = 'login.html';
            }
        })
        .catch(error => {
            console.error('Error al verificar sesión:', error);
            localStorage.clear();
            window.location.href = 'login.html';
        });
}

// ==============================
// 🔹 Cerrar sesión
// ==============================
function cerrarSesion(e) {
    e.preventDefault();
    localStorage.clear();
    window.location.href = 'login.html';
}

// ==============================
// 🔹 CRUD Productos
// ==============================
async function cargarProductos() {
    try {
        const response = await fetch(`${API_URL}/productos`);
        productos = await response.json();
        await mostrarProductos();
    } catch (error) {
        console.error('Error al cargar productos:', error);
    }
}

async function mostrarProductos() {
    const contenedor = document.getElementById('contenedorCards');
    contenedor.innerHTML = '';
    const template = document.getElementById('templateCard');

    for (const producto of productos) {
        const clone = template.content.cloneNode(true);

        const img = clone.querySelector('.imagen-productos');
        const nombre = clone.querySelector('.card-title');
        const descripcion = clone.querySelector('.card-descripcion');
        const precio = clone.querySelector('.card-precio');

        // Imagen
        try {
            const response = await fetch(`${API_URL}/imagenes/obtener/productos/id_producto/${producto.id_producto}`);
            const data = await response.json();
            if (data.imagen) {
                img.src = `data:image/jpeg;base64,${data.imagen}`;
                img.style.display = 'block';
            }
        } catch (error) {
            console.error('Error al cargar imagen:', error);
        }

        nombre.textContent = producto.nombre;
        descripcion.textContent = producto.descripcion;
        precio.textContent = `$${producto.precio}`;

        // Botones
        const btnEditar = clone.querySelector('.btn-editar');
        const btnEliminar = clone.querySelector('.btn-eliminar');
        btnEditar.addEventListener('click', () => editarProducto(producto.id_producto));
        btnEliminar.addEventListener('click', () => eliminarProducto(producto.id_producto));

        contenedor.appendChild(clone);
    }
}

async function manejarSubmit(e) {
    e.preventDefault();

    const producto = {
        id_producto: document.getElementById('id_producto').value || null,
        nombre: document.getElementById('nombre').value,
        descripcion: document.getElementById('descripcion').value,
        categoria: document.getElementById('categoria').value, // ✅ corregido
        entradas: parseInt(document.getElementById('entradas').value, 10),
        salidas: parseInt(document.getElementById('salidas').value, 10),
        precio: parseFloat(document.getElementById('precio').value),
    };

    try {
        if (producto.id_producto) {
            if (imagenInput.files[0]) {
                const imagenBase64 = await convertirImagenABase64(imagenInput.files[0]);
                await fetch(`${API_URL}/imagenes/subir/productos/id_producto/${producto.id_producto}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ imagen: imagenBase64 })
                });
            }
            await actualizarProducto(producto);
        } else {
            const nuevoProducto = await crearProducto(producto);
            if (imagenInput.files[0]) {
                const imagenBase64 = await convertirImagenABase64(imagenInput.files[0]);
                await fetch(`${API_URL}/imagenes/insertar/productos/id_producto/${nuevoProducto.id}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ imagen: imagenBase64 })
                });
            }
        }

        limpiarFormulario();
        cargarProductos();
    } catch (error) {
        console.error('Error al guardar producto:', error);
        alert('Error al guardar los datos: ' + error.message);
    }
}

async function crearProducto(producto) {
    const response = await fetch(`${API_URL}/productos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(producto)
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Error al crear el producto');
    }
    return await response.json();
}

async function actualizarProducto(producto) {
    const response = await fetch(`${API_URL}/productos/${producto.id_producto}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(producto)
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Error al actualizar el producto');
    }
    return await response.json();
}

async function eliminarProducto(id) {
    if (confirm('¿Está seguro de eliminar este producto?')) {
        try {
            await fetch(`${API_URL}/imagenes/eliminar/productos/id_producto/${id}`, { method: 'DELETE' });
            await fetch(`${API_URL}/productos/${id}`, { method: 'DELETE' });
            cargarProductos();
        } catch (error) {
            console.error('Error al eliminar producto:', error);
            alert('Error al eliminar el producto: ' + error.message);
        }
    }
}

async function editarProducto(id) {
    const producto = productos.find(p => p.id_producto === id);
    if (producto) {
        document.getElementById('id_producto').value = producto.id_producto;
        document.getElementById('nombre').value = producto.nombre;
        document.getElementById('descripcion').value = producto.descripcion;
        document.getElementById('categoria').value = producto.categoria; // ✅ corregido
        document.getElementById('entradas').value = producto.entradas;
        document.getElementById('salidas').value = producto.salidas;
        document.getElementById('precio').value = producto.precio;

        try {
            const response = await fetch(`${API_URL}/imagenes/obtener/productos/id_producto/${id}`);
            const data = await response.json();
            if (data.imagen) {
                previewImagen.src = `data:image/jpeg;base64,${data.imagen}`;
                previewImagen.style.display = 'block';
            } else {
                previewImagen.style.display = 'none';
                previewImagen.src = '';
            }
        } catch (error) {
            console.error('Error al cargar imagen:', error);
            previewImagen.style.display = 'none';
            previewImagen.src = '';
        }
    }
}

function limpiarFormulario() {
    productoForm.reset();
    document.getElementById('id_producto').value = '';
    previewImagen.style.display = 'none';
    previewImagen.src = '';
}

// ==============================
// 🔹 Imágenes
// ==============================
function manejarImagen(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            previewImagen.src = e.target.result;
            previewImagen.style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
}

function convertirImagenABase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const base64 = reader.result.split(',')[1];
            resolve(base64);
        };
        reader.onerror = error => reject(error);
    });
}
