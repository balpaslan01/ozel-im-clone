const express = require('express');
const session = require('express-session');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Oturum ayarı
app.use(session({
    secret: 'ozel-im-super-secret-key',
    resave: false,
    saveUninitialized: false
}));

// Body parser ve statik dosyalar
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.set('view engine', 'ejs');
app.set('views', './views');

// Upload klasörü oluştur
if (!fs.existsSync('./public/uploads')) {
    fs.mkdirSync('./public/uploads', { recursive: true });
}

// Dosya upload ayarları
const storage = multer.diskStorage({
    destination: './public/uploads/',
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
        cb(null, uniqueName);
    }
});
const upload = multer({ storage });

// Basit veritabanı (gerçekte MongoDB vs olur)
let users = {}; // { username: password }
let invites = new Set(['OZEL-2026-TEST', 'INVITE-ONLY-123']); // Davet kodları
let files = []; // Tüm dosyalar

// Ana sayfa
app.get('/', (req, res) => {
    res.render('index');
});

// Login
app.get('/login', (req, res) => res.render('login'));
app.post('/login', (req, res) => {
    const { username, password } = req.body;
    if (users[username] && users[username] === password) {
        req.session.user = username;
        res.redirect('/dashboard');
    } else {
        res.render('login', { error: 'Yanlış kullanıcı adı veya şifre' });
    }
});

// Register
app.get('/register', (req, res) => res.render('register'));
app.post('/register', (req, res) => {
    const { invite, username, password } = req.body;
    if (!invites.has(invite)) return res.render('register', { error: 'Geçersiz davet kodu' });
    if (users[username]) return res.render('register', { error: 'Bu kullanıcı adı alınmış' });

    users[username] = password;
    invites.delete(invite);
    req.session.user = username;
    res.redirect('/dashboard');
});

// Dashboard
app.get('/dashboard', (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    
    const userFiles = files.filter(f => f.owner === req.session.user);
    const totalSize = userFiles.reduce((sum, f) => sum + f.size, 0);
    const totalMB = (totalSize / (1024 * 1024)).toFixed(2);

    res.render('dashboard', {
        username: req.session.user,
        files: userFiles,
        totalStorage: totalMB + ' MB'
    });
});

// Upload
app.post('/upload', upload.single('file'), (req, res) => {
    if (!req.session.user) return res.redirect('/login');

    const isPublic = req.body.visibility === 'public';
    files.push({
        name: req.file.originalname,
        path: '/uploads/' + req.file.filename,
        size: req.file.size,
        isPublic,
        owner: req.session.user,
        date: new Date()
    });
    res.redirect('/dashboard');
});

// Logout
app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

app.listen(PORT, () => {
    console.log(`🚀 ozel.im klonu çalışıyor: http://localhost:${PORT}`);
    console.log(`📧 Davet kodları: OZEL-2026-TEST ve INVITE-ONLY-123`);
});