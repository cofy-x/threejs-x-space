export function OrbitalPreview() {
  const cover = new URL("./orbital-cover.webp", import.meta.url).href;
  return (
    <div className="orbit-plate" aria-hidden="true">
      <img src={cover} alt="" decoding="async" />
      <div className="orbit-plate__label">
        <span>ASTRA-02</span>
        <span>Pelagos</span>
      </div>
      <p className="orbit-plate__caption">Fig. 02 — The Grand Tour</p>
    </div>
  );
}
