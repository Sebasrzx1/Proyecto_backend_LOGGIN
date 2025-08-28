//Variables globales
const API_URL = 'http://localhost:3000/api';
let productos = [];

//Elementos del DOM
const productoForm = document.getElementById('personasForm');
const tablaPersonasBody = document.getElementById('tablaProductosBody');
const btnCancelar = document.getElementById('btnCancelar');
const imagenInput = document.getElementById('imagen');
const previewImage = document.getElementById('previewImage');

//Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    //Verificar si el usuario esta autenticado
    verificarAutenticacion();

    //Mostrar nombre del usuario si esta autenticado
    const usuarioNombre = localStorage.getItem('usuarioNombre');
    const usuarioDescripcion = localStorage.getItem('usuariodescripcion');

    if (usuarioNombre && usuarioDescripcion) {
        const infoUsuario = document.createElement('div');
        infoUsuario.innerHTML = `
        <p>Bienvenido, ${usuarioNombre} ${usuarioDescripcion} |
        <a href="#" id="btnCerrarSesion">Cerrar Sesión</a></p>`
        ;
        document.body.inertBefore(infoUsuario, document.body.firstChild);

        //Agregar listener para cerrar sesion
        document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesion);
    }

    cargarProductos();
});

productoForm.addEventListener('submit', manejarFormulario);
btnCancelar.addEventListener('click', resetFormulario);
imagenInput.addEventListener('change', maenjarImagen);

//Verificar autenticacion
function verificarAutenticacion() {
    const usuarioId = localStorage.getItem('usuarioId');
    if (!usuarioId) {
        //Si no hay ID de usuario, redirigir al login
        window.location.href = 'login.html';
        return;
    }

    //Verificar con el servidor si el usuario es valido
    fetch(`${API_URL}/auth/verify/${usuarioId}`)
        .then(response => {
            if (!response.ok) {
                throw new Error('Sesion invalida');
            }
            return response.json();
        })
        .then(data => {
            if (!data.success) {
                //Si la verificacion falla, limpia localStorage y edirigir
                localStorage.clear();
                window.location.href = 'login.html';
}
        })
        .catch(error => {
            console.error('Error de verificacion:', error);
            localStorage.clear();
            window.location.href = 'login.html';
        });
}

//Cerrar Sesion
function cerrarSesion(e) {
    e.preventDefault();

    //Limpia datos de autenticacion del LocalStorage
    localStorage.clear();

    //Redirigir al login
    window.location.href = 'login.html';
}

//Funciones para el manejo de productos
async function cargarProductos() {
    try{
        const response = await fetch(`${API_URL}/productos`);
        const data = await response.json();
        await mostrarProductos();
    } catch (error) {
        console.error('Error al cargar productos:', error);
    }
}

async function mostrarProductos() {
    const contenedor = document.getElementById('contenedorCards');
    contenedor.innerHTML = '';
    const template = document.getElementById('template-card');

    for (const producto of productos) {
        const clone = template.content.cloneNode(true);

    const card = clone.querySelector('.card-productos');
    const img = clone.querySelector('imagen-producto');
    const nombre = clone.querySelector('.nombre-producto');
    const descripcion = clone.querySelector('.descripcion-productos');
    const id = clone.querySelector('.id-producto');

    //Imagen
    try {
        const response = await fetch(`${API_URL}/imagenes/obtener/productos/id_producto/${producto.id_producto}`);
        const data = await response.json();
        if (data.imagen) {
            img.src =  `data:image/jpeg;base64,${data.imagen}`;
            img.style.display = 'block';
            }
        } catch (error) {
            console.error('Error al cargar la imagen:', error);
        }
        
        nombre.textContent = `${producto.nombre}`;
        descripcion.textContent = producto.descripcion;
        id.textContent = `ID: ${producto.id_producto}`;

        //Botones
        const btnEditar = clone.querySelector('.btn-editar');
        const btnEliminar = clone.querySelector('.btn-eliminar');
        btnEditar.addEventListener('click', () => editarProducto(producto.id_producto));
        btnEliminar.addEventListener('click', () => eliminarProducto(producto.id_producto));

        contenedor.appendChild(clone);
    }
}

async function manejarSubmit(e) {
    e.preventDefault();
    //Obtener los valores del formulario directamente
    const producto = {
        id_producto: document.getElementById('id_producto').value || null,
        nombre: document.getElementById('nombre').value,
        descripcion: document.getElementById('descripcion').value,
        categoria: document.getElementById('categorias').value,
        entradas: parseInt(document.getElementById('entradas').value, 10),
        salidas: parseInt(document.getElementById('salidas').value, 10),
        precio: parseFloat(document.getElementById('precio').value),
    };

    try {
        if (producto.id_producto) {
            //Si hay una imagen seleccionada, pimero atualizamos la imagen
            if (imagenInput.files[0]) {
                const imagenBase64 = await convertirImagenABase64(imagenInput.files[0]);
                await fetch(`${API_URL}/imagenes/insertar/productos/id_producto/${producto.id_producto}`, {
                    method: 'PUT',
                    headers: { 'Conent-Typ': 'application/json'},
                    body: JSON.stringify({ imagen: imagenBase64 })
                });
            }
            //Luego creamos el producto
            const nuevoProducto = await crearProducto(producto);
            //Si hay una imagen seleccionada, la subimos
            if (imagenInput.files[0]) {
                const imagenBase64 = await convertirImagenABase64(imagenInput.files[0]);
                await fetch(`${API_URL}/imagenes/subir/productos/id_producto/${nuevoProducto.id_producto}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ imagen: imagenBase64 })
                });
            }
        }
            limpiarFormulario();
            cargarProductos();
        } catch (error) {
            console.error('Error al guardar el producto:', error);
            alert('Error al guardar el producto. Intente nuevamente.' + error.message);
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
            throw new Error(errorData.message || 'Error al crear el producto');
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
            throw new Error(errorData.message || 'Error al actualizar el producto');
        }
        return await response.json();
    }

    async function eliminarProducto(id) {
        if (!confirm('¿Está seguro de que desea eliminar este producto?')) {
            try{
                //Primero eliminamos la imagen si existe
                await fetch(`${API_URL}/imagenes/eliminar/productos/id_producto/${id}`, {
                    method: 'DELETE'
                });
                //Luego eliminamos el producto
                await fetch(`${API_URL}/productos/${id}`, { method: 'DELETE' });
                cargarProductos();
            } catch (error) {
                console.error('Error al eliminar el producto:', error);
                alert('Error al eliminar el producto:' + error.message);
            }
        }
    }

    async function editarProducto(id) {
        const producto = productos.find(p => p.id_producto === id);
        if (producto) {
            document.getElementById('id_producto').value = producto.id_producto;
            document.getElementById('nombre').value = producto.nombre;
            document.getElementById('descripcion').value = producto.descripcion;
            document.getElementById('categorias').value = producto.categoria;
            document.getElementById('entradas').value = producto.entradas;
            document.getElementById('salidas').value = producto.salidas;
            document.getElementById('stock').value = producto.stock;
            document.getElementById('precio').value = producto.precio;

            //Cargar imagen si xiste
            try {
                const response = await fetch(`${API_URL}/imagenes/obtener/productos/id_producto/${id}`);
                const data = await response.json();
                if (data.imagen) {
                    previewImage.src = `data:image/jpeg;base64,${data.imagen}`;
                    previewImage.style.display = 'block';
                } else {
                    previewImage.style.display = 'none';
                    previewImage.src = '';
                }
            } catch (error) {
                console.error('Error al cargar la imagen:', error);
                previewImage.style.display = 'none';
                previewImage.src = '';
            }
        }
    }
function limpiarFormulario() {
    productoForm.reset();
    document.getElementById('id_producto').value = '';
    previewImage.style.display = 'none';
    previewImage.src = '';
}

//Funciones para el manejo de imagenes
function manejarImagen(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            previewImage.src = e.target.result;
            previewImage.style.display = 'block';
        }
        reader.readAsDataURL(file);
    }
}

//Funcion para convertir imagen a base64
function convertirImagenABase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () =>  {
            //Eliminar el prefijo "data:image/jpeg;base64," del resultado
            const base64 = reader.result.split(',')[1];
            resolve(base64); 
        };
        reader.onerror = error => reject(error);
    });
}
