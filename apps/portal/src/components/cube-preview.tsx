export function CubePreview() {
  return (
    <img
      className="cube-preview"
      alt="A coral-orange octopus with five pale freckles studies the top layer of a puzzle cube on a sunlit reef"
      src={`${import.meta.env.BASE_URL}octos-cube.webp`}
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  );
}
