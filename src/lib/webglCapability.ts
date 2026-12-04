export interface WebGLCapabilityReport {
  supported: boolean;
  lowPowerOrSoftware: boolean;
  reducedMotion: boolean;
  reason?: string;
}

/**
 * Evaluates WebGL availability, reduced-motion preference, hardware concurrency/memory,
 * and software rasterizers (SwiftShader / llvmpipe) to prevent main-thread lockups.
 */
export function inspectWebGLCapability(): WebGLCapabilityReport {
  if (typeof window === 'undefined') {
    return { supported: false, lowPowerOrSoftware: true, reducedMotion: false, reason: 'ssr' };
  }

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  if (reducedMotion) {
    return { supported: true, lowPowerOrSoftware: true, reducedMotion: true, reason: 'reduced-motion' };
  }

  if (typeof navigator !== 'undefined') {
    const cores = navigator.hardwareConcurrency;
    if (typeof cores === 'number' && cores <= 2) {
      return { supported: true, lowPowerOrSoftware: true, reducedMotion: false, reason: 'low-cpu' };
    }
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    if (typeof mem === 'number' && mem <= 2) {
      return { supported: true, lowPowerOrSoftware: true, reducedMotion: false, reason: 'low-memory' };
    }
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      return { supported: false, lowPowerOrSoftware: true, reducedMotion: false, reason: 'no-webgl' };
    }

    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugExt) {
      const renderer = String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '');
      if (/swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render/i.test(renderer)) {
        return { supported: true, lowPowerOrSoftware: true, reducedMotion: false, reason: 'software-webgl' };
      }
    }
    return { supported: true, lowPowerOrSoftware: false, reducedMotion: false };
  } catch {
    return { supported: false, lowPowerOrSoftware: true, reducedMotion: false, reason: 'webgl-error' };
  }
}
