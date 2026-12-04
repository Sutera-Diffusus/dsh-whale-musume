/**
 * 回归：桌宠自己的写操作不得喂回自己的 MutationObserver。
 *
 * presenter 把 observer 挂在 document.documentElement 上（attributes + childList + subtree），
 * 而 render 每轮都会写自家 style / data-dsh-whale-* 属性，还会往 documentElement / body 上写
 * data-dsh-whale-view / -night。这些写操作同样会被 observer 收到；不过滤的话每次 reconcile
 * 都会再登记一次变更，形成约 120ms 一轮的自我维持全文档扫描（会话越长越贵）。
 *
 * 零浏览器：全部跑在 tools/dom-stub.mjs 的 DOM 桩上，不联网、不起服务器。
 */
import test from "node:test";
import assert from "node:assert/strict";

import { createClientHostHarness, readRepoFile } from "../tools/dom-stub.mjs";

const PLUGIN_ID = "dsh-whale-musume";
const SECTION_SLOT = "settings.section";
const HOST_DECLARED_SLOTS = { [SECTION_SLOT]: { kind: "list", scope: "root" } };
const CLIENT_SOURCE = readRepoFile("lib/client.js");

/** 完整走一遍注入 → 物化 → apply → 执行 core/presenter。 */
async function bootPresenter() {
  const env = createClientHostHarness({ declaredSlots: HOST_DECLARED_SLOTS });
  env.loadBundle(CLIENT_SOURCE);
  env.materialize(PLUGIN_ID);
  env.apply(PLUGIN_ID);
  await env.idle();
  env.runInjectedScripts();
  return env;
}

/** schedule() 被调用过几次（presenter 自带计数器）。 */
function scheduleCalls(env) {
  return env.sandbox.__dshWhaleMoeScheduleCalls || 0;
}

test("自家节点与自家标记的变更不算宿主变化", async () => {
  const env = await bootPresenter();
  const debug = env.sandbox.__dshWhaleMoeObserverHook;
  assert.equal(typeof debug?.ownChangesOnly, "function", "presenter 应暴露 ownChangesOnly 供回归测试");

  const petRoot = env.document.querySelector("[data-dsh-whale-root]");
  assert.ok(petRoot, "桌宠根节点应已挂载");

  assert.equal(
    debug.ownChangesOnly([
      { type: "attributes", attributeName: "data-dsh-whale-view", target: env.document.documentElement }
    ]),
    true,
    "data-dsh-whale-view 是自家标记，不应触发 reconcile"
  );

  assert.equal(
    debug.ownChangesOnly([
      { type: "attributes", attributeName: "data-dsh-whale-night", target: env.document.body }
    ]),
    true,
    "data-dsh-whale-night 是自家标记，不应触发 reconcile"
  );

  assert.equal(
    debug.ownChangesOnly([{ type: "attributes", attributeName: "style", target: petRoot }]),
    true,
    "自家节点的 style 写入不应触发 reconcile"
  );

  assert.equal(
    debug.ownChangesOnly([{ type: "childList", target: petRoot, addedNodes: [], removedNodes: [] }]),
    true,
    "自家子树里的增删不应触发 reconcile"
  );
});

test("宿主侧的变更仍然要 reconcile", async () => {
  const env = await bootPresenter();
  const debug = env.sandbox.__dshWhaleMoeObserverHook;

  const hostMessage = env.document.createElement("div");
  env.document.body.appendChild(hostMessage);

  assert.equal(
    debug.ownChangesOnly([
      { type: "childList", target: env.document.body, addedNodes: [hostMessage], removedNodes: [] }
    ]),
    false,
    "body 上的新消息必须触发 reconcile"
  );

  assert.equal(
    debug.ownChangesOnly([{ type: "attributes", attributeName: "class", target: hostMessage }]),
    false,
    "宿主节点的普通属性变化必须触发 reconcile"
  );

  /* 混合记录：只要有一条是宿主的，就要 reconcile。 */
  assert.equal(
    debug.ownChangesOnly([
      { type: "attributes", attributeName: "data-dsh-whale-view", target: env.document.documentElement },
      { type: "childList", target: env.document.body, addedNodes: [hostMessage], removedNodes: [] }
    ]),
    false
  );
});

test("watchMutations 不会因自家变更而排队 reconcile", async () => {
  const env = await bootPresenter();
  const debug = env.sandbox.__dshWhaleMoeObserverHook;
  const petRoot = env.document.querySelector("[data-dsh-whale-root]");
  assert.ok(petRoot);

  const before = scheduleCalls(env);
  debug.watch([
    { type: "attributes", attributeName: "data-dsh-whale-view", target: env.document.documentElement },
    { type: "attributes", attributeName: "style", target: petRoot }
  ]);
  assert.equal(scheduleCalls(env), before, "自家变更不得再登记一次 reconcile");

  debug.watch([{ type: "childList", target: env.document.body }]);
  assert.equal(scheduleCalls(env), before + 1, "宿主变更应登记 reconcile");
});
