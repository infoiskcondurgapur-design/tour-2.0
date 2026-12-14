import { PassengerRegistration, Tour } from '../types';
import { extractBerthNumber, getIndianRailwaysBerthType } from './railway';

/**
 * Builds a concise, human-readable and scanner-friendly QR code payload
 * for a pilgrim's official Yatra ID card.
 * Works 100% offline with any standard phone camera or QR scanner app.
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

  const lines: string[] = [
    'ISKCON DURGAPUR YATRA PASS',
    `Pass: #${pilgrim.registrationNumber}`,
    `Name: ${pilgrim.fullName}`,
    `Tour: ${pilgrim.tourName}`,
    `Phone: ${pilgrim.phoneNumber}`,
  ];

  if (pilgrim.vehicleName || seatLabel) {
    const coach = pilgrim.vehicleName || 'Unassigned';
    lines.push(`Seat: ${coach}${seatLabel ? ` - ${seatLabel}` : ''}`);
  }
  if (pilgrim.seatType && pilgrim.seatType !== 'None') {
    lines.push(`Class: ${pilgrim.seatType}`);
  }
  if (tour?.trainNumber || tour?.trainName) {
    lines.push(
      `Train: ${[tour.trainNumber, tour.trainName].filter(Boolean).join(' ')}`
    );
  }
  if (pilgrim.pnrNumber) {
    lines.push(`PNR: ${pilgrim.pnrNumber}`);
  }
  if (pilgrim.boardingStation) {
    lines.push(`Boarding: ${pilgrim.boardingStation}`);
  }
  if (pilgrim.leaderName) {
    lines.push(`Leader: ${pilgrim.leaderName}`);
  }
  if (pilgrim.bloodGroup) {
    lines.push(`Blood: ${pilgrim.bloodGroup}`);
  }
  if (pilgrim.emergencyPhone) {
    lines.push(`Emerg: ${pilgrim.emergencyPhone}`);
  }
  lines.push(`Status: ${(pilgrim.status || 'unpaid').toUpperCase()}`);

  return lines.join('\n');
}
