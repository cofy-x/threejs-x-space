import d from "./dimensions.json" with { type: "json" };

const pi = Math.PI;
const tau = 2*pi;
const wrap = (x: number, period: number) => x - period*Math.floor(x/period);
const lerp = (a: number, b: number, t: number) => a + (b-a)*t;
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1,Math.max(0,(v-a)/(b-a)));
  return t*t*(3-2*t);
};

export const framePitch = 4*d.pitch;
const radius = d.teeth*d.pitch/tau;
const feed = { x: d.gateX+2*d.loopRadius+radius, y: d.feedY, radius };
const index = { x: d.gateX-radius, y: d.intermittentY, radius };
const diverter = {
  x: index.x-d.diverterX, y: index.y-radius-d.diverterRadius, radius: d.diverterRadius,
};
const hold = { x: diverter.x-diverter.radius+2*d.loopRadius+radius, y: d.exitY, radius };
const driver = { x: index.x-d.wheelbase, y: index.y, radius: d.wheelbase*Math.SQRT1_2 };
export const wheels = { feed, index, diverter, hold, driver };
export const gateHome = d.feedY + pi*d.loopRadius + 2*d.loopSlack;

interface Roller { x: number; y: number; radius: number }
interface Span {
  s: number; length: number;
  x: number; y: number;
  x1: number; y1: number;
  radius: number; start: number; turn: number;
}
function line(x: number, y: number, x1: number, y1: number): Span {
  return { s: 0, length: Math.hypot(x1-x,y1-y), x, y, x1, y1, radius: 0, start: 0, turn: 0 };
}
function arc(wheel: Roller, start: number, turn: number): Span {
  return { s: 0, length: Math.abs(turn)*wheel.radius, ...wheel, x1: 0, y1: 0, start, turn };
}
function clockwise(wheel: Roller, start: number, end: number) {
  return arc(wheel, start, -wrap(start-end,tau));
}

/** External tangent when both rolls turn clockwise as seen from the inspection door. */
function tangent(a: Roller, b: Roller) {
  const length = Math.hypot(b.x-a.x, b.y-a.y);
  const u = (b.x-a.x)/length, v = (b.y-a.y)/length;
  const h = (a.radius-b.radius)/length, q = Math.sqrt(1-h*h);
  const nx = h*u-q*v, ny = h*v+q*u;
  return {
    angle: Math.atan2(ny, nx),
    run: line(a.x+a.radius*nx, a.y+a.radius*ny, b.x+b.radius*nx, b.y+b.radius*ny),
  };
}
function length(spans: Span[]) {
  return spans.reduce((sum, span) => sum+span.length, 0);
}

function outerPath(supply: boolean, radius: number) {
  const wheel = supply ? d.feed : d.takeup;
  const roll = { ...wheel, radius };
  if (supply) {
    const a = tangent(roll,d.swivel), b = tangent(d.swivel,feed);
    return {
      angle: a.angle,
      spans: [a.run, clockwise(d.swivel,a.angle,b.angle), b.run, clockwise(feed,b.angle,pi)],
    };
  }
  const a = tangent(hold,d.guide), b = tangent(d.guide,roll);
  return {
    angle: b.angle,
    spans: [clockwise(hold,pi,a.angle), a.run, clockwise(d.guide,a.angle,b.angle), b.run],
  };
}
const supplyPath = outerPath(true,d.feed.radius);
const returnPath = outerPath(false,d.takeup.radius);

/** The demonstration can run indefinitely. Outside the usable length of print,
 * keep the last wrap on the core and continue rotating at its surface speed. */
function reel(supply: boolean, travel: number) {
  const sign = supply ? -1 : 1;
  const home = supply ? d.feed.radius : d.takeup.radius;
  const rest = supply ? supplyPath : returnPath;
  const wound = Math.min(365 * d.fps * framePitch, Math.max(-80 * d.fps * framePitch, travel));
  const k = d.thickness/pi;
  const area = home*home + sign*k*wound;
  let radius = Math.sqrt(area);
  let run = outerPath(supply,radius);
  // Moving contact changes the two free spans. Include this change in strip area.
  for (let i = 0; i < 3; i++) {
    radius = Math.sqrt(area - k*(length(run.spans)-length(rest.spans)));
    run = outerPath(supply,radius);
  }
  const rotate = run.angle - rest.angle - sign*2*(radius-home)/k - (travel-wound)/radius;
  return { radius, rotate, spans: run.spans };
}

/** The pin enters a radial slot at −45°, leaves at +45° and then clears the cross. */
export function geneva(frame: number) {
  const whole = Math.floor(frame);
  const phase = frame-whole;
  const angle = tau*(phase-.125);
  const x = driver.radius*Math.cos(angle), y = driver.radius*Math.sin(angle);
  const progress = phase >= .25 ? 1 : phase === 0 ? 0 : .5 + 2*Math.atan2(y, d.wheelbase-x)/pi;
  const slot = whole+progress;
  const star = -slot*pi/2;
  const shutter = angle;
  const blade = Math.abs(wrap(shutter+pi/2, pi)-pi/2)*180/pi;
  const transmission = smooth(d.shutterHalfAngle-15, d.shutterHalfAngle+15, blade);
  return { whole, phase, progress, angle, star, slot, shutter, transmission };
}

export function transport(frame: number) {
  const drive = geneva(frame);
  const travel = frame*framePitch, advance = drive.slot*framePitch;
  const supply = reel(true,travel), takeup = reel(false,travel);
  const slack = framePitch*(drive.phase-drive.progress);
  const top = d.feedY+d.loopSlack+slack/2;
  const bottom = d.exitY-d.loopSlack+slack/2;
  const r = d.loopRadius;
  const x = diverter.x-diverter.radius;
  const throat = [
    line(d.gateX+2*r,d.feedY, d.gateX+2*r,top),
    arc({ x:d.gateX+r, y:top, radius:r },0,pi),
    line(d.gateX,top, d.gateX,index.y),
    arc(index,0,-pi/2),
    line(index.x,index.y-radius, diverter.x,index.y-radius),
    arc(diverter,pi/2,pi/2),
    line(x,diverter.y, x,bottom),
    arc({ x:x+r, y:bottom, radius:r },pi,pi),
    line(x+2*r,bottom, x+2*r,hold.y),
  ];
  const holdStation = length(throat);
  const spans = [...supply.spans,...throat,...takeup.spans];
  const start = -length(supply.spans);
  let end = start;
  for (const span of spans) {
    span.s = end;
    end += span.length;
  }
  // A perforation center lies half a pitch beyond the middle of each picture.
  const datum = gateHome+d.pitch/2;
  const continuous = pi - (datum+travel)/radius;
  const rotations = {
    Supply: supply.rotate,
    Takeup: takeup.rotate,
    Swivel: -travel/d.swivel.radius,
    Guide: -travel/d.guide.radius,
    Diverter: advance/diverter.radius,
    Feed: continuous,
    Holdback: continuous + holdStation/radius,
    Intermittent: -(d.pitch/2 + index.y + advance)/radius,
    Cross: drive.star,
    Driver: drive.angle,
    Handwheel: drive.angle,
    Shutter: drive.shutter,
    FeedShoe: travel/5.6,
    GateShoe: advance/5.6,
    ExitShoe: travel/5.6,
    Clutch: -travel/(3*radius),
  };
  return { drive, rotations, supply, takeup, start, end, spans, gate: gateHome+slack, holdStation };
}

export type Path = ReturnType<typeof transport>;
export interface Point { x: number; y: number; dx: number; dy: number }

/** Position and unit tangent at an arc-length station referenced to the feed exit. */
export function locate(path: Path, distance: number, point: Point) {
  const s = Math.min(path.end,Math.max(path.start,distance));
  for (const span of path.spans) {
    if (s > span.s + span.length + 1e-7) continue;
    const u = (s-span.s)/span.length;
    if (span.radius) {
      const a = span.start + u*span.turn;
      const c = Math.cos(a), n = Math.sin(a), sign = Math.sign(span.turn);
      point.x = span.x+span.radius*c;
      point.y = span.y+span.radius*n;
      point.dx = -sign*n;
      point.dy = sign*c;
    } else {
      point.x = lerp(span.x,span.x1,u);
      point.y = lerp(span.y,span.y1,u);
      point.dx = (span.x1-span.x)/span.length;
      point.dy = (span.y1-span.y)/span.length;
    }
    return point;
  }
  throw new RangeError("Film station beyond take-up");
}
