import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { streetVisibility } from "../src/visibility.ts";

test("alternating mirror and main views restore the correct transforms and colours", () => {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(60, 1, 0.03, 120);
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial(), 3);
  mesh.userData.streetBatch = true;
  const rows = [
    [-6, 1, 0xff0000],
    [6, 1, 0x00ff00],
    [-10, 0.02, 0xffcc00],
  ];
  for (const [i, [z, size, hex]] of rows.entries()) {
    mesh.setMatrixAt(i, new T.Matrix4().makeScale(size, size, size).setPosition(0, 0, z));
    mesh.setColorAt(i, new T.Color(hex));
  }
  const moving = mesh.clone();
  moving.userData.streetBatch = false;
  scene.add(mesh, moving);
  const select = streetVisibility(scene);
  function check(angle, footprint, expected) {
    camera.rotation.y = angle;
    select(camera, footprint);
    assert.equal(moving.count, 3);
    assert.equal(mesh.count, expected.length);
    for (const [index, original] of expected.entries()) {
      const transform = new T.Matrix4();
      const color = new T.Color();
      mesh.getMatrixAt(index, transform);
      mesh.getColorAt(index, color);
      assert.equal(transform.elements[14], rows[original][0]);
      assert.equal(color.getHex(), rows[original][2]);
    }
  }
  check(0, 0.0007, [0, 2]);
  const version = mesh.instanceMatrix.version;
  check(0, 0.0007, [0, 2]);
  assert.equal(mesh.instanceMatrix.version, version);
  check(Math.PI, 0.0007, [1]);
  check(Math.PI / 2, 0.0007, []);
  check(0, 0.009, [0]);
  check(0, 0.0007, [0, 2]);
});
