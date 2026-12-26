import { PassengerRegistration, Tour, FinancialTransaction } from '../types';

const LS_GSHEET_WEBHOOK_KEY = 'tour_gsheet_webhook_url';
export const DEFAULT_GSHEET_SPREADSHEET_URL =
  'https://docs.google.com/spreadsheets/d/18gCqMif4wTY8gfzwNMm3AySVScip6_rJF8koc7J4caw/edit';

export function getGoogleSheetWebhookUrl(): string {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(LS_GSHEET_WEBHOOK_KEY);
    if (saved && saved.trim()) return saved.trim();
  }
  return (import.meta.env.VITE_GSHEET_WEBHOOK_URL || '').trim();
}

export function setGoogleSheetWebhookUrl(url: string): void {
  if (typeof window !== 'undefined') {
    const trimmed = url.trim();
    if (trimmed) {
      localStorage.setItem(LS_GSHEET_WEBHOOK_KEY, trimmed);
    } else {
      localStorage.removeItem(LS_GSHEET_WEBHOOK_KEY);
    }
  }
}

async function postToGoogleSheet(payload: Record<string, unknown>): Promise<boolean> {
  const url = getGoogleSheetWebhookUrl();
  if (!url) return false;
  try {
    await fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
    return true;
  } catch (err) {
    console.warn('Google Sheet sync skipped/failed:', err);
    return false;
  }
}

function serializeRegistration(r: PassengerRegistration) {
  return {
    id: r.id,
    registration_number: r.registrationNumber,
    full_name: r.fullName,
    leader_name: r.leaderName || '',
    gender: r.gender || '',
    age: r.age ?? '',
    date_of_birth: r.dateOfBirth || '',
    phone_number: r.phoneNumber,
    whatsapp_number: r.whatsappNumber || '',
    address: r.address || '',
    tour_name: r.tourName,
    registration_date: r.registrationDate,
    agreed_fee: r.agreedFee ?? 0,
    paid_amount: r.paidAmount ?? 0,
    due_amount: r.dueAmount ?? 0,
    refund_amount: r.refundAmount ?? 0,
    refund_status: r.refundStatus || 'not_refunded',
    payment_method: r.paymentMethod || '',
    seat_number: r.seatNumber || '',
    vehicle_name: r.vehicleName || '',
    status: r.status || '',
    notes: r.notes || '',
    updated_at: new Date().toISOString(),
  };
}

function serializeTour(t: Tour) {
  return {
    id: t.id,
    name: t.name,
    code: t.code,
    destination: t.destination,
    start_date: t.startDate,
    end_date: t.endDate,
    default_fee: t.defaultFee ?? 0,
    budget: t.budget ?? 0,
    status: t.status,
    notes: t.notes || '',
  };
}

function serializeTransaction(tx: FinancialTransaction) {
  return {
    id: tx.id,
    type: tx.type,
    tour_id: tx.tourId,
    tour_name: tx.tourName,
    party_name: tx.partyName,
    category: tx.category,
    amount: tx.amount ?? 0,
    date: tx.date,
    payment_method: tx.paymentMethod,
    status: tx.status,
    notes: tx.notes || '',
  };
}

export function syncRegistrationToGoogleSheet(r: PassengerRegistration): void {
  void postToGoogleSheet({ action: 'upsert_reg', row: serializeRegistration(r) });
}

export function deleteRegistrationFromGoogleSheet(id: string): void {
  void postToGoogleSheet({ action: 'delete_reg', id });
}

export function syncTourToGoogleSheet(t: Tour): void {
  void postToGoogleSheet({ action: 'upsert_tour', row: serializeTour(t) });
}

export function deleteTourFromGoogleSheet(id: string): void {
  void postToGoogleSheet({ action: 'delete_tour', id });
}

export function syncTransactionToGoogleSheet(tx: FinancialTransaction): void {
  void postToGoogleSheet({ action: 'upsert_tx', row: serializeTransaction(tx) });
}

export async function syncAllToGoogleSheet(
  registrations: PassengerRegistration[],
  tours: Tour[],
  transactions: FinancialTransaction[]
): Promise<boolean> {
  return postToGoogleSheet({
    action: 'sync_all',
    registrations: registrations.map(serializeRegistration),
    tours: tours.map(serializeTour),
    transactions: transactions.map(serializeTransaction),
  });
}

export const GOOGLE_APPS_SCRIPT_CODE = `function doPost(e) {
  var body = JSON.parse(e.postData.contents);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var action = body.action;

  if (action === 'upsert_reg') upsertById(ss, 'Registrations', body.row);
  else if (action === 'delete_reg') deleteById(ss, 'Registrations', body.id);
  else if (action === 'upsert_tour') upsertById(ss, 'Tours', body.row);
  else if (action === 'delete_tour') deleteById(ss, 'Tours', body.id);
  else if (action === 'upsert_tx') upsertById(ss, 'Transactions', body.row);
  else if (action === 'sync_all') {
    replaceSheet(ss, 'Registrations', body.registrations || []);
    replaceSheet(ss, 'Tours', body.tours || []);
    replaceSheet(ss, 'Transactions', body.transactions || []);
  }
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet(ss, name, headers) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0 && headers.length) sh.appendRow(headers);
  return sh;
}

function upsertById(ss, name, obj) {
  if (!obj || !obj.id) return;
  var keys = Object.keys(obj);
  var sh = getOrCreateSheet(ss, name, keys);
  var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  var rowVals = headers.map(function(h) { return obj[h] !== undefined ? obj[h] : ''; });
  var data = sh.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(obj.id)) {
      sh.getRange(i + 1, 1, 1, rowVals.length).setValues([rowVals]);
      return;
    }
  }
  sh.appendRow(rowVals);
}

function deleteById(ss, name, id) {
  var sh = ss.getSheetByName(name);
  if (!sh) return;
  var data = sh.getDataRange().getValues();
  for (var i = data.length - 1; i >= 1; i--) {
    if (String(data[i][0]) === String(id)) sh.deleteRow(i + 1);
  }
}

function replaceSheet(ss, name, rows) {
  if (!rows.length) return;
  var headers = Object.keys(rows[0]);
  var sh = getOrCreateSheet(ss, name, headers);
  sh.clearContents();
  var values = [headers].concat(rows.map(function(r) {
    return headers.map(function(h) { return r[h] !== undefined ? r[h] : ''; });
  }));
  sh.getRange(1, 1, values.length, headers.length).setValues(values);
}`;
