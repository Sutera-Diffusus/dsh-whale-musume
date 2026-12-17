import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { PassThrough } from "node:stream";
import { apply } from "../lib/index.js";

test("#42 a read error after response headers aborts only that request", async () => {
  let handler;
  await apply({inject: (_, init) => init({
    get: () => ({register: route => { handler = route.handler; }}),
    effect() {}
  })});
  const original = fs.createReadStream;
  const stream = new PassThrough();
  const res = new PassThrough();
  let writes = 0;
  res.writeHead = status => { writes++; res.headersSent = true; res.statusCode = status; };
  const failed = new Promise(resolve => res.once("error", resolve));
  try {
    fs.createReadStream = () => stream;
    syncBuiltinESMExports();
    await handler({url:"/?f=dsh-whale-moe.css"}, res);
    assert.equal(res.statusCode, 200);
    const err = new Error("simulated read failure");
    stream.destroy(err);
    assert.equal(await failed, err);
    assert.equal(res.destroyed, true);
    assert.equal(writes, 1);
  } finally {
    fs.createReadStream = original;
    syncBuiltinESMExports();
  }
});
