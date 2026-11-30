import assert from "node:assert/strict";
import { test } from "node:test";
import {
  describeSyntheticLoginResponse,
  verifySyntheticLoginResponse,
} from "../lib/synthetic-login.mjs";

const uid = "burhan-qa-delete-" + "a".repeat(32);
const fakeId = "FAKE_ID_CREDENTIAL_FOR_OFFLINE_TEST_ONLY";
const fakeRefresh = "FAKE_REFRESH_CREDENTIAL_FOR_OFFLINE_TEST_ONLY";
function response() {
  // Documented REST shape: no localId. Never a real token, cookie or account.
  return {
    kind: "identitytoolkit#VerifyCustomTokenResponse",
    idToken: fakeId,
    refreshToken: fakeRefresh,
    expiresIn: "3600",
    isNewUser: false,
  };
}
function claims() {
  return {
    uid,
    sub: uid,
    aud: "burhan-skills",
    iss: "https://securetoken.google.com/burhan-skills",
    firebase: { sign_in_provider: "custom" },
  };
}
function options(body = response(), verified = claims()) {
  return {
    httpStatus: 200,
    body,
    expectedUid: uid,
    projectId: "burhan-skills",
    auth: {
      async verifyIdToken(token, checkRevoked) {
        assert.equal(token, fakeId);
        assert.equal(checkRevoked, true);
        return verified;
      },
    },
  };
}
async function rejectsSafely(input, code) {
  await assert.rejects(verifySyntheticLoginResponse(input), (error) => {
    assert.equal(error.code, code);
    for (const secret of [fakeId, fakeRefresh, "UNSAFE_SDK_ERROR_VALUE"])
      assert.ok(!JSON.stringify(error).includes(secret));
    assert.ok(!String(error.stack).includes("UNSAFE_SDK_ERROR_VALUE"));
    assert.equal(error.cause, undefined);
    return true;
  });
  assert.equal(input.body?.idToken, undefined);
  assert.equal(input.body?.refreshToken, undefined);
}

test("regression: documented HTTP 200 response succeeds without localId", async () => {
  const body = response();
  assert.equal(Object.hasOwn(body, "localId"), false);
  const result = await verifySyntheticLoginResponse(options(body));
  assert.equal(result.idToken, fakeId);
  assert.equal(result.responseShape.fields.localId, "absent");
  assert.equal(body.idToken, undefined);
  assert.equal(body.refreshToken, undefined);
});

test("diagnostic shape contains types only and hides unknown field names", () => {
  const body = { ...response(), [fakeRefresh]: fakeId };
  const shape = describeSyntheticLoginResponse(body);
  assert.equal(shape.fields.idToken, "string");
  assert.equal(shape.fields.isNewUser, "boolean");
  assert.equal(shape.unexpectedFieldCount, 1);
  assert.ok(!JSON.stringify(shape).includes(fakeId));
  assert.ok(!JSON.stringify(shape).includes(fakeRefresh));
});

test("a claimed localId cannot bypass a different verified UID", async () => {
  await rejectsSafely(
    options({ ...response(), localId: uid }, { ...claims(), uid: "other-user" }),
    "synthetic_login_identity_mismatch",
  );
});

for (const [name, change] of [
  ["subject", { sub: "other-user" }],
  ["project audience", { aud: "another-project" }],
  ["issuer", { iss: "https://securetoken.google.com/another-project" }],
  ["provider", { firebase: { sign_in_provider: "google.com" } }],
])
  test(`reject incorrect verified ${name}`, async () => {
    await rejectsSafely(
      options(response(), { ...claims(), ...change }),
      "synthetic_login_identity_mismatch",
    );
  });

test("reject invalid, expired or revoked token without leaking SDK input", async () => {
  const input = options();
  input.auth.verifyIdToken = async () => {
    throw new Error("UNSAFE_SDK_ERROR_VALUE " + fakeId);
  };
  await rejectsSafely(input, "synthetic_login_verification_failed");
});

test("reject newly created identity before verification", async () => {
  const input = options({ ...response(), isNewUser: true });
  input.auth.verifyIdToken = async () => assert.fail("must not verify a new user");
  await rejectsSafely(input, "synthetic_login_unexpected_new_user");
});

test("optional default-false isNewUser can be absent", async () => {
  const body = response();
  delete body.isNewUser;
  assert.equal((await verifySyntheticLoginResponse(options(body))).idToken, fakeId);
});

for (const [name, body] of [
  ["missing ID token", { ...response(), idToken: undefined }],
  ["empty ID token", { ...response(), idToken: " " }],
  ["incorrect expiry type", { ...response(), expiresIn: 3600 }],
  ["zero expiry", { ...response(), expiresIn: "0" }],
  ["wrong new-user type", { ...response(), isNewUser: "false" }],
  ["null", null],
  ["array", []],
])
  test(`reject malformed response: ${name}`, async () => {
    await rejectsSafely(options(body), "synthetic_login_invalid_response");
  });

test("reject non-200 response without propagating API errors or values", async () => {
  const input = options({ ...response(), error: { message: fakeRefresh } });
  input.httpStatus = 400;
  await rejectsSafely(input, "synthetic_login_http_error");
});

test("restrict scope to saved synthetic UID and burhan-skills", async () => {
  for (const change of [
    { expectedUid: "personal-account" },
    { projectId: "other-project" },
  ])
    await rejectsSafely(
      { ...options(), ...change },
      "synthetic_login_invalid_scope",
    );
});
