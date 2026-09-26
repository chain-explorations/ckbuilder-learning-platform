import { randomUUID, randomBytes, createHash } from "node:crypto";
import { ccc } from "@ckb-ccc/shell";
export type Challenge = {
  id: string;
  identity: string;
  signType: string;
  origin: string;
  expiresAt: number;
  message: string;
  used: boolean;
};
export function buildChallenge(
  identity: string,
  signType: string,
  origin: string,
): Challenge {
  const id = randomUUID(),
    nonce = randomBytes(32).toString("hex"),
    expiresAt = Date.now() + 5 * 60_000;
  return {
    id,
    identity,
    signType,
    origin,
    expiresAt,
    used: false,
    message: `CKBuilder wallet sign-in\nOrigin: ${origin}\nIdentity: ${identity}\nScheme: ${signType}\nNonce: ${nonce}\nExpires: ${new Date(expiresAt).toISOString()}\nThis authenticates your learning account. No transaction or transfer is authorized.`,
  };
}
export async function verifyChallenge(
  c: Challenge,
  signature: ccc.Signature,
  origin: string,
) {
  if (
    c.used ||
    c.expiresAt <= Date.now() ||
    c.origin !== origin ||
    signature.identity !== c.identity ||
    signature.signType !== c.signType
  )
    return false;
  try {
    return await ccc.Signer.verifyMessage(c.message, signature);
  } catch {
    return false;
  }
}
export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export const sessionToken = () => randomBytes(32).toString("base64url");
