import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { encounter, type Director } from "./director";
import { visibility, sun, ocean, rust } from "./sky";
import type { RefObject } from "react";

const fragmentShader = /* glsl */ `
uniform sampler2D frame;
uniform vec2 solar;
uniform float glow, glare, aspect;
varying vec2 coord;
void main() {
  vec2 centered = coord - .5;
  vec2 st = centered * (1. - .002 * dot(centered, centered)) + .5;
  vec3 rgb = textureLod(frame,st,0.).rgb;
  vec3 soft = textureLod(frame,st,3.).rgb * .46 + textureLod(frame,st,5.).rgb * .33 + textureLod(frame,st,6.8).rgb * .21;
  rgb += glow * max(vec3(0.),soft-.36);
  vec2 d = (st-solar)*vec2(aspect,1.);
  float r = length(d);
  float spikes = pow(abs(cos(atan(d.y,d.x)*4.)),32.);
  rgb += glare * vec3(1.,.51,.17) * (.002/(.00012+r*r) + .85 * spikes * exp(-r*18.) + .85*exp(-abs(d.y)*540.-abs(d.x)*6.));
  rgb *= 1. - .53 * dot(centered,centered);
  gl_FragColor = vec4(rgb,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  float noise = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.00584)))) - .5;
  gl_FragColor.rgb += noise * .012;
}
`;

function label(context: CanvasRenderingContext2D, camera: THREE.PerspectiveCamera) {
  const { width, height } = context.canvas;
  context.font = `${Math.round(height * 0.022)}px monospace`;
  context.fillStyle = "#fff4dd";
  context.shadowColor = "black";
  context.shadowBlur = 6;
  for (const b of [ocean, rust, sun]) {
    const p = b.position.clone().project(camera);
    if (p.z > 0 && p.z < 1) context.fillText(b.id.toUpperCase(), (width * (1 + p.x)) / 2, (height * (1 - p.y)) / 2);
  }
}

export function Film({ director: d, lines }: { director: Director; lines: RefObject<THREE.Group | null> }) {
  const { sky } = d;
  const { gl } = useThree();
  const { target, quad, uniforms } = useMemo(() => {
    const hdr = gl.extensions.has("EXT_color_buffer_float");
    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType,
      minFilter: THREE.LinearMipmapLinearFilter,
      generateMipmaps: true,
    });
    const uniforms = {
      frame: { value: target.texture },
      solar: { value: new THREE.Vector3() },
      glow: { value: 0 },
      glare: { value: 0 },
      aspect: { value: 1 },
    };
    const quad = new FullScreenQuad(
      new THREE.ShaderMaterial({
        uniforms,
        depthTest: false,
        depthWrite: false,
        vertexShader: "varying vec2 coord; void main(){ coord=uv; gl_Position=vec4(position.xy,0.,1.); }",
        fragmentShader,
      }),
    );
    return { target, quad, uniforms };
  }, [gl]);
  useEffect(
    () => () => {
      target.dispose();
      quad.material.dispose();
      quad.dispose();
    },
    [target, quad],
  );
  useFrame(({ scene }) => {
    if (d.mission.archive) return;
    const render = (camera: THREE.PerspectiveCamera, recording = false) => {
      const { width, height } = gl.domElement;
      const samples = sky.detail && width * height < 3000000 ? 2 : 0;
      if (samples !== target.samples) {
        target.dispose();
        target.samples = samples;
      }
      target.setSize(width, height);
      gl.setRenderTarget(target);
      gl.render(scene, camera);
      gl.setRenderTarget(null);
      gl.toneMappingExposure = recording ? (d.lastEvent?.id === "helios" ? 0.41 : 0.94) : sky.exposure;
      const solar = uniforms.solar.value.copy(sky.solar).project(camera);
      const onScreen = solar.z < 1 && solar.z > 0 && Math.abs(solar.x) < 1.15 && Math.abs(solar.y) < 1.15;
      solar.multiplyScalar(0.5).addScalar(0.5);
      uniforms.aspect.value = width / height;
      uniforms.glare.value =
        sky.flare && onScreen ? visibility(camera.position, sky) * (sky.sunScale < 1 ? 1.45 : 0.035) : 0;
      uniforms.glow.value = sky.bloom;
      quad.render(gl);
    };
    const event = d.lastEvent;
    if (d.download || (event && !event.photo)) {
      const download = d.download;
      d.download = false;
      const size = gl.getSize(new THREE.Vector2());
      const ratio = gl.getPixelRatio();
      const camera = d.camera.clone();
      const hardware = gl.getContext();
      const maximum = Math.min(gl.capabilities.maxTextureSize, hardware.getParameter(hardware.MAX_RENDERBUFFER_SIZE));
      const budget = matchMedia("(pointer: coarse)").matches ? 4608000 : 10000000;
      if (!download && event) {
        camera.aspect = 1.6;
        encounter(camera, event, event.id, 0, true);
        event.camera = {
          position: camera.position.toArray(),
          quaternion: camera.quaternion.toArray(),
          fov: camera.fov,
        };
      }
      const factor = Math.max(camera.aspect, 1 / camera.aspect);
      const edge = download ? Math.min(3840, maximum, Math.floor(Math.sqrt(budget * factor))) : 1280;
      const width = camera.aspect > 1 ? edge : Math.round(edge / factor);
      const height = camera.aspect > 1 ? Math.round(edge / factor) : edge;
      camera.updateProjectionMatrix();
      if (lines.current) lines.current.visible = download;
      try {
        gl.setDrawingBufferSize(width, height, 1);
        render(camera, !download);
        const copy = document.createElement("canvas");
        copy.width = width;
        copy.height = height;
        const ctx = copy.getContext("2d");
        if (!ctx) throw new Error("Cannot allocate photo canvas");
        ctx.drawImage(gl.domElement, 0, 0);
        if (download) {
          if (d.photo.labels) label(ctx, camera);
          copy.toBlob((blob) => {
            if (!blob) {
              d.notice = "Export failed. Try a smaller view.";
            } else {
              const a = document.createElement("a");
              a.download = "ASTRA-02-" + Date.now() + ".png";
              a.href = URL.createObjectURL(blob);
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 1500);
              d.notice = `Saved · ${width} × ${height}`;
            }
            d.redraw();
          });
        } else if (event) event.photo = copy.toDataURL("image/jpeg", 0.94);
      } finally {
        if (lines.current) lines.current.visible = true;
        gl.setDrawingBufferSize(size.x, size.y, ratio);
      }
      d.redraw();
    }
    render(d.camera);
  }, 1);
  return null;
}
