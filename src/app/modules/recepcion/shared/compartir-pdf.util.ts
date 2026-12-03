/**
 * Comparte un PDF con el menú "Compartir" del sistema en tablets/celulares (WhatsApp, correo, etc.).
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

export function crearArchivoPdf(blob: Blob, nombre: string): File {
  const nombreSeguro = nombre.replace(/[^\w.-]+/g, '_');
  return new File([blob], nombreSeguro.endsWith('.pdf') ? nombreSeguro : `${nombreSeguro}.pdf`, {
    type: 'application/pdf',
  });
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
