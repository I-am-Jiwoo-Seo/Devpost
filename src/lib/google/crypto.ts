import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

import { getGoogleOAuthEnv } from "@/lib/env";

const IV_LENGTH = 12;

function readEncryptionKey(): Buffer {
  const { GOOGLE_TOKEN_ENCRYPTION_KEY } = getGoogleOAuthEnv();
  const key = Buffer.from(GOOGLE_TOKEN_ENCRYPTION_KEY, "base64");

  if (key.length !== 32) {
    throw new Error(
      "[google] GOOGLE_TOKEN_ENCRYPTION_KEY must be a base64-encoded 32-byte secret."
    );
  }

  return key;
}

export function encryptGoogleToken(token: string): string {
  const key = readEncryptionKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${iv.toString("base64")}.${tag.toString("base64")}.${ciphertext.toString(
    "base64"
  )}`;
}

export function decryptGoogleToken(payload: string): string {
  const key = readEncryptionKey();
  const [ivBase64, tagBase64, ciphertextBase64] = payload.split(".");

  if (!ivBase64 || !tagBase64 || !ciphertextBase64) {
    throw new Error("[google] Stored token payload is malformed.");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivBase64, "base64")
  );
  decipher.setAuthTag(Buffer.from(tagBase64, "base64"));

  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(ciphertextBase64, "base64")),
    decipher.final(),
  ]);

  return plaintext.toString("utf8");
}
