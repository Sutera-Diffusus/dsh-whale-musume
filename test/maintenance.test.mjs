import test from "node:test";
import assert from "node:assert/strict";
import { createClientHostHarness, readRepoFile } from "../tools/dom-stub.mjs";

const src = readRepoFile("assets/dsh-whale-moe.js");
function region(from, to) {
  const start = src.indexOf(from);
  const end = src.indexOf(to, start);
  assert.ok(start >= 0 && end > start);
  return src.slice(start, end);
}

test("#44 core.speak cannot bypass work cooldown", () => {
  const run = new Function("computed", "typeBubble", [
    'const readPref=()=>true, view="workbench", typingTimer=null, motionReduced=()=>true;',
    'const bubble={}, bubbleText={}, memory={};',
    region("/* speech: only meaningful", "if (!bubble.hidden && Date.now()")
  ].join("\n"));
  const spoken = [];
  for (const state of ["thinking", "tool", "thinking", "success", "failure", "curious"]) {
    run({ state, speak: true, line: state }, (_, line) => spoken.push(line));
  }
  assert.deepEqual(spoken, ["curious"]);
});

test("#41 #45 backdrops precede the title bar, resize and clean up", () => {
  const { document: doc } = createClientHostHarness();
  const title = doc.createElement("header");
  doc.body.appendChild(title);
  const create = doc.createElement.bind(doc);
  doc.createElement = tag => {
    const el = create(tag);
    if (tag === "canvas") el.getContext = () => ({});
    return el;
  };
  const root = {innerWidth: 600, innerHeight: 400, devicePixelRatio: 1};
  const api = new Function("doc", "root", "weatherFxState",
    region("function mountBackdrop(", "function weatherFxSeedParticles(") +
    "return {syncNightLayer,ensureFxLayer,weatherFxSize};")(doc, root, {});
  api.syncNightLayer(true);
  api.syncNightLayer(true);
  const canvas = api.ensureFxLayer();
  const stars = doc.querySelectorAll("[data-dsh-whale-stars]");
  assert.equal(stars.length, 1);
  const nodes = Array.from(doc.body.childNodes);
  for (const layer of [stars[0], canvas]) {
    assert.ok(nodes.includes(layer) && nodes.indexOf(layer) < nodes.indexOf(title));
  }
  for (const [w,h] of [[600,400],[1440,950],[550,350]]) {
    root.innerWidth = w;
    root.innerHeight = h;
    api.weatherFxSize();
    assert.deepEqual([canvas.width,canvas.height],[w,h]);
  }
  api.syncNightLayer(false);
  assert.equal(doc.querySelector("[data-dsh-whale-stars]"), null);
  assert.equal(doc.body.hasAttribute("data-dsh-whale-night"), false);
});
