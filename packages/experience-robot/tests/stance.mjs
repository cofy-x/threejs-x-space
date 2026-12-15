import assert from "node:assert/strict";
import { Vector3 } from "three";

// Twelve samples per Blender interval catch drift between adjacent keys
// in the exported clip, after key reduction and independent interpolation.
function throughClip(rig, inspect) {
  const count = rig.duration * 360;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    rig.pose(t, 0);
    inspect(t);
  }
}

function world(rig, name, x = 0, y = 0, z = 0) {
  return new Vector3(x, y, z).applyMatrix4(rig.node(name).matrixWorld);
}

function mm(distance) {
  return (1000 * distance).toFixed(3) + " mm";
}

// A reference pin is given in its receiving link's coordinates. Recover
// the machined length of the last sleeve at stow, then follow both ends
// through the GLB's independently interpolated translation and rotation keys.
function checkVortexContact(rig, test) {
  rig.pose(0, 0);
  const pads = [],
    pins = [];
  for (const [side, s] of [
    ["l", 1],
    ["r", -1],
  ]) {
    function link(name) {
      return rig.node(name + "_" + side);
    }
    for (const [part, start, end, y, z] of [
      ["shoe", 0.184, 0.46, -0.046, 0],
      ["skid", 0.46, 1, -0.255, 0],
      ["toe", 0.46, 1, -0.255, 0.3],
    ])
      pads.push({ node: link(part), start, end, site: new Vector3(0, y, z) });
    for (const [part, last, seat, x, y, z] of [
      ["mandible", 2, link("cheek"), 0.219, -0.154, 0.137],
      ["mast", 2, rig.node("neck"), 0.12, -0.324, -0.2],
      ["medial", 1, link("instep"), -0.169, 0.107, -0.33],
      ["wishbone", 2, link("hub"), -0.221, 0.082, 0.011],
      ["damper", 2, link("bogie"), -0.228, 0.083, 0.033],
      ["guide", 2, link("lamp"), 0.095, 0.049, -0.119],
      ["return", 9, link("elbow"), 0.116, 0.023, 0.128],
      ["coolant", 8, link("tibia"), 0.098, -0.278, -0.15],
      ["flank", 11, rig.node("sternum"), 0.437, -0.241, -0.144],
    ]) {
      const rod = rig.node(part + "_" + side + last);
      const site = new Vector3(s * x, y, z);
      const local = site
        .clone()
        .applyMatrix4(seat.matrixWorld)
        .applyMatrix4(rod.matrixWorld.clone().invert());
      assert.ok(local.y > 0 && Math.hypot(local.x, local.z) < 0.0001, rod.name);
      pins.push({ rod, seat, site, length: local.y });
    }
  }
  const p = new Vector3(),
    q = new Vector3();
  let slip = 0,
    gap = 0;
  throughClip(rig, (t) => {
    for (const pad of pads) {
      if (t < pad.start || t > pad.end) continue;
      p.copy(pad.site).applyMatrix4(pad.node.matrixWorld);
      pad.planted ??= p.clone();
      slip = Math.max(slip, p.distanceTo(pad.planted));
      assert.ok(slip < 0.0005 && Math.abs(p.y) < 0.0005, `Sliding ${pad.node.name} at ${t}`);
    }
    for (const { rod, seat, site, length } of pins) {
      p.set(0, length, 0).applyMatrix4(rod.matrixWorld);
      q.copy(site).applyMatrix4(seat.matrixWorld);
      gap = Math.max(gap, p.distanceTo(q));
      assert.ok(gap < 0.0005, `Loose ${rod.name} at ${t}`);
    }
  });
  test.diagnostic(`Peak drift at planted pads ${mm(slip)}, peak pin error ${mm(gap)}`);
}

function checkTitan(rig, test) {
  let jackDrift = 0,
    shoeError = 0;
  throughClip(rig, (t) => {
    for (const [side, s, landing] of [
      ["left_", 1, 0.58],
      ["right_", -1, 0.628],
    ]) {
      if (t <= 0.074) assert.ok(Math.abs(world(rig, side + "wheel_a").y - 0.86) < 0.002);
      if (t <= 0.647) assert.ok(Math.abs(world(rig, side + "wheel_d").y - 0.86) < 0.002);
      const jack = world(rig, side + "stabiliser");
      if (t >= 0.074 && t <= 0.647) {
        jackDrift = Math.max(jackDrift, jack.distanceTo(new Vector3(s * 1.128, 0, 2.04)));
        assert.ok(jackDrift < 0.0005, `Moving outrigger at ${t}`);
      }
      const sole = world(rig, side + "shoe");
      if (t === 0.6 && s === -1) assert.ok(sole.y > 0.02);
      if (t === 0.7) assert.ok(jack.y > 0.9);
      if (t >= landing) {
        shoeError = Math.max(shoeError, sole.distanceTo(new Vector3(s * 1.23, 0, s * 0.19)));
        assert.ok(shoeError < 0.002, `Sliding shoe at ${t}`);
        assert.ok(Math.abs(sole.y) < 0.0005);
      }
    }
  });
  test.diagnostic(`Peak outrigger error ${mm(jackDrift)}, peak shoe error ${mm(shoeError)}`);
}

function checkSeraph(rig, test) {
  let slip = 0;
  const contacts = [];
  throughClip(rig, (t) => {
    for (const [side, s, landing] of [
      ["l", 1, 0.793],
      ["r", -1, 0.802],
    ]) {
      if (t <= 0.079) assert.ok(Math.abs(world(rig, "wheel_" + side).y - 0.19) < 0.0005);
      if (t >= 0.13 && t <= 0.81) {
        const fan = rig.node("rotor_" + side);
        assert.ok(fan.matrixWorld.elements[5] > 0.998, `Fan tilted during lift at ${t}`);
      }
      const sole = world(rig, "foot_" + side, 0, -0.45);
      if (t === 0.5) assert.ok(sole.y > 1);
      if (t <= 0.74) continue;
      if (!contacts.includes(side) && sole.y < 0.0005) {
        assert.ok(Math.abs(t - landing) < 0.001, `Unexpected touchdown at ${t}`);
        contacts.push(side);
      }
      if (t >= landing) {
        slip = Math.max(slip, sole.distanceTo(new Vector3(s * 0.847, 0, s * 0.277)));
        assert.ok(slip < 0.002, `Landing drift at ${t}`);
        if (contacts.includes(side))
          assert.ok(Math.abs(world(rig, "toe_" + side, 0, -0.13, 0.31).y) < 0.001);
      }
    }
  });
  assert.deepEqual(contacts, ["l", "r"]);
  test.diagnostic(`Peak landing error ${mm(slip)}`);
}

// Find the flat bottom of the paw at corners retained in all three detail
// levels. The toe assemblies move independently and are excluded here.
function tread(rig, node) {
  const g = node.geometry;
  const base = new Set(g.index.array.subarray(0, g.userData.baseCount));
  const moving = new Set(rig.travel.get(g)?.array ?? base);
  const corners = [];
  for (const i of base) {
    if (!moving.has(i)) continue;
    const corner = new Vector3().fromBufferAttribute(g.attributes.position, i);
    if (Math.abs(corner.y + 0.095) < 0.0001) corners.push(corner);
  }
  assert.ok(corners.length >= 3, node.name);
  return corners;
}

// Andrew's monotone chain on the XZ plane. The signed edge distances
// account for the width of each tread during a change of support.
export function supportMargin(points, centre) {
  function cross(a, b, c) {
    return (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
  }
  function edge(order) {
    const stack = [];
    for (const p of order) {
      while (stack.length > 1 && cross(stack.at(-2), stack.at(-1), p) <= 0) stack.pop();
      stack.push(p);
    }
    stack.pop();
    return stack;
  }
  const sorted = points.toSorted((a, b) => a.x - b.x || a.z - b.z);
  const hull = [...edge(sorted), ...edge(sorted.reverse())];
  assert.ok(hull.length >= 3);
  return Math.min(
    ...hull.map((a, i) => {
      const b = hull[(i + 1) % hull.length];
      return cross(a, b, centre) / Math.hypot(a.x - b.x, a.z - b.z);
    }),
  );
}

function checkOnyx(rig, test) {
  let slip = 0,
    smallest = Infinity;
  // Leg, lift-off, touchdown and the new world Z coordinate in metres.
  const stride = [
    ["hl", 0.675, 0.747, -0.184],
    ["fl", 0.747, 0.822, 1.273],
    ["hr", 0.822, 0.898, 0.085],
    ["fr", 0.898, 0.977, 1.486],
  ].map(([key, start, end, z]) => {
    const paw = rig.node("paw_" + key);
    const fore = key.startsWith("f");
    const x = (key.endsWith("l") ? 1 : -1) * (fore ? 0.334 : 0.322);
    const initial = new Vector3(x, 0.095, fore ? 0.696 : -0.607);
    const final = new Vector3(x - Math.sign(x) * 0.101, 0.095, z);
    return { key, fore, paw, start, end, initial, final, corners: tread(rig, paw) };
  });
  const steps = new Set();
  throughClip(rig, (t) => {
    const footprint = [];
    let count = 0;
    for (const { key, fore, paw, start, end, initial, final, corners } of stride) {
      const centre = new Vector3().setFromMatrixPosition(paw.matrixWorld);
      if (t < 0.241) {
        const hub = world(rig, "drive_" + key);
        assert.ok(Math.abs(hub.y - (fore ? 0.355 : 0.403)) < 0.0005);
      }
      if (t < (fore ? 0.211 : 0.241)) continue;
      if (t > start && t < end) {
        assert.ok(centre.y > 0.094, `Low swing on ${key} at ${t}`);
        if (centre.y > 0.18) steps.add(key);
        continue;
      }
      count++;
      slip = Math.max(slip, centre.distanceTo(t >= end ? final : initial));
      assert.ok(slip < 0.002, `Sliding ${key} pad at ${t}`);
      for (let j = 0; j < 4; j++) {
        const toe = world(rig, "toe_" + key + j, 0, -0.095, 0.077);
        assert.ok(Math.abs(toe.y) < 0.001, `Toe ${key}${j} at ${t}`);
      }
      for (const local of corners) {
        const p = local.clone().applyMatrix4(paw.matrixWorld);
        assert.ok(Math.abs(p.y) < 0.001, `Unseated tread ${key} at ${t}`);
        footprint.push(p);
      }
    }
    if (t < 0.241) return;
    assert.ok(count >= 3);
    const margin = supportMargin(footprint, world(rig, "frame_bow0"));
    smallest = Math.min(smallest, margin);
    assert.ok(margin > 0, `Central rib outside the support polygon at ${t}`);
  });
  assert.deepEqual([...steps], ["hl", "fl", "hr", "fr"]);
  test.diagnostic(`Peak pad error ${mm(slip)}, minimum central rib margin ${mm(smallest)}`);
}

export const stance = {
  vortex: ["planted pads and articulated pin seats hold between keys", checkVortexContact],
  titan: ["the outriggers stay down until both shoes are planted", checkTitan],
  seraph: ["the ducts stay level through lift and the port sole lands first", checkSeraph],
  onyx: ["three planted treads support the central rib throughout each stride", checkOnyx],
};
