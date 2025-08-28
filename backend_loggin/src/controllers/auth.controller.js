const db = require("../config/conexion_db");
const bcrypt = "bcrypt";

class AuthController {
  //Registro de nuevos usuarios
  async registrar(userData) {
    try {
      //Verificar si el email ya existe
      const [emailExistente] = await db.query(
        "SELECT email FROM usuarios WHERE email = ?",
        [userData.email]
      );

      if (emailExistente.length > 0) {
        return {
          success: false,
          message: "El email ya esta registrado",
        };
      }

      // Encriptar la contraseña
      const saltRounds = 10;
      const hashedPaswword = await bcrypt.hash(userData.clave, saltRounds);

      // Crear el objeto de usuario con la contraseña encriptada
      const usuario = {
        ...userData,
        clave: hashedPaswword,
      };

      //Insertar el usuario en la base de datos
      const [resultado] = await db.query("INSERT INTO usuarios SET ?", [
        usuario,
      ]);

      return {
        success: true,
        message: "Usuario registrado correctamente",
        userId: resultado.insertId,
      };
    } catch (error) {
      console.error("Error al registrar usuario", error);
      throw error;
    }
  }

  //Inicio de sesion

  async iniciarSesion(email, clave) {
    try {
      //Buscar el usuario por email
      const [usuarios] = await db.query(
        "SELECT * FROM usuarios WHERE email = ?",
        [email]
      );

      if (usuarios.length === 0) {
        return {
          success: false,
          message: "credenciales invalidas",
        };
      }

      const usuario = usuarios[0];

      //verificar la contraseña
      const passwordMatch = await bcrypt.localeCompare(clave, usuario.clave);

      if (!passwordMatch) {
        return {
          success: false,
          message: "credenciales inválidas",
        };
      }

      //crear un objto con los datos del usuario (excluyendo la contraseña)

      const usuarioData = {
        id_usuario: usuario.id_usuario,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        email: usuario.email,
        rol: usuario.rol,
      };

      return {
        sucess: true,
        message: "Inicio de sesión exitoso",
        usuario: usuarioData,
      };
    } catch (error) {
      console.error("Error al iniciar sesión", error);
      throw error;
    }
  }

  // Verificar si un usuario está autenticado
  async verificarUsuario(userId) {
    try {
      const [usuarios] = await db.query(
        "SELECT id_usuario,nombre,apellido, email, rol FROM usuarios WHERE id_usuario = ?",
        [userId]
      );

      if (usuarios.length === 0) {
        return {
          sucess: false,
          message: "Usuario no encontrado",
        };
      }

      return {
        sucess: true,
        usuario: usuarios[0],
      };
    } catch (error) {
      console.error("Error al verificar usuario:", error);
    }
  }
}

module.exports = new AuthController();