export const wallVertexShader = /* glsl */`
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const wallFragmentShader = /* glsl */`
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    // Hexagonal grid pattern
    vec2 uv = vUv * vec2(12.0, 4.0);
    vec2 g = fract(uv) - 0.5;

    float hex = max(abs(g.x) * 0.866 + abs(g.y) * 0.5, abs(g.y));
    float line = 1.0 - smoothstep(0.44, 0.48, hex);

    float scroll = sin(vUv.x * 20.0 - uTime * 1.5) * 0.5 + 0.5;
    float data = step(0.85, scroll) * step(0.1, vUv.y) * step(vUv.y, 0.9);

    vec3 baseColor = vec3(0.04, 0.04, 0.1);
    vec3 lineColor = vec3(0.15, 0.05, 0.3) * (0.5 + 0.5 * sin(uTime * 0.5));
    vec3 dataColor = vec3(0.8, 0.1, 0.2);

    // Bottom glow strip
    float bottomGlow = exp(-vUv.y * 8.0) * 0.8;
    vec3 color = baseColor;
    color = mix(color, lineColor, line * 0.7);
    color = mix(color, dataColor, data * 0.6);
    color += vec3(0.8, 0.05, 0.2) * bottomGlow;

    gl_FragColor = vec4(color, 1.0);
  }
`;
