// Achica la foto en el mismo teléfono antes de enviarla, para que ocupe poco
// espacio y gaste pocos datos: una foto de celular pesa 3–5 MB; así queda en
// unos 150–350 KB. Al redibujarla también se pierden los datos ocultos de la
// imagen (por ejemplo, la ubicación GPS guardada por la cámara).

export const LADO_MAXIMO = 1280; // píxeles del lado más largo (lo mismo que usa la API)
const BYTES_OBJETIVO = 350 * 1024;
const CALIDADES = [0.8, 0.7, 0.6, 0.5];

function cargarImagen(archivo) {
  // createImageBitmap respeta la orientación de la cámara (fotos verticales).
  if (typeof createImageBitmap === "function") {
    return createImageBitmap(archivo, { imageOrientation: "from-image" }).catch(() => cargarConImg(archivo));
  }
  return cargarConImg(archivo);
}

function cargarConImg(archivo) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer la foto. Prueba con otra imagen."));
    };
    img.src = url;
  });
}

function aBlob(canvas, calidad) {
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/jpeg", calidad));
}

export function blobADataUrl(blob) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = () => resolve(lector.result);
    lector.onerror = () => reject(new Error("No se pudo preparar la foto."));
    lector.readAsDataURL(blob);
  });
}

// Convierte un "data URL" (foto guardada en el teléfono) otra vez en archivo.
export async function dataUrlABlob(dataUrl) {
  const respuesta = await fetch(dataUrl);
  return respuesta.blob();
}

// Devuelve { blob, dataUrl, ancho, alto, bytes, bytesOriginal }.
export async function comprimirFoto(archivo) {
  if (!archivo || !archivo.type.startsWith("image/")) {
    throw new Error("El archivo no es una foto. Elige una imagen.");
  }
  const imagen = await cargarImagen(archivo);
  const anchoOriginal = imagen.width;
  const altoOriginal = imagen.height;
  const escala = Math.min(1, LADO_MAXIMO / Math.max(anchoOriginal, altoOriginal));
  const ancho = Math.max(1, Math.round(anchoOriginal * escala));
  const alto = Math.max(1, Math.round(altoOriginal * escala));

  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff"; // fondo blanco para imágenes con transparencia
  ctx.fillRect(0, 0, ancho, alto);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(imagen, 0, 0, ancho, alto);
  if (typeof imagen.close === "function") imagen.close();

  let blob = null;
  for (const calidad of CALIDADES) {
    blob = await aBlob(canvas, calidad);
    if (blob && blob.size <= BYTES_OBJETIVO) break;
  }
  if (!blob) throw new Error("No se pudo preparar la foto. Prueba con otra imagen.");

  return {
    blob,
    dataUrl: await blobADataUrl(blob),
    ancho,
    alto,
    bytes: blob.size,
    bytesOriginal: archivo.size,
  };
}

// "2.4 MB", "210 KB"
export function tamanoLegible(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
