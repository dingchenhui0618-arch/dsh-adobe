'use strict'

// Offline browser PDF -> PNG importer.
//
// This file is deliberately plain CommonJS that is also a browser global
// (window.PdfImport) so the spike can load it with a classic <script> tag and
// the future DSH bundle can inline it unchanged. It never talks to a PDF.js
// CDN: the caller supplies the UMD PDF.js object and the *source text* of the
// worker. The worker text is turned into one reusable Blob URL per importer.
;(function (root, factory) {
  if (typeof module === 'object' && module && module.exports) {
    module.exports = factory()
  } else {
    root.PdfImport = factory()
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var MM_PER_PT = 25.4 / 72

  function copyBytes(input) {
    if (input == null) {
      throw new TypeError('renderFirstPage requires the PDF contents as an ArrayBuffer')
    }
    if (ArrayBuffer.isView(input)) {
      var view = input
      return new Uint8Array(view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength))
    }
    if (Object.prototype.toString.call(input) === '[object ArrayBuffer]') {
      // PDF.js transfers this buffer to the worker, so never hand it the
      // caller's original (which would be detached for subsequent imports).
      return new Uint8Array(input.slice(0))
    }
    throw new TypeError('renderFirstPage expects an ArrayBuffer or a typed array')
  }

  function positiveDpi(value) {
    var dpi = value == null ? 200 : Number(value)
    if (!isFinite(dpi) || dpi <= 0) {
      throw new RangeError('dpi must be a positive number')
    }
    return dpi
  }

  function createPdfImporter(options) {
    options = options || {}
    var PDFLibLike = options.PDFLibLike
    var workerSource = options.workerSource

    if (!PDFLibLike || typeof PDFLibLike.getDocument !== 'function' || !PDFLibLike.GlobalWorkerOptions) {
      throw new TypeError('createPdfImporter requires a PDF.js UMD object as PDFLibLike')
    }
    if (typeof workerSource !== 'string' || !workerSource.trim()) {
      throw new TypeError('createPdfImporter requires workerSource (the pdf.worker.min.js text)')
    }
    if (typeof document === 'undefined') {
      throw new Error('createPdfImporter is a browser-only module (document is unavailable)')
    }
    if (typeof Blob !== 'function' || typeof URL === 'undefined' ||
        typeof URL.createObjectURL !== 'function') {
      throw new Error('This browser cannot create a Blob URL for the PDF.js worker')
    }

    // Create exactly one worker URL for this importer, at construction time.
    // PDF.js reads workerSrc whenever it creates a PDFWorker; pointing it at
    // the Blob keeps the whole worker path local/offline.
    var workerUrl = URL.createObjectURL(new Blob([workerSource], {
      type: 'text/javascript',
    }))
    PDFLibLike.GlobalWorkerOptions.workerSrc = workerUrl

    async function renderFirstPage(arrayBuffer, renderOptions) {
      renderOptions = renderOptions || {}
      var dpi = positiveDpi(renderOptions.dpi)
      var bytes = copyBytes(arrayBuffer)

      var loadingTask = PDFLibLike.getDocument({
        data: bytes,
        isEvalSupported: false,
      })

      var pdf = null
      try {
        pdf = await loadingTask.promise
        var page = await pdf.getPage(1)

        // Viewport at scale 1 is in PDF points; use it for the physical size so
        // the reported mm dimensions do not depend on the requested DPI.
        var pointsViewport = page.getViewport({ scale: 1 })
        var scale = dpi / 72
        var viewport = page.getViewport({ scale: scale })
        var canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.ceil(viewport.width))
        canvas.height = Math.max(1, Math.ceil(viewport.height))

        var context = canvas.getContext('2d', { alpha: false })
        if (!context) throw new Error('Could not create a 2D canvas context')
        // PDF pages have no painted background by default. Fill white so the
        // imported PNG looks like a page rather than a transparent layer.
        context.save()
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.restore()

        var renderTask = page.render({ canvasContext: context, viewport: viewport })
        await renderTask.promise

        return {
          pngDataUrl: canvas.toDataURL('image/png'),
          widthMm: pointsViewport.width * MM_PER_PT,
          heightMm: pointsViewport.height * MM_PER_PT,
          pageCount: pdf.numPages,
        }
      } finally {
        if (pdf) {
          try { await pdf.destroy() } catch (_) { /* already closed */ }
        } else {
          try { await loadingTask.destroy() } catch (_) { /* already closed */ }
        }
      }
    }

    function dispose() {
      if (!workerUrl) return
      URL.revokeObjectURL(workerUrl)
      workerUrl = null
    }

    return { renderFirstPage: renderFirstPage, dispose: dispose }
  }

  return { createPdfImporter: createPdfImporter }
})
