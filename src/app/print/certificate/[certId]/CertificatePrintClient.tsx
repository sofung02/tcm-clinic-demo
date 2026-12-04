"use client";

import { useState } from "react";
import PrintToolbar from "@/components/PrintToolbar";

interface CertificatePrintClientProps {
  cert: {
    id: number;
    certNo: string;
    certType: string;
    diagnosis: string;
    restStartDate: string;
    restEndDate: string;
    restDays: number;
    attendanceTime: string;
    remarks: string;
    issuedAt: string;
  };
  visitDate: string;
  patient: {
    nameZh: string;
    nameEn: string;
    hkid: string;
    patientCode: string;
  };
  settings: {
    clinicNameZh: string;
    clinicNameEn: string;
    practitionerName: string;
    cmpRegNo: string;
    clinicAddress: string;
    clinicPhone: string;
  };
}

export default function CertificatePrintClient({
  cert,
  visitDate,
  patient,
  settings,
}: CertificatePrintClientProps) {
  const [paperSize, setPaperSize] = useState<"a5" | "a4">("a5");
  const isSickLeave = cert.certType === "sick_leave";

  return (
    <div className="min-h-screen bg-[#EFEAE0] pb-12">
      <PrintToolbar paperSize={paperSize} onPaperSizeChange={setPaperSize} />

      <div className="py-8 px-4 flex justify-center">
        <article
          className={`print-sheet bg-white text-black border border-[#CFC6B5] shadow-md p-8 flex flex-col justify-between ${
            paperSize === "a5" ? "print-a5-sheet" : "print-a4-sheet"
          }`}
        >
          <div className="space-y-6">
            <header className="text-center border-b-2 border-black pb-3 space-y-0.5">
              <h1 className="font-serif text-xl font-bold tracking-widest">
                {settings.clinicNameZh}
              </h1>
              {settings.clinicNameEn && (
                <div className="text-[11px] text-neutral-700">
                  {settings.clinicNameEn}
                </div>
              )}
              <div className="text-[11px] text-neutral-700">
                {settings.clinicAddress}　電話：{settings.clinicPhone}
              </div>
              <div className="pt-2 font-serif text-base font-bold tracking-widest">
                {isSickLeave ? "註冊中醫病假證明書" : "註冊中醫到診證明書"}
              </div>
              <div className="text-[10px] tracking-wider text-neutral-700 uppercase">
                {isSickLeave
                  ? "Registered Chinese Medicine Practitioner Sick Leave Certificate"
                  : "Registered Chinese Medicine Practitioner Attendance Certificate"}
              </div>
            </header>

            <div className="flex justify-between text-xs border-b border-neutral-300 pb-2">
              <div>
                <span className="font-semibold">證明書編號 Cert. No.：</span>
                <span className="font-mono">{cert.certNo}</span>
              </div>
              <div>
                <span className="font-semibold">簽發日期 Date：</span>
                {new Date(cert.issuedAt).toLocaleDateString("zh-HK")}
              </div>
            </div>

            <div className="space-y-4 text-sm leading-loose">
              <p>
                茲證明病人{" "}
                <span className="font-bold underline px-1">
                  {patient.nameZh}
                  {patient.nameEn ? ` (${patient.nameEn})` : ""}
                </span>
                {patient.hkid && (
                  <>
                    （香港身份證編號：
                    <span className="font-mono font-semibold">
                      {patient.hkid}
                    </span>
                    ）
                  </>
                )}
                於{" "}
                <span className="font-mono font-semibold">
                  {new Date(visitDate).toLocaleDateString("zh-HK")}
                </span>{" "}
                {!isSickLeave && cert.attendanceTime
                  ? `${cert.attendanceTime} `
                  : ""}
                親臨本診所接受中醫診治。
              </p>

              <div className="p-3.5 border border-black space-y-2 text-xs">
                <div>
                  <span className="font-bold">中醫診斷 Diagnosis：</span>
                  {cert.diagnosis}
                </div>
                {isSickLeave ? (
                  <div>
                    <span className="font-bold">
                      建議病假日期 Recommended Sick Leave：
                    </span>
                    由{" "}
                    <span className="font-mono font-bold">
                      {cert.restStartDate}
                    </span>{" "}
                    至{" "}
                    <span className="font-mono font-bold">
                      {cert.restEndDate}
                    </span>{" "}
                    止，共{" "}
                    <span className="font-bold text-sm">{cert.restDays}</span>{" "}
                    天（包括首尾兩日）。
                  </div>
                ) : (
                  <div>
                    <span className="font-bold">
                      到診時段 Attendance Time：
                    </span>
                    {new Date(visitDate).toLocaleDateString("zh-HK")}{" "}
                    {cert.attendanceTime}
                  </div>
                )}
                {cert.remarks && (
                  <div>
                    <span className="font-bold">備註 Remarks：</span>
                    {cert.remarks}
                  </div>
                )}
              </div>

              <p className="text-xs text-neutral-700 leading-relaxed">
                This is to certify that the above-named patient attended this
                clinic for Chinese medicine consultation on{" "}
                {new Date(visitDate).toISOString().slice(0, 10)}.
                {isSickLeave
                  ? ` He/She is recommended to take ${cert.restDays} day(s) of sick leave from ${cert.restStartDate} to ${cert.restEndDate} inclusive.`
                  : ""}
              </p>
            </div>
          </div>

          <footer className="mt-10 pt-4 border-t border-black flex items-end justify-between text-xs">
            <div className="space-y-1">
              <div>
                <span className="font-semibold">主診註冊中醫 Practitioner：</span>
                {settings.practitionerName}
              </div>
              <div>
                <span className="font-semibold">
                  香港中醫藥管理委員會註冊編號 (CMP Reg. No.)：
                </span>
                <span className="font-mono font-semibold">
                  {settings.cmpRegNo}
                </span>
              </div>
            </div>
            <div className="text-center">
              <div className="w-40 border-b border-black h-12 mb-1" />
              <div className="text-[11px]">註冊中醫簽署及診所蓋印</div>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}
