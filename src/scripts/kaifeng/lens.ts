/** Lens resolve of the current WebGL colour and depth attachments. No scene
 * image is loaded. Keep the whole walled city sharp and let only the nearest
 * fields and the outer horizon leave the tilted plane of focus. */
import { program } from '../gl';
const vertex=`#version 300 es
out vec2 uv;
void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(uv*2.-1.,0.,1.);}`;
const fragment=`#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
uniform sampler2D scene,zBuffer;
uniform float amount,focus;
out vec4 pixel;
void main(){
  vec2 px=1./vec2(textureSize(scene,0));
  vec4 base=texture(scene,uv);
  float depth=texture(zBuffer,uv).r;
  // Filter only high-contrast sub-pixel edges. No jittered samples and no
  // history buffer, so a reverse scroll cannot trail stale roof silhouettes.
  if(depth<.99999){
    vec4 l=texture(scene,uv-vec2(px.x,0.)),r=texture(scene,uv+vec2(px.x,0.));
    vec4 t=texture(scene,uv+vec2(0.,px.y)),b=texture(scene,uv-vec2(0.,px.y));
    vec3 lum=vec3(.2126,.7152,.0722);
    float a=dot(l.rgb,lum),c=dot(r.rgb,lum),d=dot(t.rgb,lum),e=dot(b.rgb,lum);
    float y=dot(base.rgb,lum);
    float high=max(y,max(max(a,c),max(d,e))),low=min(y,min(min(a,c),min(d,e)));
    float alias=smoothstep(.042,.22,high-low);
    float thin=abs(.25*(a+c+d+e)-y)/max(.02,high-low);
    base=mix(base,.25*(l+r+t+b),alias*clamp(.15+.65*thin,.15,.56));
    float range=.02/max(.0001,1.-depth);
    float lens=abs(range-1.06+.10*(uv.x-.5));
    float radius=smoothstep(.29,.68,lens)*amount*min(2.1,.00155/px.x);
    if(focus>0.){
      // Reconstruct camera distance for the casting's 1..980 projection.
      range=980./(980.-979.*depth)/focus;
      radius=smoothstep(.044,.29,abs(range-.965))*min(4.8,.0041/px.x);
    }
    vec3 sum=base.rgb;
    float weight=1.;
    if(radius>.12){
      for(int j=0;j<8;j++){
        float a=float(j)*2.4;
        vec2 d=vec2(cos(a),sin(a))*sqrt((float(j)+.5)*.1);
        vec4 tap=texture(scene,uv+px*d*radius);
        vec3 c=tap.a<.99?base.rgb:tap.rgb;
        float w=1.+dot(c,c)*.41;
        sum+=w*c;weight+=w;
      }
      base.rgb=sum/weight;
    }
    // Contact shadows in the same depth field as the focal plane. Keep
    // contributions local so distant roofs don't darken the skyline.
    float occlusion=0.;
    if(amount>.02)for(int i=0;i<6;i++){
      float a=float(i)*2.4;
      float z=texture(zBuffer,uv+vec2(cos(a),sin(a))*px*(1.4+float(i)*.7)).r;
      float dz=(depth-z)*range*(focus>0.?focus*.017:1.);
      occlusion+=smoothstep(.000028,.00022,dz)*(1.-smoothstep(.00029,.0011,dz));
    }
    base.rgb*=1.-amount*.038*occlusion*(1.-smoothstep(1.28,1.88,range));
  }
  pixel=base;
}`;
export function createLens(gl:WebGL2RenderingContext){
  const pass=program(gl,vertex,fragment);
  const frame=gl.createFramebuffer();
  const attachments=[gl.createTexture(),gl.createTexture()];
  let w=0,h=0;
  function capture(width:number,height:number){
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
    if(w===width&&h===height)return frame;
    w=width;h=height;
    attachments.forEach((tex,i)=>{
      gl.activeTexture(gl.TEXTURE5+i);gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texImage2D(gl.TEXTURE_2D,0,i?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h,0,i?gl.DEPTH_COMPONENT:gl.RGBA,i?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i?gl.NEAREST:gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,i?gl.NEAREST:gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,i?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    });
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Lens attachments unavailable');
    return frame;
  }
  function resolve(amount:number,target:WebGLFramebuffer|null,focus=0){
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,frame);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,target);
    if(target)gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
    gl.useProgram(pass.p);gl.uniform1i(pass.u.scene,5);gl.uniform1i(pass.u.zBuffer,6);gl.uniform1f(pass.u.amount,amount);
    gl.uniform1f(pass.u.focus,focus);
    gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
  }
  return {capture,resolve};
}
