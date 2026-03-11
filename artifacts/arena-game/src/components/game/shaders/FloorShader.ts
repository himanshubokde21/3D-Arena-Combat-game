export const floorVertexShader = /* glsl */`
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const floorFragmentShader = /* glsl */`
  uniform float uTime;
  uniform vec3 uPlayerPos;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  float grid(vec2 uv, float res) {
    vec2 g = abs(fract(uv * res - 0.5) - 0.5) / fwidth(uv * res);
    return 1.0 - min(min(g.x, g.y), 1.0);
  }

  void main() {
    // Grid lines
    float g1 = grid(vWorldPos.xz, 1.0);
    float g2 = grid(vWorldPos.xz, 0.25);

    // Distance from player - pulse ring
    float dist = length(vWorldPos.xz - uPlayerPos.xz);
    float ring = 1.0 - smoothstep(0.0, 0.8, abs(dist - mod(uTime * 4.0, 20.0)));
    float outerRing = 1.0 - smoothstep(0.0, 1.5, abs(dist - mod(uTime * 4.0 - 3.0, 20.0)));

    // Arena edge glow
    float edge = 1.0 - smoothstep(17.0, 20.0, dist);
    float dangerEdge = 1.0 - smoothstep(16.0, 20.0, max(abs(vWorldPos.x), abs(vWorldPos.z)));
    float dangerPulse = 0.5 + 0.5 * sin(uTime * 4.0);

    vec3 baseColor = vec3(0.04, 0.04, 0.10);
    vec3 majorGrid = vec3(0.08, 0.08, 0.20);
    vec3 minorGrid = vec3(0.05, 0.05, 0.12);
    vec3 pulseColor = vec3(0.7, 0.05, 0.2);
    vec3 dangerColor = vec3(0.9, 0.05, 0.1) * dangerPulse;

    vec3 color = baseColor;
    color = mix(color, minorGrid, g2 * 0.4);
    color = mix(color, majorGrid, g1 * 0.8);
    color += pulseColor * ring * 0.6;
    color += pulseColor * outerRing * 0.3;
    color += dangerColor * (1.0 - dangerEdge) * 0.6;

    // Vignette toward center from player
    float playerGlow = exp(-dist * 0.08) * 0.15;
    color += vec3(0.5, 0.1, 0.3) * playerGlow;

    gl_FragColor = vec4(color, 1.0);
  }
`;
