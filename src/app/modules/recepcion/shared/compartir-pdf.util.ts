/**
 * Comparte un PDF o PNG con el menú "Compartir" del sistema en tablets/celulares (WhatsApp, correo, etc.).
 * En PC (sin pantalla táctil como puntero principal) o si el navegador no permite compartir archivos,
 * descarga el PDF.
 */
export type ResultadoCompartirPdf = 'compartido' | 'cancelado' | 'descargado' | 'requiere-toque';

/** Tablet/celular: el puntero principal es táctil. En PC (mouse) devuelve false aunque tenga pantalla táctil. */
export function esDispositivoMovil(): boolean {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(pointer: coarse)').matches;
}

export function descargarArchivo(archivo: File): void {
  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = archivo.name;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/** Formatos en que se puede exportar/compartir el ticket de la guía. */
export type FormatoDocumento = 'pdf' | 'png';

const TIPOS_MIME: Record<FormatoDocumento, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
};

export function crearArchivoDocumento(blob: Blob, nombre: string, formato: FormatoDocumento): File {
  const nombreSeguro = nombre.replace(/[^\w.-]+/g, '_');
  const extension = `.${formato}`;
  return new File([blob], nombreSeguro.endsWith(extension) ? nombreSeguro : `${nombreSeguro}${extension}`, {
    type: TIPOS_MIME[formato],
  });
}

export function crearArchivoPdf(blob: Blob, nombre: string): File {
  return crearArchivoDocumento(blob, nombre, 'pdf');
}

export function puedeCompartirArchivo(archivo: File): boolean {
  return typeof navigator !== 'undefined'
    && typeof navigator.share === 'function'
    && typeof navigator.canShare === 'function'
    && navigator.canShare({ files: [archivo] });
}

export async function compartirPdf(archivo: File, titulo: string): Promise<ResultadoCompartirPdf> {
  if (!esDispositivoMovil() || !puedeCompartirArchivo(archivo)) {
    descargarArchivo(archivo);
    return 'descargado';
  }

  try {
    await navigator.share({ files: [archivo], title: titulo });
    return 'compartido';
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      return 'cancelado';
    }
    // NotAllowedError: el navegador exige un toque reciente del usuario y la generación del PDF tardó;
    // el archivo queda listo y se comparte con un segundo toque.
    if (err?.name === 'NotAllowedError') {
      return 'requiere-toque';
    }
    throw err;
  }
}
