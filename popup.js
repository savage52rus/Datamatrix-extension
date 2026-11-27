const inputEl    = document.getElementById('input');
const dimEl      = document.getElementById('dim');
const dimVal     = document.getElementById('dimVal');
const genBtn     = document.getElementById('generate');
const dlPngBtn   = document.getElementById('downloadPng');
const dlSvgBtn   = document.getElementById('downloadSvg');
const printBtn   = document.getElementById('print');
const resultEl   = document.getElementById('result');
const errorEl    = document.getElementById('error');

let currentSvg = null;

dimEl.addEventListener('input', () => {
  dimVal.textContent = dimEl.value;
});

genBtn.addEventListener('click', () => {
  errorEl.textContent = '';
  const value = inputEl.value.trim();

  if (!value) {
    errorEl.textContent = 'Введите значение';
    return;
  }

  try {
    currentSvg = DATAMatrix({
      msg: value,
      dim: parseInt(dimEl.value, 10),
      pad: 2,
      pal: ['#000000', '#ffffff']
    });

    resultEl.innerHTML = '';
    resultEl.appendChild(currentSvg);
    
    dlPngBtn.disabled = false;
    dlSvgBtn.disabled = false;
    printBtn.disabled = false;
  } catch (e) {
    errorEl.textContent = 'Ошибка: ' + e.message;
    currentSvg = null;
    dlPngBtn.disabled = true;
    dlSvgBtn.disabled = true;
    printBtn.disabled = true;
  }
});

// --- Вспомогательные функции ---

// Получение чистого SVG-кода в виде строки
function getSvgString() {
  if (!currentSvg) return '';
  const serializer = new XMLSerializer();
  let svgStr = serializer.serializeToString(currentSvg);
  // Добавляем XML-заголовок для корректного открытия в редакторах
  if (!svgStr.includes('xmlns="http://www.w3.org/2000/svg"')) {
    svgStr = svgStr.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return svgStr;
}

// Конвертация SVG в PNG Data URL
function getPngDataUrl(callback) {
  if (!currentSvg) return;
  
  const svgStr = getSvgString();
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = new Image();

  img.onload = () => {
    const size = parseInt(dimEl.value, 10);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, 0, 0, size, size);
    URL.revokeObjectURL(url);
    callback(canvas.toDataURL('image/png'));
  };

  img.onerror = () => {
    URL.revokeObjectURL(url);
    errorEl.textContent = 'Не удалось сгенерировать PNG';
  };

  img.src = url;
}

// --- Обработчики кнопок ---

// Скачивание PNG
dlPngBtn.addEventListener('click', () => {
  getPngDataUrl((dataUrl) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'datamatrix.png';
    a.click();
  });
});

// Скачивание SVG
dlSvgBtn.addEventListener('click', () => {
  const svgStr = getSvgString();
  if (!svgStr) return;
  
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = 'datamatrix.svg';
  a.click();
  
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// Печать
printBtn.addEventListener('click', () => {
  getPngDataUrl((dataUrl) => {
    const w = window.open('', '_blank');
    if (!w) {
      errorEl.textContent = 'Разрешите всплывающие окна для печати';
      return;
    }

    w.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Печать DataMatrix</title>
          <style>
            body {
              margin: 0;
              display: flex;
              align-items: center;
              justify-content: center;
              height: 100vh;
              background: #fff;
            }
            img {
              max-width: 100%;
              max-height: 100vh;
            }
            @media print {
              body { height: auto; }
              img { max-width: 100%; max-height: 100%; }
            }
          </style>
        </head>
        <body>
          <img src="${dataUrl}" onload="setTimeout(() => { window.print(); window.close(); }, 300);">
        </body>
      </html>
    `);
    w.document.close();
  });
});
