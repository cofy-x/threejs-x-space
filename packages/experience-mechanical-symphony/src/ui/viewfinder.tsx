import { useLayoutEffect, useRef } from "react";
import type { Player } from "../player";
import { centered, compose } from "../stage/composition";

export function Viewfinder({ player }: { player: Player }) {
  const ref = useRef<HTMLDivElement>(null);
  const { panel, hidden, mode } = player;
  const photo = mode === "photo";
  useLayoutEffect(() => {
    const guide = ref.current;
    const root = guide?.closest<HTMLElement>(".opus");
    if (!guide || !root) return;
    const drawer = root.querySelector(".op-drawer");
    const measure = () => {
      const { width, height, x, y } = root.getBoundingClientRect();
      if (!width || !height) return;
      if (hidden || (!drawer && !photo)) {
        player.composition = centered;
        return;
      }
      const aside = drawer?.getBoundingClientRect();
      const bar = root.querySelector(".op-footer")?.getBoundingClientRect();
      const title = root.querySelector(".op-header")?.getBoundingClientRect();
      const narrow = width <= 815 && height>520 || width < height*.8;
      const bottom = narrow && aside ? aside.top-y : (bar?.top ?? height+y)-y;
      const left = !narrow && aside ? aside.right-x+14 : 12;
      const top = title ? title.bottom-y : 10;
      const frame = compose({ width, height, left, top: top+10, bottom: bottom-10, right: width-12 },photo);
      player.composition = frame;
      if (photo) {
        guide.style.left = (1+frame.x)*50 + "%";
        guide.style.top = (1-frame.y)*50 + "%";
        guide.style.height = frame.scale * 100 + "%";
        guide.style.aspectRatio = width < height ? "9 / 16" : "16 / 9";
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    if (drawer) observer.observe(drawer);
    return ()=>observer.disconnect();
  },[panel,hidden,photo,player]);
  return <div className="op-viewfinder" ref={ref} hidden={!photo} aria-hidden="true" />;
}
