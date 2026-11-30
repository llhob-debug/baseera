"use client";

import { useEffect, useId, useRef, useState } from "react";

export default function NotesBox({ sectionTitle }: { sectionTitle: string }) {
  const id = useId();
  const key = "baseera:notes:" + sectionTitle;
  const field = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!field.current) return;
    try { field.current.defaultValue = localStorage.getItem(key) ?? ""; } catch { /* Saving reports storage errors. */ }
  }, [key]);

  function saveNote() {
    const note = field.current?.value ?? "";
    try {
      if (note.trim()) localStorage.setItem(key, note);
      else localStorage.removeItem(key);
      setMessage(note.trim() ? "حُفظت الملاحظة على هذا الجهاز." : "لا توجد ملاحظة محفوظة.");
    } catch {
      setMessage("تعذّر الحفظ على هذا الجهاز. يمكنك نسخ الملاحظة.");
    }
  }

  return <section className="report-panel notes-panel">
    <h2 id={id}>ملاحظاتي على التقرير</h2>
    <textarea ref={field} aria-labelledby={id} onChange={() => setMessage("تغييرات بانتظار الحفظ")}
      placeholder="اكتب ملاحظتك هنا…" className="report-input" rows={4} />
    <div className="notes-actions" data-html2canvas-ignore>
      <button type="button" onClick={saveNote} className="primary-button">حفظ الملاحظة</button>
      <span role="status">{message || "تُحفظ الملاحظات في هذا المتصفح."}</span>
    </div>
  </section>;
}
