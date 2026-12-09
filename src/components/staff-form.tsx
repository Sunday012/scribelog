import { useState } from "react";
import {
  BriefcaseBusiness,
  Check,
  ChevronDown,
  CircleUserRound,
  Clock3,
  ContactRound,
  MapPin,
  ShieldCheck,
  UploadCloud,
  UsersRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

const roles = [
  { id: "administrator", label: "Administrator", icon: ShieldCheck },
  { id: "minister", label: "Minister", icon: CircleUserRound },
  { id: "officer", label: "Officer", icon: BriefcaseBusiness },
  { id: "member", label: "Member", icon: UsersRound },
];

const permissionGroups = [
  { title: "People & organisation", items: ["View people", "Manage people", "Manage church units", "Approve transfers"] },
  { title: "Finance & records", items: ["View finance", "Create transactions", "Approve returns", "Manage documents"] },
  { title: "Operations", items: ["Take attendance", "Manage events", "Manage assets", "View reports"] },
];

const sections = [
  { id: "personal", title: "Personal information", icon: CircleUserRound },
  { id: "contact", title: "Contact information", icon: ContactRound },
  { id: "address", title: "Address", icon: MapPin },
  { id: "job", title: "Church appointment", icon: BriefcaseBusiness },
  { id: "attendance", title: "Attendance settings", icon: Clock3 },
] as const;

type SectionId = (typeof sections)[number]["id"];

export function StaffForm({ onCancel, onSave }: { onCancel: () => void; onSave: () => void }) {
  const [openSections, setOpenSections] = useState(() => new Set<SectionId>(["personal", "contact"]));
  const [role, setRole] = useState("member");
  const [permissions, setPermissions] = useState(() => new Set(["View people", "Take attendance", "View reports"]));

  const toggleSection = (id: SectionId) => {
    setOpenSections((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const togglePermission = (permission: string) => {
    setPermissions((current) => {
      const next = new Set(current);
      if (next.has(permission)) next.delete(permission);
      else next.add(permission);
      return next;
    });
  };

  return (
    <form onSubmit={(event) => { event.preventDefault(); onSave(); }} className="flex max-h-[min(90vh,900px)] flex-col sm:max-h-[86vh]">
      <div className="flex shrink-0 items-center justify-between border-b border-[#e6ebe7] px-5 py-4 sm:px-7">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.15em] text-[var(--brand)]">People directory</div>
          <h2 className="mt-1 font-display text-xl font-semibold text-[#17271f] sm:text-2xl">Add a person</h2>
          <p className="mt-1 hidden text-sm text-[#758179] sm:block">Create their profile, appointment and workspace access.</p>
        </div>
        <div className="flex items-center gap-2 pr-8 sm:pr-7">
          <Button type="button" variant="outline" onClick={onCancel} className="hidden sm:inline-flex">Cancel</Button>
          <Button type="submit"><Check className="size-4" />Save person</Button>
        </div>
      </div>

      <div className="overflow-y-auto bg-[#f5f7f5] p-3 sm:p-6">
        <div className="mx-auto max-w-3xl space-y-4">
          <section className="rounded-2xl border border-[#e0e6e2] bg-white p-4 shadow-sm sm:p-5">
            <div className="grid gap-4 sm:grid-cols-[120px_1fr] sm:items-start">
              <label className="group grid h-28 cursor-pointer place-items-center rounded-2xl border border-dashed border-[#bfcac3] bg-[#f8faf8] text-center text-[var(--brand)] transition hover:border-[var(--brand)] hover:bg-[var(--brand-soft)]">
                <input type="file" accept="image/*" className="sr-only" />
                <span><UploadCloud className="mx-auto size-6" /><span className="mt-1.5 block text-[11px] font-bold">Add photo</span></span>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="First name" required placeholder="Samuel" />
                <FormField label="Surname" required placeholder="Iju" />
                <FormField label="Middle name" placeholder="Optional" />
                <FormField label="Scribe ID" placeholder="Generated on save" disabled />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[#e0e6e2] bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4">
              <h3 className="font-display text-base font-semibold text-[#203129]">Role and access</h3>
              <p className="mt-1 text-xs text-[#7c8881]">Choose a starting role, then fine-tune permissions.</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {roles.map((item) => {
                const selected = role === item.id;
                return <button type="button" key={item.id} onClick={() => setRole(item.id)} className={cn("relative rounded-xl border p-3 text-left transition", selected ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]" : "border-[#e1e6e2] bg-white text-[#59665f] hover:border-[#bac6bf]")}>
                  <item.icon className="size-5" />
                  <span className="mt-3 block text-xs font-bold">{item.label}</span>
                  {selected && <span className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-[var(--brand)] text-white"><Check className="size-3" /></span>}
                </button>;
              })}
            </div>
          </section>

          <div className="space-y-3">
            {sections.map((section) => {
              const open = openSections.has(section.id);
              return <section key={section.id} className="overflow-hidden rounded-2xl border border-[#dfe5e1] bg-white shadow-sm">
                <button type="button" onClick={() => toggleSection(section.id)} className="flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5">
                  <span className="grid size-9 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]"><section.icon className="size-[17px]" /></span>
                  <span className="flex-1 font-display text-sm font-semibold text-[#24352d] sm:text-base">{section.title}</span>
                  <ChevronDown className={cn("size-4 text-[#89948e] transition", open && "rotate-180")} />
                </button>
                {open && <div className="grid gap-4 border-t border-[#edf0ed] px-4 pb-5 pt-4 sm:grid-cols-2 sm:px-5">
                  <SectionFields section={section.id} />
                </div>}
              </section>;
            })}
          </div>

          <section className="rounded-2xl border border-[#e0e6e2] bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div><h3 className="font-display text-base font-semibold text-[#203129]">Permissions</h3><p className="mt-1 text-xs text-[#7c8881]">{permissions.size} permissions enabled for this person.</p></div>
              <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-[10px] font-bold text-[var(--brand)]">{roles.find((item) => item.id === role)?.label}</span>
            </div>
            <div className="space-y-5">
              {permissionGroups.map((group) => <div key={group.title}><h4 className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#8a958f]">{group.title}</h4><div className="grid gap-2 sm:grid-cols-2">{group.items.map((permission) => {
                const checked = permissions.has(permission);
                return <label key={permission} className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#e5e9e6] px-3 py-2.5 transition hover:bg-[#f8faf8]"><input type="checkbox" checked={checked} onChange={() => togglePermission(permission)} className="sr-only" /><span className={cn("grid size-5 place-items-center rounded-md border", checked ? "border-[var(--brand)] bg-[var(--brand)] text-white" : "border-[#bcc6c0] bg-white")} >{checked && <Check className="size-3.5" />}</span><span className="text-xs font-semibold text-[#526059]">{permission}</span></label>;
              })}</div></div>)}
            </div>
          </section>

          <div className="flex items-center justify-end gap-2 pb-2 sm:hidden">
            <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
            <Button type="submit"><Check className="size-4" />Save person</Button>
          </div>
        </div>
      </div>
    </form>
  );
}

function SectionFields({ section }: { section: SectionId }) {
  if (section === "personal") return <><FormField label="Date of birth" type="date" /><SelectField label="Gender" options={["Select gender", "Female", "Male", "Prefer not to say"]} /><SelectField label="Nationality" options={["Nigeria", "Ghana", "Benin", "Other"]} /><FormField label="Official ID number" placeholder="Optional" /></>;
  if (section === "contact") return <><FormField label="Mobile number" required placeholder="+234 800 000 0000" /><FormField label="Email address" type="email" placeholder="name@example.com" /><FormField label="Alternative phone" placeholder="Optional" /><SelectField label="Preferred contact" options={["Phone", "Email", "WhatsApp"]} /></>;
  if (section === "address") return <><FormField label="Address line" className="sm:col-span-2" placeholder="Street and number" /><FormField label="City" placeholder="Akure" /><FormField label="State" placeholder="Ondo" /><FormField label="Postal code" placeholder="Optional" /><SelectField label="Country" options={["Nigeria", "Ghana", "Benin", "Other"]} /></>;
  if (section === "job") return <><SelectField label="Designation" options={["Select designation", "Pastor", "Evangelist", "Deacon", "Administrator"]} /><SelectField label="Department" options={["Select department", "Ministry", "Finance", "Administration", "Media"]} /><SelectField label="Employment type" options={["Volunteer", "Full-time", "Part-time", "Contract"]} /><FormField label="Join date" type="date" required /><SelectField label="Church unit" options={["Ondo Field", "Akure Area", "Owo District", "Victory Assembly"]} /><SelectField label="Direct supervisor" options={["Select supervisor", "Field Superintendent", "Area Superintendent", "District Pastor"]} /></>;
  return <><SelectField label="Base schedule" options={["Sunday service", "Weekday office", "Full schedule"]} /><SelectField label="Leave policy" options={["Standard policy", "Minister policy", "Volunteer policy"]} /><FormField label="Attendance code" placeholder="Generated automatically" disabled /><label className="flex items-center gap-3 self-end rounded-xl border border-[#e1e6e2] px-3.5 py-3"><input type="checkbox" defaultChecked className="size-4 accent-[var(--brand)]" /><span className="text-xs font-semibold text-[#526059]">Allow self attendance</span></label></>;
}

function FormField({ label, className, required, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className={cn("block", className)}><span className="mb-1.5 block text-xs font-bold text-[#526059]">{label}{required && <span className="text-[#bd5b4b]"> *</span>}</span><input required={required} {...props} className="h-11 w-full rounded-xl border border-[#d9e0db] bg-[#fafbfa] px-3.5 text-sm outline-none transition placeholder:text-[#a4ada7] focus:border-[var(--brand)] focus:bg-white focus:ring-4 focus:ring-[var(--brand)]/10 disabled:text-[#98a29c]" /></label>;
}

function SelectField({ label, options }: { label: string; options: string[] }) {
  return <label className="block"><span className="mb-1.5 block text-xs font-bold text-[#526059]">{label}</span><div className="relative"><select className="h-11 w-full appearance-none rounded-xl border border-[#d9e0db] bg-[#fafbfa] px-3.5 pr-9 text-sm text-[#34433b] outline-none focus:border-[var(--brand)] focus:bg-white focus:ring-4 focus:ring-[var(--brand)]/10">{options.map((option) => <option key={option}>{option}</option>)}</select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#7d8982]" /></div></label>;
}
