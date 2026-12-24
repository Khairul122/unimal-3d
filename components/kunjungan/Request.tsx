"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import * as m from "motion/react-m";
import Icon from "../Icon";
import Tabs from "../Tabs";

const EASE = [0.16, 1, 0.3, 1] as const;
const kosong = { instansi: "", nama: "", telepon: "", jumlah: "", tanggal: "", tujuan: "" };
type Isian = typeof kosong;

const field = "mt-2 h-13 w-full rounded-lg border border-ink/25 bg-card px-4";

/** Formulir yang menyusun surat permohonan. Tidak ada yang dikirim ke server: surat dibuka di email atau WhatsApp pengunjung. */
export default function Request({ email, whatsapp }: { email: string; whatsapp: string }) {
  const [isi, setIsi] = useState(kosong);
  const [kampus, setKampus] = useState("Reuleut");
  const [copied, setCopied] = useState(false);
  const hari = isi.tanggal && new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", dateStyle: "full" }).format(new Date(isi.tanggal));

  const surat = [
    `Yth. Humas Universitas Malikussaleh,`,
    `Kami dari ${isi.instansi} ingin berkunjung ke Kampus ${kampus} pada ${hari} dengan ${isi.jumlah} peserta. Tujuan kunjungan kami: ${isi.tujuan}.`,
    `Mohon informasi apakah waktu tersebut tersedia dan apa saja yang perlu kami siapkan.`,
    `Narahubung: ${isi.nama}, ${isi.telepon}`,
    `Terima kasih.`,
  ].join("\n\n");

  const input = (name: keyof Isian, label: string, props: InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <input
        name={name}
        required
        value={isi[name]}
        onChange={(e) => {
          setIsi({ ...isi, [name]: e.target.value });
          setCopied(false);
        }}
        className={field}
        {...props}
      />
    </label>
  );

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        // Semua tombol di bawah surat mengirim formulir ini, jadi semuanya memakai pemeriksaan isian bawaan browser.
        const cara = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
        if (cara === "salin") await navigator.clipboard.writeText(surat).then(() => setCopied(true), () => {});
        else if (cara === "wa") window.location.href = `https://wa.me/${whatsapp}?text=${encodeURIComponent(surat)}`;
        else window.location.href = `mailto:${email}?subject=${encodeURIComponent(`Permohonan kunjungan ${isi.instansi}`)}&body=${encodeURIComponent(surat)}`;
      }}
      className="grid gap-x-16 gap-y-12 lg:grid-cols-[1.15fr_1fr]"
    >
      <div className="grid content-start gap-x-6 gap-y-5 sm:grid-cols-2">
        <div className="sm:col-span-2">{input("instansi", "Sekolah atau instansi", { autoComplete: "organization" })}</div>
        {input("nama", "Nama narahubung", { autoComplete: "name" })}
        {input("telepon", "Nomor telepon", { type: "tel", autoComplete: "tel" })}
        {input("jumlah", "Jumlah peserta", { type: "number", min: 1, inputMode: "numeric" })}
        {input("tanggal", "Tanggal kunjungan", { type: "date" })}
        <div className="sm:col-span-2">
          <p className="mb-2 text-sm font-medium">Kampus tujuan</p>
          <Tabs
            label="Kampus tujuan kunjungan"
            value={kampus}
            onChange={setKampus}
            tabs={[
              { value: "Reuleut", label: "Reuleut" },
              { value: "Bukit Indah", label: "Bukit Indah" },
            ]}
          />
        </div>
        <div className="sm:col-span-2">{input("tujuan", "Tujuan kunjungan", { placeholder: "mengenal program studi dan fasilitas kampus" })}</div>
      </div>

      <div className="self-start rounded-xl border border-line bg-card p-6 sm:p-8 lg:sticky lg:top-24">
        <p className="text-sm text-muted">Kepada {email}</p>
        <div className="mt-5 space-y-4 border-t border-line pt-5 leading-relaxed text-pretty">
          <p>Yth. Humas Universitas Malikussaleh,</p>
          <p>
            Kami dari <Slot empty="nama sekolah">{isi.instansi}</Slot> ingin berkunjung ke <Slot empty="">{`Kampus ${kampus}`}</Slot> pada <Slot empty="tanggal">{hari}</Slot> dengan{" "}
            <Slot empty="jumlah">{isi.jumlah}</Slot> peserta. Tujuan kunjungan kami: <Slot empty="tujuan">{isi.tujuan}</Slot>.
          </p>
          <p>Mohon informasi apakah waktu tersebut tersedia dan apa saja yang perlu kami siapkan.</p>
          <p>
            Narahubung: <Slot empty="nama">{isi.nama}</Slot>, <Slot empty="telepon">{isi.telepon}</Slot>
          </p>
          <p>Terima kasih.</p>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Send primary value="email" icon="mail">
            Buka di aplikasi email
          </Send>
          {whatsapp && (
            <Send value="wa" icon="phone">
              Kirim lewat WhatsApp
            </Send>
          )}
          <Send value="salin" icon="copy">
            <span role="status">{copied ? "Surat disalin" : "Salin surat"}</span>
          </Send>
        </div>
        <p className="mt-5 text-sm text-pretty text-muted">Isian ini tidak disimpan di situs</p>
      </div>
    </form>
  );
}

/** Bagian surat yang diisi: garis abu saat kosong, garis emas yang tergambar begitu terisi. */
function Slot({ children, empty }: { children: string; empty: string }) {
  return (
    <m.span
      initial={false}
      animate={{ backgroundSize: children ? "100% 2px" : "0% 2px" }}
      transition={{ duration: 0.7, ease: EASE }}
      className={`bg-linear-to-r from-gold to-gold bg-[position:0_100%] bg-no-repeat pb-0.5 break-words ${children ? "font-medium" : "border-b border-dashed border-ink/40 text-muted"}`}
    >
      {children || empty}
    </m.span>
  );
}

function Send({ value, icon, primary, children }: { value: string; icon: "mail" | "copy" | "phone"; primary?: boolean; children: ReactNode }) {
  return (
    <m.button type="submit" value={value} whileTap={{ scale: 0.97 }} className={`inline-flex min-h-13 grow cursor-pointer items-center justify-center gap-2.5 rounded-lg px-5 font-medium whitespace-nowrap transition-colors ${primary ? "bg-brand text-white hover:bg-accent" : "border border-ink/25 hover:border-ink"}`}>
      <Icon name={icon} className="size-[18px]" />
      {children}
    </m.button>
  );
}
