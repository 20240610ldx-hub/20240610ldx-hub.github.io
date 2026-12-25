/** The scene's shaders, built without holding up the page: the driver is asked for all of them at once and
 *  is only questioned about a program when it says that one is done. */
import type { Prog } from "../gl";

type Ask = [vertex: string, fragment: string, bind: string[]];
export async function programs(gl: WebGL2RenderingContext, list: Ask[]): Promise<Prog[]> {
  const later = gl.getExtension("KHR_parallel_shader_compile");
  const made = list.map(([v, f, bind]) => {
    const p = gl.createProgram()!;
    for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
      const s = gl.createShader(t)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    bind.forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    return p;
  });
  gl.flush();
  const out: Prog[] = [];
  for (const p of made) {
    do await new Promise((go) => setTimeout(go, 12));
    while (later && !gl.isContextLost() && !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR));
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s)).join("") || gl.getProgramInfoLog(p) || "program");
    const u: Prog["u"] = {}, a: Prog["a"] = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i)!.name;
      u[n] = gl.getUniformLocation(p, n);
    }
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) {
      const n = gl.getActiveAttrib(p, i)!.name;
      a[n] = gl.getAttribLocation(p, n);
    }
    out.push({ p, u, a });
  }
  return out;
}
