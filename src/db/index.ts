import Database from "better-sqlite3";
import { drizzle, BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import fs from "fs";
import path from "path";
import * as schema from "./schema";
import { seedIfNeeded } from "./seed";

export function getDbFilePath(): string {
  if (process.env.TCM_DB_PATH) {
    return path.resolve(process.env.TCM_DB_PATH);
  }
  return path.join(process.cwd(), "data", "tcm-clinic.db");
}

const INIT_SQL = `
CREATE TABLE IF NOT EXISTS clinic_settings (
  id INTEGER PRIMARY KEY,
  clinic_name_zh TEXT NOT NULL DEFAULT '仁和堂中醫診所',
  clinic_name_en TEXT NOT NULL DEFAULT 'Yan Wo Tong Chinese Medicine Clinic',
  practitioner_name TEXT NOT NULL DEFAULT '',
  cmp_reg_no TEXT NOT NULL DEFAULT '',
  clinic_address TEXT NOT NULL DEFAULT '',
  clinic_phone TEXT NOT NULL DEFAULT '',
  default_consultation_fee_cents INTEGER NOT NULL DEFAULT 15000,
  default_flat_herb_fee_per_dose_cents INTEGER NOT NULL DEFAULT 9000,
  default_decoction_fee_per_dose_cents INTEGER NOT NULL DEFAULT 2500,
  default_pricing_mode TEXT NOT NULL DEFAULT 'flat_per_dose',
  grams_per_tael REAL NOT NULL DEFAULT 37.8,
  show_grams_alongside INTEGER NOT NULL DEFAULT 1,
  passcode_hash TEXT NOT NULL DEFAULT '',
  session_secret TEXT NOT NULL DEFAULT '',
  idle_lock_minutes INTEGER NOT NULL DEFAULT 60,
  receipt_seq INTEGER NOT NULL DEFAULT 0,
  cert_seq INTEGER NOT NULL DEFAULT 0,
  patient_seq INTEGER NOT NULL DEFAULT 0,
  is_setup_complete INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS patients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_code TEXT NOT NULL UNIQUE,
  name_zh TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  hkid TEXT NOT NULL DEFAULT '',
  dob TEXT NOT NULL DEFAULT '',
  gender TEXT NOT NULL DEFAULT 'unknown',
  allergies TEXT NOT NULL DEFAULT '',
  pregnancy_status TEXT NOT NULL DEFAULT 'none',
  medical_history TEXT NOT NULL DEFAULT '',
  emergency_contact TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_patients_name ON patients(name_zh);
CREATE INDEX IF NOT EXISTS idx_patients_phone ON patients(phone);

CREATE TABLE IF NOT EXISTS herbs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  aliases_json TEXT NOT NULL DEFAULT '[]',
  pinyin_full TEXT NOT NULL DEFAULT '',
  pinyin_initials TEXT NOT NULL DEFAULT '',
  jyutping_initials TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '其他',
  properties TEXT NOT NULL DEFAULT '',
  drawer_code TEXT NOT NULL DEFAULT '',
  stock_fen INTEGER NOT NULL DEFAULT 2000,
  low_stock_fen INTEGER NOT NULL DEFAULT 300,
  default_dose_fen INTEGER NOT NULL DEFAULT 30,
  max_dose_fen INTEGER NOT NULL DEFAULT 100,
  default_prep TEXT NOT NULL DEFAULT 'normal',
  unit_price_per_qian_cents INTEGER NOT NULL DEFAULT 600,
  is_precious INTEGER NOT NULL DEFAULT 0,
  precious_surcharge_cents INTEGER NOT NULL DEFAULT 0,
  precious_surcharge_mode TEXT NOT NULL DEFAULT 'per_qian',
  is_schedule1 INTEGER NOT NULL DEFAULT 0,
  pregnancy_risk TEXT NOT NULL DEFAULT 'none',
  incompatibility_group TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_herbs_drawer ON herbs(drawer_code);
CREATE INDEX IF NOT EXISTS idx_herbs_pinyin ON herbs(pinyin_initials);

CREATE TABLE IF NOT EXISTS herb_incompatibilities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  herb_a_key TEXT NOT NULL,
  herb_b_key TEXT NOT NULL,
  type TEXT NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS herb_purchase_batches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  herb_id INTEGER NOT NULL REFERENCES herbs(id) ON DELETE CASCADE,
  supplier_name TEXT NOT NULL,
  batch_number TEXT NOT NULL DEFAULT '',
  invoice_number TEXT NOT NULL DEFAULT '',
  purchase_date TEXT NOT NULL,
  quantity_fen INTEGER NOT NULL,
  total_cost_cents INTEGER NOT NULL DEFAULT 0,
  expiry_date TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_batches_herb ON herb_purchase_batches(herb_id);

CREATE TABLE IF NOT EXISTS inventory_ledger (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  herb_id INTEGER NOT NULL REFERENCES herbs(id) ON DELETE CASCADE,
  delta_fen INTEGER NOT NULL,
  reason TEXT NOT NULL,
  reference_type TEXT NOT NULL DEFAULT '',
  reference_id INTEGER,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ledger_herb ON inventory_ledger(herb_id);

CREATE TABLE IF NOT EXISTS formula_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL DEFAULT 'classic',
  category TEXT NOT NULL DEFAULT '其他',
  indications TEXT NOT NULL DEFAULT '',
  default_decoction_note TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS formula_template_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  template_id INTEGER NOT NULL REFERENCES formula_templates(id) ON DELETE CASCADE,
  herb_id INTEGER NOT NULL REFERENCES herbs(id) ON DELETE CASCADE,
  dose_fen INTEGER NOT NULL DEFAULT 30,
  prep_method TEXT NOT NULL DEFAULT 'normal',
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_formula_items_tpl ON formula_template_items(template_id);

CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  visit_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  chief_complaint TEXT NOT NULL DEFAULT '',
  history_of_present_illness TEXT NOT NULL DEFAULT '',
  tongue_tags_json TEXT NOT NULL DEFAULT '[]',
  tongue_note TEXT NOT NULL DEFAULT '',
  pulse_tags_json TEXT NOT NULL DEFAULT '[]',
  pulse_note TEXT NOT NULL DEFAULT '',
  syndrome TEXT NOT NULL DEFAULT '',
  treatment_principle TEXT NOT NULL DEFAULT '',
  clinical_notes TEXT NOT NULL DEFAULT '',
  cloned_from_visit_id INTEGER,
  finalized_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_visits_patient ON visits(patient_id);
CREATE INDEX IF NOT EXISTS idx_visits_date ON visits(visit_date);

CREATE TABLE IF NOT EXISTS visit_addenda (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visit_id INTEGER NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'clinical_note',
  reason TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_addenda_visit ON visit_addenda(visit_id);

CREATE TABLE IF NOT EXISTS prescriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visit_id INTEGER NOT NULL UNIQUE REFERENCES visits(id) ON DELETE CASCADE,
  formula_name TEXT NOT NULL DEFAULT '',
  dose_count INTEGER NOT NULL DEFAULT 3,
  administration_note TEXT NOT NULL DEFAULT '每日一劑，分早晚二次飯後溫服',
  decoction_note TEXT NOT NULL DEFAULT '清水四碗浸半小時，大火煲滾轉文火煎至一碗，溫服；翻煎用清水三碗煎至八分碗。',
  is_decocted INTEGER NOT NULL DEFAULT 0,
  safety_ack_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS prescription_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  prescription_id INTEGER NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
  herb_id INTEGER NOT NULL REFERENCES herbs(id) ON DELETE RESTRICT,
  herb_name_snapshot TEXT NOT NULL,
  drawer_code_snapshot TEXT NOT NULL DEFAULT '',
  dose_fen INTEGER NOT NULL DEFAULT 30,
  prep_method TEXT NOT NULL DEFAULT 'normal',
  unit_price_per_qian_cents_snapshot INTEGER NOT NULL DEFAULT 600,
  is_precious_snapshot INTEGER NOT NULL DEFAULT 0,
  precious_surcharge_cents_snapshot INTEGER NOT NULL DEFAULT 0,
  precious_surcharge_mode_snapshot TEXT NOT NULL DEFAULT 'per_qian',
  is_schedule1_snapshot INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_rx_items_rx ON prescription_items(prescription_id);

CREATE TABLE IF NOT EXISTS receipts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  receipt_no TEXT NOT NULL UNIQUE,
  visit_id INTEGER NOT NULL UNIQUE REFERENCES visits(id) ON DELETE CASCADE,
  pricing_mode TEXT NOT NULL DEFAULT 'flat_per_dose',
  consultation_fee_cents INTEGER NOT NULL DEFAULT 15000,
  flat_herb_fee_per_dose_cents INTEGER NOT NULL DEFAULT 9000,
  base_herb_fee_cents INTEGER NOT NULL DEFAULT 0,
  precious_surcharge_cents INTEGER NOT NULL DEFAULT 0,
  decoction_fee_per_dose_cents INTEGER NOT NULL DEFAULT 2500,
  decoction_fee_total_cents INTEGER NOT NULL DEFAULT 0,
  discount_cents INTEGER NOT NULL DEFAULT 0,
  manual_adjustment_cents INTEGER NOT NULL DEFAULT 0,
  total_cents INTEGER NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'cash',
  issued_at TEXT NOT NULL,
  voided INTEGER NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_receipts_issued ON receipts(issued_at);

CREATE TABLE IF NOT EXISTS medical_certificates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cert_no TEXT NOT NULL UNIQUE,
  visit_id INTEGER NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  cert_type TEXT NOT NULL,
  diagnosis TEXT NOT NULL DEFAULT '',
  rest_start_date TEXT NOT NULL DEFAULT '',
  rest_end_date TEXT NOT NULL DEFAULT '',
  rest_days INTEGER NOT NULL DEFAULT 0,
  attendance_time TEXT NOT NULL DEFAULT '',
  remarks TEXT NOT NULL DEFAULT '',
  issued_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_certs_visit ON medical_certificates(visit_id);
`;

interface GlobalDbHolder {
  sqlite?: Database.Database;
  db?: BetterSQLite3Database<typeof schema>;
  initializedPath?: string;
}

const globalForDb = globalThis as unknown as { __tcmClinicDb?: GlobalDbHolder };
if (!globalForDb.__tcmClinicDb) {
  globalForDb.__tcmClinicDb = {};
}

function openConnection(): {
  sqlite: Database.Database;
  db: BetterSQLite3Database<typeof schema>;
} {
  const holder = globalForDb.__tcmClinicDb!;
  const dbPath = getDbFilePath();

  if (holder.sqlite && holder.db && holder.initializedPath === dbPath) {
    return { sqlite: holder.sqlite, db: holder.db };
  }

  if (holder.sqlite) {
    try {
      holder.sqlite.close();
    } catch {
      // ignore close errors
    }
  }

  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.exec(INIT_SQL);

  const db = drizzle(sqlite, { schema });
  seedIfNeeded(db);

  holder.sqlite = sqlite;
  holder.db = db;
  holder.initializedPath = dbPath;

  return { sqlite, db };
}

export function getDb(): BetterSQLite3Database<typeof schema> {
  return openConnection().db;
}

export function getSqlite(): Database.Database {
  return openConnection().sqlite;
}

export function closeDbConnection(): void {
  const holder = globalForDb.__tcmClinicDb;
  if (holder?.sqlite) {
    try {
      holder.sqlite.close();
    } catch {
      // ignore
    }
    holder.sqlite = undefined;
    holder.db = undefined;
    holder.initializedPath = undefined;
  }
}
