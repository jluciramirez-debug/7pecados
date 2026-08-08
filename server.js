// Servidor de "7 Pecados" — sistema de comida rápida
// Guarda todo en un archivo db.json (base de datos simple en disco) y
// avisa a todas las pantallas conectadas al instante cuando algo cambia
// (para el aviso por voz de mesera/cocina/administrador).

const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { Server } = require('socket.io');

const DB_FILE = path.join(__dirname, 'db.json');

function loadDB(){
  try{ return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
  catch(e){ return {}; }
}
function persist(){
  fs.writeFile(DB_FILE, JSON.stringify(DB), err=>{
    if(err) console.error('No se pudo guardar la base de datos:', err.message);
  });
}

let DB = loadDB();

/* ---------- datos de ejemplo, solo la primera vez que arranca ---------- */
const uid = () => Math.random().toString(36).slice(2,9);

function seedIfEmpty(){
  if(DB['platform:businesses']) return; // ya hay datos, no tocar nada
  const bizId = uid();
  DB['platform:businesses'] = [{
    id: bizId, name: '7 Pecados', owner: 'Cliente demo', phone: '300 000 0000',
    startDate: new Date().toISOString().slice(0,10), status: 'active', pin: '1234', tableCount: 10
  }];
  DB['biz:'+bizId+':menu'] = [
    {id:uid(), name:'Sencilla Pecado', price:14000, cat:'Hamburguesas'},
    {id:uid(), name:'Doble Tentación', price:19000, cat:'Hamburguesas'},
    {id:uid(), name:'Costilla BBQ', price:23000, cat:'Hamburguesas'},
    {id:uid(), name:'Papas Pecaminosas', price:9000, cat:'Acompañantes'},
    {id:uid(), name:'Aros de Cebolla', price:9500, cat:'Acompañantes'},
    {id:uid(), name:'Limonada de Coco', price:7000, cat:'Bebidas'},
    {id:uid(), name:'Gaseosa', price:5000, cat:'Bebidas'},
  ];
  DB['biz:'+bizId+':inventory'] = [
    {id:uid(), name:'Carne de res (lb)', qty:40, unit:'lb', min:10},
    {id:uid(), name:'Pan de hamburguesa', qty:80, unit:'und', min:20},
    {id:uid(), name:'Queso cheddar', qty:15, unit:'lb', min:5},
    {id:uid(), name:'Papa criolla', qty:60, unit:'lb', min:15},
    {id:uid(), name:'Gaseosa 400ml', qty:36, unit:'und', min:12},
  ];
  DB['biz:'+bizId+':orders'] = [];
  DB['biz:'+bizId+':closures'] = [];
  persist();
  console.log('Negocio de ejemplo "7 Pecados" creado con id', bizId);
}
seedIfEmpty();

/* ---------------------------- servidor web ---------------------------- */
const app = express();
app.use(express.json({ limit: '3mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Leer un dato (clave -> valor)
app.get('/api/kv/:key', (req, res) => {
  const key = decodeURIComponent(req.params.key);
  if (!(key in DB)) return res.status(404).json({ error: 'no existe' });
  res.json({ key, value: DB[key] });
});

// Guardar un dato y avisar a todas las pantallas conectadas
app.post('/api/kv/:key', (req, res) => {
  const key = decodeURIComponent(req.params.key);
  const value = req.body.value;
  DB[key] = value;
  persist();
  io.emit('kv:update', { key });
  res.json({ ok: true });
});

const server = http.createServer(app);
const io = new Server(server);

io.on('connection', () => { /* no hace falta hacer nada aquí */ });

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log('7 Pecados corriendo en el puerto ' + PORT);
});
