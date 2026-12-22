import { PassengerRegistration, Tour, DEFAULT_EMERGENCY_PHONES } from '../types';
import { extractBerthNumber, getIndianRailwaysBerthType } from './railway';

const QR_SECRET = 'ISKCON-DGP-YATRA-2026-PASS-KEY';
const QR_PREFIX = 'IDY1.';

/**
 * Minimal synchronous SHA-256 implementation for browser & Node.js
 * so QR payloads can be encrypted synchronously during React render.
 */
function sha256Bytes(input: Uint8Array): Uint8Array {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = input.length * 8;
  const paddedLen = Math.ceil((input.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(input);
  padded[input.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);

  const W = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      W[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) {
    outView.setUint32(i * 4, H[i], false);
  }
  return out;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function encryptQrPayload(plaintext: string, seed: string): string {
  const encoder = new TextEncoder();
  const plainBytes = encoder.encode(plaintext);

  // Deterministic 4-byte nonce from seed so React re-renders produce a stable QR code
  const nonce = sha256Bytes(encoder.encode(`${QR_SECRET}:NONCE:${seed}`)).slice(0, 4);
  const nonceHex = toHex(nonce);

  const cipher = new Uint8Array(plainBytes.length);
  for (let offset = 0; offset < plainBytes.length; offset += 32) {
    const blockIdx = Math.floor(offset / 32);
    const keystream = sha256Bytes(encoder.encode(`${QR_SECRET}:${nonceHex}:${blockIdx}`));
    const len = Math.min(32, plainBytes.length - offset);
    for (let i = 0; i < len; i++) {
      cipher[offset + i] = plainBytes[offset + i] ^ keystream[i];
    }
  }

  const tag = sha256Bytes(encoder.encode(`${QR_SECRET}:${nonceHex}:TAG:${toHex(cipher)}`)).slice(0, 4);

  const combined = new Uint8Array(4 + cipher.length + 4);
  combined.set(nonce, 0);
  combined.set(cipher, 4);
  combined.set(tag, 4 + cipher.length);

  return `${QR_PREFIX}${toBase64Url(combined)}`;
}

/**
 * Builds an encrypted, opaque QR code payload for a pilgrim's official Yatra ID card.
 * Third-party scanners only see an opaque IDY1.<token> string with zero personal details.
 * Only the official ISKCON Durgapur Yatra QR Scanner Android app can decode and verify it.
 */
export function buildPilgrimQrPayload(
  pilgrim: PassengerRegistration,
  tour?: Tour | null
): string {
  const bNum = extractBerthNumber(pilgrim.seatNumber);
  const bInfo = bNum ? getIndianRailwaysBerthType(bNum) : null;
  const seatLabel = pilgrim.seatNumber
    ? `${pilgrim.seatNumber}${bInfo ? ` (${bInfo.code})` : ''}`
    : undefined;

  const compact: Record<string, string> = {
    p: pilgrim.registrationNumber,
    n: pilgrim.fullName,
    t: pilgrim.tourName,
    ph: pilgrim.phoneNumber,
    em: DEFAULT_EMERGENCY_PHONES,
    st: (pilgrim.status || 'unpaid').toUpperCase(),
  };

  if (pilgrim.vehicleName || seatLabel) {
    const coach = pilgrim.vehicleName || 'Unassigned';
    compact.s = `${coach}${seatLabel ? ` - ${seatLabel}` : ''}`;
  }
  if (pilgrim.seatType && pilgrim.seatType !== 'None') {
    compact.c = pilgrim.seatType;
  }
  if (tour?.trainNumber || tour?.trainName) {
    compact.tr = [tour.trainNumber, tour.trainName].filter(Boolean).join(' ');
  }
  if (pilgrim.pnrNumber) {
    compact.pnr = pilgrim.pnrNumber;
  }
  if (pilgrim.boardingStation) {
    compact.b = pilgrim.boardingStation;
  }
  if (pilgrim.leaderName) {
    compact.l = pilgrim.leaderName;
  }
  if (pilgrim.bloodGroup) {
    compact.bg = pilgrim.bloodGroup;
  }

  return encryptQrPayload(JSON.stringify(compact), `${pilgrim.id}:${pilgrim.registrationNumber}`);
}
