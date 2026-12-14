export function CourierPreview() {
  return (
    <img
      className="courier-preview"
      alt="Pip waits beside a glowing energy core outside the Sky Post Office"
      src={`${import.meta.env.BASE_URL}clockwork-courier.webp`}
      width={1280}
      height={960}
      loading="lazy"
      decoding="async"
      draggable={false}
    />
  );
}
