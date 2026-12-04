import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { medicalCertificates, patients, visits } from "@/db/schema";
import { isAuthenticated } from "@/lib/server-auth";
import CertificatePrintClient from "./CertificatePrintClient";

export const dynamic = "force-dynamic";

export default async function PrintCertificatePage({
  params,
}: {
  params: Promise<{ certId: string }>;
}) {
  const auth = await isAuthenticated();
  if (!auth.authenticated) {
    redirect("/login");
  }

  const { certId } = await params;
  const id = Number(certId);
  if (!Number.isInteger(id) || id <= 0) {
    return <div className="p-10 text-center text-sm">無效的證明書編號</div>;
  }

  const db = getDb();
  const cert = db
    .select()
    .from(medicalCertificates)
    .where(eq(medicalCertificates.id, id))
    .get();
  if (!cert) {
    return <div className="p-10 text-center text-sm">找不到該證明書</div>;
  }

  const visit = db
    .select()
    .from(visits)
    .where(eq(visits.id, cert.visitId))
    .get();
  const patient = visit
    ? db
        .select()
        .from(patients)
        .where(eq(patients.id, visit.patientId))
        .get()
    : null;

  if (!visit || !patient) {
    return <div className="p-10 text-center text-sm">找不到對應病人資料</div>;
  }

  return (
    <CertificatePrintClient
      cert={cert}
      visitDate={visit.visitDate}
      patient={{
        nameZh: patient.nameZh,
        nameEn: patient.nameEn,
        hkid: patient.hkid,
        patientCode: patient.patientCode,
      }}
      settings={{
        clinicNameZh: auth.settings.clinicNameZh,
        clinicNameEn: auth.settings.clinicNameEn,
        practitionerName: auth.settings.practitionerName,
        cmpRegNo: auth.settings.cmpRegNo,
        clinicAddress: auth.settings.clinicAddress,
        clinicPhone: auth.settings.clinicPhone,
      }}
    />
  );
}
