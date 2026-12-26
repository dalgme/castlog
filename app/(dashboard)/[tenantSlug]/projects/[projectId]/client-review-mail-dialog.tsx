"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Copy, Eye, Loader2, Mail, Plus, Send, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import {
  CLIENT_REVIEW_SEND_METHOD_LABELS,
  clientReviewRoundLabel,
  type ClientReviewSendMethod,
  type ProjectClientContactView,
} from "@/lib/integrations/client-plan-review-shared";

import {
  previewClientReviewMail,
  removeProjectClientContact,
  saveProjectClientContact,
  sendClientReviewMail,
  type ClientReviewPreview,
  type ClientReviewSendResult,
} from "./client-plan-review-actions";

/**
 * 발주처 검토 메일 대화상자 (기획 2026-12-26 §4-1, 보정 §8-2·§8-3).
 * 받는 사람(프로젝트 발주처 담당자 저장·선택) · 제목 · 인사말 · 세션별 메모 · 발송 방식(버튼/PDF/둘 다) → 미리보기 → 발송.
 * 2회차부터는 "n차 보완 검토"로 표기된다. 발송 뒤 수신자별 링크를 한 번 보여 준다(토큰은 저장하지 않는다).
 */
export function ClientReviewMailDialog({
  projectId,
  projectName,
  tenantName,
  slots,
  contacts,
  nextRound,
  triggerLabel = "발주처 검토 메일",
  size = "sm",
  variant = "outline",
  disabled = false,
  disabledReason,
}: {
  projectId: string;
  projectName: string;
  tenantName: string | null;
  /** 보낼 세션 (라벨은 메모 입력란 표시용) */
  slots: { slotId: string; label: string }[];
  contacts: ProjectClientContactView[];
  nextRound: number;
  triggerLabel?: string;
  size?: "sm" | "xs";
  variant?: "default" | "outline" | "secondary";
  disabled?: boolean;
  disabledReason?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [contactList, setContactList] = useState(contacts);
  const [selectedContacts, setSelectedContacts] = useState<string[]>(contacts.length === 1 && contacts[0] ? [contacts[0].id] : []);
  const [extraEmail, setExtraEmail] = useState("");
  const [extraEmails, setExtraEmails] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [newContact, setNewContact] = useState({ name: "", email: "", org: "", phone: "" });
  const roundLabel = clientReviewRoundLabel(nextRound);
  const defaultSubject = `${tenantName ? `[${tenantName}] ` : ""}${projectName} 섭외계획 ${roundLabel} 요청`;
  const [subject, setSubject] = useState(defaultSubject);
  const [greeting, setGreeting] = useState("");
  const [method, setMethod] = useState<ClientReviewSendMethod>("link");
  const [memos, setMemos] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<ClientReviewPreview | null>(null);
  const [result, setResult] = useState<Extract<ClientReviewSendResult, { ok: true }> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [previewPending, startPreview] = useTransition();
  const slotIds = useMemo(() => slots.map((s) => s.slotId), [slots]);
  const sizeClass = size === "xs" ? "h-7 px-2 text-[11px]" : "";
  const recipientCount = selectedContacts.length + extraEmails.length;

  if (disabled) {
    return (
      <span className="inline-flex flex-col">
        <Button size="sm" variant="outline" disabled className={sizeClass}>
          <Mail className="mr-1 h-3.5 w-3.5" aria-hidden />
          {triggerLabel}
        </Button>
        {disabledReason && <span className="mt-0.5 max-w-[16rem] text-[11px] leading-tight text-muted-foreground">{disabledReason}</span>}
      </span>
    );
  }

  const firstRecipientName = (() => {
    const c = contactList.find((x) => x.id === selectedContacts[0]);
    return c?.name ?? null;
  })();

  function loadPreview() {
    setError(null);
    startPreview(async () => {
      const r = await previewClientReviewMail(projectId, {
        slotIds,
        subject,
        greeting,
        memos,
        method,
        recipientName: firstRecipientName ?? undefined,
      });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setPreview(r.preview);
    });
  }

  function send() {
    setError(null);
    startTransition(async () => {
      const r = await sendClientReviewMail(projectId, {
        slotIds,
        contactIds: selectedContacts,
        extraEmails,
        subject,
        greeting,
        memos,
        method,
      });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setResult(r);
      toast({
        title: r.testMode ? "연습모드 — 발송 기록만 남겼습니다" : "발주처 검토 메일을 보냈습니다",
        description: `${r.sent.length}명 발송${r.failed.length > 0 ? ` · 실패 ${r.failed.length}명` : ""} · 세션 단계가 ‘발주처 검토’로 바뀌었습니다.`,
      });
      router.refresh();
    });
  }

  function addContact() {
    setError(null);
    startTransition(async () => {
      const r = await saveProjectClientContact(projectId, {
        name: newContact.name,
        email: newContact.email,
        org: newContact.org || undefined,
        phone: newContact.phone || undefined,
      });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setContactList((cur) => [...cur, r.contact]);
      setSelectedContacts((cur) => [...cur, r.contact.id]);
      setNewContact({ name: "", email: "", org: "", phone: "" });
      setAdding(false);
    });
  }

  function removeContact(id: string) {
    startTransition(async () => {
      const r = await removeProjectClientContact(projectId, id);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setContactList((cur) => cur.filter((c) => c.id !== id));
      setSelectedContacts((cur) => cur.filter((c) => c !== id));
    });
  }

  function addExtraEmail() {
    const v = extraEmail.trim().toLowerCase();
    if (!v || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) {
      setError("이메일 형식을 확인하세요.");
      return;
    }
    setError(null);
    if (!extraEmails.includes(v)) setExtraEmails((cur) => [...cur, v]);
    setExtraEmail("");
  }

  function reset() {
    setPreview(null);
    setResult(null);
    setError(null);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant={variant} className={sizeClass} disabled={slots.length === 0}>
          <Mail className="mr-1 h-3.5 w-3.5" aria-hidden />
          {triggerLabel}
          {slots.length > 1 ? ` (${slots.length}세션)` : ""}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            발주처 검토 메일 — {projectName} 섭외계획 {roundLabel}
          </DialogTitle>
          <DialogDescription className="text-xs">
            발주처 담당자에게 세션별 섭외 후보 계획을 보내고 요청사항을 회신받습니다. 메일에는 <b>「{projectName} 섭외계획」</b> 버튼이
            들어가며, 버튼을 누르면 비밀번호 없이 열리는 회신 페이지로 이동합니다. 후보의 연락처·비용은 보내지 않습니다.
            {nextRound > 1 && <> 이번 발송은 <b>{roundLabel}</b>로 표기됩니다 (이전 회신 반영).</>}
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="space-y-3 text-sm">
            <div className="rounded-md border border-emerald-300 bg-emerald-50 p-3 text-emerald-900">
              <p className="font-bold">
                {result.testMode ? "연습모드 — 실제 메일은 나가지 않았고 기록만 남겼습니다." : `${result.sent.length}명에게 보냈습니다.`}
              </p>
              <p className="mt-0.5 text-xs">세션 단계가 ‘발주처 검토 · 회신 대기’로 바뀌었습니다. 회신이 오면 세션 카드에 표시됩니다.</p>
            </div>
            <ul className="divide-y rounded-md border">
              {result.sent.map((r) => (
                <li key={r.email} className="flex flex-wrap items-center gap-2 px-3 py-2">
                  <span className="font-medium">{r.name ?? r.email}</span>
                  {r.name && <span className="text-xs text-muted-foreground">{r.email}</span>}
                  {r.url && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="ml-auto h-7 px-2 text-[11px]"
                      onClick={() => {
                        void navigator.clipboard?.writeText(r.url as string);
                        toast({ title: "링크를 복사했습니다", description: "이 링크는 여기서만 보입니다 — 필요하면 지금 보관하세요." });
                      }}
                    >
                      <Copy className="mr-1 h-3 w-3" aria-hidden />
                      링크 복사
                    </Button>
                  )}
                </li>
              ))}
              {result.failed.map((f) => (
                <li key={f.email} className="px-3 py-2 text-xs text-red-700">
                  <b>{f.email}</b> — {f.reason}
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-muted-foreground">
              발송 내용과 수신 상태는 ‘이메일 대장’ 탭에서, 회신은 세션 카드의 발주처 검토 칸에서 확인합니다.
            </p>
            <DialogFooter>
              <Button size="sm" onClick={() => setOpen(false)}>
                닫기
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4">
            {error && <p className="rounded-md border border-red-300 bg-red-50 p-2 text-xs text-red-900">{error}</p>}

            {/* 받는 사람 */}
            <section className="space-y-2">
              <p className="text-xs font-bold">받는 사람</p>
              {contactList.length === 0 && !adding && (
                <p className="text-xs text-muted-foreground">이 프로젝트의 발주처 담당자가 아직 없습니다. 아래에서 추가하면 다음 발송에도 쓸 수 있습니다.</p>
              )}
              <ul className="space-y-1">
                {contactList.map((c) => (
                  <li key={c.id} className="flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-sm">
                    <Checkbox
                      checked={selectedContacts.includes(c.id)}
                      onCheckedChange={(v) =>
                        setSelectedContacts((cur) => (v === true ? [...cur, c.id] : cur.filter((x) => x !== c.id)))
                      }
                      aria-label={`${c.name} 선택`}
                    />
                    <span className="font-medium">{c.name}</span>
                    <span className="text-xs text-muted-foreground">{c.email}</span>
                    {c.org && <span className="text-xs text-muted-foreground">· {c.org}</span>}
                    <button
                      type="button"
                      className="ml-auto text-muted-foreground hover:text-red-700"
                      title="목록에서 제외"
                      onClick={() => removeContact(c.id)}
                      disabled={pending}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </li>
                ))}
                {extraEmails.map((e) => (
                  <li key={e} className="flex items-center gap-2 rounded-md border border-dashed px-2.5 py-1.5 text-sm">
                    <Checkbox checked disabled aria-label={e} />
                    <span>{e}</span>
                    <span className="text-[11px] text-muted-foreground">이번만</span>
                    <button
                      type="button"
                      className="ml-auto text-muted-foreground hover:text-red-700"
                      onClick={() => setExtraEmails((cur) => cur.filter((x) => x !== e))}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
              {adding ? (
                <div className="grid gap-2 rounded-md border bg-secondary/30 p-2.5 sm:grid-cols-2">
                  <Input placeholder="이름 *" value={newContact.name} onChange={(e) => setNewContact({ ...newContact, name: e.target.value })} maxLength={100} />
                  <Input placeholder="이메일 *" type="email" value={newContact.email} onChange={(e) => setNewContact({ ...newContact, email: e.target.value })} maxLength={254} />
                  <Input placeholder="소속·부서 (선택)" value={newContact.org} onChange={(e) => setNewContact({ ...newContact, org: e.target.value })} maxLength={100} />
                  <Input placeholder="연락처 (선택)" value={newContact.phone} onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })} maxLength={40} />
                  <div className="flex gap-2 sm:col-span-2">
                    <Button size="sm" onClick={addContact} disabled={pending || !newContact.name.trim() || !newContact.email.trim()}>
                      저장하고 선택
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setAdding(false)} disabled={pending}>
                      취소
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" onClick={() => setAdding(true)}>
                    <Plus className="mr-1 h-3 w-3" aria-hidden />
                    담당자 저장
                  </Button>
                  <div className="flex items-center gap-1">
                    <Input
                      placeholder="저장 없이 이번만 보낼 이메일"
                      value={extraEmail}
                      onChange={(e) => setExtraEmail(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addExtraEmail();
                        }
                      }}
                      className="h-7 w-64 text-xs"
                    />
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px]" onClick={addExtraEmail}>
                      추가
                    </Button>
                  </div>
                </div>
              )}
            </section>

            {/* 제목·인사말·방식 */}
            <section className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="cr-subject" className="text-xs">
                  제목
                </Label>
                <Input id="cr-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="cr-greeting" className="text-xs">
                  인사말 (비우면 기본 문구)
                </Label>
                <Textarea
                  id="cr-greeting"
                  value={greeting}
                  onChange={(e) => setGreeting(e.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder={`${firstRecipientName ? `${firstRecipientName}님, ` : ""}안녕하세요. ${tenantName ?? "회사"}입니다. 「${projectName}」의 섭외 후보 계획을 보내 드립니다…`}
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <p className="text-xs font-bold">발송 방식</p>
                <div className="grid gap-1.5 sm:grid-cols-3">
                  {(Object.keys(CLIENT_REVIEW_SEND_METHOD_LABELS) as ClientReviewSendMethod[]).map((m) => (
                    <label
                      key={m}
                      className={cn(
                        "flex cursor-pointer items-start gap-2 rounded-md border p-2 text-xs",
                        method === m ? "border-brand bg-brand/5" : "hover:bg-secondary/50"
                      )}
                    >
                      <input type="radio" name="cr-method" className="mt-0.5" checked={method === m} onChange={() => setMethod(m)} />
                      <span>
                        <b>{CLIENT_REVIEW_SEND_METHOD_LABELS[m].split(" — ")[0]}</b>
                        <br />
                        <span className="text-muted-foreground">{CLIENT_REVIEW_SEND_METHOD_LABELS[m].split(" — ")[1]}</span>
                        {m === "pdf" && <span className="block text-[11px] text-amber-800">회신은 메일 답장으로 오며, 담당자가 ‘수기 회신 입력’으로 기록합니다.</span>}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </section>

            {/* 세션별 메모 */}
            <section className="space-y-1.5">
              <p className="text-xs font-bold">세션별 메모 (선택 — 발주처에 전할 한 줄)</p>
              <ul className="space-y-1.5">
                {slots.map((s) => (
                  <li key={s.slotId} className="grid gap-1 sm:grid-cols-[minmax(0,14rem)_1fr] sm:items-center">
                    <span className="truncate text-xs font-medium" title={s.label}>
                      {s.label}
                    </span>
                    <Input
                      value={memos[s.slotId] ?? ""}
                      onChange={(e) => setMemos((cur) => ({ ...cur, [s.slotId]: e.target.value }))}
                      maxLength={300}
                      placeholder="예: 1순위 후보는 전년도 참여 멘토입니다"
                      className="h-8 text-xs"
                    />
                  </li>
                ))}
              </ul>
            </section>

            {/* 미리보기 */}
            {preview && (
              <section className="space-y-2 rounded-md border p-2.5">
                <p className="text-xs font-bold">
                  미리보기 — {preview.roundLabel} · 세션 {preview.sessions.length}개
                  {preview.pdfFileName && <span className="ml-2 font-normal text-muted-foreground">첨부: {preview.pdfFileName}</span>}
                  {preview.practice && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">연습모드 — 기록만</span>}
                </p>
                <ul className="text-[11px] text-muted-foreground">
                  {preview.sessions.map((s) => (
                    <li key={s.slotId}>
                      <b className="text-foreground">{s.label}</b> — 섭외 대상 {s.targetNames.join(", ") || "없음"}
                      {s.backupNames.length > 0 ? ` · 예비 ${s.backupNames.join(", ")}` : ""}
                    </li>
                  ))}
                </ul>
                {preview.skipped.length > 0 && (
                  <ul className="rounded-md bg-amber-50 p-2 text-[11px] text-amber-900">
                    {preview.skipped.map((s) => (
                      <li key={s.slotId}>
                        <b>{s.label}</b> 제외 — {s.reason}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="text-xs">
                  <span className="text-muted-foreground">제목</span> {preview.subject}
                </p>
                <iframe title="메일 미리보기" srcDoc={preview.html} className="h-[28rem] w-full rounded-md border bg-white" sandbox="" />
              </section>
            )}

            <DialogFooter className="gap-2 sm:justify-between">
              <Button type="button" variant="outline" size="sm" onClick={loadPreview} disabled={previewPending || pending}>
                {previewPending ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden /> : <Eye className="mr-1 h-3.5 w-3.5" aria-hidden />}
                {preview ? "미리보기 새로고침" : "미리보기"}
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)} disabled={pending}>
                  취소
                </Button>
                <Button type="button" size="sm" onClick={send} disabled={pending || recipientCount === 0 || !preview}>
                  <Send className="mr-1 h-3.5 w-3.5" aria-hidden />
                  {pending ? "보내는 중…" : `발송 (${recipientCount}명)`}
                </Button>
              </div>
            </DialogFooter>
            {!preview && <p className="text-right text-[11px] text-muted-foreground">보내기 전에 미리보기를 한 번 확인해야 합니다 (§14-5).</p>}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
