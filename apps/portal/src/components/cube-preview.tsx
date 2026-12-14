export function CubePreview() {
  return (
    <img
      className="cube-preview"
      alt="A russet octopus grips a colorful puzzle cube at the mouth of a sunlit reef den"
      src={`${import.meta.env.BASE_URL}octos-cube.webp`}
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  );
}
