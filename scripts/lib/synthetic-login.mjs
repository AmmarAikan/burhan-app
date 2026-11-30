// Test harness only. No network calls, credentials, signing or logging at import.
const fields = [
  "kind",
  "idToken",
  "refreshToken",
  "expiresIn",
  "isNewUser",
  "localId",
];

function valueType(value) {
  return value === null ? "null" : Array.isArray(value) ? "array" : typeof value;
}

// Only allowlisted field names and types escape; never values or unknown keys.
export function describeSyntheticLoginResponse(body) {
  const object = body !== null && typeof body === "object" && !Array.isArray(body);
  return {
    bodyType: valueType(body),
    fields: Object.fromEntries(
      fields.map((key) => [
        key,
        object && Object.hasOwn(body, key) ? valueType(body[key]) : "absent",
      ]),
    ),
    unexpectedFieldCount: object
      ? Object.keys(body).filter((key) => !fields.includes(key)).length
      : 0,
  };
}

/**
 * Consume an accounts.signInWithCustomToken response. The REST response does
 * not promise localId. Identify the user from the VERIFIED ID token instead.
 * auth must be the Firebase Admin Auth instance initialized for burhan-skills.
 * Tests inject a verifier; they do not issue real credentials or cloud requests.
 */
export async function verifySyntheticLoginResponse({
  httpStatus,
  body,
  auth,
  expectedUid,
  projectId,
}) {
  const responseShape = describeSyntheticLoginResponse(body);
  const fail = (code) => {
    const error = new Error(code);
    error.code = code;
    error.responseShape = responseShape;
    throw error;
  };
  try {
    if (
      projectId !== "burhan-skills" ||
      !/^burhan-qa-delete-[a-f0-9]{32}$/.test(expectedUid ?? "")
    )
      fail("synthetic_login_invalid_scope");
    if (httpStatus !== 200) fail("synthetic_login_http_error");
    if (
      responseShape.bodyType !== "object" ||
      body === null ||
      Array.isArray(body) ||
      typeof body.idToken !== "string" ||
      !body.idToken.trim() ||
      typeof body.expiresIn !== "string" ||
      !/^[1-9][0-9]*$/.test(body.expiresIn) ||
      (body.isNewUser !== undefined && typeof body.isNewUser !== "boolean") ||
      (body.refreshToken !== undefined && typeof body.refreshToken !== "string")
    )
      fail("synthetic_login_invalid_response");
    if (body.isNewUser === true) fail("synthetic_login_unexpected_new_user");
    const idToken = body.idToken;
    let verified;
    try {
      // Verify signature, expiry, project and live-user revocation/disabled state.
      // Never decode JWT bytes as a substitute for Firebase Admin verification.
      verified = await auth.verifyIdToken(idToken, true);
    } catch {
      // SDK error messages may contain sensitive input; never preserve cause.
      fail("synthetic_login_verification_failed");
    }
    if (
      !verified ||
      verified.uid !== expectedUid ||
      verified.sub !== expectedUid ||
      verified.aud !== projectId ||
      verified.iss !== "https://securetoken.google.com/" + projectId ||
      verified.firebase?.sign_in_provider !== "custom"
    )
      fail("synthetic_login_identity_mismatch");
    return { idToken, responseShape };
  } finally {
    // The refresh token is unused; keep neither credential on the JSON object
    // that might subsequently be attached to a diagnostic report.
    if (body !== null && typeof body === "object") {
      delete body.idToken;
      delete body.refreshToken;
    }
  }
}
