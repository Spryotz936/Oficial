const { jsPDF } = window.jspdf;

const TOTAL_IMAGENES = 54;
let imagenes = [];

// 📥 Cargar imágenes
function cargarImagenes() {
  let promesas = [];

  for (let i = 1; i <= TOTAL_IMAGENES; i++) {
    promesas.push(
      new Promise((resolve) => {
        let img = new Image();
        img.src = `imagenes/${i}.jpg`;

        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
      })
    );
  }

  return Promise.all(promesas).then((imgs) => {
    imagenes = imgs.filter(img => img !== null);
  });
}

// 🔀 Mezclar imágenes
function mezclar(array) {
  for (let i = array.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// 🔵 Recorte circular
function recortarCircular(img) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  const size = Math.min(img.width, img.height);
  canvas.width = size;
  canvas.height = size;

  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.clip();

  ctx.drawImage(img, 0, 0, size, size);

  return canvas.toDataURL("image/png");
}

// 🎨 Dibujar fondo
function dibujarFondo(doc, tipo) {
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  const colores = {
    blanco: [255, 255, 255],
    gris: [200, 200, 200],
    negro: [20, 20, 20],
    rojo: [220, 50, 50],
    naranja: [255, 140, 0],
    rosa: [255, 105, 180],
    azul: [50, 100, 220],
    verde: [40, 180, 90],
    morado: [150, 80, 200]
  };

  // 🎨 Fondo sólido
  if (colores[tipo]) {
    const [r, g, b] = colores[tipo];
    doc.setFillColor(r, g, b);
    doc.rect(0, 0, w, h, "F");
    return;
  }

  // 🌈 Neón
  if (tipo === "neon") {
    doc.setFillColor(10, 10, 30);
    doc.rect(0, 0, w, h, "F");

    for (let i = 0; i < 20; i++) {
      doc.setDrawColor(Math.random()*255, Math.random()*255, Math.random()*255);
      doc.line(Math.random()*w, 0, Math.random()*w, h);
    }
  }

  // 🧾 Textura
  if (tipo === "textura") {
    doc.setFillColor(240, 235, 220);
    doc.rect(0, 0, w, h, "F");

    for (let i = 0; i < 300; i++) {
      doc.circle(Math.random()*w, Math.random()*h, 0.3);
    }
  }
}

// 📄 Generar PDF
async function generarPDF() {
  await cargarImagenes();

  const cantidad = parseInt(document.getElementById("cantidad").value);
  const tamano = parseInt(document.getElementById("tamano").value);
  const forma = document.getElementById("forma").value;
  const fondo = document.getElementById("fondo").value;
  const modo = document.getElementById("modo").value;
  const espacio = parseFloat(document.getElementById("espacio").value);

  let anchoManual = parseFloat(document.getElementById("ancho").value) * 10;
  let altoManual = parseFloat(document.getElementById("alto").value) * 10;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "letter"
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  let config;

  // 🔥 MODO AUTOMÁTICO
  if (modo === "auto") {

    let mejor = { total: 0 };

    for (let cols = 1; cols <= 6; cols++) {
      for (let rows = 1; rows <= 6; rows++) {

        let total = cols * rows;

        let anchoTabla = (pageW - (cols - 1) * espacio) / cols;
        let altoTabla = (pageH - (rows - 1) * espacio) / rows;

        if (anchoTabla > 0 && altoTabla > 0 && total > mejor.total) {
          mejor = { cols, rows, anchoTabla, altoTabla, total };
        }
      }
    }

    config = mejor;

  } else {

    // 🔧 MODO MANUAL
    let cols = Math.max(1, Math.floor(pageW / (anchoManual + espacio)));
    let rows = Math.max(1, Math.floor(pageH / (altoManual + espacio)));

    config = {
      cols,
      rows,
      anchoTabla: anchoManual,
      altoTabla: altoManual,
      total: cols * rows
    };
  }

  let contador = 0;

  for (let i = 0; i < cantidad; i++) {

    if (contador % config.total === 0) {
      if (contador > 0) doc.addPage();
      dibujarFondo(doc, fondo);
    }

    let pos = contador % config.total;
    let fila = Math.floor(pos / config.cols);
    let col = pos % config.cols;

    let offsetX = col * (config.anchoTabla + espacio);
    let offsetY = fila * (config.altoTabla + espacio);

    let numeros = mezclar([...Array(TOTAL_IMAGENES).keys()].map(n => n + 1));

    let celdaW = config.anchoTabla / tamano;
    let celdaH = config.altoTabla / tamano;

    // 🔲 Rectángulo vertical
    if (forma === "rectangulo") {
      let proporcion = 1.4;
      celdaH = celdaW * proporcion;

      let escala = (config.altoTabla / (celdaH * tamano));
      celdaH *= escala;
      celdaW *= escala;
    }

    for (let f = 0; f < tamano; f++) {
      for (let c = 0; c < tamano; c++) {

        let num = numeros[f * tamano + c];
        let img = imagenes[num - 1];

        let x = offsetX + c * celdaW;
        let y = offsetY + f * celdaH;

        let finalImg = img;

        if (forma === "circulo") {
          finalImg = recortarCircular(img);
        }

        doc.addImage(
          finalImg,
          forma === "circulo" ? "PNG" : "JPEG",
          x,
          y,
          celdaW,
          celdaH
        );
      }
    }

    contador++;
  }

  doc.save("loteria_pro.pdf");
}