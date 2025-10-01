const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware para procesar datos de formularios
app.use(bodyParser.urlencoded({ extended: true }));

// Conectar a la base de datos SQLite (creará el archivo si no existe)
const db = new sqlite3.Database('./tickets.db', (err) => {
    if (err) {
        console.error("Error abriendo la base de datos:", err.message);
    } else {
        console.log("Conectado a la base de datos SQLite.");
        // Crear tablas si no existen
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE,
            password TEXT
        )`);
        db.run(`CREATE TABLE IF NOT EXISTS tickets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT,
            description TEXT,
            status TEXT DEFAULT 'Abierto',
            user_id INTEGER,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )`);
    }
});

// --- RUTAS PÚBLICAS ---

// Servir la página de login
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'login.html'));
});

// Ruta para registrar un nuevo usuario
app.post('/register', (req, res) => {
    const { email, password } = req.body;
    // Encriptar la contraseña
    const hashedPassword = bcrypt.hashSync(password, 8);

    const sql = 'INSERT INTO users (email, password) VALUES (?, ?)';
    db.run(sql, [email, hashedPassword], function(err) {
        if (err) {
            console.error("Error registrando usuario:", err.message);
            return res.status(400).send("El correo ya está en uso.");
        }
        console.log(`Usuario con email ${email} registrado.`);
        res.redirect('/dashboard'); // Redirigir al dashboard después del registro
    });
});

// Ruta para iniciar sesión
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    const sql = 'SELECT * FROM users WHERE email = ?';

    db.get(sql, [email], (err, user) => {
        if (err) {
            return res.status(500).send("Error en el servidor.");
        }
        if (!user) {
            return res.status(404).send("Usuario no encontrado.");
        }

        // Comparar contraseña enviada con la almacenada
        const passwordIsValid = bcrypt.compareSync(password, user.password);
        if (!passwordIsValid) {
            return res.status(401).send("Contraseña incorrecta.");
        }
        
        // ¡OJO! En una app real, aquí crearías una sesión o un token (JWT).
        // Por simplicidad, solo redirigimos.
        console.log(`Usuario ${email} ha iniciado sesión.`);
        res.redirect('/dashboard');
    });
});

// --- RUTAS PROTEGIDAS (Simulado) ---
// En una app real, estas rutas estarían protegidas por un middleware que verifique la sesión.

app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'dashboard.html'));
});

app.post('/ticket', (req, res) => {
    const { title, description } = req.body;
    // Aquí necesitarías el ID del usuario logueado. Como no tenemos sesión, lo simulamos con 1.
    const userId = 1; 
    
    const sql = 'INSERT INTO tickets (title, description, user_id) VALUES (?, ?, ?)';
    db.run(sql, [title, description, userId], function(err) {
        if (err) {
            return res.status(500).send("Error al crear el ticket.");
        }
        console.log(`Nuevo ticket creado con el ID: ${this.lastID}`);
        res.redirect('/dashboard');
    });
});


// Iniciar el servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});