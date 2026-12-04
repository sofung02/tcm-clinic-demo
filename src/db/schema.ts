import {
  sqliteTable,
  integer,
  text,
  real,
  index,
} from "drizzle-orm/sqlite-core";

export const clinicSettings = sqliteTable("clinic_settings", {
  id: integer("id").primaryKey(),
  clinicNameZh: text("clinic_name_zh").notNull().default("仁和堂中醫診所"),
  clinicNameEn: text("clinic_name_en")
    .notNull()
    .default("Yan Wo Tong Chinese Medicine Clinic"),
  practitionerName: text("practitioner_name").notNull().default(""),
  cmpRegNo: text("cmp_reg_no").notNull().default(""),
  clinicAddress: text("clinic_address").notNull().default(""),
  clinicPhone: text("clinic_phone").notNull().default(""),
  defaultConsultationFeeCents: integer("default_consultation_fee_cents")
    .notNull()
    .default(15000), // HK$150
  defaultFlatHerbFeePerDoseCents: integer("default_flat_herb_fee_per_dose_cents")
    .notNull()
    .default(9000), // HK$90/劑
  defaultDecoctionFeePerDoseCents: integer(
    "default_decoction_fee_per_dose_cents"
  )
    .notNull()
    .default(2500), // HK$25/劑
  defaultPricingMode: text("default_pricing_mode")
    .notNull()
    .default("flat_per_dose"), // 'flat_per_dose' | 'per_herb_weight'
  gramsPerTael: real("grams_per_tael").notNull().default(37.8),
  showGramsAlongside: integer("show_grams_alongside", { mode: "boolean" })
    .notNull()
    .default(true),
  passcodeHash: text("passcode_hash").notNull().default(""),
  sessionSecret: text("session_secret").notNull().default(""),
  idleLockMinutes: integer("idle_lock_minutes").notNull().default(60),
  receiptSeq: integer("receipt_seq").notNull().default(0),
  certSeq: integer("cert_seq").notNull().default(0),
  patientSeq: integer("patient_seq").notNull().default(0),
  isSetupComplete: integer("is_setup_complete", { mode: "boolean" })
    .notNull()
    .default(false),
  updatedAt: text("updated_at").notNull(),
});

export const patients = sqliteTable(
  "patients",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    patientCode: text("patient_code").notNull().unique(),
    nameZh: text("name_zh").notNull(),
    nameEn: text("name_en").notNull().default(""),
    phone: text("phone").notNull().default(""),
    hkid: text("hkid").notNull().default(""),
    dob: text("dob").notNull().default(""),
    gender: text("gender").notNull().default("unknown"), // 'male' | 'female' | 'other' | 'unknown'
    allergies: text("allergies").notNull().default(""),
    pregnancyStatus: text("pregnancy_status").notNull().default("none"), // 'none' | 'pregnant' | 'breastfeeding'
    medicalHistory: text("medical_history").notNull().default(""),
    emergencyContact: text("emergency_contact").notNull().default(""),
    notes: text("notes").notNull().default(""),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_patients_name").on(table.nameZh),
    index("idx_patients_phone").on(table.phone),
  ]
);

export const herbs = sqliteTable(
  "herbs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull().unique(),
    aliasesJson: text("aliases_json").notNull().default("[]"),
    pinyinFull: text("pinyin_full").notNull().default(""),
    pinyinInitials: text("pinyin_initials").notNull().default(""),
    jyutpingInitials: text("jyutping_initials").notNull().default(""),
    category: text("category").notNull().default("其他"),
    properties: text("properties").notNull().default(""), // 性味歸經
    drawerCode: text("drawer_code").notNull().default(""),
    stockFen: integer("stock_fen").notNull().default(2000), // 20兩 default starter stock
    lowStockFen: integer("low_stock_fen").notNull().default(300), // 3兩
    defaultDoseFen: integer("default_dose_fen").notNull().default(30), // 3錢
    maxDoseFen: integer("max_dose_fen").notNull().default(100), // 1兩
    defaultPrep: text("default_prep").notNull().default("normal"),
    unitPricePerQianCents: integer("unit_price_per_qian_cents")
      .notNull()
      .default(600), // HK$6/錢
    isPrecious: integer("is_precious", { mode: "boolean" })
      .notNull()
      .default(false),
    preciousSurchargeCents: integer("precious_surcharge_cents")
      .notNull()
      .default(0),
    preciousSurchargeMode: text("precious_surcharge_mode")
      .notNull()
      .default("per_qian"), // 'per_qian' | 'per_dose'
    isSchedule1: integer("is_schedule1", { mode: "boolean" })
      .notNull()
      .default(false),
    pregnancyRisk: text("pregnancy_risk").notNull().default("none"), // 'none' | 'caution' | 'contraindicated'
    incompatibilityGroup: text("incompatibility_group").notNull().default(""),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    notes: text("notes").notNull().default(""),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_herbs_drawer").on(table.drawerCode),
    index("idx_herbs_pinyin").on(table.pinyinInitials),
  ]
);

export const herbIncompatibilities = sqliteTable("herb_incompatibilities", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  herbAKey: text("herb_a_key").notNull(),
  herbBKey: text("herb_b_key").notNull(),
  type: text("type").notNull(), // 'eighteen_incompatibles' | 'nineteen_antagonisms'
  description: text("description").notNull(),
});

export const herbPurchaseBatches = sqliteTable(
  "herb_purchase_batches",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    herbId: integer("herb_id")
      .notNull()
      .references(() => herbs.id, { onDelete: "cascade" }),
    supplierName: text("supplier_name").notNull(),
    batchNumber: text("batch_number").notNull().default(""),
    invoiceNumber: text("invoice_number").notNull().default(""),
    purchaseDate: text("purchase_date").notNull(),
    quantityFen: integer("quantity_fen").notNull(),
    totalCostCents: integer("total_cost_cents").notNull().default(0),
    expiryDate: text("expiry_date").notNull().default(""),
    notes: text("notes").notNull().default(""),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("idx_batches_herb").on(table.herbId)]
);

export const inventoryLedger = sqliteTable(
  "inventory_ledger",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    herbId: integer("herb_id")
      .notNull()
      .references(() => herbs.id, { onDelete: "cascade" }),
    deltaFen: integer("delta_fen").notNull(),
    reason: text("reason").notNull(), // 'purchase' | 'dispense' | 'void_reversal' | 'stocktake_adjust'
    referenceType: text("reference_type").notNull().default(""),
    referenceId: integer("reference_id"),
    notes: text("notes").notNull().default(""),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("idx_ledger_herb").on(table.herbId)]
);

export const formulaTemplates = sqliteTable("formula_templates", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  kind: text("kind").notNull().default("classic"), // 'classic' | 'personal'
  category: text("category").notNull().default("其他"),
  indications: text("indications").notNull().default(""),
  defaultDecoctionNote: text("default_decoction_note").notNull().default(""),
  notes: text("notes").notNull().default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const formulaTemplateItems = sqliteTable(
  "formula_template_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    templateId: integer("template_id")
      .notNull()
      .references(() => formulaTemplates.id, { onDelete: "cascade" }),
    herbId: integer("herb_id")
      .notNull()
      .references(() => herbs.id, { onDelete: "cascade" }),
    doseFen: integer("dose_fen").notNull().default(30),
    prepMethod: text("prep_method").notNull().default("normal"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [index("idx_formula_items_tpl").on(table.templateId)]
);

export const visits = sqliteTable(
  "visits",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    patientId: integer("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    visitDate: text("visit_date").notNull(),
    status: text("status").notNull().default("draft"), // 'draft' | 'finalized'
    chiefComplaint: text("chief_complaint").notNull().default(""),
    historyOfPresentIllness: text("history_of_present_illness")
      .notNull()
      .default(""),
    tongueTagsJson: text("tongue_tags_json").notNull().default("[]"),
    tongueNote: text("tongue_note").notNull().default(""),
    pulseTagsJson: text("pulse_tags_json").notNull().default("[]"),
    pulseNote: text("pulse_note").notNull().default(""),
    syndrome: text("syndrome").notNull().default(""),
    treatmentPrinciple: text("treatment_principle").notNull().default(""),
    clinicalNotes: text("clinical_notes").notNull().default(""),
    clonedFromVisitId: integer("cloned_from_visit_id"),
    finalizedAt: text("finalized_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("idx_visits_patient").on(table.patientId),
    index("idx_visits_date").on(table.visitDate),
  ]
);

export const visitAddenda = sqliteTable(
  "visit_addenda",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    visitId: integer("visit_id")
      .notNull()
      .references(() => visits.id, { onDelete: "cascade" }),
    category: text("category").notNull().default("clinical_note"), // 'clinical_note' | 'prescription_correction' | 'other'
    reason: text("reason").notNull(),
    content: text("content").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("idx_addenda_visit").on(table.visitId)]
);

export const prescriptions = sqliteTable("prescriptions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  visitId: integer("visit_id")
    .notNull()
    .unique()
    .references(() => visits.id, { onDelete: "cascade" }),
  formulaName: text("formula_name").notNull().default(""),
  doseCount: integer("dose_count").notNull().default(3),
  administrationNote: text("administration_note")
    .notNull()
    .default("每日一劑，分早晚二次飯後溫服"),
  decoctionNote: text("decoction_note")
    .notNull()
    .default(
      "清水四碗浸半小時，大火煲滾轉文火煎至一碗，溫服；翻煎用清水三碗煎至八分碗。"
    ),
  isDecocted: integer("is_decocted", { mode: "boolean" })
    .notNull()
    .default(false),
  safetyAckJson: text("safety_ack_json").notNull().default("[]"),
  updatedAt: text("updated_at").notNull(),
});

export const prescriptionItems = sqliteTable(
  "prescription_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    prescriptionId: integer("prescription_id")
      .notNull()
      .references(() => prescriptions.id, { onDelete: "cascade" }),
    herbId: integer("herb_id")
      .notNull()
      .references(() => herbs.id, { onDelete: "restrict" }),
    herbNameSnapshot: text("herb_name_snapshot").notNull(),
    drawerCodeSnapshot: text("drawer_code_snapshot").notNull().default(""),
    doseFen: integer("dose_fen").notNull().default(30),
    prepMethod: text("prep_method").notNull().default("normal"),
    unitPricePerQianCentsSnapshot: integer("unit_price_per_qian_cents_snapshot")
      .notNull()
      .default(600),
    isPreciousSnapshot: integer("is_precious_snapshot", { mode: "boolean" })
      .notNull()
      .default(false),
    preciousSurchargeCentsSnapshot: integer("precious_surcharge_cents_snapshot")
      .notNull()
      .default(0),
    preciousSurchargeModeSnapshot: text("precious_surcharge_mode_snapshot")
      .notNull()
      .default("per_qian"),
    isSchedule1Snapshot: integer("is_schedule1_snapshot", { mode: "boolean" })
      .notNull()
      .default(false),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [index("idx_rx_items_rx").on(table.prescriptionId)]
);

export const receipts = sqliteTable(
  "receipts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    receiptNo: text("receipt_no").notNull().unique(),
    visitId: integer("visit_id")
      .notNull()
      .unique()
      .references(() => visits.id, { onDelete: "cascade" }),
    pricingMode: text("pricing_mode").notNull().default("flat_per_dose"),
    consultationFeeCents: integer("consultation_fee_cents")
      .notNull()
      .default(15000),
    flatHerbFeePerDoseCents: integer("flat_herb_fee_per_dose_cents")
      .notNull()
      .default(9000),
    baseHerbFeeCents: integer("base_herb_fee_cents").notNull().default(0),
    preciousSurchargeCents: integer("precious_surcharge_cents")
      .notNull()
      .default(0),
    decoctionFeePerDoseCents: integer("decoction_fee_per_dose_cents")
      .notNull()
      .default(2500),
    decoctionFeeTotalCents: integer("decoction_fee_total_cents")
      .notNull()
      .default(0),
    discountCents: integer("discount_cents").notNull().default(0),
    manualAdjustmentCents: integer("manual_adjustment_cents")
      .notNull()
      .default(0),
    totalCents: integer("total_cents").notNull().default(0),
    paymentMethod: text("payment_method").notNull().default("cash"),
    issuedAt: text("issued_at").notNull(),
    voided: integer("voided", { mode: "boolean" }).notNull().default(false),
    notes: text("notes").notNull().default(""),
  },
  (table) => [index("idx_receipts_issued").on(table.issuedAt)]
);

export const medicalCertificates = sqliteTable(
  "medical_certificates",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    certNo: text("cert_no").notNull().unique(),
    visitId: integer("visit_id")
      .notNull()
      .references(() => visits.id, { onDelete: "cascade" }),
    certType: text("cert_type").notNull(), // 'sick_leave' | 'attendance'
    diagnosis: text("diagnosis").notNull().default(""),
    restStartDate: text("rest_start_date").notNull().default(""),
    restEndDate: text("rest_end_date").notNull().default(""),
    restDays: integer("rest_days").notNull().default(0),
    attendanceTime: text("attendance_time").notNull().default(""),
    remarks: text("remarks").notNull().default(""),
    issuedAt: text("issued_at").notNull(),
  },
  (table) => [index("idx_certs_visit").on(table.visitId)]
);
