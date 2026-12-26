// Meter in linear light. The two radii come from the HDR pyramid before
// display mapping, so dim shop fronts contribute less scatter than tubes.
export const nightFilm = /* glsl */ `
  vec3 rainGlow(vec3 nearGlow, vec3 farGlow, float depth) {
    float mist = smoothstep(3.,35.,depth);
    vec3 halation = vec3(1.25,.82,.70) * dot(farGlow,vec3(.23,.28,.11));
    vec3 spread = nearGlow*.041 + farGlow*vec3(.65,.68,.79);
    return spread*(.93+.57*mist) + halation*.18;
  }
  vec3 gradeFilm(vec3 c,float radius){
    float luma=dot(c,vec3(.21,.72,.07));
    float shadow=1.-smoothstep(.05,.76,luma);
    c=mix(vec3(luma),c,1.075);
    c=pow(max(c,vec3(0.)),vec3(1.32,1.26,1.23));
    c*=mix(vec3(1.045,1.,.974),vec3(.68,.93,1.08),shadow);
    c+=vec3(.005,.018,.031)*shadow;
    return c*(1.-.17*radius);
  }
`;
