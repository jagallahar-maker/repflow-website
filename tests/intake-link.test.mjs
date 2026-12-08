// A converted lead's link to its client (lib/intake-link.ts) and the
// sign-in authDomain (lib/auth-domain.ts).
// Run: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { clientIdFromIntakePath, clientIntakeHref, intakeOpenByDefault, INTAKE_OPEN_DAYS } from "../lib/intake-link.ts";
import { authDomainFor, FIREBASE_AUTH_HANDLER_ORIGIN } from "../lib/auth-domain.ts";

test("intake copy path: this coach's client only", () => {
  const p = "coaches/justin/clients/GRytGiFy5eM1guFU2gZvr5FB3HE2/intake/answers";
  assert.equal(clientIdFromIntakePath(p, "justin"), "GRytGiFy5eM1guFU2gZvr5FB3HE2");
  assert.equal(clientIdFromIntakePath(p, "sam"), null, "another coach's client");
  assert.equal(clientIdFromIntakePath("coaches/justin/clients/u1/intake/other", "justin"), null);
  assert.equal(clientIdFromIntakePath("users/u1/intake/answers", "justin"), null);
  assert.equal(clientIdFromIntakePath("coaches/justin/leads/u1/intake/answers", "justin"), null);
  assert.equal(clientIdFromIntakePath("x/coaches/justin/clients/u1/intake/answers", "justin"), null);
});

test("redirect target opens the card", () => {
  assert.equal(clientIntakeHref("u1"), "/clients/u1?intake=1#intake");
});

test("card open: asked for, or joined in the last two weeks", () => {
  const now = Date.parse("2026-12-08T12:00:00Z");
  const day = 24 * 60 * 60 * 1000;
  assert.equal(intakeOpenByDefault({ asked: true, joinedAt: null, nowMs: now }), true);
  assert.equal(intakeOpenByDefault({ asked: false, joinedAt: "2026-12-07T21:37:58.537Z", nowMs: now }), true);
  assert.equal(
    intakeOpenByDefault({ asked: false, joinedAt: new Date(now - INTAKE_OPEN_DAYS * day).toISOString(), nowMs: now }),
    false,
  );
  assert.equal(intakeOpenByDefault({ asked: false, joinedAt: null, nowMs: now }), false);
  assert.equal(intakeOpenByDefault({ asked: false, joinedAt: "not a date", nowMs: now }), false);
});

test("authDomain: the live site signs in on its own domain", () => {
  const configured = "repflow-2ca16.firebaseapp.com";
  assert.equal(authDomainFor("www.repflow.fitness", configured), "www.repflow.fitness");
  assert.equal(authDomainFor("WWW.Repflow.Fitness", configured), "www.repflow.fitness");
  for (const host of ["localhost", "repflow-website-git-main.vercel.app", "repflowcoach.com", "repflow.fitness", "", null, undefined]) {
    assert.equal(authDomainFor(host, configured), configured, String(host));
  }
  assert.equal(FIREBASE_AUTH_HANDLER_ORIGIN, `https://${configured}`);
});
