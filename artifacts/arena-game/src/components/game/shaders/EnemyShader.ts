export const enemyVertexShader = /* glsl */`
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;
  uniform float uTime;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vUv = uv;
    vec3 pos = position;

    // Slight pulsing deformation
    float pulse = sin(uTime * 3.0 + position.y * 2.0) * 0.03;
    pos += normal * pulse;

    vPosition = (modelMatrix * vec4(pos, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(pos, 1.0);
  }
`;

export const enemyFragmentShader = /* glsl */`
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uHealth; // 0..1

  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;

  void main() {
    // Fresnel rim glow
    vec3 viewDir = normalize(cameraPosition - vPosition);
    float rim = 1.0 - max(dot(viewDir, vNormal), 0.0);
    rim = pow(rim, 2.5);

    // Scanline pattern
    float scan = step(0.5, fract(vUv.y * 8.0 + uTime * 1.5));

    // Health-based color shift (green -> red as health drops)
    vec3 healthColor = mix(vec3(1.0, 0.1, 0.05), uColor, uHealth);

    // Hit flash on low health
    float danger = 1.0 - smoothstep(0.0, 0.25, uHealth);
    float flash = sin(uTime * 12.0) * 0.5 + 0.5;

    vec3 color = healthColor;
    color += rim * uColor * 1.5;
    color = mix(color, color * (0.6 + 0.4 * scan), 0.25);
    color += vec3(1.0, 0.2, 0.2) * danger * flash * 0.5;

    // Emissive boost
    float emissive = 0.4 + rim * 0.6;
    gl_FragColor = vec4(color * emissive, 1.0);
  }
`;
