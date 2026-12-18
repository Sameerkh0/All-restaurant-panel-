const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { Client, LocalAuth } = require('whatsapp-web.js');
const QRCode = require('qrcode');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.static('public'));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

let currentQrImage = null;
let isWhatsAppReady = false;

// WhatsApp Web Engine Setup
const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  }
});

// 1. Jab WhatsApp Web QR Generate Kare
client.on('qr', async (qr) => {
  isWhatsAppReady = false;
  currentQrImage = await QRCode.toDataURL(qr);
  io.emit('qr_update', currentQrImage);
  console.log('New WhatsApp QR Generated');
});

// 2. Jab Owner QR Scan Karke Connect Ho Jaye
client.on('ready', () => {
  isWhatsAppReady = true;
  currentQrImage = null;
  io.emit('wa_ready', true);
  console.log('Dairah WhatsApp Engine Connected!');
});

// 3. Bina Chat Khole Live Order Pakadna
client.on('message', async (msg) => {
  const body = msg.body || "";
  // Sirf Dairah Restaurant ke orders ya 'AED' wale order messages pakdega
  if (body.includes('DAIRAH') || body.includes('Grand Total') || body.includes('AED')) {
    const contact = await msg.getContact();
    const orderData = {
      id: Math.floor(1000 + Math.random() * 9000),
      senderName: contact.pushname || contact.name || "Customer",
      senderPhone: msg.from.replace('@c.us', ''),
      rawText: body,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    io.emit('new_order_slab', orderData);
  }
});

// App khulte hi current status bhejna
io.on('connection', (socket) => {
  if (isWhatsAppReady) {
    socket.emit('wa_ready', true);
  } else if (currentQrImage) {
    socket.emit('qr_update', currentQrImage);
  }
});

client.initialize();

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Dairah Partner Server running on port ${PORT}`));
