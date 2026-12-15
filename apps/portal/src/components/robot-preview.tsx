export function RobotPreview() {
  return (
    <img
      className="robot-preview"
      alt="Vortex standing on the wet floor of Hangar 04, with the front wheels of an endurance car at its shoulders"
      src={`${import.meta.env.BASE_URL}hangar-04.webp`}
    />
  );
}
