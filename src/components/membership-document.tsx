import { FileDown, Heart, IdCard, Landmark } from "lucide-react";
import { Button } from "./ui/button";
import { useWorkspaceProfile } from "./workspace-church-profile";
import { toast } from "sonner";
import type { ModuleRecord } from "@/lib/workflows";

export type MembershipDocument = Pick<ModuleRecord, "workflow" | "title" | "date" | "reference" | "fields" | "detail">;

export function membershipDocumentKind(record: MembershipDocument) {
  if (record.workflow === "marriage") return "Certificate of Marriage";
  if (record.workflow === "permits") return record.fields?.["Permit type"] === "ISV" ? "ISV Membership Transfer Card" : "TNL Membership Transfer Letter";
  const labels: Record<string, string> = { communicants: "Communicant Card", baptism: "Baptism Card", tithers: "Tither Card" };
  return labels[record.fields?.["Card type"] ?? ""] ?? "Church Card";
}

export function MembershipDocumentPreview({ record, church, downloadable = false }: {
  record: MembershipDocument;
  church: string;
  downloadable?: boolean;
}) {
  const { state } = useWorkspaceProfile();
  const profile = state.status === "ready" ? state.profile : null;
  const fields = record.fields ?? {};
  const marriage = record.workflow === "marriage";
  const letter = fields["Permit type"] === "TNL";
  const type = membershipDocumentKind(record);
  const reference = fields["Permit number"] || record.reference;
  const signatory = fields.Pastor || fields.Signatory;
  const contacts = [profile?.address, [profile?.phone, profile?.contactEmail].filter(Boolean).join(" · ")].filter(Boolean);
  const date = record.date ? new Date(record.date + "T12:00:00").toLocaleDateString("en-NG", { dateStyle: "long" }) : "";
  const transferText = `This letter confirms that ${record.title || "the member"} is transferring from ${church} to ${fields["Receiving church"] || "the receiving church"}. Please receive the member and update your membership register accordingly.`;
  const accent = fields["Card accent"] === "Navy" ? "#173b60" : fields["Card accent"] === "Burgundy" ? "#6d3444" : "#236b56";
  const lines = marriage
    ? [fields["First partner"], "and", fields["Second partner"], [date, fields.Venue].filter(Boolean).join(" · "),
        fields.Officiant && "Officiant: " + fields.Officiant, fields.Witness && "Witness: " + fields.Witness]
    : letter
      ? [...contacts, date, "To the Resident Pastor", fields["Receiving church"], fields["Receiving location"], transferText,
          fields["Member standing"] && "Member standing: " + fields["Member standing"], record.detail, signatory && "Authorizing pastor: " + signatory]
      : [record.title, fields["Receiving church"] && "Receiving church: " + fields["Receiving church"],
          fields["Member standing"] && "Member standing: " + fields["Member standing"], date, signatory && "Authorized by: " + signatory];
  const Icon = marriage ? Heart : letter ? Landmark : IdCard;
  async function download() {
    try {
      const { downloadMembershipDocument } = await import("@/lib/membership-document-pdf");
      downloadMembershipDocument({ church, title: type, reference, lines: lines.filter(Boolean) as string[], letter, marriage, accent });
      toast.success("Document downloaded.");
    } catch {
      toast.error("Couldn’t download this document.");
    }
  }
  return <div className="min-w-0 space-y-3">
    <article aria-label="Document preview" className={marriage
      ? `rounded-xl border-4 border-double p-5 text-center ${fields["Certificate theme"] === "Botanical" ? "border-[#91ab8b] bg-[#f3f7ee]" : "border-[#d8bf8b] bg-[#fcf7e9]"}`
      : "overflow-hidden rounded-xl border border-[#dfe6df] bg-white"}>
      <div className={marriage ? "space-y-2" : "px-4 py-3 text-white"} style={marriage ? undefined : { backgroundColor: accent }}>
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="min-w-0 break-words font-semibold">{church}</span>
          <span>{reference || "Preview"}</span>
        </div>
        <div className={marriage ? "mt-3 flex flex-col items-center gap-1" : "mt-2 flex items-center gap-2"}>
          <Icon aria-hidden className="size-4 shrink-0" />
          <h3 className="font-display text-base font-semibold">{type}</h3>
        </div>
      </div>
      <div className={marriage ? "mt-4 space-y-2 font-serif text-sm" : "space-y-2 p-4 text-sm"}>
        {lines.filter(Boolean).map((line, index) => <p key={index} className="break-words">{line}</p>)}
        {((marriage && fields.Seal && fields.Seal !== "None") || (!marriage && fields["Stamp style"] === "Round seal")) &&
          <p className="mt-3 inline-block rounded-full border border-current px-3 py-1 text-xs font-semibold">{marriage ? fields.Seal : church}</p>}
      </div>
    </article>
    {downloadable && <Button type="button" variant="outline" onClick={() => void download()}><FileDown className="size-4" />Download PDF</Button>}
  </div>;
}
