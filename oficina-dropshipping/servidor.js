// Servidor mínimo y gratis para ver la oficina en tu compu. No necesita instalar nada.
const http = require("http");
const fs = require("fs");
const path = require("path");

const PUERTO = process.env.PUERTO || 4000;
const html = path.join(__dirname, "index.html");

http
  .createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    fs.createReadStream(html).pipe(res);
  })
  .listen(PUERTO, () => {
    console.log("\n  Oficina Patitas Felices abierta en:  http://localhost:" + PUERTO + "\n");
    console.log("  (Para cerrarla: Ctrl + C)\n");
  });
