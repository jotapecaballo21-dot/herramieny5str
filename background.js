/* global importScripts, JSZip */
// Ronda 12: se agrega soporte para exportar el proyecto completo como un
// único archivo .zip (acción 'descargar-zip'), usando JSZip. Se mantienen
// intactas las acciones 'descargar' y 'descargar-asset' de rondas previas.

try {
  importScripts('jszip.min.js');
} catch (e) {
  console.error('CDE: No se pudo cargar la librería JSZip. La exportación ZIP no funcionará.', e);
}

// Reintentos con backoff exponencial, reutilizado tanto por 'descargar-asset'
// como por la descarga de assets dentro de 'descargar-zip'.
const maxReintentos = 3;
const delayInicial = 200;

async function intentarFetch(url, intento = 1) {
  try {
    const response = await fetch(url, { cache: 'force-cache' });
    if (!response.ok) {
      throw new Error(`Error de red: ${response.statusText}`);
    }
    return response.blob();
  } catch (error) {
    if (intento >= maxReintentos) {
      throw error;
    }
    await new Promise(resolve => setTimeout(resolve, delayInicial * Math.pow(2, intento - 1)));
    return intentarFetch(url, intento + 1);
  }
}

async function arrayBufferToBase64DataUrl(buffer, mimeType) {
  const bytes = new Uint8Array(buffer);
  let base64 = '';
  const encodings = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

  let byteLength = bytes.byteLength;
  let byteRemainder = byteLength % 3;
  let mainLength = byteLength - byteRemainder;

  let a, b, c, d;
  let chunk;

  // process in chunks to prevent memory spikes
  for (let i = 0; i < mainLength; i += 3) {
    chunk = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    a = (chunk & 16515072) >> 18; 
    b = (chunk & 258048) >> 12; 
    c = (chunk & 4032) >> 6; 
    d = chunk & 63;
    base64 += encodings[a] + encodings[b] + encodings[c] + encodings[d];
  }

  if (byteRemainder === 1) {
    chunk = bytes[mainLength];
    a = (chunk & 252) >> 2; 
    b = (chunk & 3) << 4; 
    base64 += encodings[a] + encodings[b] + '==';
  } else if (byteRemainder === 2) {
    chunk = (bytes[mainLength] << 8) | bytes[mainLength + 1];
    a = (chunk & 64512) >> 10; 
    b = (chunk & 1008) >> 4; 
    c = (chunk & 15) << 2; 
    base64 += encodings[a] + encodings[b] + encodings[c] + '=';
  }

  return `data:${mimeType};base64,${base64}`;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  // Solo aceptamos mensajes de esta misma extensión (nunca de una página web).
  if (sender.id !== chrome.runtime.id) return;

  if (msg.action === 'capture-tab') {
    if (chrome.tabs && typeof chrome.tabs.captureVisibleTab === 'function') {
      chrome.tabs.captureVisibleTab({format: 'png'}, (dataUrl) => {
        if (chrome.runtime.lastError) {
          sendResponse({ ok: false, error: chrome.runtime.lastError.message });
        } else {
          sendResponse({ ok: true, dataUrl });
        }
      });
    } else {
      sendResponse({ ok: false, error: 'La API captureVisibleTab no está disponible en este entorno.' });
    }
    return true;
  }
  
  if (msg.action === 'descargar') {
    // Para archivos de texto generados (JSON, CSS, etc.) o assets ya en base64.
    if (typeof msg.url !== 'string' || !msg.url.startsWith('data:')) {
      sendResponse({ ok: false, error: 'URL de datos no permitida' });
      return;
    }
    chrome.downloads.download(
      { url: msg.url, filename: msg.filename, saveAs: false },
      (downloadId) => {
        if (chrome.runtime.lastError || downloadId === undefined) {
          sendResponse({ ok: false, error: chrome.runtime.lastError?.message || 'desconocido' });
        } else {
          sendResponse({ ok: true, downloadId });
        }
      }
    );
    return true; // mantiene el canal abierto para la respuesta async
  }

  if (msg.action === 'descargar-asset') {
    // Para descargar assets desde una URL http/https.
    if (typeof msg.url !== 'string' || !msg.url.startsWith('http')) {
      sendResponse({ ok: false, error: 'URL de asset no permitida' });
      return true;
    }

    // No usamos chrome.downloads.download directamente con la URL externa
    // para no exponerla. Primero la traemos como blob.
    intentarFetch(msg.url)
      .then(async blob => {
        try {
          const buffer = await blob.arrayBuffer();
          const dataUrl = await arrayBufferToBase64DataUrl(buffer, blob.type || 'application/octet-stream');
          chrome.downloads.download(
            { url: dataUrl, filename: msg.filename, saveAs: false },
            (downloadId) => {
              if (chrome.runtime.lastError || downloadId === undefined) {
                sendResponse({ ok: false, error: chrome.runtime.lastError?.message || 'desconocido' });
              } else {
                sendResponse({ ok: true, downloadId });
              }
            }
          );
        } catch (err) {
          sendResponse({ ok: false, error: 'Error convirtiendo blob a data URL' });
        }
      })
      .catch(error => {
        sendResponse({ ok: false, error: `Tras ${maxReintentos} intentos: ${error.message}` });
      });
    return true; // mantiene el canal abierto para la respuesta async
  }

  if (msg.action === 'fetch-text') {
    if (typeof msg.url !== 'string' || !msg.url.startsWith('http')) {
      sendResponse({ ok: false, error: 'URL inválida' });
      return true;
    }
    intentarFetch(msg.url)
      .then(blob => blob.text())
      .then(text => sendResponse({ ok: true, text }))
      .catch(error => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (msg.action === 'descargar-zip') {
    // Empaqueta todo el proyecto (archivos de texto ya generados + assets
    // remotos) en un único .zip y lo descarga.
    if (typeof JSZip === 'undefined') {
      sendResponse({ ok: false, error: 'La librería JSZip no está cargada.' });
      return true;
    }
    if (!Array.isArray(msg.archivos)) {
      sendResponse({ ok: false, error: 'Lista de archivos inválida.' });
      return true;
    }

    const zip = new JSZip();
    const carpetaRaiz = msg.carpeta_raiz || 'proyecto';

    const quitarCarpetaRaiz = (ruta) =>
      ruta.startsWith(carpetaRaiz + '/') ? ruta.substring(carpetaRaiz.length + 1) : ruta;

    // Archivos de texto ya generados (README, HTML, CSS, JSON, etc.).
    msg.archivos
      .filter(archivo => archivo && archivo.origen !== 'asset' && archivo.contenido !== undefined)
      .forEach(archivo => {
        try { zip.file(quitarCarpetaRaiz(archivo.ruta), archivo.contenido || ''); } catch (e) { console.error('Error adding file to zip', e); }
      });

    // Assets remotos: se descargan con reintentos y se agregan al zip.
    // Si alguno falla, no se aborta todo el zip: se deja un .error.txt
    // explicando el fallo, igual que antes se mostraba un toast por archivo.
    const promesasAssets = msg.archivos
      .filter(asset => asset && asset.origen === 'asset')
      .map(asset => {
        const rutaEnZip = quitarCarpetaRaiz(asset.ruta);
        return intentarFetch(asset.url)
          .then(blob => zip.file(rutaEnZip, blob))
          .catch(error => {
            console.error(`CDE: No se pudo descargar el asset para el ZIP: ${asset.url}`, error);
            zip.file(`${rutaEnZip}.error.txt`, `No se pudo descargar: ${asset.url}\nError: ${error.message}`);
          });
      });

    Promise.all(promesasAssets)
      // En un Service Worker (Manifest V3) no existe URL.createObjectURL,
      // así que generamos el ZIP directamente como uint8array y lo convertimos
      // manualmente a una Data URL para evitar el altísimo consumo de memoria
      // de la generación base64 interna de JSZip.
      .then(() => zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' }))
      .then(async zipBytes => {
        const dataUrl = await arrayBufferToBase64DataUrl(zipBytes.buffer, 'application/zip');
        chrome.downloads.download(
          { url: dataUrl, filename: `${carpetaRaiz}.zip`, saveAs: false },
          (downloadId) => {
            if (chrome.runtime.lastError || downloadId === undefined) {
              sendResponse({ ok: false, error: chrome.runtime.lastError?.message || 'desconocido' });
            } else {
              sendResponse({ ok: true, downloadId });
            }
          }
        );
      })
      .catch(error => {
        sendResponse({ ok: false, error: `Error al generar el ZIP: ${error.message}` });
      });

    return true; // mantiene el canal abierto para la respuesta async
  }
});
